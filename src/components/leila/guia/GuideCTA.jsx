import { Container } from "@/components/ds/index";
import WhatsAppButton from "../WhatsAppButton";

export default function GuideCTA() {
  return (
    <section className="bg-background py-14 lg:py-20">
      <Container>
        <div className="rounded-3xl bg-primary px-6 py-10 text-center lg:px-12 lg:py-14">
          <h2 className="font-heading text-3xl font-semibold leading-tight text-primary-foreground sm:text-4xl">
            Quer começar com tranquilidade?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-primary-foreground/80 sm:text-lg">
            Se você tiver dúvidas sobre a primeira habilitação, pode falar comigo
            pelo WhatsApp. Converso com calma e sem compromisso.
          </p>
          <div className="mt-6 flex justify-center">
            <WhatsAppButton variant="ghost" message="Olá, Leila! Li o Guia da Primeira Habilitação e quero começar.">
              Falar no WhatsApp
            </WhatsAppButton>
          </div>
        </div>
      </Container>
    </section>
  );
}