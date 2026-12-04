/**
 * jornadaLogic.js — Lógica de dependências, progresso e status das etapas.
 */

/**
 * Calcula o percentual de progresso da jornada.
 * etapas concluídas / etapas aplicáveis (exclui NAO_APLICAVEL)
 */
export function calcularProgresso(progressos, etapas = [], dependencias = [], processo = {}) {
  const etapasPorCodigo = new Map(etapas.map((etapa) => [etapa.codigo, etapa]));
  const progressosMap = Object.fromEntries(progressos.map((p) => [p.etapa_codigo, p]));
  const aplicaveis = progressos.filter((p) => {
    if (p.status === "NAO_APLICAVEL") return false;
    const etapa = etapasPorCodigo.get(p.etapa_codigo);
    if (etapa?.obrigatoria === false) return false;
    if (!etapa || dependencias.length === 0) return true;
    return resolverStatusEtapa(etapa, p, dependencias, progressosMap, processo) !== "NAO_APLICAVEL";
  });
  if (aplicaveis.length === 0) return 0;
  const concluidas = aplicaveis.filter((p) => p.status === "CONCLUIDA");
  return Math.round((concluidas.length / aplicaveis.length) * 100);
}

/**
 * Verifica se uma dependência CONDICIONAL se aplica ao processo atual.
 */
function condicaoAplicavel(dep, processo) {
  if (dep.tipo !== "CONDICIONAL") return true;
  if (!dep.condicao_campo || !dep.condicao_valor) return true;

  // Regra temporal usada para o exame toxicológico na primeira habilitação.
  // Sem data informada, mantemos a exigência como aplicável por segurança.
  if (dep.condicao_campo === "data_inicio_processo") {
    const dataInicio = processo?.data_inicio_processo;
    if (!dataInicio) return true;
    return String(dataInicio).slice(0, 10) >= dep.condicao_valor;
  }

  const valorProcesso = processo?.[dep.condicao_campo];
  // Modalidade teórica desconhecida mantém a validação exigida até confirmação.
  if (dep.condicao_campo === "forma_curso_teorico") {
    // Só dispensamos a validação quando AUTOESCOLA foi confirmada explicitamente.
    // Valores ausentes, antigos ou desconhecidos continuam exigindo confirmação.
    return valorProcesso !== "AUTOESCOLA";
  }
  return valorProcesso === dep.condicao_valor;
}

/**
 * Identifica se uma etapa depende de uma condição que não se aplica ao processo.
 * Isso também precisa ser considerado ao verificar dependências de outras etapas,
 * mesmo quando o status gravado em ProgressoEtapa ainda está como NAO_INICIADA.
 */
function etapaNaoAplicavelPorCondicao(etapaCodigo, dependencias, processo) {
  return dependencias.some(
    (dep) => dep.etapa_codigo === etapaCodigo &&
      dep.ativo !== false &&
      dep.tipo === "CONDICIONAL" &&
      !condicaoAplicavel(dep, processo)
  );
}

/**
 * Resolve o status efetivo de uma etapa considerando dependências.
 * Retorna: CONCLUIDA | NAO_APLICAVEL | EM_ANDAMENTO | AGUARDANDO | ATENCAO | DISPONIVEL | BLOQUEADA
 */
export function resolverStatusEtapa(etapa, progresso, dependencias, progressosMap, processo) {
  // Status definitivos do usuário
  if (progresso?.status === "CONCLUIDA") return "CONCLUIDA";
  if (progresso?.status === "NAO_APLICAVEL") return "NAO_APLICAVEL";
  if (progresso?.status === "AGUARDANDO") return "AGUARDANDO";
  if (progresso?.status === "ATENCAO") return "ATENCAO";

  // Modalidade prática desconhecida não equivale a autoescola nem a instrutor autônomo.
  // Nesse caso, a etapa 17 permanece visível, mas continua dependendo da conclusão da etapa 16.
  const modalidadePraticaIndefinida =
    etapa.codigo === "17" &&
    !["INSTRUTOR_AUTONOMO", "AUTOESCOLA"].includes(processo?.forma_curso_pratico);

  // Etapa condicional: se a condição não foi atendida → NAO_APLICAVEL.
  // Para a etapa 17, modalidade desconhecida significa "a confirmar", não "não aplicável".
  const etapaDeps = dependencias.filter(
    (d) => d.etapa_codigo === etapa.codigo && d.ativo !== false
  );

  // Uma etapa inteira só deixa de se aplicar quando todos os seus vínculos
  // são condicionais. Uma condição não atendida em um vínculo isolado (ex.:
  // etapa 09 não aplicável) não pode dispensar a etapa 10 ou 12 por completo.
  const somenteDependenciasCondicionais =
    etapaDeps.length > 0 && etapaDeps.every((dep) => dep.tipo === "CONDICIONAL");
  const temCondicionalNaoAplicavel =
    somenteDependenciasCondicionais &&
    !modalidadePraticaIndefinida &&
    etapaDeps.some((dep) => !condicaoAplicavel(dep, processo));
  if (temCondicionalNaoAplicavel) return "NAO_APLICAVEL";

  // Filtra dependências aplicáveis. Enquanto a modalidade da etapa 17 é desconhecida,
  // mantemos a dependência da conclusão do curso prático (etapa 16).
  const depsAplicaveis = etapaDeps.filter((dep) =>
    modalidadePraticaIndefinida ? true : condicaoAplicavel(dep, processo)
  );

  // Verifica dependências obrigatórias
  const bloqueada = depsAplicaveis.some((dep) => {
    if (dep.tipo === "RECOMENDADA") return false;
    const depProgresso = progressosMap[dep.etapa_dependencia_codigo];
    if (depProgresso?.status === "CONCLUIDA" || depProgresso?.status === "NAO_APLICAVEL") return false;
    if (etapaNaoAplicavelPorCondicao(dep.etapa_dependencia_codigo, dependencias, processo)) return false;
    return true;
  });

  if (bloqueada) return "BLOQUEADA";
  if (progresso?.status === "EM_ANDAMENTO") return "EM_ANDAMENTO";
  return "DISPONIVEL";
}

/**
 * Encontra o próximo passo: primeira etapa aplicável, não concluída e liberada.
 */
export function encontrarProximoPasso(etapas, progressosMap, dependencias, processo) {
  const ordenadas = [...etapas].sort((a, b) => (a.ordem || 0) - (b.ordem || 0));

  for (const etapa of ordenadas) {
    if (etapa.obrigatoria === false) continue;
    const progresso = progressosMap[etapa.codigo];
    const status = resolverStatusEtapa(etapa, progresso, dependencias, progressosMap, processo);

    if (status === "DISPONIVEL" || status === "EM_ANDAMENTO") {
      return { etapa, status, progresso };
    }
  }
  return null;
}

/**
 * Encontra a próxima etapa obrigatória após a atual, ignorando etapas
 * concluídas, opcionais e condicionais que não se aplicam ao processo.
 */
export function encontrarProximaEtapa(etapas, etapaAtualCodigo, progressosMap, dependencias, processo) {
  const ordenadas = [...etapas].sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
  const indiceAtual = ordenadas.findIndex((etapa) => etapa.codigo === etapaAtualCodigo);
  if (indiceAtual < 0) return null;

  return ordenadas.slice(indiceAtual + 1).find((etapa) => {
    if (etapa.obrigatoria === false) return false;
    const status = resolverStatusEtapa(etapa, progressosMap[etapa.codigo], dependencias, progressosMap, processo);
    return status !== "NAO_APLICAVEL" && status !== "CONCLUIDA";
  }) || null;
}

/**
 * Agrupa etapas por status para exibição na lista.
 */
export function agruparEtapas(etapas, progressosMap, dependencias, processo) {
  const ordenadas = [...etapas].sort((a, b) => (a.ordem || 0) - (b.ordem || 0));

  const concluidas = [];
  const atual = [];
  const proximas = [];
  const naoAplicaveis = [];
  const opcionais = [];

  for (const etapa of ordenadas) {
    const progresso = progressosMap[etapa.codigo];
    const status = resolverStatusEtapa(etapa, progresso, dependencias, progressosMap, processo);

    const item = { etapa, status, progresso };

    if (etapa.obrigatoria === false && status !== "CONCLUIDA" && status !== "NAO_APLICAVEL") {
      opcionais.push(item);
    } else if (status === "CONCLUIDA") {
      concluidas.push(item);
    } else if (status === "NAO_APLICAVEL") {
      naoAplicaveis.push(item);
    } else if (status === "DISPONIVEL" || status === "EM_ANDAMENTO") {
      atual.push(item);
    } else {
      proximas.push(item);
    }
  }

  return { concluidas, atual, proximas, naoAplicaveis, opcionais };
}

/**
 * Metadados visuais por status.
 */
export const STATUS_META = {
  CONCLUIDA: { label: "Concluída", icon: "CheckCircle2", color: "success" },
  DISPONIVEL: { label: "Disponível", icon: "ArrowRightCircle", color: "primary" },
  BLOQUEADA: { label: "Bloqueada", icon: "Lock", color: "muted" },
  EM_ANDAMENTO: { label: "Em andamento", icon: "Clock", color: "warning" },
  AGUARDANDO: { label: "Aguardando", icon: "Hourglass", color: "warning" },
  ATENCAO: { label: "Atenção", icon: "AlertTriangle", color: "warning" },
  NAO_APLICAVEL: { label: "Não se aplica", icon: "Minus", color: "muted" },
  NAO_INICIADA: { label: "Não iniciada", icon: "Circle", color: "muted" },
};

/**
 * Metadados visuais por tipo de etapa.
 */
export const TIPO_META = {
  INFORMATIVA: { label: "Informativa", icon: "Info" },
  DOCUMENTO: { label: "Documento", icon: "FileText" },
  APLICATIVO: { label: "Aplicativo", icon: "Smartphone" },
  SERVICO_OFICIAL: { label: "Serviço Oficial", icon: "Building2" },
  EXAME: { label: "Exame", icon: "Stethoscope" },
  CURSO: { label: "Curso", icon: "GraduationCap" },
  PROVA: { label: "Prova", icon: "ClipboardCheck" },
  AULA: { label: "Aula", icon: "Car" },
  PAGAMENTO: { label: "Pagamento", icon: "CreditCard" },
  AGENDAMENTO: { label: "Agendamento", icon: "Calendar" },
  CONCLUSAO: { label: "Conclusão", icon: "Award" },
};