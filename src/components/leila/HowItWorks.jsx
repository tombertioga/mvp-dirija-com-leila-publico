import { Link } from "react-router-dom";
import { BookOpen } from "lucide-react";

const STEPS = [
  { id: "contato", label: "Contato", text: "Você fala com a Leila pelo WhatsApp." },
  { id: "planejamento", label: "Planejamento", text: "Montamos um plano sob medida para você." },
  { id: "aulas", label: "Aulas", text: "Prática com calma, no seu ritmo." },
  { id: "confianca", label: "Confiança", text: "Você ganha autonomia ao volante." },
];

export default function HowItWorks() {
  return (
    <section id="como-funciona" className="bg-background py-14 lg:py-20">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Como funciona
          </span>
          <h2 className="mt-2 font-heading text-2xl font-semibold leading-tight text-petrol sm:text-3xl">
            Um caminho simples e transparente.
          </h2>
        </div>

        <div className="relative mt-10 lg:mt-12">
          <div
            className="absolute left-0 right-0 top-5 hidden border-t-2 border-dashed border-primary/25 lg:block"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {STEPS.map((step, i) => {
              const isLast = i === STEPS.length - 1;
              return (
                <div key={step.id} className="relative flex flex-col items-center text-center lg:items-start lg:text-left">
                  <div
                    className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full ring-4 ring-white ${
                      isLast ? "bg-success text-success-foreground" : "bg-primary text-primary-foreground"
                    }`}
                  >
                    <span className="font-heading text-sm font-semibold">{i + 1}</span>
                  </div>

                  <h3 className="mt-3 font-heading text-base font-semibold text-petrol">
                    {step.label}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground lg:max-w-[13rem]">
                    {step.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Guia + CNH — CTA compacto */}
        <div className="mt-10 flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface px-6 py-5 sm:flex-row sm:justify-center sm:gap-4 lg:px-8">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <BookOpen className="h-5 w-5 shrink-0 text-petrol" strokeWidth={1.6} />
            <p className="text-sm leading-relaxed text-muted-foreground">
              Quer o passo a passo completo da primeira habilitação?{" "}
              <Link to="/guia-primeira-habilitacao" className="font-semibold text-petrol underline-offset-4 hover:underline">
                Leia o guia
              </Link>{" "}
              ou{" "}
              <Link to="/minha-primeira-cnh" className="font-semibold text-petrol underline-offset-4 hover:underline">
                acompanhe seu processo
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}