import {
  Flag,
  Stethoscope,
  Car,
  ClipboardCheck,
  CreditCard,
  Smartphone,
  ClipboardList,
  ListChecks,
  Building2,
  Users,
} from "lucide-react";

/**
 * Navegação rápida — 6 grupos de etapas.
 */
export const SECTIONS = [
  { id: "inicio", label: "Início", icon: Flag },
  { id: "exames", label: "Curso, cadastro e prova", icon: Stethoscope },
  { id: "praticas", label: "Aulas práticas", icon: Car },
  { id: "exame-pratico", label: "Exame prático", icon: ClipboardCheck },
  { id: "emissao", label: "Emissão da CNH", icon: CreditCard },
];

/**
 * Visão geral — 3 grandes fases do processo.
 */
export const PHASES = [
  {
    n: 1,
    title: "Início Digital",
    range: "Etapas 1 a 3",
    desc: "Tudo começa no App CNH do Brasil, com a conta gov.br, o requerimento da primeira habilitação e a escolha da categoria. A abertura do processo no Detran-SP vem na sequência indicada pelo órgão.",
    icon: Smartphone,
  },
  {
    n: 2,
    title: "Curso teórico, cadastro e prova",
    range: "Etapas 4 a 9",
    desc: "Faça o curso teórico no App CNH do Brasil, conclua o cadastro biométrico e os exames exigidos; depois valide o curso e agende a prova teórica.",
    icon: ClipboardList,
  },
  {
    n: 3,
    title: "Aulas práticas e conclusão",
    range: "Etapas 10 a 17",
    desc: "Após a aprovação teórica, emita a LADV, escolha como fará as aulas práticas, conclua o treinamento e faça o exame de direção. Confira os requisitos para a emissão da PPD.",
    icon: Car,
  },
];

/**
 * Chips informativos no topo da visão geral.
 */
export const META = [
  { icon: ListChecks, label: "17 etapas" },
  { icon: Smartphone, label: "App CNH do Brasil" },
  { icon: Building2, label: "Detran-SP" },
  { icon: Users, label: "Instrutor Autônomo ou Autoescola" },
];

/**
 * As 17 etapas, em ordem. Linguagem simples; siglas explicadas na própria frase.
 */
export const STEPS = [
  {
    n: 1,
    section: "inicio",
    title: "Baixar o App CNH do Brasil e criar conta",
    body:
      "O App CNH do Brasil é o aplicativo oficial do governo para iniciar e acompanhar o processo. Tenha uma conta gov.br no nível solicitado pelo serviço — o Detran-SP informa nível prata ou ouro — e instale o aplicativo oficial.",
    tip:
      "Use o mesmo e-mail e telefone que você usa em documentos. Assim fica mais fácil recuperar o acesso depois, se precisar.",
  },
  {
    n: 2,
    section: "inicio",
    title: "Solicitar o início do processo pelo app",
    body:
      "No aplicativo, selecione “Condutor” e depois “Requerimento da Primeira Habilitação”. Confira os dados, confirme o requerimento e escolha a categoria A (moto) ou B (carro), selecionando São Paulo como estado.",
    tip:
      "Confira cuidadosamente seus dados pessoais antes de confirmar o requerimento.",
  },
  {
    n: 3,
    section: "inicio",
    title: "Conferir as taxas e as orientações do Detran-SP",
    body:
      "A abertura do requerimento no App CNH do Brasil é gratuita. Ao longo do processo, há taxas específicas para exames e provas. Confira os valores e os meios de pagamento diretamente no portal oficial do Detran-SP, pois podem mudar.",
    tip:
      "Pague apenas pelos canais oficiais e guarde os comprovantes. Desconfie de links recebidos por mensagens.",
  },
  {
    n: 4,
    section: "exames",
    title: "Fazer o curso teórico",
    body:
      "Depois de iniciar o requerimento e escolher a categoria, faça o curso teórico pelo App CNH do Brasil. O Detran-SP também orienta a conferir as opções disponíveis e como comprovar a conclusão no sistema.",
    tip:
      "Estude pelos materiais oficiais e guarde a confirmação de conclusão do curso.",
  },
  {
    n: 5,
    section: "exames",
    title: "Abrir o processo no Detran-SP e coletar a biometria",
    body:
      "Use o serviço oficial para abrir o processo, gerar o RENACH e realizar o cadastro biométrico. A biometria inclui os dados necessários para identificação no processo de habilitação.",
    tip:
      "Siga as instruções de agendamento e os documentos solicitados no portal do Detran-SP.",
  },
  {
    n: 6,
    section: "exames",
    title: "Fazer os exames médico e psicológico",
    body:
      "Realize o exame de aptidão física e mental e a avaliação psicológica com profissionais credenciados, conforme a liberação do Detran-SP. A aprovação é necessária para avançar às etapas seguintes.",
    tip:
      "Confirme no portal oficial os locais, documentos e valores vigentes antes do atendimento.",
  },
  {
    n: 7,
    section: "exames",
    title: "Validar a conclusão do curso teórico",
    body:
      "Depois de concluir o curso, solicite a validação pelo serviço do Detran-SP quando aplicável, especialmente para o curso realizado no App CNH do Brasil. O sistema precisa reconhecer a conclusão antes de liberar o agendamento da prova.",
    tip:
      "Se o curso não aparecer no sistema, consulte o serviço oficial de validação antes de tentar agendar.",
  },
  {
    n: 8,
    section: "exames",
    title: "Pagar a taxa e agendar a prova teórica",
    body:
      "Após cumprir os requisitos anteriores e validar o curso quando necessário, pague a taxa indicada e agende a prova teórica pelos serviços oficiais do Detran-SP. O agendamento depende do reconhecimento das etapas exigidas no sistema.",
    tip:
      "Confira valor, local, data e documentos no portal oficial; guarde o protocolo do agendamento.",
  },
  {
    n: 9,
    section: "exames",
    title: "Fazer a prova teórica",
    body:
      "Compareça no local e horário agendados e siga as orientações do Detran-SP. A aprovação na prova teórica é necessária para avançar à etapa prática e emitir a Licença para Aprendizagem de Direção Veicular (LADV).",
    tip:
      "Leve documento oficial com foto e chegue com antecedência.",
  },
  {
    n: 10,
    section: "praticas",
    title: "Emitir a LADV",
    body:
      "Depois da aprovação teórica, emita a Licença para Aprendizagem de Direção Veicular (LADV) no App CNH do Brasil. Ela autoriza o início das aulas práticas conforme as regras aplicáveis.",
    tip:
      "Confirme que a licença está disponível antes de começar a dirigir nas aulas.",
  },
  {
    n: 11,
    section: "praticas",
    title: "Escolher autoescola ou instrutor autônomo",
    body:
      "Com a aprovação teórica e a LADV emitida, escolha como fará as aulas práticas: em uma autoescola credenciada ou com instrutor autônomo credenciado, conforme as opções disponíveis no Detran-SP.",
    tip:
      "Compare disponibilidade, local de atendimento, valores e condições antes de contratar.",
  },
  {
    n: 12,
    section: "praticas",
    title: "Fazer as aulas práticas de direção",
    body:
      "Realize as aulas práticas com o profissional ou instituição escolhida. O Detran-SP informa carga horária mínima de 2 horas para as categorias A e B, mas você pode precisar de mais aulas para adquirir segurança.",
    tip:
      "Combine previamente como as aulas serão registradas e quais comprovantes serão fornecidos.",
  },
  {
    n: 13,
    section: "praticas",
    title: "Concluir e registrar as aulas práticas",
    body:
      "Ao terminar as aulas, confirme que a conclusão foi registrada. Se você fez as aulas com instrutor autônomo pela CNH do Brasil, solicite a validação do curso prático no serviço oficial do Detran-SP. Se o registro não estiver atualizado e impedir o agendamento, use o formulário indicado pelo órgão. Para aulas em autoescola, o registro ocorre no sistema e-CNH.",
    tip:
      "Guarde o certificado e confirme que o sistema reconhece a conclusão antes de agendar o exame.",
  },
  {
    n: 14,
    section: "exame-pratico",
    title: "Pagar a taxa e agendar o exame prático",
    body:
      "Depois que o curso prático estiver concluído e reconhecido no sistema, pague a taxa e agende o exame pelo serviço oficial do Detran-SP. Consulte as regras vigentes para local, horário, veículo e documentos necessários.",
    tip:
      "Salve o protocolo e confira as regras de cancelamento e comparecimento no serviço oficial.",
  },
  {
    n: 15,
    section: "exame-pratico",
    title: "Fazer o exame prático de direção",
    body:
      "Compareça no local e horário agendados, com os documentos exigidos e a LADV. O examinador avaliará sua condução conforme as regras vigentes. Após a aprovação, confira no sistema os requisitos finais para emissão da PPD.",
    tip:
      "Chegue com antecedência e confira previamente as orientações oficiais sobre o veículo e a prova.",
  },
  {
    n: 16,
    section: "emissao",
    title: "Conferir os requisitos e acessar a PPD",
    body:
      "Após a aprovação prática, confira se todas as etapas foram concluídas e se há pendências. Para processos iniciados a partir de 17/06/2026, o Detran-SP exige resultado toxicológico negativo e válido para emissão. A PPD digital é disponibilizada após a confirmação dos requisitos; a versão física é opcional e tem taxa própria.",
    tip:
      "Acompanhe o processo no App CNH do Brasil e confirme os valores e pendências no canal oficial.",
  },
  {
    n: 17,
    section: "emissao",
    title: "Cumprir 1 ano de PPD sem infrações",
    body:
      "Durante esse primeiro ano, você não pode cometer infrações graves ou gravíssimas, nem ser reincidente em infrações médias. Cumprindo isso, você recebe a CNH definitiva.",
    tip:
      "Consulte as regras vigentes antes de dirigir e mantenha um histórico responsável durante todo o período da PPD.",
  },
];