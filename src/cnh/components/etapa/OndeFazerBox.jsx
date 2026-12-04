import { MapPin, ExternalLink, Smartphone, Globe, Building2 } from "lucide-react";

function detectarLocal(texto) {
  const t = (texto || "").toLowerCase();
  if (t.includes("aplicativo") || t.includes("app ")) return { icon: Smartphone, label: "Pelo aplicativo" };
  if (t.includes("online") || t.includes("site") || t.includes("portal") || t.includes("http"))
    return { icon: Globe, label: "Pelo site oficial" };
  if (t.includes("presencial") || t.includes("detran") || t.includes("poupatempo") || t.includes("laborat"))
    return { icon: Building2, label: "Atendimento presencial" };
  return { icon: MapPin, label: "Onde fazer" };
}

export default function OndeFazerBox({ texto, linkUrl }) {
  if (!texto) return null;
  const { icon: Icon, label } = detectarLocal(texto);

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <h2 className="flex items-center gap-2 font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <Icon className="h-4 w-4 shrink-0" />
        {label}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-foreground">{texto}</p>
      {linkUrl && (
        <a
          href={linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 focus-ring"
        >
          Abrir site oficial
          <ExternalLink className="h-4 w-4" />
        </a>
      )}
    </div>
  );
}