import WhatsAppButton from "./WhatsAppButton";

export default function FinalCTA() {
  return (
    <section className="bg-background py-14 lg:py-20">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="overflow-hidden rounded-3xl bg-primary px-6 py-10 text-center lg:px-12 lg:py-14">
          <h2 className="font-heading text-3xl font-semibold leading-tight text-primary-foreground sm:text-4xl">
            Vamos conversar?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-primary-foreground/80 sm:text-lg">
            Tire suas dúvidas e descubra o caminho ideal para você dirigir com
            mais confiança. Será um prazer te atender.
          </p>

          <div className="mt-6 flex justify-center">
            <WhatsAppButton
              variant="ghost"
              message="Olá, Leila! Vim pelo site e gostaria de conversar."
            >
              Falar no WhatsApp
            </WhatsAppButton>
          </div>
        </div>
      </div>
    </section>
  );
}