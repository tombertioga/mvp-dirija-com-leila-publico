import { Container } from "@/components/ds/index";
import { ArrowRight } from "lucide-react";

/**
 * ProximoPrograma — navegação para o próximo programa ao final da seção.
 */
export default function ProximoPrograma({ nextProgram }) {
  if (!nextProgram) return null;
  const NextIcon = nextProgram.icon;
  return (
    <div className="pb-16 pt-4 lg:pb-24">
      <Container>
        <a
          href={`#${nextProgram.id}`}
          className="group flex flex-col items-start gap-4 rounded-2xl border border-border/60 bg-card p-7 transition-colors hover:border-primary/30 hover:bg-surface sm:flex-row sm:items-center sm:justify-between lg:p-8"
        >
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-petrol">
              <NextIcon className="h-6 w-6" strokeWidth={1.75} />
            </span>
            <div>
              <span className="text-overline font-semibold uppercase text-muted-foreground">
                Talvez este programa também faça sentido para você
              </span>
              <h4 className="mt-1 font-heading text-lg font-semibold text-petrol">
                {nextProgram.title}
              </h4>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-2 font-heading text-body-sm font-semibold text-petrol">
            Ver programa
            <ArrowRight
              className="h-5 w-5 transition-transform group-hover:translate-x-1"
              strokeWidth={1.75}
            />
          </span>
        </a>
      </Container>
    </div>
  );
}