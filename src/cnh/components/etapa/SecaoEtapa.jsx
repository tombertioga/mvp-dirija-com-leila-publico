export default function SecaoEtapa({ titulo, children, icone: Icon, destaque = false }) {
  if (!children) return null;
  return (
    <div className={`rounded-2xl border p-5 ${destaque ? "border-primary/20 bg-primary/5" : "border-border bg-card"}`}>
      <h2 className="flex items-center gap-2 font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {Icon && <Icon className="h-4 w-4 shrink-0" />}
        {titulo}
      </h2>
      <div className="mt-2 text-sm leading-relaxed text-foreground">
        {children}
      </div>
    </div>
  );
}