import { ListChecks } from "lucide-react";

function parsePassos(texto) {
  if (!texto) return [];
  let parts = texto.split(/[;\n]/).map((s) => s.trim()).filter(Boolean);
  if (parts.length > 1) {
    return parts.map((p) => p.replace(/^\d+[\.\)]\s*/, "").trim()).filter(Boolean);
  }
  const numbered = texto.split(/\d+[\.\)]\s+/);
  if (numbered.length > 1) {
    return numbered.slice(1).map((s) => s.trim()).filter(Boolean);
  }
  return [texto.trim()];
}

export default function ComoFazerPassos({ texto }) {
  const passos = parsePassos(texto);
  if (passos.length === 0) return null;
  const isNumbered = passos.length > 1;

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <h2 className="flex items-center gap-2 font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <ListChecks className="h-4 w-4 shrink-0" />
        Como fazer
      </h2>
      <ol className="mt-3 space-y-3">
        {passos.map((passo, i) => (
          <li key={i} className="flex gap-3">
            {isNumbered && (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                {i + 1}
              </span>
            )}
            <p className="pt-0.5 text-sm leading-relaxed text-foreground">{passo}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}