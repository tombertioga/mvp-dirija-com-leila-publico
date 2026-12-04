/**
 * Links e mensagens de agendamento de aula enviados ao aluno pelo WhatsApp.
 * O link usa um token próprio da matrícula (não expõe o id do registro).
 */

/** URL pública da tela onde o aluno escolhe dia e horário. */
export function urlAgendamento(token) {
  return `${window.location.origin}/agendar-aula/${token}`;
}

/** Link do WhatsApp com a mensagem pronta (null quando não há telefone). */
export function linkWhatsApp(telefone, mensagem) {
  const digitos = String(telefone || "").replace(/\D/g, "");
  if (!digitos) return null;
  const fone = digitos.startsWith("55") ? digitos : `55${digitos}`;
  return `https://wa.me/${fone}?text=${encodeURIComponent(mensagem)}`;
}

/** Categoria do veículo da aula/exame: A (moto) ou B (carro). Vazio quando é carro e moto. */
export function categoriaDaModalidade(matricula) {
  const modalidade = String(matricula?.modalidade || "").toUpperCase();
  if (modalidade === "MOTO") return "A";
  if (modalidade === "CARRO") return "B";
  return "";
}

/** Rótulo curto da categoria: "A (moto)" / "B (carro)". */
export function categoriaLabel(categoria) {
  if (categoria === "A") return "A (moto)";
  if (categoria === "B") return "B (carro)";
  return "";
}

/** Data por extenso curta: 2026-11-12 → "quinta-feira, 12/11". */
export function dataLegivel(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ""))) return "";
  return new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
  });
}

/** Convite para o aluno escolher os horários. */
export function mensagemConviteAgendamento({ alunoNome, url, restantes, pacoteNome }) {
  const primeiroNome = String(alunoNome || "").trim().split(/\s+/)[0] || "";
  const saldo =
    typeof restantes === "number" && restantes >= 0
      ? `\nVocê tem ${restantes} ${restantes === 1 ? "aula disponível" : "aulas disponíveis"}${pacoteNome ? ` no ${pacoteNome}` : ""}.`
      : "";
  return (
    `Olá${primeiroNome ? `, ${primeiroNome}` : ""}! Aqui é a Leila.` +
    `${saldo}\n\nEscolha o dia e o horário da sua aula neste link:\n${url}\n\n` +
    `Cada aula dura 1 hora, contada a partir do horário marcado.\n\n` +
    `Assim que você confirmar, o horário fica reservado na agenda. Qualquer dúvida me chame por aqui.`
  );
}

/**
 * Consolida o pacote do aluno: total contratado, aulas já realizadas e quantas
 * ainda faltam agendar, descontando as que vão nesta mensagem.
 */
export function resumoPacote({ matricula, aulas = [], agendadas = 0 }) {
  const total = Number(matricula?.quantidadeAulas) || 0;
  const realizadas = aulas.filter((aula) => aula.status === "concluida" && aula.type !== "Exame Prático").length;
  return { total, realizadas, restantes: Math.max(0, total - realizadas - agendadas) };
}

/** Aviso com todas as aulas agendadas do aluno em uma única mensagem. */
export function mensagemAulasAgendadas({ alunoNome, aulas = [], local, pacoteNome, resumo }) {
  const primeiroNome = String(alunoNome || "").trim().split(/\s+/)[0] || "";
  const linhas = aulas.map((aula) => {
    const exame = aula.type === "Exame Prático"
      ? ` — Exame prático${aula.categoria ? ` (cat. ${aula.categoria})` : ""}`
      : "";
    return `• ${dataLegivel(aula.date) || aula.date || "a combinar"} às ${aula.time || "a combinar"}${exame}`;
  });
  const localAula = local || aulas.find((aula) => String(aula.location || "").trim())?.location || "";
  const total = aulas.filter((aula) => aula.type !== "Exame Prático").length;
  const pacote = resumo && resumo.total > 0 ? resumo : null;
  const saldo = pacote
    ? `Aulas agendadas: ${total} de ${pacote.total}${pacoteNome ? ` (${pacoteNome})` : ""}.\n` +
      `Aulas já realizadas: ${pacote.realizadas}.\n` +
      (pacote.restantes === 0
        ? "Todas as aulas do pacote já estão agendadas."
        : `Ainda faltam ${pacote.restantes} ${pacote.restantes === 1 ? "aula" : "aulas"} para agendar.`)
    : `${total === 1 ? "1 aula agendada" : `${total} aulas agendadas`}${pacoteNome ? ` no ${pacoteNome}` : ""}.`;
  return (
    `Olá${primeiroNome ? `, ${primeiroNome}` : ""}! Suas aulas estão marcadas:\n\n` +
    `${linhas.join("\n")}\n` +
    (localAula ? `\n• Local: ${localAula}\n` : "") +
    `• Duração: 1 hora por aula\n` +
    `\nCada aula dura 1 hora, contada a partir do horário marcado.\n\n` +
    `${saldo}\n\n` +
    `Se precisar remarcar, avise com pelo menos 24 horas de antecedência. Até lá!`
  );
}

/** Aviso de aula marcada (data, horário, local e duração). */
export function mensagemAulaMarcada({ alunoNome, data, hora, local }) {
  const primeiroNome = String(alunoNome || "").trim().split(/\s+/)[0] || "";
  const dia = dataLegivel(data) || data || "a combinar";
  return (
    `Olá${primeiroNome ? `, ${primeiroNome}` : ""}! Sua aula está marcada:\n\n` +
    `• Data: ${dia}\n` +
    `• Horário: ${hora || "a combinar"}\n` +
    `• Local: ${local || "combinar com a Leila"}\n` +
    `• Duração: 1 hora\n\n` +
    `A aula dura 1 hora, contada a partir do horário marcado.\n\n` +
    `Se precisar remarcar, avise com pelo menos 24 horas de antecedência. Até lá!`
  );
}