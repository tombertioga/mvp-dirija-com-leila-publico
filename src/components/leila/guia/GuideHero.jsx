import { Container } from "@/components/ds/index";
import { Clock, BadgeCheck, AlertCircle } from "lucide-react";
import WhatsAppButton from "../WhatsAppButton";
import { useSiteConfig } from "@/lib/SiteConfigContext";

const META = [
  { icon: Clock, label: "Atualizado em", value: "Outubro de 2026" },
  { icon: BadgeCheck, label: "Conteúdo revisado pela", value: "Leila Fraleoni" },
];

export default function GuideHero() {
  const { site } = useSiteConfig();

  return (
    <section className="bg-surface pt-28 pb-8 lg:pt-32 lg:pb-10">
      <Container>
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-caption font-medium uppercase tracking-[0.16em] text-petrol shadow-card">
            Guia completo
          </span>
          <h1 className="mt-4 font-heading text-[2.25rem] font-bold leading-[1.05] tracking-tight text-petrol sm:text-h1">
            Como tirar sua CNH em {site.city} e região
          </h1>
          <p className="mt-4 max-w-2xl text-body leading-relaxed text-muted-foreground sm:text-body-lg">
            Um passo a passo simples para entender o processo da primeira habilitação, desde o início pelo aplicativo CNH do Brasil até a aprovação no exame prático.
          </p>

          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning/5 p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" strokeWidth={1.75} />
            <p className="text-body-sm leading-relaxed text-muted-foreground">
              Informações atualizadas conforme os procedimentos divulgados pelo Detran-SP. Regras, valores e procedimentos podem ser alterados pelos órgãos oficiais.
            </p>
          </div>

          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
            {META.map((m) => (
              <li key={m.label} className="flex items-center gap-2 text-body-sm text-muted-foreground">
                <m.icon className="h-4 w-4 text-petrol" strokeWidth={1.6} />
                <span className="text-muted-foreground/70">{m.label}:</span>
                <span className="font-medium text-petrol">{m.value}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6">
            <WhatsAppButton message="Olá, Leila! Vi o guia da primeira habilitação e tenho dúvidas sobre as etapas na minha região.">
              Falar no WhatsApp
            </WhatsAppButton>
          </div>
        </div>
      </Container>
    </section>
  );
}