/**
 * onboardingConfig.js — Perguntas e opções do fluxo de onboarding.
 */

export const ONBOARDING_STEPS = [
  {
    id: "situacao",
    pergunta: "Você já começou sua primeira habilitação?",
    opcoes: [
      { value: "NAO_SEI", label: "Ainda não" },
      { value: "INICIO", label: "Sim, estou começando" },
      { value: "ANDAMENTO", label: "Sim, já fiz algumas etapas" },
      { value: "PERDIDO", label: "Não sei onde parei" },
    ],
    campo: "situacao",
  },
  {
    id: "categoria",
    pergunta: "Qual habilitação você pretende tirar?",
    opcoes: [], // carregadas da entidade CategoriaCNH (filtradas: A, B, A_B)
    campo: "categoria_id",
    dinamico: true,
  },
  {
    id: "origem",
    pergunta: "Você já começou seu processo pelo aplicativo CNH do Brasil ou pelo Detran-SP?",
    opcoes: [
      { value: "CNH_BRASIL", label: "CNH do Brasil" },
      { value: "DETRAN_SP", label: "Detran-SP" },
      { value: "AUTOESCOLA", label: "Autoescola" },
      { value: "OUTRO", label: "Outro" },
      { value: "NAO_SEI", label: "Não sei" },
    ],
    campo: "origem_processo",
  },
  {
    id: "forma_teorico",
    pergunta: "Onde você fez ou fará o curso teórico?",
    opcoes: [
      { value: "CNH_BRASIL", label: "Pelo aplicativo CNH do Brasil" },
      { value: "AUTOESCOLA", label: "Em uma autoescola" },
      { value: "NAO_DEFINIDO", label: "Ainda não sei" },
    ],
    campo: "forma_curso_teorico",
    opcional: true,
  },
  {
    id: "data_inicio",
    pergunta: "Você sabe quando iniciou seu processo?",
    opcoes: [
      { value: "SIM", label: "Sim" },
      { value: "NAO_SEI", label: "Não sei" },
    ],
    campo: "sabe_data_inicio",
    condicional: true,
  },
  {
    id: "forma_pratico",
    pergunta: "Você já sabe como fará suas aulas práticas?",
    opcoes: [
      { value: "INSTRUTOR_AUTONOMO", label: "Instrutor autônomo" },
      { value: "AUTOESCOLA", label: "Autoescola" },
      { value: "NAO_DEFINIDO", label: "Ainda não sei" },
    ],
    campo: "forma_curso_pratico",
    opcional: true,
  },
];