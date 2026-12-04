import { User, Clock, MapPin } from "lucide-react";
import { useSiteConfig } from "@/lib/SiteConfigContext";

const POINTS = [
  { icon: User, title: "Atendimento personalizado", text: "Plano sob medida para cada aluno" },
  { icon: MapPin, title: (city) => `${city} e região`, text: "Atendimento local e próximo" },
  { icon: Clock, title: "Horários flexíveis", text: "Agendamento que se adapta a você" },
];

export default function TrustBar() {
  const { site } = useSiteConfig();

  return (
    <section id="autoridade" className="border-y border-border/60 bg-card py-8 lg:py-12">
      <div className="mx-auto max-w-6xl px-6 lg:px-10">
        <div className="flex flex-col items-center gap-8 lg:flex-row lg:items-center lg:gap-12">
          {/* Experiência */}
          <div className="flex shrink-0 items-baseline gap-3 lg:flex-col lg:text-center">
            <span className="font-heading text-6xl font-light leading-none tracking-tight text-petrol sm:text-7xl">
              12
            </span>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              anos de experiência
            </span>
          </div>

          {/* Divisor */}
          <div className="hidden h-16 w-px bg-border lg:block" />

          {/* Pontos-chave */}
          <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-3 lg:gap-6">
            {POINTS.map((p) => (
              <div key={typeof p.title === "function" ? p.title(site.city) : p.title} className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-petrol">
                  <p.icon className="h-5 w-5" strokeWidth={1.6} />
                </span>
                <div>
                  <h3 className="font-heading text-sm font-semibold text-petrol">{typeof p.title === "function" ? p.title(site.city) : p.title}</h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{p.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}