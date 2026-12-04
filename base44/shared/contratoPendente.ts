/**
 * Regras de edição e anexação do PDF original de contratos ainda pendentes.
 * O cliente nunca define status, histórico, ator ou data da auditoria.
 */
const CAMPOS_EDITAVEIS = ['dias_aulas', 'horarios_aulas', 'observacoes'];

export function validarContratoEditavel(contrato: any) {
  if (!contrato) throw new Error('Contrato não encontrado.');
  if (contrato.status_contrato !== 'pendente' ||
      (contrato.status_assinatura || 'gerado') !== 'gerado' ||
      contrato.substituido_por_id) {
    throw new Error('Somente contratos pendentes ainda não enviados e não substituídos podem ser alterados.');
  }
}

export function criarPatchEdicaoContrato(contrato: any, dados: any, ator: string, instante = new Date().toISOString()) {
  validarContratoEditavel(contrato);
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new Error('Dados de edição inválidos.');
  }
  const desconhecidos = Object.keys(dados).filter((campo) => !CAMPOS_EDITAVEIS.includes(campo));
  if (desconhecidos.length) throw new Error('A edição contém campos não permitidos.');
  const patch: Record<string, any> = {};
  for (const campo of CAMPOS_EDITAVEIS) {
    if (dados[campo] === undefined) continue;
    if (typeof dados[campo] !== 'string' || dados[campo].length > 2000) {
      throw new Error(`O campo ${campo} deve ser texto com até 2.000 caracteres.`);
    }
    patch[campo] = dados[campo].trim();
  }
  if (!Object.keys(patch).length) throw new Error('Nenhum campo válido foi informado.');
  const historico = Array.isArray(contrato.historico_assinatura) ? contrato.historico_assinatura : [];
  const pdfAnterior = typeof contrato.pdf_url === 'string' ? contrato.pdf_url.trim() : '';
  const hashAnterior = typeof contrato.hash_pdf_original === 'string' ? contrato.hash_pdf_original : '';
  patch.pdf_url = '';
  patch.hash_pdf_original = '';
  patch.historico_assinatura = [...historico, {
    acao: 'edicao_antes_envio',
    usuario: ator,
    data_hora: instante,
    detalhe: pdfAnterior
      ? `Complementos editados antes do envio. PDF original anterior invalidado, mas preservado no armazenamento privado. URI: ${pdfAnterior}; SHA-256: ${hashAnterior || 'não registrado'}.`
      : 'Complementos do contrato editados antes do envio para assinatura; nenhum PDF original anterior estava anexado.',
  }];
  return patch;
}

export function criarPatchPdfOriginal(contrato: any, fileUri: string, hash: string, ator: string, instante = new Date().toISOString()) {
  validarContratoEditavel(contrato);
  if (typeof fileUri !== 'string' || !fileUri.trim() || fileUri.length > 2048) {
    throw new Error('Arquivo privado do PDF original não informado.');
  }
  if (typeof hash !== 'string' || !/^[a-f0-9]{64}$/i.test(hash)) {
    throw new Error('Hash SHA-256 do PDF original inválido.');
  }
  if (typeof contrato.pdf_url === 'string' && contrato.pdf_url.trim()) {
    throw new Error('Este contrato já possui um PDF original anexado. Edite os complementos antes de gerar uma nova versão do documento.');
  }
  const historico = Array.isArray(contrato.historico_assinatura) ? contrato.historico_assinatura : [];
  return {
    pdf_url: fileUri.trim(),
    hash_pdf_original: hash.toLowerCase(),
    historico_assinatura: [...historico, {
      acao: 'pdf_original_anexado',
      usuario: ator,
      data_hora: instante,
      detalhe: 'PDF original gerado a partir do snapshot do contrato e armazenado em área privada. URI: ' + fileUri.trim() + '; SHA-256: ' + hash.toLowerCase(),
    }],
  };
}
