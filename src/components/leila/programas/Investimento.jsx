import { Container, Eyebrow } from "@/components/ds/index";
import WhatsAppButton from "../WhatsAppButton";

/**
 * Investimento — substitui a tabela de valores por uma seção humana.
 * Não inventa valores. Mostra "Valor sob consulta" e CTA.
 */
export default function Investimento({ program }) {
  return (
    <div className="py-12 lg:py-16">
      <Container>
        <div className="rounded-3xl border border-primary/10 bg-card px-8 py-12 text-center lg:px-16 lg:py-16">
          <Eyebrow>Investimento</Eyebrow>
          <h3 className="mt-3 font-heading text-h3 font-semibold text-petrol">
            Valor sob consulta
          </h3>
          <p className="mx-auto mt-5 max-w-2xl text-body-lg leading-relaxed text-muted-foreground text-pretty">
            Cada aluno está em um momento diferente. Por isso, a quantidade de
            aulas e o formato do acompanhamento são definidos de acordo com a
            sua necessidade.
          </p>
          <div className="mt-8 flex justify-center">
            <WhatsAppButton
              message={`Olá, Leila! Gostaria de consultar os valores e as condições de: ${program.title}.`}
            >
              Consultar valores pelo WhatsApp
            </WhatsAppButton>
          </div>
        </div>
      </Container>
    </div>
  );
}