import { SectionHeading } from "@/components/ds/index";
import { FileText, Car, Receipt } from "lucide-react";
import WhatsAppButton from "../WhatsAppButton";

const COSTS = [
  { icon: FileText, title: "Taxas do Detran", text: "Valores definidos pelo Detran, conforme as etapas do seu processo." },
  { icon: Car, title: "Aulas particulares", text: "Aulas práticas comigo, com plano montado para o seu momento." },
  { icon: Receipt, title: "Outros custos", text: "Eventuais custos extras, como exames e documentos. Tudo explicado antes." },
];

export default function GuideCost() {
  return (
    <section id="custos" className="py-16 lg:py-20 border-b border-border scroll-mt-24">
      <SectionHeading eyebrow="Quanto custa?" title="Investimento do processo." />
      <p className="mt-4 max-w-2xl text-body leading-relaxed text-muted-foreground">
        Os valores dependem do seu plano e das aulas que você precisa. Prefiro
        conversar com você para entender o seu caso e combinar com clareza.
      </p>
      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
        {COSTS.map((c) => (
          <div key={c.title} className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-petrol">
                <c.icon className="h-6 w-6" strokeWidth={1.6} />
              </span>
              <h3 className="font-heading text-lg font-semibold text-petrol">{c.title}</h3>
            </div>
            <p className="mt-5 text-body-sm leading-relaxed text-muted-foreground">{c.text}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 flex justify-center">
        <WhatsAppButton message="Olá, Leila! Li o Guia da Primeira Habilitação e gostaria de consultar os valores e as condições das aulas práticas.">
          Consultar valores pelo WhatsApp
        </WhatsAppButton>
      </div>
    </section>
  );
}