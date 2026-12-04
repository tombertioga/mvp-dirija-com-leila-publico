import { useState } from "react";
import { useSiteConfig } from "@/lib/SiteConfigContext";
import { Link } from "react-router-dom";
import { Plus, Minus } from "lucide-react";

const FAQS = [
  {
    q: "Quanto tempo leva para tirar a habilitação?",
    a: "Depende do ritmo de cada aluno. O planejamento é personalizado para que você avance com segurança, sem pressa.",
  },
  {
    q: "Tenho medo de dirigir. Consigo superar?",
    a: "Sim. Trabalhamos com um acompanhamento gentil e gradual, respeitando o tempo de cada pessoa para retomar a confiança.",
  },
  {
    q: "Onde as aulas acontecem?",
    a: "Atendemos em Bertioga e região. Os horários são combinados de acordo com a sua disponibilidade.",
  },
  {
    q: "Preciso já ter o documento do detran?",
    a: "Não necessariamente. Converse com a Leila para entender em qual etapa do processo você está e como podemos ajudar.",
  },
  {
    q: "Como faço para agendar?",
    a: "O primeiro passo é um contato pelo WhatsApp. A partir daí montamos juntos o melhor plano para você.",
  },
];

export default function FAQ() {
  const { site } = useSiteConfig();
  const [open, setOpen] = useState(0);
  const localizedFaqs = FAQS.map((item) => ({
    ...item,
    a: item.a.replaceAll("Bertioga", site.city),
  }));

  return (
    <section id="faq" className="bg-surface py-14 lg:py-20">
      <div className="mx-auto max-w-3xl px-6 lg:px-10">
        <div className="text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Dúvidas
          </span>
          <h2 className="mt-2 font-heading text-2xl font-semibold leading-tight text-petrol sm:text-3xl">
            Perguntas frequentes
          </h2>
        </div>

        <div className="mt-8 divide-y divide-border border-y border-border">
          {localizedFaqs.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={i}>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  className="flex w-full items-center justify-between gap-6 py-5 text-left focus-ring rounded-sm"
                  aria-expanded={isOpen}
                >
                  <span className="font-heading text-lg font-medium text-petrol">
                    {item.q}
                  </span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-petrol">
                    {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  </span>
                </button>
                <div
                  className={`grid transition-all duration-300 ease-in-out ${
                    isOpen ? "grid-rows-[1fr] pb-6 opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <p className="overflow-hidden text-base leading-relaxed text-muted-foreground">
                    {item.a}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <Link
            to="/duvidas"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-primary px-7 font-heading font-semibold text-petrol transition-colors hover:bg-primary hover:text-primary-foreground focus-ring"
          >
            Ver todas as dúvidas
          </Link>
        </div>
      </div>
    </section>
  );
}