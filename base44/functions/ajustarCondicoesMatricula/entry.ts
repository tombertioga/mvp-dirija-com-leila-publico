import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { mesmoRecebimento } from './shared/recebimentoDuplicidade.ts';
import { listarTodos } from './shared/textoData.ts';

const texto = (v: unknown): string => typeof v === 'string' ? v.trim() : '';
const FORMAS = ['pix', 'dinheiro', 'debito', 'credito', 'transferencia', 'outro'];
const CONDICOES = ['personalizado', 'entrada_40', 'integral'];
const arredondar = (v: number) => Math.round(v * 100) / 100;

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    let user: any;
    try { user = await base44.auth.me(); } catch { return Response.json({ error: 'Não autorizado' }, { status: 401 }); }
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Apenas administradores podem alterar condições comerciais' }, { status: 403 });

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return Response.json({ error: 'Corpo JSON inválido' }, { status: 400 });

    const matriculaId = texto(body.matriculaId);
    const operacaoId = texto(body.operacaoId);
    if (!matriculaId) return Response.json({ error: 'matriculaId é obrigatório' }, { status: 400 });
    if (!operacaoId || operacaoId.length > 100) return Response.json({ error: 'Identificador da operação inválido' }, { status: 400 });

    const acao = texto(body.acao);
    if (acao === 'finalizar_sincronizacao' || acao === 'falha_sincronizacao') {
      const matricula = await base44.asServiceRole.entities.Matricula.get(matriculaId).catch((e: any) => e?.status === 404 ? null : Promise.reject(e));
      if (!matricula) return Response.json({ error: 'Matrícula não encontrada' }, { status: 404 });
      if (texto(matricula.contratoSincronizacaoOperacaoId) !== operacaoId) {
        return Response.json({ error: 'A operação não corresponde à sincronização pendente desta matrícula' }, { status: 409 });
      }
      const erro = texto(body.erro).slice(0, 1000);
      if (acao === 'falha_sincronizacao' && !erro) return Response.json({ error: 'Informe o motivo da falha de sincronização' }, { status: 400 });
      const atualizada = await base44.asServiceRole.entities.Matricula.update(matriculaId, {
        statusSincronizacaoContrato: acao === 'finalizar_sincronizacao' ? 'sincronizado' : 'pendente',
        contratoSincronizacaoErro: acao === 'finalizar_sincronizacao' ? '' : erro,
        contratoSincronizacaoAtualizadoEm: new Date().toISOString(),
      });
      return Response.json({ ok: true, matricula: atualizada });
    }

    if (acao) return Response.json({ error: 'Ação inválida' }, { status: 400 });

    const quantidadeSolicitada = Number(body.quantidadeAulas);
    const valor = Number(body.valorContratado);
    const entradaInformada = Number(body.valorEntrada ?? 0);
    const condicao = texto(body.condicaoPagamento) || 'personalizado';
    const forma = texto(body.formaPagamento);
    const descricao = texto(body.condicoesPagamentoDescricao);
    const validade = texto(body.validadeAte);
    const observacoes = texto(body.observacoes);

    if (!Number.isSafeInteger(quantidadeSolicitada) || quantidadeSolicitada <= 0) return Response.json({ error: 'Quantidade de aulas inválida' }, { status: 400 });
    if (!Number.isFinite(valor) || valor < 0 || valor > 1000000) return Response.json({ error: 'Valor contratado inválido' }, { status: 400 });
    if (!Number.isFinite(entradaInformada) || entradaInformada < 0 || entradaInformada > valor) return Response.json({ error: 'Valor de entrada inválido' }, { status: 400 });
    if (!CONDICOES.includes(condicao)) return Response.json({ error: 'Condição de pagamento inválida' }, { status: 400 });
    if (forma && !FORMAS.includes(forma)) return Response.json({ error: 'Forma de pagamento inválida' }, { status: 400 });
    if (descricao.length > 2000 || observacoes.length > 2000) return Response.json({ error: 'Descrição e observações devem ter até 2.000 caracteres' }, { status: 400 });
    if (validade) {
      const dataValidade = new Date(`${validade}T00:00:00.000Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(validade) || Number.isNaN(dataValidade.getTime()) || dataValidade.toISOString().slice(0, 10) !== validade) {
        return Response.json({ error: 'Data de validade inválida' }, { status: 400 });
      }
    }
    if (condicao === 'entrada_40' && entradaInformada !== 0 && Math.abs(entradaInformada - valor * 0.4) > 0.01) return Response.json({ error: 'A entrada de 40% é calculada automaticamente' }, { status: 400 });
    const entrada = condicao === 'entrada_40' ? arredondar(valor * 0.4) : condicao === 'integral' ? valor : arredondar(entradaInformada);

    const matricula = await base44.asServiceRole.entities.Matricula.get(matriculaId).catch((e: any) => e?.status === 404 ? null : Promise.reject(e));
    if (!matricula) return Response.json({ error: 'Matrícula não encontrada' }, { status: 404 });
    if (matricula.status !== 'ATIVA') return Response.json({ error: 'Somente matrículas ativas podem ter condições comerciais alteradas' }, { status: 409 });

    const historico = Array.isArray(matricula.historicoAjustesContratuais) ? matricula.historicoAjustesContratuais : [];
    const repetida = historico.find((item: any) => item?.operacaoId === operacaoId);
    if (repetida) {
      // Uma chave idempotente só pode representar a mesma intenção comercial.
      // Reutilização acidental da chave com valores diferentes deve ser conflito,
      // não um falso sucesso que esconderia a alteração solicitada.
      const payloadAnterior = repetida.payload;
      if (payloadAnterior) {
        const payloadAtual = {
          quantidadeAulas: quantidadeSolicitada,
          valorContratado: arredondar(valor),
          valorEntrada: entrada,
          formaPagamento: forma,
          condicaoPagamento: condicao,
          condicoesPagamentoDescricao: descricao,
          validadeAte: validade,
          observacoes,
        };
        if (JSON.stringify(payloadAnterior) !== JSON.stringify(payloadAtual)) {
          return Response.json({ error: 'Este identificador de operação já foi utilizado com condições comerciais diferentes. Gere uma nova operação para registrar a alteração.' }, { status: 409 });
        }
      }
      return Response.json({ ok: true, repetida: true, matricula, ajuste: repetida });
    }

    const quantidadeAtual = Number(matricula.quantidadeAulas) || 0;
    if (quantidadeSolicitada !== quantidadeAtual) {
      return Response.json({ error: 'A quantidade de aulas não pode ser alterada nesta operação. Utilize “Vender mais aulas” para registrar aulas adicionais.' }, { status: 409 });
    }

    // Não permitir que o novo valor contratado fique abaixo do que já foi recebido.
    // Se a consulta atingir o limite, falhar de forma segura: a paginação completa
    // dos históricos será tratada na revisão específica de consultas extensas.
    const recebimentos = await listarTodos(
      (opcoes) => base44.asServiceRole.entities.RecebimentoAluno.filter(
        { matriculaId },
        { ...opcoes, sort: 'created_date' },
      ),
    );
    const pagos: any[] = [];
    for (const recebimento of recebimentos.filter((r: any) => r?.status === 'pago')) {
      if (!pagos.some((existente) => mesmoRecebimento(existente, recebimento))) pagos.push(recebimento);
    }
    const totalPago = arredondar(pagos.reduce((total, r) => total + (Number(r.valor) || 0), 0));
    if (valor < totalPago) {
      return Response.json({
        error: `O valor contratado (R$ ${valor.toFixed(2)}) não pode ser inferior ao total já recebido (R$ ${totalPago.toFixed(2)}). Revise os recebimentos ou formalize o tratamento de eventual crédito/reembolso antes de alterar o contrato.`,
      }, { status: 409 });
    }

    const valorAnterior = Number(matricula.valorContratado) || 0;
    const desconto = Math.max(0, (Number(matricula.valorReferencia) || 0) - valor);
    const payloadOperacao = {
      quantidadeAulas: quantidadeSolicitada,
      valorContratado: arredondar(valor),
      valorEntrada: entrada,
      formaPagamento: forma,
      condicaoPagamento: condicao,
      condicoesPagamentoDescricao: descricao,
      validadeAte: validade,
      observacoes,
    };
    const ajuste = {
      operacaoId,
      payload: payloadOperacao,
      valorAnterior: arredondar(valorAnterior),
      valorNovo: arredondar(valor),
      formaPagamentoAnterior: texto(matricula.formaPagamento),
      formaPagamentoNova: forma,
      condicaoPagamentoAnterior: texto(matricula.condicaoPagamento),
      condicaoPagamentoNova: condicao,
      registradoEm: new Date().toISOString(),
      registradoPor: texto(user.full_name) || texto(user.email) || 'Administrador',
    };
    const atualizada = await base44.asServiceRole.entities.Matricula.update(matriculaId, {
      valorContratado: arredondar(valor),
      desconto: arredondar(desconto),
      formaPagamento: forma,
      condicaoPagamento: condicao,
      valorEntrada: entrada,
      condicoesPagamentoDescricao: descricao,
      validadeAte: validade,
      observacoes,
      historicoAjustesContratuais: [...historico, ajuste].slice(-500),
      contratoSincronizacaoOperacaoId: operacaoId,
      statusSincronizacaoContrato: 'pendente',
      contratoSincronizacaoErro: '',
      contratoSincronizacaoAtualizadoEm: new Date().toISOString(),
    });
    return Response.json({ ok: true, repetida: false, matricula: atualizada, ajuste });
  } catch {
    return Response.json({ error: 'Erro interno ao atualizar as condições comerciais' }, { status: 500 });
  }
}
