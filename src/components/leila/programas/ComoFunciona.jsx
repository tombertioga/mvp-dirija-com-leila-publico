import { Container, Eyebrow } from "@/components/ds/index";

const STEP_TITLES = [
  "Conhecemos seu momento",
  "Você aprende na prática",
  "Ganha confiança",
];

/**
 * ComoFunciona — 3 cards numerados com os passos do programa.
 */
export default function ComoFunciona({ program }) {
  return (
    <div className="py-12 lg:py-16">
      <Container>
        <Eyebrow>Como funciona</Eyebrow>
        <h3 className="mt-3 font-heading text-h3 font-semibold text-petrol">
          Um caminho claro, no seu ritmo
        </h3>
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {program.comoFunciona.map((desc, i) => (
            <div
              key={i}
              className="rounded-2xl border border-border/60 bg-card p-7"
            >
              <span className="font-heading text-4xl font-bold text-petrol/20">
                0{i + 1}
              </span>
              <h4 className="mt-2 font-heading text-lg font-semibold text-petrol">
                {STEP_TITLES[i] || `Etapa ${i + 1}`}
              </h4>
              <p className="mt-3 text-body-sm leading-relaxed text-muted-foreground">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </Container>
    </div>
  );
}