import WhatsAppButton from "../WhatsAppButton";

/**
 * CTAWhatsApp — bloco de chamada para ação do Centro de Conhecimento.
 */
export default function CTAWhatsApp({
  title = "Ficou com alguma dúvida?",
  text = "Se quiser conversar sobre o que leu ou sobre o seu caso, pode falar comigo pelo WhatsApp.",
  cta = "Falar no WhatsApp",
}) {
  return (
    <div className="rounded-3xl bg-primary px-8 py-14 text-center text-primary-foreground lg:px-16">
      <h2 className="font-heading text-4xl font-semibold leading-tight sm:text-5xl">{title}</h2>
      <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-primary-foreground/80">{text}</p>
      <div className="mt-8 flex justify-center">
        <WhatsAppButton variant="ghost" message="Olá, Leila! Estive no Centro de Conhecimento e tenho dúvidas.">
          {cta}
        </WhatsAppButton>
      </div>
    </div>
  );
}