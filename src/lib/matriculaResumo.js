// Resumo, etapas e rótulos por matrícula — a Matricula é a fonte de verdade
// de cada contratação/jornada. Nada aqui lê os campos antigos do Aluno.

export const ETAPAS = [
  { key: "cadastro", label: "Cadastro" },
  { key: "em_aulas", label: "Em aulas" },
  { key: "fim_pacote", label: "Fim de pacote" },
  { key: "exame", label: "Exame prático" },
  { key: "concluido", label: "Concluído" },
];

export const etapaTone = {
  cadastro: "neutral",
  em_aulas: "petrol",
  fim_pacote: "warning",
  exame: "warning",
  concluido: "success",
};

export const MODALIDADE_LABEL = {
  CARRO_E_MOTO: "Carro e moto",
  CARRO: "Somente carro",
  MOTO: "Somente moto",
};

const ordemEtapa = (key) => ETAPAS.findIndex((e) => e.key === key);

/**
 * Etapa de uma matrícula a partir do próprio registro e das aulas concluídas
 * vinculadas a ela. Cancelada/pausada não define etapa do aluno.
 */
export function etapaDaMatricula(matricula, aulasFeitas = 0) {
  if (!matricula) return null;
  if (matricula.status === "CONCLUIDA") return "concluido";
  if (matricula.status === "CANCELADA" || matricula.status === "PAUSADA") return null;
  const feitas = Number(aulasFeitas) || 0;
  const total = Number(matricula.quantidadeAulas) || 0;
  const encaminhadoExame =
    Boolean(matricula.encaminhadoExame) ||
    matricula.agendamentoExame === "sim" ||
    matricula.resultadoExame === "reprovou";
  if (encaminhadoExame) return "exame";
  if (total > 0 && feitas >= total) return "fim_pacote";
  if (feitas > 0) return "em_aulas";
  return "cadastro";
}

/** Etapa mais avançada entre as matrículas do aluno (ou "cadastro" se nenhuma). */
export function etapaDoAluno(matriculas = [], aulasConcluidas = {}) {
  let melhor = "cadastro";
  for (const matricula of matriculas) {
    const etapa = etapaDaMatricula(matricula, aulasConcluidas[matricula.id] || 0);
    if (etapa && ordemEtapa(etapa) > ordemEtapa(melhor)) melhor = etapa;
  }
  return melhor;
}

/** Contagem de aulas concluídas por matrícula a partir da lista de aulas. */
export function aulasConcluidasPorMatricula(aulas = []) {
  const mapa = {};
  for (const aula of aulas) {
    if (aula.status !== "concluida" || !aula.matriculaId) continue;
    mapa[aula.matriculaId] = (mapa[aula.matriculaId] || 0) + 1;
  }
  return mapa;
}

/**
 * Progresso e finanças do aluno somando suas matrículas não canceladas.
 * `recebimentos` já deve vir deduplicada.
 */
export function resumoAluno(matriculas = [], aulas = [], recebimentos = []) {
  const validas = matriculas.filter((m) => m.status !== "CANCELADA");
  const concluidas = aulasConcluidasPorMatricula(aulas);
  const aulasFeitas = validas.reduce((s, m) => s + (concluidas[m.id] || 0), 0);
  const aulasTotal = validas.reduce((s, m) => s + (Number(m.quantidadeAulas) || 0), 0);
  const contratado = validas.reduce((s, m) => s + (Number(m.valorContratado) || 0), 0);
  const pago = recebimentos.filter((r) => r.status === "pago").reduce((s, r) => s + (Number(r.valor) || 0), 0);
  const saldo = Math.max(0, contratado - pago);
  const statusPagamento = contratado > 0 && saldo <= 0 ? "pago" : pago > 0 ? "parcial" : "pendente";
  return { aulasFeitas, aulasTotal, contratado, pago, saldo, statusPagamento };
}

/** Pago e saldo de uma única matrícula. `recebimentos` já deve vir deduplicada. */
export function saldoDaMatricula(matricula, recebimentos = []) {
  const contratado = Number(matricula?.valorContratado) || 0;
  const pago = recebimentos.filter((r) => r.status === "pago").reduce((s, r) => s + (Number(r.valor) || 0), 0);
  return { contratado, pago, saldo: Math.max(0, contratado - pago) };
}