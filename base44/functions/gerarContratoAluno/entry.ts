import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { mesmoRecebimento, vencedorDeterministico, deduplicarRecebimentos } from './shared/recebimentoDuplicidade.ts';
import { hojeSP, listar, listarTodos, texto } from './shared/textoData.ts';
import { apurarFinanceiroMatricula } from './shared/apurarFinanceiroMatricula.ts';

/**
 * GERAÇÃO DE CONTRATO DE PRESTAÇÃO DE SERVIÇOS (entidade ContratoAluno).
 *
 * Fonte oficial: a MATRÍCULA. O contrato é um SNAPSHOT do momento da
 * contratação — edições posteriores no cadastro NÃO alteram contratos
 * emitidos. Dados da CONTRATADA vêm do cadastro central (SiteConfig),
 * nunca fixos no código.
 *
 * Regras de integridade:
 * - Uma matrícula gera no máximo um contrato ATIVO; chamadas repetidas
 *   devolvem o contrato existente (idempotência, sem duplicar).
 * - Contrato assinado nunca é alterado: mudanças geram NOVA VERSÃO
 *   (forcar_nova_versao), preservando a versão assinada anterior.
 * - Geração NÃO cria pagamento algum: valor_pago é apenas o somatório
 *   dos recebimentos já registrados na matrícula.
 * - Bloqueia a geração quando faltam dados obrigatórios do contratante
 *   ou da contratada, listando os campos ausentes.
 *
 * Race condition: pré-checagem + reconferência pós-criação com vencedor
 * determinístico (best-effort — o Base44 não oferece transações ACID).
 */

const STATUS_AULA_AGENDADA = ['pendente', 'confirmada', 'concluida', 'remarcada'];
const CONDICOES_PAGAMENTO = ['entrada_40', 'integral', 'personalizado'];
const STATUS_ASSINADO = ['assinado_recebido', 'assinatura_validada'];
const MODALIDADES = ['CARRO', 'MOTO', 'CARRO_E_MOTO'];
const LIMITE_TEXTO = 2000;

function numeroPositivo(valor: any): number {
  const n = Number(valor);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

function arredondarMoeda(valor: number): number {
  return Math.round(valor * 100) / 100;
}

const hoje = () => new Date().toISOString().slice(0, 10);

function somarDiasISO(dataISO: string, dias: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataISO) || !Number.isInteger(dias) || dias <= 0) return '';
  const data = new Date(`${dataISO}T12:00:00.000Z`);
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

function validadeDaMatricula(matricula: any, pacote: any, dataBase: string): string {
  const validadeInformada = texto(matricula?.validadeAte);
  if (/^\d{4}-\d{2}-\d{2}$/.test(validadeInformada)) return `Válido até ${validadeInformada}`;
  const validadeDias = Number(pacote?.validadeDias);
  const inicio = /^\d{4}-\d{2}-\d{2}$/.test(texto(matricula?.dataMatricula))
    ? texto(matricula.dataMatricula)
    : dataBase;
  const dataLimite = somarDiasISO(inicio, validadeDias);
  return dataLimite ? `Válido até ${dataLimite}` : 'Prazo a combinar entre as partes';
}

function dataEmissaoDoContrato(contrato: any): string {
  const informada = texto(contrato?.data_emissao);
  if (/^\d{4}-\d{2}-\d{2}$/.test(informada)) return informada;
  const numero = /^CT-(\d{4})\/(\d{2})\/(\d{2})-\d+$/.exec(texto(contrato?.numero_contrato));
  return numero ? `${numero[1]}-${numero[2]}-${numero[3]}` : hojeSP();
}

/** Dados da CONTRATADA: privados no backend; fallback legado apenas durante migração. */
async function obterContratada(base44: any) {
  const privados = listar(await base44.asServiceRole.entities.SiteConfigPrivate.list({ limit: 10 }));
  const publicos = listar(await base44.asServiceRole.entities.SiteConfigPublic.list({ limit: 10 }));
  const cfgPrivada = privados[0] || {};
  const cfgPublica = publicos[0] || {};

  // Compatibilidade temporária: contratos continuam emitidos antes da
  // migração dos registros antigos. A leitura legada ocorre somente no backend.
  let legado: any = {};
  if (!texto(cfgPrivada.fullName) || !texto(cfgPrivada.cpfContratada) || !texto(cfgPrivada.enderecoContratada)) {
    const registrosLegados = listar(await base44.asServiceRole.entities.SiteConfig.list({ limit: 10 }));
    legado = registrosLegados[0] || {};
  }

  return {
    nome: texto(cfgPrivada.fullName) || texto(legado.fullName),
    nomeComercial: texto(cfgPublica.nomeComercial) || texto(legado.nomeComercial) || 'Dirija com Leila',
    cpf: texto(cfgPrivada.cpfContratada) || texto(legado.cpfContratada),
    telefone: texto(cfgPublica.whatsappNumber) || texto(cfgPublica.phoneDisplay) || texto(legado.whatsappNumber) || texto(legado.phoneDisplay),
    endereco: texto(cfgPrivada.enderecoContratada) || texto(legado.enderecoContratada),
  };
}

function validarContratada(contratada: any): string[] {
  const faltantes: string[] = [];
  if (!contratada.nome) faltantes.push('nome completo da contratada (Configurações)');
  if (!contratada.cpf) faltantes.push('CPF da contratada (Configurações)');
  if (!contratada.telefone) faltantes.push('telefone/WhatsApp da contratada (Configurações)');
  if (!contratada.endereco) faltantes.push('endereço completo da contratada (Configurações)');
  return faltantes;
}

function validarContratante(aluno: any): { faltantes: string[]; endereco: string } {
  const partesEndereco = [
    texto(aluno.endereco) + (texto(aluno.numeroEndereco) ? `, ${texto(aluno.numeroEndereco)}` : ''),
    texto(aluno.bairro),
    [texto(aluno.cidade), texto(aluno.estado)].filter(Boolean).join('/'),
    texto(aluno.cep),
  ].filter(Boolean);
  const endereco = partesEndereco.join(' — ');

  const faltantes: string[] = [];
  if (!texto(aluno.name)) faltantes.push('nome do aluno');
  if (!texto(aluno.cpf)) faltantes.push('CPF do aluno');
  if (!texto(aluno.whatsapp) && !texto(aluno.phone)) faltantes.push('telefone do aluno');
  if (!texto(aluno.endereco)) faltantes.push('endereço do aluno');
  if (!texto(aluno.numeroEndereco)) faltantes.push('número do endereço do aluno');
  if (!texto(aluno.bairro)) faltantes.push('bairro do aluno');
  if (!texto(aluno.cidade)) faltantes.push('cidade do aluno');
  if (!texto(aluno.estado)) faltantes.push('estado (UF) do aluno');
  if (!texto(aluno.cep)) faltantes.push('CEP do aluno');
  return { faltantes, endereco };
}

function erroDadosFaltantes(contratada: any, aluno: any) {
  const fContratada = validarContratada(contratada);
  const { faltantes: fContratante } = validarContratante(aluno);
  const todos = [...fContratada, ...fContratante];
  if (todos.length === 0) return null;
  return Response.json(
    {
      error:
        'Contrato não gerado. Complete os dados obrigatórios antes de gerar o contrato: ' +
        todos.join('; ') +
        '.',
    },
    { status: 400 },
  );
}

/** Usa a apuração financeira compartilhada com o resumo da matrícula. */
async function valorPagoDaMatricula(base44: any, matriculaId: string) {
  const resumo = await apurarFinanceiroMatricula(base44, matriculaId);
  if (!resumo) throw new Error('Matrícula não encontrada ao apurar recebimentos.');
  return { valor: resumo.valorPago, ultimaForma: resumo.ultimaFormaPagamento };
}

function dataCurta(iso: string): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : '';
}

/** Forma de pagamento combinada na matrícula (fallback: último recebimento). */
function formaPagamentoCombinada(matricula: any, ultimaForma: string): string {
  return texto(matricula?.formaPagamento) || ultimaForma || 'A negociar entre as partes';
}

/**
 * Aulas vinculadas exclusivamente à matrícula, em formato de cronograma:
 * cada data já agendada, mais os dias e horários combinados até hoje.
 */
async function cronogramaDaMatricula(base44: any, matriculaId: string) {
  // Prioriza o vínculo direto. Para registros antigos sem matriculaId, só usa
  // o aluno como referência quando existe uma única matrícula para ele.
  const matricula = await base44.asServiceRole.entities.Matricula.get(matriculaId);
  let aulas = await listarTodos(
    (opcoes) => base44.asServiceRole.entities.Aula.filter(
      { matriculaId },
      { ...opcoes, sort: 'date' },
    ),
  );
  // Compatibilidade com aulas antigas criadas antes do vínculo obrigatório:
  // só associar por aluno quando ele possui exatamente uma matrícula.
  if (aulas.length === 0 && texto(matricula?.alunoId)) {
    const [aulasAntigas, listaMatriculas] = await Promise.all([
      listarTodos((opcoes) => base44.asServiceRole.entities.Aula.filter(
        { alunoId: texto(matricula.alunoId) }, { ...opcoes, sort: 'date' },
      )),
      listarTodos((opcoes) => base44.asServiceRole.entities.Matricula.filter(
        { alunoId: texto(matricula.alunoId) }, opcoes,
      )),
    ]);
    const antigasSemVinculo = aulasAntigas.filter((aula: any) => !texto(aula?.matriculaId));
    if (listaMatriculas.length === 1) aulas = antigasSemVinculo;
  }
  const agendadas: string[] = [];
  const validas = aulas
    .filter((aula: any) => STATUS_AULA_AGENDADA.includes(aula?.status))
    .sort((a: any, b: any) =>
      `${a?.date || ''} ${a?.time || ''}`.localeCompare(`${b?.date || ''} ${b?.time || ''}`),
    );
  for (const aula of validas) {
    const dataFormatada =
      typeof aula?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(aula.date) ? dataCurta(aula.date) : '';
    if (dataFormatada && texto(aula?.time)) {
      agendadas.push(`${dataFormatada} às ${texto(aula.time)}`);
    }
  }
  return {
    // Não transformar datas já marcadas em regra semanal fixa.
    // A agenda é individual e deve ser confirmada aula a aula.
    dias: 'Conforme agenda individual',
    horarios: 'Conforme horários confirmados na agenda',
    agendadas,
  };
}

/**
 * Contrato ainda não assinado acompanha as aulas já agendadas e a forma de
 * pagamento registrada na matrícula. Contrato assinado nunca é alterado.
 */
async function sincronizarContratoPendente(base44: any, contrato: any) {
  // A sincronização da matrícula só pode atualizar o snapshot enquanto o
  // contrato ainda está no estado inicial, antes de qualquer envio/recebimento.
  // Estados inválidos, enviados, cancelados, assinados ou substituídos são
  // históricos imutáveis e devem ser devolvidos sem tocar no snapshot.
  const statusAssinatura = texto(contrato?.status_assinatura) || 'gerado';
  const podeSincronizar =
    contrato?.status_contrato === 'pendente' &&
    statusAssinatura === 'gerado' &&
    !texto(contrato?.substituido_por_id) &&
    !texto(contrato?.pdf_assinado_url);
  if (!podeSincronizar) return contrato;

  const matriculaId = texto(contrato?.matricula_id);
  if (!matriculaId) return contrato;
  const matricula = await base44.asServiceRole.entities.Matricula.get(matriculaId).catch(
    (e: any) => (e?.status === 404 ? null : Promise.reject(e)),
  );
  if (!matricula) throw new Error('A matrícula vinculada ao contrato não foi encontrada; a sincronização foi interrompida.');
  const [{ dias, horarios, agendadas }, aluno, pacote] = await Promise.all([
    cronogramaDaMatricula(base44, matriculaId),
    base44.asServiceRole.entities.Aluno.get(texto(matricula.alunoId)).catch(() => null),
    texto(matricula.pacoteId)
      ? base44.asServiceRole.entities.PacoteAulas.get(texto(matricula.pacoteId)).catch((e: any) => (e?.status === 404 ? null : Promise.reject(e)))
      : Promise.resolve(null),
  ]);
  const quantidadeAulas = Number(matricula.quantidadeAulas) || 0;
  const { valor: valorPago, ultimaForma } = await valorPagoDaMatricula(base44, matriculaId);
  const valorContratado = numeroPositivo(matricula.valorContratado);
  const valorReferencia = numeroPositivo(matricula.valorReferencia);
  const atualizado: Record<string, any> = {
    data_emissao: dataEmissaoDoContrato(contrato),
    plano_id: texto(matricula.pacoteId) || contrato.plano_id,
    plano_nome: texto(matricula.pacoteNome) || contrato.plano_nome,
    quantidade_aulas: quantidadeAulas,
    valor_total: Number.isFinite(valorContratado) ? arredondarMoeda(valorContratado) : contrato.valor_total,
    valor_desconto: Number.isFinite(valorReferencia) && Number.isFinite(valorContratado)
      ? arredondarMoeda(Math.max(0, valorReferencia - valorContratado))
      : contrato.valor_desconto,
    prazo_validade: validadeDaMatricula(matricula, pacote, texto(contrato.data_contratacao) || hojeSP()),
    observacoes: texto(matricula.observacoes),
    aluno_email: texto(aluno?.email) || contrato.aluno_email,
    aluno_data_nascimento: texto(aluno?.dataNascimento) || contrato.aluno_data_nascimento,
    aluno_programa: texto(matricula.programa) || texto(aluno?.program) || contrato.aluno_programa,
    dias_aulas: dias,
    horarios_aulas: horarios,
    aulas_agendadas: agendadas,
    aulas_a_combinar: Math.max(0, quantidadeAulas - agendadas.length),
    forma_pagamento: formaPagamentoCombinada(matricula, ultimaForma || texto(contrato.forma_pagamento)),
    condicao_pagamento: CONDICOES_PAGAMENTO.includes(texto(matricula.condicaoPagamento)) ? texto(matricula.condicaoPagamento) : (texto(contrato.condicao_pagamento) || 'personalizado'),
    valor_entrada: texto(matricula.condicaoPagamento) === 'entrada_40' ? arredondarMoeda((Number.isFinite(valorContratado) ? valorContratado : Number(contrato.valor_total) || 0) * 0.4) : arredondarMoeda(numeroPositivo(matricula.valorEntrada) || 0),
    condicoes_pagamento_descricao: texto(matricula.condicoesPagamentoDescricao) || texto(contrato.condicoes_pagamento_descricao),
    valor_pago: arredondarMoeda(valorPago),
    saldo_restante: arredondarMoeda(Math.max(0, (Number.isFinite(valorContratado) ? valorContratado : Number(contrato.valor_total) || 0) - valorPago)),
  };
  const mudou = Object.keys(atualizado).some((campo) => {
    const antes = contrato[campo];
    const depois = atualizado[campo];
    return Array.isArray(antes) || Array.isArray(depois)
      ? (antes || []).join('|') !== (depois || []).join('|')
      : antes !== depois;
  });
  if (!mudou) return contrato;
  // Se o snapshot mudou e já havia PDF original, preservamos o arquivo anterior
  // no armazenamento privado e registramos sua URI/hash no histórico. O ponteiro
  // atual é limpo para que o serviço gere um PDF novo a partir do snapshot corrigido.
  if (texto(contrato.pdf_url)) {
    const historico = Array.isArray(contrato.historico_assinatura)
      ? [...contrato.historico_assinatura]
      : [];
    historico.push({
      acao: 'pdf_original_substituido',
      usuario: 'Sistema',
      data_hora: new Date().toISOString(),
      detalhe: `PDF anterior preservado no armazenamento privado. URI: ${texto(contrato.pdf_url)}; SHA-256: ${texto(contrato.hash_pdf_original) || 'não disponível'}. Novo PDF será gerado porque o snapshot contratual foi sincronizado.`,
    });
    atualizado.pdf_url = '';
    atualizado.hash_pdf_original = '';
    atualizado.historico_assinatura = historico;
  }
  // Falha de persistência precisa interromper a operação. Devolver o snapshot
  // antigo como sucesso permitiria gerar PDF desatualizado sem avisar a Leila.
  await base44.asServiceRole.entities.ContratoAluno.update(contrato.id, atualizado);
  return { ...contrato, ...atualizado };
}

/** Numeração profissional: CT-ANO/MES/DIA-01, sequencial por dia de emissão. */
async function proximoNumeroContrato(base44: any, dataEmissao = hojeSP()): Promise<string> {
  const [ano, mes, dia] = dataEmissao.split('-');
  const prefixo = `CT-${ano}/${mes}/${dia}-`;
  const registros = await listarTodos(
    (opcoes) => base44.asServiceRole.entities.ContratoAluno.filter(
      { numero_contrato: { $regex: `^${prefixo}` } },
      opcoes,
    ),
  );
  let maior = 0;
  for (const registro of registros) {
    const sequencial = parseInt(String(registro?.numero_contrato || '').slice(prefixo.length), 10);
    if (Number.isFinite(sequencial) && sequencial > maior) maior = sequencial;
  }
  return `${prefixo}${String(maior + 1).padStart(2, '0')}`;
}

/**
 * Contrato vinculado à Matricula (fonte de verdade), com snapshot da contratada,
 * do contratante, do pacote e da condição de pagamento. Idempotente por
 * matricula_id; nova versão apenas quando a anterior está assinada.
 */
async function gerarContratoDaMatricula(
  base44: any,
  matriculaId: string,
  opcoes: Record<string, any>,
  usuario: any,
): Promise<Response> {
  const listarPorMatricula = async () =>
    listarTodos((opcoes) => base44.asServiceRole.entities.ContratoAluno.filter(
      { matricula_id: matriculaId },
      { ...opcoes, sort: 'created_date' },
    ));

  const versaoDe = (r: any) => Number(r?.versao) || 1;
  const jaExistentes = await listarPorMatricula();
  const maisRecente = jaExistentes.slice().sort((a: any, b: any) => versaoDe(b) - versaoDe(a))[0];

  if (jaExistentes.length > 0) {
    const assinado =
      STATUS_ASSINADO.includes(texto(maisRecente.status_assinatura)) ||
      texto(maisRecente.status_contrato) === 'assinado';
    const forcar = opcoes.forcar_nova_versao === true;
    if (!forcar || !assinado) {
      // Contrato pendente acompanha as aulas agendadas e a forma de pagamento
      // atuais; assinado permanece intacto e nunca é substituído.
      const contrato = assinado ? maisRecente : await sincronizarContratoPendente(base44, maisRecente);
      return Response.json({ ok: true, contrato, ja_existia: true, nova_versao: false });
    }
  }

  const matricula = await base44.asServiceRole.entities.Matricula.get(matriculaId).catch(
    (e: any) => (e?.status === 404 ? null : Promise.reject(e)),
  );
  if (!matricula) return Response.json({ error: 'Matrícula não encontrada' }, { status: 404 });

  const alunoId = texto(matricula.alunoId);
  const aluno = alunoId
    ? await base44.asServiceRole.entities.Aluno.get(alunoId).catch((e: any) => (e?.status === 404 ? null : Promise.reject(e)))
    : null;
  if (!aluno) return Response.json({ error: 'Aluno da matrícula não encontrado' }, { status: 404 });

  const contratada = await obterContratada(base44);
  const pacote = texto(matricula.pacoteId)
    ? await base44.asServiceRole.entities.PacoteAulas.get(texto(matricula.pacoteId)).catch((e: any) => (e?.status === 404 ? null : Promise.reject(e)))
    : null;
  const erroDados = erroDadosFaltantes(contratada, aluno);
  if (erroDados) return erroDados;

  // --- Condição de pagamento (acordo comercial; NÃO gera pagamento) ---
  const condicaoInformada = texto(opcoes.condicao_pagamento) || texto(matricula.condicaoPagamento);
  const condicao = CONDICOES_PAGAMENTO.includes(condicaoInformada) ? condicaoInformada : 'entrada_40';
  const descricao = (texto(opcoes.condicoes_pagamento_descricao) || texto(matricula.condicoesPagamentoDescricao)).slice(0, LIMITE_TEXTO);
  const valorTotal = arredondarMoeda(numeroPositivo(matricula.valorContratado) || 0);

  let valorEntrada = 0;
  if (condicao === 'entrada_40') {
    valorEntrada = arredondarMoeda(valorTotal * 0.4);
  } else if (condicao === 'integral') {
    valorEntrada = valorTotal;
  } else if (condicao === 'personalizado') {
    const informada = numeroPositivo(opcoes.valor_entrada ?? matricula.valorEntrada ?? 0);
    if (Number.isNaN(informada)) {
      return Response.json({ error: 'Valor de entrada inválido para a condição personalizada.' }, { status: 400 });
    }
    if (informada > valorTotal) {
      return Response.json(
        { error: `A entrada (${informada}) não pode exceder o valor contratado (${valorTotal}).` },
        { status: 400 },
      );
    }
    valorEntrada = arredondarMoeda(informada);
  }

  // Persistir o acordo inicial na matrícula antes de criar o snapshot contratual.
  // Em versões posteriores, as condições vêm da matrícula, nunca do contrato antigo.
  const matriculaAtualizada = await base44.asServiceRole.entities.Matricula.update(matriculaId, {
    condicaoPagamento: condicao,
    valorEntrada,
    condicoesPagamentoDescricao: descricao,
  });
  Object.assign(matricula, matriculaAtualizada || {
    condicaoPagamento: condicao,
    valorEntrada,
    condicoesPagamentoDescricao: descricao,
  });

  const { valor: valorPago, ultimaForma } = await valorPagoDaMatricula(base44, matriculaId);
  const { dias, horarios, agendadas } = await cronogramaDaMatricula(base44, matriculaId, aluno.id);
  const quantidadeAulas = Number(matricula.quantidadeAulas) || 0;
  const { endereco } = validarContratante(aluno);

  const dataEmissao = hojeSP();
  const dataContratacao = /^\d{4}-\d{2}-\d{2}$/.test(texto(matricula.dataMatricula))
    ? texto(matricula.dataMatricula)
    : dataEmissao;
  const modalidade = MODALIDADES.includes(texto(matricula.modalidade)) ? texto(matricula.modalidade) : 'CARRO';
  const novaVersao = jaExistentes.length > 0 ? versaoDe(maisRecente) + 1 : 1;
  const numero = await proximoNumeroContrato(base44, dataEmissao);

  const historico: any[] = [];
  if (novaVersao > 1) {
    historico.push({
      acao: 'nova_versao',
      usuario: usuario?.full_name || usuario?.email || 'Equipe',
      data_hora: new Date().toISOString(),
      detalhe: `Versão ${novaVersao} emitida a pedido da instrutora; a versão ${versaoDe(maisRecente)} assinada permanece preservada sem alterações.`,
    });
  }

  const registro: any = {
    numero_contrato: numero,
    matricula_id: matriculaId,
    numero_matricula: texto(matricula.numeroMatricula),
    versao: novaVersao,
    versao_anterior_id: novaVersao > 1 ? maisRecente.id : undefined,
    aluno_id: aluno.id,
    aluno_nome: texto(aluno.name) || 'Aluno',
    aluno_cpf: texto(aluno.cpf),
    aluno_telefone: texto(aluno.whatsapp) || texto(aluno.phone),
    aluno_email: texto(aluno.email),
    aluno_data_nascimento: texto(aluno.dataNascimento),
    aluno_programa: texto(matricula.programa) || texto(aluno.program),
    aluno_endereco: endereco,
    contratada_nome: contratada.nome,
    contratada_cpf: contratada.cpf,
    contratada_telefone: contratada.telefone,
    contratada_endereco: contratada.endereco,
    contratada_nome_comercial: contratada.nomeComercial,
    modalidade,
    plano_id: texto(matricula.pacoteId),
    plano_nome: texto(matricula.pacoteNome) || 'Plano não identificado',
    quantidade_aulas: quantidadeAulas,
    duracao_aula: texto(matricula.duracaoAula) || '1 hora por aula',
    valor_total: valorTotal,
    valor_desconto: arredondarMoeda(numeroPositivo(matricula.desconto) || 0),
    condicao_pagamento: condicao,
    valor_entrada: valorEntrada,
    condicoes_pagamento_descricao: descricao,
    valor_pago: arredondarMoeda(valorPago),
    saldo_restante: arredondarMoeda(Math.max(0, valorTotal - valorPago)),
    forma_pagamento: formaPagamentoCombinada(matricula, ultimaForma),
    data_contratacao: dataContratacao,
    data_emissao: dataEmissao,
    dias_aulas: dias,
    horarios_aulas: horarios,
    aulas_agendadas: agendadas,
    aulas_a_combinar: Math.max(0, quantidadeAulas - agendadas.length),
    prazo_validade: validadeDaMatricula(matricula, pacote, dataContratacao),
    status_contrato: 'pendente',
    status_assinatura: 'gerado',
    modo_assinatura: 'govbr',
    observacoes: texto(matricula.observacoes),
    historico_assinatura: historico,
  };

  const criado = await base44.asServiceRole.entities.ContratoAluno.create(registro);

  // --- Reconferência pós-criação (mitigação de corrida) ---
  const depois = await listarPorMatricula();
  const mesmaVersao = depois.filter((r: any) => versaoDe(r) === novaVersao);
  const concorrentes = mesmaVersao.filter((r: any) => r.id !== criado.id);
  if (concorrentes.length > 0 && vencedorDeterministico(mesmaVersao).id !== criado.id) {
    try {
      await base44.asServiceRole.entities.ContratoAluno.delete(criado.id);
    } catch {
      // Best-effort: a outra chamada reconcilia a própria duplicata.
    }
    return Response.json({ ok: true, contrato: vencedorDeterministico(mesmaVersao), ja_existia: true, nova_versao: false });
  }

  // A versão anterior é imutável, inclusive em metadados e histórico.
  // A nova versão mantém o vínculo unidirecional por versao_anterior_id;
  // não gravamos substituido_por_id nem acrescentamos eventos no documento assinado.

  return Response.json({
    ok: true,
    contrato: criado,
    ja_existia: false,
    nova_versao: novaVersao > 1,
  });
}

/** Caminho legado (contratacaoId): histórico somente leitura, mantido para registros antigos. */
async function gerarContratoDaContratacao(base44: any, contratacaoId: string): Promise<Response> {
  const listarPorContratacao = async () =>
    listarTodos((opcoes) => base44.asServiceRole.entities.ContratoAluno.filter(
      { contratacao_id: contratacaoId },
      { ...opcoes, sort: 'created_date' },
    ));

  const jaExistentes = await listarPorContratacao();
  if (jaExistentes.length > 0) {
    return Response.json({ ok: true, contrato: jaExistentes[0], ja_existia: true, nova_versao: false });
  }

  const contratacao = await base44.asServiceRole.entities.ContratacaoAluno.get(contratacaoId).catch(
    (e: any) => (e?.status === 404 ? null : Promise.reject(e)),
  );
  if (!contratacao) return Response.json({ error: 'Contratação não encontrada' }, { status: 404 });

  const alunoId = texto(contratacao.alunoId);
  const aluno = alunoId
    ? await base44.asServiceRole.entities.Aluno.get(alunoId).catch((e: any) => (e?.status === 404 ? null : Promise.reject(e)))
    : null;
  if (!aluno) return Response.json({ error: 'Aluno da contratação não encontrado' }, { status: 404 });

  const contratada = await obterContratada(base44);
  const erroDados = erroDadosFaltantes(contratada, aluno);
  if (erroDados) return erroDados;

  const pacoteId = texto(contratacao.pacoteId);
  const pacote = pacoteId
    ? await base44.asServiceRole.entities.PacoteAulas.get(pacoteId).catch(() => null)
    : null;

  const recebimentos = await listarTodos(
    (opcoes) => base44.asServiceRole.entities.RecebimentoAluno.filter(
      { alunoId },
      { ...opcoes, sort: 'created_date' },
    ),
  );

  const pagos = listar(recebimentos).filter((r: any) => r?.status === 'pago');
  const unicos: any[] = [];
  for (const registro of pagos) {
    if (!unicos.some((mantido) => mesmoRecebimento(mantido, registro))) unicos.push(registro);
  }
  const valorPago = unicos.reduce((s: number, r: any) => s + (Number(r.valor) || 0), 0);
  const ultimaForma = texto(unicos[unicos.length - 1]?.formaPagamento);

  const diasAulas = 'Conforme agenda individual';
  const horariosAulas = 'Conforme horários confirmados na agenda';

  const { endereco } = validarContratante(aluno);
  const validadeDias = Number(pacote?.validadeDias) || 0;
  const duracaoMinutos = Number(pacote?.duracaoAulaMinutos) || 0;
  const dataContratacao = /^\d{4}-\d{2}-\d{2}$/.test(texto(contratacao.dataContratacao))
    ? texto(contratacao.dataContratacao)
    : hoje();
  const valorTotal = arredondarMoeda(numeroPositivo(contratacao.valorContratado) || numeroPositivo(pacote?.valorReferencia) || 0);

  const dataEmissao = hojeSP();
  const registro: any = {
    numero_contrato: await proximoNumeroContrato(base44, dataEmissao),
    data_emissao: dataEmissao,
    contratacao_id: contratacaoId,
    versao: 1,
    aluno_id: aluno.id,
    aluno_nome: texto(aluno.name) || 'Aluno',
    aluno_cpf: texto(aluno.cpf),
    aluno_telefone: texto(aluno.whatsapp) || texto(aluno.phone),
    aluno_email: texto(aluno.email),
    aluno_data_nascimento: texto(aluno.dataNascimento),
    aluno_programa: texto(aluno.program),
    aluno_endereco: endereco,
    contratada_nome: contratada.nome,
    contratada_cpf: contratada.cpf,
    contratada_telefone: contratada.telefone,
    contratada_endereco: contratada.endereco,
    contratada_nome_comercial: contratada.nomeComercial,
    modalidade: 'CARRO',
    plano_id: pacoteId,
    plano_nome:
      texto(contratacao.descricao) ||
      texto(pacote?.nome) ||
      texto(contratacao.tipoContratacao) ||
      'Plano não identificado',
    quantidade_aulas: Number(contratacao.quantidadeAulas) || 0,
    duracao_aula: duracaoMinutos > 0 ? `${duracaoMinutos} minutos por aula` : 'A combinar entre as partes',
    valor_total: valorTotal,
    valor_desconto: arredondarMoeda(Math.max(0, (numeroPositivo(contratacao.valorReferencia) || 0) - valorTotal)),
    condicao_pagamento: 'personalizado',
    valor_entrada: 0,
    condicoes_pagamento_descricao: texto(contratacao.observacoes).slice(0, LIMITE_TEXTO),
    valor_pago: arredondarMoeda(valorPago),
    saldo_restante: arredondarMoeda(Math.max(0, valorTotal - valorPago)),
    forma_pagamento: ultimaForma || 'A negociar entre as partes',
    data_contratacao: dataContratacao,
    dias_aulas: diasAulas,
    horarios_aulas: horariosAulas,
    prazo_validade:
      validadeDias > 0
        ? `${validadeDias} dias corridos a contar da data de contratação`
        : 'A combinar entre as partes',
    status_contrato: 'pendente',
    status_assinatura: 'gerado',
    modo_assinatura: 'govbr',
    observacoes: texto(contratacao.observacoes),
  };

  const criado = await base44.asServiceRole.entities.ContratoAluno.create(registro);

  const depois = await listarPorContratacao();
  const concorrentes = depois.filter((r: any) => r.id !== criado.id);
  if (concorrentes.length > 0 && vencedorDeterministico(depois).id !== criado.id) {
    try {
      await base44.asServiceRole.entities.ContratoAluno.delete(criado.id);
    } catch {
      // Best-effort: a outra chamada reconcilia a própria duplicata.
    }
    return Response.json({ ok: true, contrato: vencedorDeterministico(depois), ja_existia: true, nova_versao: false });
  }

  return Response.json({ ok: true, contrato: criado, ja_existia: false, nova_versao: false });
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);

    // --- Autenticação: apenas administradores geram contratos ---
    let user;
    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: 'Não autorizado' }, { status: 401 });
    }
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });
    if (user.role !== 'admin') {
      return Response.json({ error: 'Apenas administradores podem gerar contratos' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const contratacaoId = texto(body?.contratacaoId);
    const matriculaId = texto(body?.matriculaId);
    if (!contratacaoId && !matriculaId) {
      return Response.json({ error: 'contratacaoId ou matriculaId é obrigatório' }, { status: 400 });
    }

    if (matriculaId) {
      // Caminho oficial: a Matricula é a fonte de verdade da contratação.
      return await gerarContratoDaMatricula(base44, matriculaId, body || {}, user);
    }
    return await gerarContratoDaContratacao(base44, contratacaoId);
  } catch {
    // Erro interno inesperado — não expor detalhes internos na resposta.
    return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}