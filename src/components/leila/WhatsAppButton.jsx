import { MessageCircle } from "lucide-react";
import { useSiteConfig } from "@/lib/SiteConfigContext";

/**
 * Botão de WhatsApp — link externo, sem integração.
 * variant: "solid" (primário petróleo) | "outline" (contorno) | "ghost" (rodapé sobre petróleo)
 */
export default function WhatsAppButton({
  children = "Falar no WhatsApp",
  variant = "solid",
  className = "",
  message,
}) {
  const { whatsappLink } = useSiteConfig();
  const base =
    "inline-flex min-h-[56px] items-center justify-center gap-2.5 rounded-full px-7 text-base font-semibold focus-ring transition-colors duration-200";
  const variants = {
    solid: "bg-primary text-primary-foreground hover:bg-primary/90",
    outline:
      "border border-primary/30 bg-white text-petrol hover:border-primary/60 hover:bg-surface",
    ghost: "bg-white text-petrol hover:bg-white/90",
    success: "bg-success text-success-foreground hover:bg-success/90",
  };

  return (
    <a
      href={whatsappLink(message)}
      target="_blank"
      rel="noopener noreferrer"
      className={`${base} ${variants[variant] || variants.solid} ${className}`}
    >
      <MessageCircle className="h-5 w-5" strokeWidth={1.75} />
      <span>{children}</span>
    </a>
  );
}