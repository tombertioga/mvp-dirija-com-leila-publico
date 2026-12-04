import { Container, Eyebrow } from "@/components/ds/index";
import { Check } from "lucide-react";

/**
 * Incluso — cards reutilizáveis para o que está incluso no programa.
 */
export default function Incluso({ program }) {
  return (
    <div className="py-12 lg:py-16">
      <Container>
        <Eyebrow>O que está incluso</Eyebrow>
        <h3 className="mt-3 font-heading text-h3 font-semibold text-petrol">
          O que você recebe
        </h3>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {program.incluso.map((item, i) => (
            <div
              key={i}
              className="flex items-start gap-3 rounded-xl border border-border/60 bg-card p-5"
            >
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-petrol">
                <Check className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <span className="pt-1 text-body-sm font-medium text-foreground/90">
                {item}
              </span>
            </div>
          ))}
        </div>
      </Container>
    </div>
  );
}