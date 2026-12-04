import { Link } from "react-router-dom";
import { HelpCircle, FileText, DollarSign, AlertTriangle, ExternalLink } from "lucide-react";

const LINKS = [
  {
    to: "/minha-primeira-cnh/duvidas",
    Icon: HelpCircle,
    label: "Dúvidas",
    desc: "Encontre respostas para as dúvidas mais comuns.",
  },
  {
    to: "/minha-primeira-cnh/documentos",
    Icon: FileText,
    label: "Documentos",
    desc: "Veja o que você precisa apresentar.",
  },
  {
    to: "/minha-primeira-cnh/custos",
    Icon: DollarSign,
    label: "Custos",
    desc: "Confira taxas e custos do processo.",
  },
  {
    to: "/minha-primeira-cnh/problemas",
    Icon: AlertTriangle,
    label: "Problemas",
    desc: "Veja o que fazer quando algo dá errado.",
  },
  {
    to: "/minha-primeira-cnh/links",
    Icon: ExternalLink,
    label: "Links oficiais",
    desc: "Sites oficiais usados no processo.",
  },
];

/**
 * AcessoRapido — 5 cards de acesso rápido a recursos públicos.
 */
export default function AcessoRapido() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Acesso rápido
      </h2>
      <div className="mt-3 space-y-2">
        {LINKS.map(({ to, Icon, label, desc }) => (
          <Link
            key={to}
            to={to}
            className="flex items-start gap-3 rounded-xl border border-border bg-surface p-3 transition-colors hover:border-primary/30 focus-ring"
          >
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" strokeWidth={1.8} />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">{label}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}