export default function CategoriaBadge({ categoriaCodigo }) {
  if (!categoriaCodigo) return null;
  const norm = (categoriaCodigo || "").replace("/", "_").toUpperCase();
  const config = {
    A: { label: "Categoria A — Moto", emoji: "🏍️" },
    B: { label: "Categoria B — Carro", emoji: "🚗" },
    A_B: { label: "Categoria A/B", emoji: "🏍️🚗" },
  };
  const cfg = config[norm];
  if (!cfg) return null;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs font-medium text-foreground">
      <span>{cfg.emoji}</span>
      {cfg.label}
    </span>
  );
}