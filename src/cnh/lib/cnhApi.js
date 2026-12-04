import { base44 } from "@/api/base44Client";
import { calcularProgresso } from "./jornadaLogic";
import { filtrarCategoriasVisiveis, normalizarCodigo } from "./categoriasDisponiveis";

/**
 * Resolve referências legadas de fontes que podem conter tanto o ID real
 * quanto o nome salvo historicamente nos campos *_fonte*_id.
 */
export async function resolverFonteOficial(valor) {
  if (typeof valor !== "string" || !valor.trim()) return null;
  const referencia = valor.trim();

  try {
    const porId = await base44.entities.FonteOficial.get(referencia);
    if (porId?.id) return porId;
  } catch {
    // Dados legados armazenam o nome da fonte no campo que deveria guardar o ID.
  }

  const aliases = {
    "Detran-SP — CNH Paulista": "CNH Paulista - Detran-SP",
    "Detran-SP - CNH Paulista": "CNH Paulista - Detran-SP",
  };
  const nomesParaTentar = [...new Set([referencia, aliases[referencia]].filter(Boolean))];

  for (const nome of nomesParaTentar) {
    try {
      const correspondencias = await base44.entities.FonteOficial.filter({ nome }, "nome", 10);
      if (!Array.isArray(correspondencias) || correspondencias.length === 0) continue;
      return correspondencias.find((fonte) => fonte?.ativo !== false) || correspondencias[0] || null;
    } catch {
      // Tenta o próximo nome conhecido, sem interromper a página pública.
    }
  }
  return null;
}

/**
 * Busca ou cria o UserProfile do usuário atual.
 */
/**
 * Busca categorias disponíveis (apenas A, B, A_B — exclui ACC e ACC_B da interface).
 */
export async function getCategoriasDisponiveis() {
  const all = await base44.entities.CategoriaCNH.filter({ ativo: true }, "ordem");
  return filtrarCategoriasVisiveis(all);
}

export async function getOrCreateUserProfile(user) {
  if (!user?.id) {
    throw new Error("Não foi possível identificar o usuário autenticado.");
  }

  // Sempre restringe a consulta ao proprietário autenticado; nunca usa o primeiro perfil global.
  const profiles = await base44.entities.UserProfile.filter({ created_by_id: user.id });
  if (profiles.length > 0) {
    return profiles[0];
  }
  return base44.entities.UserProfile.create({
    nome: user.full_name || user.email || "Usuário",
    email: user.email || "",
    foto: "",
    telefone: "",
    cidade: "",
    estado: "SP",
    primeiro_acesso: false,
    ultimo_acesso: new Date().toISOString(),
    ativo: true,
  });
}

/**
 * Busca o processo ativo do usuário atual.
 */
export async function getProcessoAtivo() {
  const user = await base44.auth.me();
  if (!user?.id) {
    throw new Error("Não foi possível identificar o usuário autenticado.");
  }

  // A consulta exige o proprietário e o status; não depende apenas das regras RLS.
  const processos = await base44.entities.ProcessoCNH.filter({
    created_by_id: user.id,
    status: "ATIVO",
    ativo: true,
  });
  return processos[0] || null;
}

/** Confirma explicitamente que o processo pertence à sessão atual. */
async function exigirProcessoDoUsuario(processoId) {
  const user = await base44.auth.me();
  if (!user?.id) throw new Error("Sessão não autenticada.");
  if (!processoId) throw new Error("Processo não informado.");

  const processo = await base44.entities.ProcessoCNH.get(processoId);
  if (!processo || processo.created_by_id !== user.id) {
    throw new Error("Você não tem autorização para alterar esta jornada.");
  }
  return processo;
}

/** Confirma que a etapa existe e pertence a um processo do usuário atual. */
async function exigirEtapaDoUsuario(progressoId) {
  if (!progressoId) throw new Error("Etapa não informada.");
  const progresso = await base44.entities.ProgressoEtapa.get(progressoId);
  if (!progresso?.processo_id) {
    throw new Error("Etapa não encontrada ou sem processo associado.");
  }
  await exigirProcessoDoUsuario(progresso.processo_id);
  return progresso;
}

/**
 * Cria a jornada do usuário: ProcessoCNH + ProgressoEtapa para todas as etapas.
 */
export async function criarJornada(respostas) {
  const existing = await getProcessoAtivo();
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const situacoes = {
    NAO_SEI: "Ainda não começou",
    INICIO: "Está começando",
    ANDAMENTO: "Já realizou algumas etapas",
    PERDIDO: "Não sabe em qual etapa parou",
  };

  const processo = existing || await base44.entities.ProcessoCNH.create({
    categoria_id: respostas.categoria_id,
    categoria_codigo: respostas.categoria_codigo,
    estado: "SP",
    status: "ATIVO",
    data_inicio_jornada: today,
    data_inicio_processo: respostas.data_inicio || null,
    origem_processo: respostas.origem_processo || "NAO_SEI",
    forma_curso_teorico: respostas.forma_curso_teorico || "NAO_DEFINIDO",
    forma_curso_pratico: respostas.forma_curso_pratico || "NAO_DEFINIDO",
    observacoes: respostas.situacao ? `Situação informada no cadastro: ${situacoes[respostas.situacao] || respostas.situacao}` : "",
    percentual_progresso: 0,
    data_ultima_atualizacao: new Date().toISOString(),
    ativo: true,
  });

  const allEtapas = await base44.entities.EtapaCNH.filter({ ativo: true });
  const catProcNorm = normalizarCodigo(processo.categoria_codigo || respostas.categoria_codigo);
  // Filtra etapas aplicáveis à categoria escolhida
  const etapas = allEtapas.filter((e) => {
    const cat = normalizarCodigo(e.categoria || "TODAS");
    if (cat === "TODAS") return true;
    if (cat === "A") return catProcNorm === "A" || catProcNorm === "A_B";
    if (cat === "B") return catProcNorm === "B" || catProcNorm === "A_B";
    if (cat === "A_B") return catProcNorm === "A_B";
    if (cat === "ACC" || cat === "ACC_B") return false;
    return false;
  });
  const ordenadas = [...etapas].sort((a, b) => (a.ordem || 0) - (b.ordem || 0));

  // Recupera jornadas parcialmente criadas se uma tentativa anterior falhou.
  const progressosExistentes = await base44.entities.ProgressoEtapa.filter({ processo_id: processo.id });
  const etapasJaCriadas = new Set(progressosExistentes.map((p) => p.etapa_id));
  const etapasPendentes = ordenadas.filter((etapa) => !etapasJaCriadas.has(etapa.id));
  const progressoData = etapasPendentes.map((etapa) => ({
    processo_id: processo.id,
    etapa_id: etapa.id,
    etapa_codigo: etapa.codigo,
    status: ordenadas[0]?.id === etapa.id ? "DISPONIVEL" : "NAO_INICIADA",
    percentual: 0,
  }));

  if (progressoData.length > 0) {
    await base44.entities.ProgressoEtapa.bulkCreate(progressoData);
  }
  return processo;
}

/**
 * Marca uma etapa como concluída.
 */
export async function marcarEtapaConcluida(progressoId) {
  await exigirEtapaDoUsuario(progressoId);
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  await base44.entities.ProgressoEtapa.update(progressoId, {
    status: "CONCLUIDA",
    percentual: 100,
    data_conclusao: today,
  });
}

/**
 * Altera o status de uma etapa.
 */
export async function alterarStatusEtapa(progressoId, novoStatus) {
  await exigirEtapaDoUsuario(progressoId);
  const updateData = { status: novoStatus };
  if (novoStatus === "CONCLUIDA") {
    const now = new Date();
    updateData.percentual = 100;
    updateData.data_conclusao = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  } else if (novoStatus === "NAO_INICIADA" || novoStatus === "DISPONIVEL") {
    updateData.percentual = 0;
    updateData.data_conclusao = null;
  }
  await base44.entities.ProgressoEtapa.update(progressoId, updateData);
}

/**
 * Recalcula e atualiza o percentual de progresso do processo.
 */
export async function atualizarFormaCursoTeorico(processoId, forma) {
  if (!["CNH_BRASIL", "AUTOESCOLA", "NAO_DEFINIDO"].includes(forma)) {
    throw new Error("Modalidade de curso teórico inválida.");
  }
  await exigirProcessoDoUsuario(processoId);
  await base44.entities.ProcessoCNH.update(processoId, {
    forma_curso_teorico: forma,
    data_ultima_atualizacao: new Date().toISOString(),
  });
}

export async function atualizarDataInicioProcesso(processoId, data) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(data) ||
    Number.isNaN(Date.parse(data)) ||
    new Date(`${data}T00:00:00Z`).toISOString().slice(0, 10) !== data
  ) {
    throw new Error("Informe uma data válida para o início do processo.");
  }
  await exigirProcessoDoUsuario(processoId);
  await base44.entities.ProcessoCNH.update(processoId, {
    data_inicio_processo: data,
    data_ultima_atualizacao: new Date().toISOString(),
  });
}

export async function atualizarProgressoProcesso(processoId) {
  await exigirProcessoDoUsuario(processoId);
  const [progressos, etapas, dependencias, processo] = await Promise.all([
    base44.entities.ProgressoEtapa.filter({ processo_id: processoId }),
    base44.entities.EtapaCNH.filter({ ativo: true }),
    base44.entities.EtapaDependencia.filter({ ativo: true }),
    base44.entities.ProcessoCNH.get(processoId),
  ]);
  const percentual = calcularProgresso(progressos, etapas, dependencias, processo);
  await base44.entities.ProcessoCNH.update(processoId, {
    percentual_progresso: percentual,
    data_ultima_atualizacao: new Date().toISOString(),
  });
  return percentual;
}

/**
 * Carrega todos os dados da jornada do usuário atual.
 */
export async function loadJornadaData() {
  const processo = await getProcessoAtivo();
  if (!processo) return { processo: null };

  const [progressos, etapas, dependencias] = await Promise.all([
    base44.entities.ProgressoEtapa.filter({ processo_id: processo.id }),
    base44.entities.EtapaCNH.filter({ ativo: true }),
    base44.entities.EtapaDependencia.filter({ ativo: true }),
  ]);

  const progressosMap = {};
  progressos.forEach((p) => {
    progressosMap[p.etapa_codigo] = p;
  });

  // Filtra etapas aplicáveis à categoria do processo:
  // - TODAS: aplica a qualquer categoria
  // - A: aplica a processos A e A/B
  // - B: aplica a processos B e A/B
  // - A_B: aplica apenas a processos A/B
  // - ACC / ACC_B: nunca aplicam (fora do escopo da plataforma)
  const catProcNorm = normalizarCodigo(processo.categoria_codigo);
  const etapasAplicaveis = etapas.filter((e) => {
    const cat = normalizarCodigo(e.categoria || "TODAS");
    if (cat === "TODAS") return true;
    if (cat === "A") return catProcNorm === "A" || catProcNorm === "A_B";
    if (cat === "B") return catProcNorm === "B" || catProcNorm === "A_B";
    if (cat === "A_B") return catProcNorm === "A_B";
    if (cat === "ACC" || cat === "ACC_B") return false;
    return false;
  });

  return { processo, progressos, etapas: etapasAplicaveis, dependencias, progressosMap };
}

/**
 * Carrega dados relacionados a uma etapa específica (documentos, custos, problemas, fontes).
 */
export async function loadEtapaDetalheData(etapaCodigo, fonteReferencia) {
  const [documentos, custos, problemas, fontes] = await Promise.all([
    base44.entities.DocumentoCNH.filter({ etapa_id: etapaCodigo, publicado: true }),
    base44.entities.CustoCNH.filter({ etapa_codigo: etapaCodigo, vigente: true }),
    base44.entities.ProblemaCNH.filter({ etapa_id: etapaCodigo, publicado: true }),
    base44.entities.FonteOficial.filter({ ativo: true }),
  ]);
  const fonteEtapa =
    fontes.find((fonte) => fonte.nome === fonteReferencia) ||
    await resolverFonteOficial(fonteReferencia);
  return { documentos, custos, problemas, fontes, fonteEtapa };
}

/** Carrega o acompanhamento independente das formações A e B. */
export async function loadProgressoFormacaoPratica(processoId) {
  return base44.entities.ProgressoFormacaoPratica.filter({ processo_id: processoId });
}

/** Salva as horas de uma categoria prática e sincroniza a etapa geral. */
export async function salvarProgressoFormacaoPratica({ processoId, categoria, horasConcluidas, progressoEtapaId }) {
  await exigirProcessoDoUsuario(processoId);
  const etapa = await exigirEtapaDoUsuario(progressoEtapaId);
  if (etapa.processo_id !== processoId) {
    throw new Error("A etapa informada não pertence a este processo.");
  }
  if (!["A", "B"].includes(categoria)) throw new Error("Categoria prática inválida.");
  const horas = Math.max(0, Math.min(2, Number(horasConcluidas) || 0));
  const existentes = await base44.entities.ProgressoFormacaoPratica.filter({ processo_id: processoId, categoria });
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const payload = { processo_id: processoId, categoria, horas_concluidas: horas, data_conclusao: horas >= 2 ? today : null };

  if (existentes.length > 0) {
    await base44.entities.ProgressoFormacaoPratica.update(existentes[0].id, payload);
  } else {
    await base44.entities.ProgressoFormacaoPratica.create(payload);
  }

  const registros = await base44.entities.ProgressoFormacaoPratica.filter({ processo_id: processoId });
  const completas = ["A", "B"].every((codigo) =>
    registros.some((registro) => registro.categoria === codigo && Number(registro.horas_concluidas) >= 2)
  );
  if (completas) {
    await marcarEtapaConcluida(progressoEtapaId);
  } else {
    const horasTotais = registros.reduce((total, registro) => total + Math.max(0, Math.min(2, Number(registro.horas_concluidas) || 0)), 0);
    await base44.entities.ProgressoEtapa.update(progressoEtapaId, {
      status: "EM_ANDAMENTO",
      percentual: Math.round((horasTotais / 4) * 100),
      data_conclusao: null,
    });
  }
  await atualizarProgressoProcesso(processoId);
  return registros;
}