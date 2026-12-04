import { Container, SectionHeading } from "@/components/ds/index";

/**
 * Bloco 2 — História e Experiência.
 * Reúne a história pessoal e a trajetória profissional em uma composição
 * compacta, eliminando repetições (ex.: "12 anos" já citado no Hero).
 */
const TIMELINE = [
  { label: "O começo", text: "O ponto de partida da minha trajetória no trânsito, observando as pessoas." },
  { label: "Anos de prática", text: "Atendendo diferentes perfis de alunos, cada um com seu tempo e seu medo." },
  { label: "Atendimento particular", text: "Hoje dedico atenção integral a cada aluno, de forma humana e personalizada." },
];

export default function MyStory() {
  return (
    <section id="historia" className="bg-surface py-16 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
          {/* Texto — história */}
          <div>
            <SectionHeading
              eyebrow="Minha história"
              title="Uma trajetória construída com pessoas."
            />
            <div className="mt-6 space-y-4 text-body leading-relaxed text-muted-foreground">
              <p>
                Comecei no trânsito observando as pessoas. Via gente capaz travar
                só por não ter tido quem explicasse com paciência. Foi isso que
                me moveu a me tornar instrutora.
              </p>
              <p>
                Aprendi que cada aluno chega com uma história. Por isso prefiro
                entender antes de ensinar — e respeitar o tempo de cada um.
              </p>
              <p>
                Hoje atendo de forma particular para estar inteira com cada
                aluno. Meu compromisso é simples: você sair de cada aula um
                pouco mais seguro do que entrou.
              </p>
            </div>
          </div>

          {/* Linha do tempo compacta — experiência */}
          <div id="experiencia" className="lg:pl-8">
            <span className="text-overline font-semibold uppercase text-muted-foreground">Experiência</span>
            <ol className="mt-5 space-y-6">
              {TIMELINE.map((s, i) => (
                <li key={s.label} className="relative flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                      {i + 1}
                    </span>
                    {i < TIMELINE.length - 1 && (
                      <span className="mt-1 w-px flex-1 bg-primary/20" aria-hidden="true" />
                    )}
                  </div>
                  <div className="pb-2">
                    <h3 className="font-heading text-base font-semibold text-petrol">{s.label}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Container>
    </section>
  );
}