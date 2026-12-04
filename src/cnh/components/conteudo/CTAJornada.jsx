import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { base44 } from "@/api/base44Client";

export default function CTAJornada() {
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    base44.auth.isAuthenticated().then(setAuthed).catch(() => {});
  }, []);

  const to = authed ? "/minha-primeira-cnh/dashboard" : "/minha-primeira-cnh/login";

  return (
    <div className="rounded-xl border border-primary/20 bg-primary/5 p-6 text-center lg:p-8">
      <h2 className="font-heading text-lg font-bold text-foreground">
        Quer acompanhar seu próprio processo?
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Organize cada etapa da sua primeira habilitação em um só lugar.
      </p>
      <Link
        to={to}
        className="mt-4 inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-primary px-8 font-heading font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-ring"
      >
        Começar minha jornada
        <ChevronRight className="h-5 w-5" />
      </Link>
    </div>
  );
}