import { ClipboardCheck, GraduationCap, ShieldCheck, TrendingUp } from "lucide-react";

export const PROGRAM_CATEGORIES = [
  {
    id: "primeira",
    title: "1ª Habilitação",
    short: "Nunca dirigi ou estou começando do zero",
    description: "Para quem está tirando a primeira CNH ou se preparando para o exame prático.",
  },
  {
    id: "habilitado",
    title: "Já Habilitado",
    short: "Já tenho CNH e quero evoluir ou superar o medo",
    description: "Para quem já é habilitado e busca confiança, técnica ou aperfeiçoamento.",
  },
];

export const PROGRAMS = [
  {
    id: "programa-primeira",
    category: "primeira",
    highlight: true,
    icon: GraduationCap,
    title: "Quero tirar minha primeira habilitação",
    short: "Do zero à CNH com acompanhamento em cada etapa do processo.",
    description:
      "Para quem nunca dirigiu e quer conquistar a primeira CNH. Acompanho você em cada etapa, do início no processo até a prova, no seu ritmo e com segurança.",
    paraQuem:
      "Para quem nunca dirigiu e quer tirar a primeira CNH com tranquilidade.",
    paraQuemItems: [
      "Nunca dirigiu antes",
      "Quer conquistar a primeira CNH",
      "Busca tranquilidade no processo",
    ],
    comoFunciona: [
      "Conversamos para entender em qual etapa do processo você está.",
      "Aulas progressivas, do básico ao avançado, sem pressa.",
      "Preparação completa para o exame prático.",
    ],
    incluso: [
      "Aulas práticas progressivas.",
      "Orientação sobre o processo do Detran.",
      "Acompanhamento até a prova.",
    ],
    valores: [
      { item: "Aulas para iniciantes", detalhe: "A combinar" },
      { item: "Evolução gradual", detalhe: "A combinar" },
      { item: "Preparação para o exame", detalhe: "A combinar" },
    ],
    faqs: [
      { q: "Quanto tempo leva até a prova?", a: "Depende do seu ritmo e dos prazos do Detran. Vamos avançando juntos, sem atropelos." },
      { q: "Preciso já ter começado no Detran?", a: "Não necessariamente. Posso te ajudar a entender em qual etapa você está e por onde começar." },
      { q: "Como funcionam as aulas para iniciantes?", a: "Começamos pelo básico, com calma. Você ganha confiança aos poucos, no seu tempo." },
      { q: "Você ajuda com a parte teórica?", a: "O foco é a prática, mas oriento sobre o processo e o que esperar da teórica." },
    ],
  },
  {
    id: "programa-medo",
    category: "habilitado",
    icon: ShieldCheck,
    title: "Tenho medo de dirigir",
    short: "Um caminho gentil para retomar o volante sem pressa.",
    description:
      "Para quem já tem habilitação, mas evita dirigir por insegurança ou medo. Trabalhamos o que bloqueia e retomamos o volante de forma gradual, no seu tempo e em vias tranquilas.",
    paraQuem:
      "Para quem já tem CNH e quer retomar a confiança ao volante, sem pressa.",
    paraQuemItems: [
      "Já tem habilitação (CNH)",
      "Evita dirigir por insegurança",
      "Quer retomar a confiança ao volante",
    ],
    comoFunciona: [
      "Conversamos para entender o que gera o medo.",
      "Retomada gradual em vias tranquilas.",
      "Avanço no seu ritmo, sem pressão.",
    ],
    incluso: [
      "Aulas de reabilitação com calma.",
      "Prática em vias seguras.",
      "Acompanhamento paciente em cada aula.",
    ],
    valores: [
      { item: "Avaliação do ponto de bloqueio", detalhe: "A combinar" },
      { item: "Aulas de reabilitação", detalhe: "A combinar" },
      { item: "Prática gradual", detalhe: "A combinar" },
    ],
    faqs: [
      { q: "Eu consigo superar o medo de dirigir?", a: "Sim. Com acompanhamento gradual e paciente, a confiança vai voltando aos poucos." },
      { q: "Preciso já ter CNH?", a: "Esse programa é para quem já é habilitada. Se não for o seu caso, combine as aulas de primeira habilitação." },
      { q: "As aulas são em vias movimentadas?", a: "Não. Começamos em vias tranquilas e avançamos conforme você se sente à vontade." },
      { q: "Quanto tempo leva para perder o medo?", a: "Depende do seu ritmo e da sua história. Não existe prazo fixo — o importante é ir com calma." },
    ],
  },
  {
    id: "programa-aperfeicoar",
    category: "habilitado",
    icon: TrendingUp,
    title: "Quero aperfeiçoar minha direção",
    short: "Para quem já dirige e busca mais técnica e tranquilidade.",
    description:
      "Para quem já dirige e quer evoluir. Trabalhamos os pontos específicos que você quer melhorar — manobras, rodovia, direção em condições diferentes — com prática orientada e foco em técnica e segurança.",
    paraQuem:
      "Para motoristas que já dirigem e querem evoluir na técnica e na confiança.",
    paraQuemItems: [
      "Já dirige e quer evoluir",
      "Busca melhorar técnica específica",
      "Quer mais confiança em diferentes vias",
    ],
    comoFunciona: [
      "Avaliação da sua direção atual.",
      "Foco nos pontos que você quer melhorar.",
      "Prática orientada para ganho de técnica.",
    ],
    incluso: [
      "Aulas de aperfeiçoamento.",
      "Foco em manobras e técnicas específicas.",
      "Prática em diferentes tipos de via.",
    ],
    valores: [
      { item: "Avaliação de direção", detalhe: "A combinar" },
      { item: "Aulas de aperfeiçoamento", detalhe: "A combinar" },
      { item: "Foco em manobras", detalhe: "A combinar" },
    ],
    faqs: [
      { q: "Preciso já ter experiência?", a: "Sim, este programa é para quem já dirige e quer evoluir." },
      { q: "Posso focar em manobras específicas?", a: "Pode. Montamos as aulas em torno do que você quer melhorar." },
      { q: "Vocês atendem em rodovias?", a: "Podemos praticar em diferentes vias, conforme o seu objetivo." },
      { q: "Quantas aulas você recomenda?", a: "Definimos juntos, conforme o que você quer alcançar." },
    ],
  },
  {
    id: "programa-exame",
    category: "primeira",
    badge: "Mais procurado",
    icon: ClipboardCheck,
    title: "Vou fazer o exame prático",
    short: "Preparação focada para o dia da prova, com calma e segurança.",
    description:
      "Para quem já cumpriu as etapas do processo e precisa se preparar para o exame prático. Trabalhamos os pontos que mais caem na prova, no trajeto e no ritmo que você precisa chegar confiante.",
    paraQuem:
      "Para quem está prestes a fazer o exame prático e quer chegar tranquilo ao dia da prova.",
    paraQuemItems: [
      "Está prestes a fazer o exame",
      "Quer chegar tranquilo à prova",
      "Precisa de preparação focada",
    ],
    comoFunciona: [
      "Uma avaliação do seu nível atual de direção.",
      "Aulas focadas nos pontos avaliados no exame.",
      "Simulação do percurso da prova para você chegar preparado.",
    ],
    incluso: [
      "Aulas práticas no trajeto do exame.",
      "Orientação sobre o dia e a prova.",
      "Veículo preparado para as aulas.",
    ],
    valores: [
      { item: "Avaliação inicial", detalhe: "A combinar" },
      { item: "Aulas práticas", detalhe: "A combinar" },
      { item: "Simulação de exame", detalhe: "A combinar" },
    ],
    faqs: [
      { q: "Quantas aulas preciso antes do exame?", a: "Depende do seu nível atual. Conversamos, avalio e definimos juntos a quantidade que faz sentido para você." },
      { q: "Há acompanhamento no dia da prova?", a: "Combinamos os detalhes do dia. Fale comigo no WhatsApp para entender como funciona no seu caso." },
      { q: "Posso marcar aulas de última hora?", a: "Tento acomodar a sua necessidade, mas depende da agenda. Quanto antes você combinar, melhor." },
      { q: "Preciso levar algum documento?", a: "Sim, os documentos exigidos pelo Detran. A gente combina tudo antes do dia." },
    ],
  },
];