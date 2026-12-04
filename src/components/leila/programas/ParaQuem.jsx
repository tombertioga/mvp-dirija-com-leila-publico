import { Container, Eyebrow } from "@/components/ds/index";
import { Check } from "lucide-react";

/**
 * ParaQuem — checklist visual dos perfis de aluno do programa.
 */
export default function ParaQuem({ program }) {
  return (
    <div className="py-12 lg:py-16">
      <Container>
        <Eyebrow>Para quem é</Eyebrow>
        <h3 className="mt-3 font-heading text-h3 font-semibold text-petrol">
          Esse programa é para você se...
        </h3>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {program.paraQuemItems.map((item, i) => (
            <div
              key={i}
              className="flex items-start gap-3 rounded-xl border border-border/60 bg-card p-5"
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success/15 text-success-700">
                <Check className="h-4 w-4" strokeWidth={2} />
              </span>
              <span className="text-body-sm font-medium text-foreground/90">
                {item}
              </span>
            </div>
          ))}
        </div>
      </Container>
    </div>
  );
}