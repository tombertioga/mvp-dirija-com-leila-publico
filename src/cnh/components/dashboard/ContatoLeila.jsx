import { MessageCircle } from "lucide-react";
import { useSiteConfig } from "@/lib/SiteConfigContext";

/**
 * ContatoLeila — CTA contextual para WhatsApp.
 * Só aparece quando faz sentido (aulas práticas próximas ou forma não definida).
 * Não afirma que a Leila é autoescola.
 */
export default function ContatoLeila({ show }) {
  const { whatsappLink } = useSiteConfig();

  if (!show) return null;

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <h2 className="font-heading text-sm font-semibold text-foreground">
        Precisa de ajuda com as aulas práticas?
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        Você pode fazer suas aulas com instrutor autônomo credenciado.
      </p>
      <a
        href={whatsappLink(
          "Olá, Leila! Gostaria de informações sobre as aulas práticas para minha habilitação."
        )}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-success px-4 font-heading font-semibold text-success-foreground transition-colors hover:bg-success/90 focus-ring"
      >
        <MessageCircle className="h-5 w-5" strokeWidth={2} />
        FALAR COM A LEILA
      </a>
    </div>
  );
}