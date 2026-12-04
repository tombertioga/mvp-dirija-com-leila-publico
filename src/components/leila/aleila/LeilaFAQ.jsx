import { useState } from "react";
import { Plus, Minus } from "lucide-react";
import { Container, SectionHeading } from "@/components/ds/index";
import { useSiteConfig } from "@/lib/SiteConfigContext";

const FAQS = [
  { q: "Há quanto tempo você é instrutora?", a: "Há mais de 12 anos. Comecei no trânsito e nunca deixei de ensinar." },
  { q: "Em quais regiões você atende?", a: "Atendo em Bertioga e região. Os horários combinamos de acordo com a sua disponibilidade." },
  { q: "Como é o atendimento personalizado?", a: "Cada aluno tem um plano próprio. Antes de começar, conversamos para entender o seu momento e o seu objetivo." },
  { q: "Você trabalha com quem tem medo de dirigir?", a: "Sim, é um dos trabalhos que mais gosto. Vamos no seu ritmo, com calma e sem pressa." },
];

export default function LeilaFAQ() {
  const { site } = useSiteConfig();
  const [open, setOpen] = useState(0);
  const localizedFaqs = FAQS.map((item) => ({
    ...item,
    a: item.a.replaceAll("Bertioga", site.city),
  }));
  return (
    <section id="faq" className="bg-background py-16 lg:py-20">
      <Container size="narrow">
        <SectionHeading align="center" eyebrow="Dúvidas" title="Perguntas frequentes" />
        <div className="mt-12 divide-y divide-border border-y border-border">
          {localizedFaqs.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={i}>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  className="flex w-full items-center justify-between gap-6 py-6 text-left focus-ring rounded-sm"
                  aria-expanded={isOpen}
                >
                  <span className="font-heading text-lg font-medium text-petrol">{item.q}</span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-petrol">
                    {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  </span>
                </button>
                <div className={`grid transition-all duration-300 ${isOpen ? "grid-rows-[1fr] pb-6 opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                  <p className="overflow-hidden text-base leading-relaxed text-muted-foreground">{item.a}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}