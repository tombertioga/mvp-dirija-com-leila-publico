/**
 * ============================================================
 * LEILA FRALEONI — Configuração do Bot do WhatsApp
 * Arquitetura congelada: menu baseado em regras (sem IA)
 *
 * Lógica: Bot → entende → orienta → filtra → Leila assume
 * ============================================================
 */

/** URL base do site (usada nos links de "Ver informações completas") */
export const SITE_URL = "https://leilafraleoni.com";

/** Opções do menu inicial (lista interativa do WhatsApp) */
export const MENU_OPTIONS = [
  { id: "primeira_habilitacao", label: "🚗 Primeira habilitação" },
  { id: "exame_pratico", label: "📝 Exame prático" },
  { id: "medo_dirigir", label: "😰 Medo de dirigir" },
  { id: "aperfeicoamento", label: "🚘 Aperfeiçoamento" },
  { id: "como_funciona_cnh", label: "📚 Como funciona a CNH" },
  { id: "valores", label: "💰 Valores" },
  { id: "horarios", label: "📅 Horários" },
  { id: "onde_sao_aulas", label: "📍 Onde são as aulas" },
  { id: "falar_leila", label: "👩‍🏫 Falar com a Leila" },
];

/** Roteamento de "Ver informações completas" — cada opção leva à página mais relevante */
export const INFO_LINKS = {
  primeira_habilitacao: "/guia-primeira-habilitacao",
  exame_pratico: "/programas",
  medo_dirigir: "/programas",
  aperfeicoamento: "/programas",
  como_funciona_cnh: "/guia-primeira-habilitacao",
  valores: "/programas",
  horarios: "/programas",
  onde_sao_aulas: "/programas",
};

/**
 * Textos de resposta de cada opção.
 * Cada item pode ter:
 *   - text: mensagem principal
 *   - followUp: pergunta de qualificação (opcional)
 *   - showInfoLink: exibe botão "Ver informações completas" (opcional)
 *   - escalateToLeila: encaminha direto para a Leila (opcional)
 */
export const RESPONSES = {
  primeira_habilitacao: {
    text:
      "Que alegria saber que você quer dar o primeiro passo rumo à sua habilitação! 🚗\n\n" +
      "Na primeira habilitação, posso ajudar você a entender cada etapa do processo e, " +
      "quando chegar às aulas práticas, acompanhar seu desenvolvimento no seu ritmo e com calma.",
    showInfoLink: true,
  },

  exame_pratico: {
    text:
      "Vai fazer o exame prático? Então você já está quase lá! 📝\n\n" +
      "Trabalho com aulas de revisão focadas no que o examinador mais observa — " +
      "incluindo baliza e os pontos que costumam gerar mais ansiedade.",
    followUp: "Quando é seu exame?",
  },

  medo_dirigir: {
    text:
      "Entendo perfeitamente — e saiba que o medo é muito mais comum do que parece. 😰\n\n" +
      "Trabalho com um acompanhamento paciente e sem cobrança, no seu tempo. " +
      "A gente começa com situações mais tranquilas e vai avançando aos poucos, " +
      "conforme você ganha confiança.",
    showInfoLink: true,
  },

  aperfeicoamento: {
    text:
      "Que bom que você quer evoluir na direção! 🚘\n\n" +
      "As aulas de aperfeiçoamento são ideais para quem já tem habilitação, " +
      "mas quer ganhar mais confiança — seja no trânsito da cidade, em estradas ou em manobras.",
    followUp: "Quer me contar o que você gostaria de melhorar?",
    showInfoLink: true,
  },

  como_funciona_cnh: {
    text:
      "Claro! 😊 O processo de primeira habilitação possui várias etapas, " +
      "desde o início pelo aplicativo CNH do Brasil até as aulas práticas e o exame.\n\n" +
      "Preparei um guia completo, explicado de forma simples, para você consultar cada etapa.",
    infoLinkOverride: "/guia-primeira-habilitacao",
    infoLinkLabel: "👉 Acessar o Guia da Primeira Habilitação",
    followUp:
      "Se preferir, também posso te encaminhar diretamente para a Leila para tirar uma dúvida específica. 👩‍🏫",
  },

  valores: {
    text:
      "Os valores variam conforme o programa e o número de aulas que você precisa — " +
      "por isso converso caso a caso, pra montar o que faz sentido pra você, sem pacote engessado. 💰",
    followUp: "Você está procurando aulas para qual situação?",
    followUpOptions: [
      "🚗 Primeira habilitação",
      "📝 Exame prático",
      "😰 Medo de dirigir",
      "🚘 Aperfeiçoamento",
    ],
  },

  horarios: {
    text:
      "Atendo de segunda a sábado, com horários combinados conforme a sua disponibilidade e a minha agenda. 📅",
    followUp: "Qual período costuma ser melhor para você: manhã, tarde ou noite?",
    // Após responder o período, o bot pergunta os dias e então encaminha para a Leila
    secondFollowUp: "Perfeito! 😊 E quais dias da semana costumam funcionar melhor para você?",
    escalateAfterFollowUp: true,
  },

  onde_sao_aulas: {
    text:
      "As aulas práticas acontecem em Bertioga e região — em locais seguros e tranquilos, " +
      "ideais para aprender. 📍\n\n" +
      "O ponto de encontro é combinado de acordo com a aula e o que for mais conveniente para você.",
    showInfoLink: true,
  },

  falar_leila: {
    text:
      "Perfeito! Já te encaminho para a Leila. 👩‍🏫\n" +
      "Ela vai te responder assim que possível. Obrigada pelo contato! 💙",
    escalateToLeila: true,
  },
};

/**
 * Gatilhos que indicam exame próximo — quando detectados no contexto
 * da opção "exame_pratico", o bot encaminha direto para a Leila.
 */
export const EXAM_URGENCY_TRIGGERS = [
  "hoje",
  "amanha",
  "amanhã",
  "2 dias",
  "3 dias",
  "dois dias",
  "tres dias",
  "três dias",
  "essa semana",
  "próxima semana",
  "proxima semana",
  "próxima",
  "estou com a prova marcada",
  "ja agendei",
  "já agendei",
  "minha prova é",
  "minha prova e",
  "marquei",
  "marcado",
];

/** Resposta quando o exame é detectado como próximo */
export const EXAM_URGENCY_RESPONSE = {
  text:
    "Entendi! Como seu exame está próximo, o melhor é conversar diretamente com a Leila " +
    "para ela entender seu momento e verificar a possibilidade de uma aula de revisão. 👩‍🏫",
  escalateToLeila: true,
};

/** Mensagem de saudação inicial */
export const WELCOME_MESSAGE =
  "👋 Olá! Seja muito bem-vindo(a) à Leila Fraleoni — instrutora de trânsito em Bertioga e região.\n\n" +
  "Escolha uma das opções abaixo e eu te ajudo:";

/** Rótulos dos botões de caminho duplo */
export const PATH_BUTTONS = {
  talkToLeila: "💬 Falar com a Leila",
  viewInfo: "📚 Ver informações completas",
};

/**
 * Constrói a URL completa para "Ver informações completas".
 * @param {string} optionId — ID da opção do menu
 * @returns {string} URL completa
 */
export function buildInfoLink(optionId) {
  const path = INFO_LINKS[optionId] || "/";
  return `${SITE_URL}${path}`;
}