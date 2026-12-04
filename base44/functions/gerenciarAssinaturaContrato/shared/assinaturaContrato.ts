/**
 * Transições protegidas do ciclo de assinatura de ContratoAluno.
 * A função de backend é a única responsável por gravar status e auditoria.
 */
export const STATUS = {
  GERADO: 'gerado',
  AGUARDANDO: 'aguardando_assinatura',
  RECEBIDO: 'assinado_recebido',
  VALIDADO: 'assinatura_validada',
  INVALIDO: 'assinatura_invalida',
  CANCELADO: 'cancelado',
  LEGADO: 'assinado_legado',
};

const digitos = (v: unknown) => String(v ?? '').replace(/\D/g, '');
const normalizarNome = (v: unknown) => String(v ?? '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/\s+/g, ' ').trim();

export function validarIdentidade(contrato: any, nome: unknown, cpf: unknown) {
  const nomeInformado = normalizarNome(nome);
  const nomeEsperado = normalizarNome(contrato?.aluno_nome);
  const cpfInformado = digitos(cpf);
  const cpfEsperado = digitos(contrato?.aluno_cpf);
  return Boolean(nomeInformado && nomeEsperado && nomeInformado === nomeEsperado &&
    cpfInformado && cpfEsperado && cpfInformado === cpfEsperado);
}

export function resolverStatus(contrato: any): string {
  if (contrato?.status_assinatura) return contrato.status_assinatura;
  if (contrato?.status_contrato === 'cancelado') return STATUS.CANCELADO;
  if (contrato?.status_contrato === 'assinado') return STATUS.LEGADO;
  return STATUS.GERADO;
}

export function transicaoAssinatura(contrato: any, acao: string, dados: any, ator: string, instante = new Date().toISOString()) {
  const status = resolverStatus(contrato);
  const data = instante.slice(0, 10);
  const historico = Array.isArray(contrato?.historico_assinatura) ? contrato.historico_assinatura : [];
  const entrada = (acao: string, detalhe: string) => ({
    acao, usuario: ator, data_hora: instante, ...(detalhe ? { detalhe } : {}),
  });
  const patch: Record<string, any> = {};

  if (acao === 'enviar') {
    if (![STATUS.GERADO, STATUS.INVALIDO, STATUS.AGUARDANDO].includes(status)) {
      throw new Error('Este contrato não pode ser enviado neste estado.');
    }
    if (typeof contrato?.pdf_url !== 'string' || !contrato.pdf_url.trim()) {
      throw new Error('Gere e anexe o PDF original antes de enviar o contrato para assinatura.');
    }
    if (status === STATUS.AGUARDANDO) return { idempotente: true, patch: null };
    patch.status_assinatura = STATUS.AGUARDANDO;
    patch.status_contrato = 'pendente';
    patch.historico_assinatura = [...historico, entrada('envio_whatsapp', 'Contrato compartilhado para assinatura.')];
  } else if (acao === 'anexar_pdf') {
    if (![STATUS.GERADO, STATUS.AGUARDANDO, STATUS.INVALIDO].includes(status)) {
      throw new Error('O PDF assinado só pode ser anexado a um contrato ainda não aceito ou cancelado.');
    }
    if (typeof dados?.file_uri !== 'string' || !dados.file_uri.trim() || dados.file_uri.length > 2048) {
      throw new Error('Arquivo privado do PDF assinado não informado.');
    }
    if (typeof dados?.hash !== 'string' || !/^[a-f0-9]{64}$/i.test(dados.hash)) {
      throw new Error('Hash SHA-256 do PDF inválido.');
    }
    const pdfAssinadoAnterior = typeof contrato?.pdf_assinado_url === 'string' ? contrato.pdf_assinado_url.trim() : '';
    const hashAnterior = typeof contrato?.hash_pdf_assinado === 'string' ? contrato.hash_pdf_assinado : '';
    if (pdfAssinadoAnterior && pdfAssinadoAnterior === dados.file_uri.trim()) {
      throw new Error('Este PDF já foi recebido e registrado como inválido. Envie um novo arquivo assinado.');
    }
    patch.pdf_assinado_url = dados.file_uri.trim();
    patch.recebido_assinatura_em = data;
    patch.status_assinatura = STATUS.RECEBIDO;
    // Recebimento não equivale à validação: o contrato continua pendente
    // até a conferência manual do PDF e a transição explícita para VALIDADO.
    patch.status_contrato = 'pendente';
    patch.data_assinatura = '';
    patch.hash_pdf_assinado = dados.hash.toLowerCase();
    // O PDF recebido pode ter assinatura manuscrita, digital ou gov.br.
    // Não afirmar origem gov.br sem validação específica do certificado.
    patch.modo_assinatura = 'assinatura_externa';
    patch.historico_assinatura = [
      ...historico,
      ...(pdfAssinadoAnterior ? [entrada('pdf_assinado_substituido', `PDF assinado anteriormente marcado como inválido e preservado no armazenamento privado. URI: ${pdfAssinadoAnterior}; SHA-256: ${hashAnterior || 'não registrado'}.`)] : []),
      entrada('recebimento_assinado', 'PDF assinado recebido em armazenamento privado. SHA-256 conferido no servidor contra os bytes armazenados: ' + dados.hash.toLowerCase()),
    ];
  } else if (acao === 'validar' || acao === 'invalidar') {
    if (status !== STATUS.RECEBIDO || !contrato?.pdf_assinado_url) {
      throw new Error('A conferência exige um PDF assinado recebido e ainda não validado.');
    }
    const valida = acao === 'validar';
    patch.status_assinatura = valida ? STATUS.VALIDADO : STATUS.INVALIDO;
    patch.status_contrato = valida ? 'assinado' : 'pendente';
    patch.validado_em = data;
    patch.validado_por = ator;
    patch.data_assinatura = valida ? data : '';
    patch.historico_assinatura = [...historico, entrada(valida ? 'validacao' : 'invalidacao',
      valida ? 'Assinatura conferida no PDF anexado e aceita.' : 'Assinatura conferida e registrada como inválida; documento preservado.')];
  } else if (acao === 'aceite_eletronico') {
    if (![STATUS.GERADO, STATUS.AGUARDANDO, STATUS.INVALIDO].includes(status)) {
      throw new Error('O aceite eletrônico não pode ser registrado neste estado.');
    }
    if (!validarIdentidade(contrato, dados?.nome, dados?.cpf)) {
      throw new Error('Nome e CPF não correspondem ao contratante registrado no contrato.');
    }
    if (typeof dados?.file_uri !== 'string' || !dados.file_uri.trim() || dados.file_uri.length > 2048) {
      throw new Error('Arquivo privado do aceite não informado.');
    }
    if (typeof dados?.hash !== 'string' || !/^[a-f0-9]{64}$/i.test(dados.hash)) {
      throw new Error('Hash SHA-256 do aceite inválido.');
    }
    const pdfAceiteAnterior = typeof contrato?.pdf_assinado_url === 'string' ? contrato.pdf_assinado_url.trim() : '';
    const hashAceiteAnterior = typeof contrato?.hash_pdf_assinado === 'string' ? contrato.hash_pdf_assinado : '';
    if (pdfAceiteAnterior && pdfAceiteAnterior === dados.file_uri.trim()) {
      throw new Error('Este PDF já foi registrado anteriormente. Gere um novo documento para realizar outro aceite.');
    }
    patch.pdf_assinado_url = dados.file_uri.trim();
    patch.recebido_assinatura_em = data;
    patch.status_assinatura = STATUS.RECEBIDO;
    // O aceite assistido também aguarda confirmação final do operador.
    patch.status_contrato = 'pendente';
    patch.data_assinatura = '';
    patch.modo_assinatura = 'aceite_eletronico';
    patch.hash_pdf_assinado = dados.hash.toLowerCase();
    patch.historico_assinatura = [
      ...historico,
      ...(pdfAceiteAnterior ? [entrada('pdf_assinado_substituido', `PDF de aceite anterior marcado como inválido e preservado no armazenamento privado. URI: ${pdfAceiteAnterior}; SHA-256: ${hashAceiteAnterior || 'não registrado'}.`)] : []),
      entrada('aceite_eletronico',
        'Aceite eletrônico registrado após conferência de nome e CPF no servidor. Identidade: ' +
        String(contrato.aluno_nome) + ' (CPF final ' + digitos(contrato.aluno_cpf).slice(-4) + '). SHA-256 conferido no servidor contra os bytes armazenados: ' + dados.hash.toLowerCase()),
    ];
  } else if (acao === 'cancelar') {
    if (![STATUS.GERADO, STATUS.AGUARDANDO, STATUS.INVALIDO].includes(status)) {
      throw new Error('Contrato recebido, validado ou legado não pode ser cancelado por esta operação.');
    }
    patch.status_contrato = 'cancelado';
    patch.status_assinatura = STATUS.CANCELADO;
    patch.historico_assinatura = [...historico, entrada('cancelamento', 'Contrato cancelado; documentos anteriores preservados.')];
  } else {
    throw new Error('Ação de assinatura desconhecida.');
  }

  return { idempotente: false, patch };
}
