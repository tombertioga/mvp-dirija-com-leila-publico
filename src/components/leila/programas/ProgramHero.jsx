import { Container, Eyebrow } from "@/components/ds/index";
import WhatsAppButton from "../WhatsAppButton";
import PhotoPlaceholder from "../PhotoPlaceholder";

/**
 * ProgramHero — abertura de cada programa em duas colunas.
 * Esquerda: número, título, descrição e CTA.
 * Direita: área de fotografia reutilizável.
 */
export default function ProgramHero({ program, index }) {
  return (
    <div className="pt-16 pb-12 lg:pt-24 lg:pb-16">
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16 lg:items-center">
          <div>
            <div className="flex items-center gap-3">
              <Eyebrow>Programa 0{index + 1}</Eyebrow>
              {program.badge && (
                <span className="inline-flex items-center rounded-full bg-success/10 px-3 py-0.5 font-heading text-[0.7rem] font-medium text-success-700">
                  {program.badge}
                </span>
              )}
            </div>
            <h2 className="mt-3 font-heading text-h2 font-semibold text-petrol text-balance">
              {program.title}
            </h2>
            <p className="mt-5 text-body-lg leading-relaxed text-muted-foreground text-pretty">
              {program.description}
            </p>
            <div className="mt-8">
              <WhatsAppButton message={`Olá, Leila! Gostaria de saber mais sobre: ${program.title}.`}>
                Falar com a Leila
              </WhatsAppButton>
            </div>
          </div>
          <div>
            <PhotoPlaceholder
              label={`Foto — ${program.title}`}
              aspect="aspect-[4/3]"
              className="w-full shadow-soft"
            />
          </div>
        </div>
      </Container>
    </div>
  );
}