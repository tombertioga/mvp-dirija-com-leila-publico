import Accordion from "../guia/Accordion";

const FAQS = [
  { q: "O conteúdo do Centro de Conhecimento é gratuito?", a: "Sim. Reuni aqui o que costumo explicar nas aulas para ajudar quem está no processo da CNH ou quer dirigir com mais segurança." },
  { q: "Onde encontro os conteúdos completos?", a: "Neste momento, o guia de primeira habilitação é o material organizado disponível no site. Novos conteúdos podem ser adicionados conforme forem preparados." },
  { q: "Posso sugerir um tema?", a: "Pode sim. Se você tiver uma dúvida específica, me chame no WhatsApp — pode virar um próximo texto." },
  { q: "Como navegar entre os assuntos?", a: "Use a busca e os filtros para explorar os temas disponíveis. O guia de primeira habilitação também reúne orientações organizadas por etapa." },
  { q: "Os textos substituem as aulas?", a: "Não. Eles complementam. O aprendizado ao volante acontece na prática, com acompanhamento." },
  { q: "Posso compartilhar os artigos?", a: "Pode compartilhar à vontade. Se ajudar alguém, melhor." },
];

/**
 * PerguntasFrequentes — acordeão reutilizável de FAQ.
 */
export default function PerguntasFrequentes({ items = FAQS }) {
  return (
    <div className="max-w-3xl">
      <Accordion items={items} />
    </div>
  );
}