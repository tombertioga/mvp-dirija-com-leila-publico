import { Link } from "react-router-dom";
import { Container } from "@/components/ds/index";
import WhatsAppButton from "../WhatsAppButton";

export default function ProgramsCTA() {
  return (
    <section className="bg-background py-12 sm:py-14 lg:py-16">
      <Container>
        <div className="rounded-3xl bg-primary px-5 py-10 text-center sm:px-8 sm:py-12 lg:px-16 lg:py-14">
          <h2 className="font-heading text-3xl font-semibold leading-tight text-primary-foreground sm:text-4xl lg:text-5xl">
            Ainda está com dúvidas?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-primary-foreground/80">
            Vamos conversar.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <WhatsAppButton variant="ghost" message="Olá, Leila! Ainda estou com dúvidas sobre os programas.">
              Falar no WhatsApp
            </WhatsAppButton>
            <Link
              to="/centro-de-conhecimento"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-primary-foreground/30 px-7 font-heading font-semibold text-primary-foreground transition-colors hover:bg-primary-foreground/10 focus-ring"
            >
              Centro de Conhecimento
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}