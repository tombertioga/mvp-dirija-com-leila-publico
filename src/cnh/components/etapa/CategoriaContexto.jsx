export default function CategoriaContexto({ categoriaCodigo, etapa }) {
  if (!categoriaCodigo) return null;
  if (etapa.codigo !== "15" && etapa.tipo !== "AULA") return null;

  const norm = (categoriaCodigo || "").replace("/", "_").toUpperCase();

  if (norm === "A") {
    return (
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
        <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground">
          🏍️ Formação prática — motocicleta
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Você fará suas aulas práticas pilotando uma motocicleta.
        </p>
      </div>
    );
  }

  if (norm === "B") {
    return (
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
        <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground">
          🚗 Formação prática — automóvel
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Você fará suas aulas práticas dirigindo um automóvel.
        </p>
      </div>
    );
  }

  if (norm === "A_B") {
    return (
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
        <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground">
          🏍️🚗 Formação prática — A/B (duas categorias)
        </h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-card/70 p-4">
            <p className="font-semibold text-foreground">🏍️ Formação A — Moto</p>
            <p className="mt-1 text-sm text-muted-foreground">Carga horária prevista: 2 horas</p>
          </div>
          <div className="rounded-xl border border-border bg-card/70 p-4">
            <p className="font-semibold text-foreground">🚗 Formação B — Carro</p>
            <p className="mt-1 text-sm text-muted-foreground">Carga horária prevista: 2 horas</p>
          </div>
        </div>
        <p className="mt-3 text-sm font-semibold text-primary">
          Total informado nesta jornada: 4 horas
        </p>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Registre o andamento de cada formação separadamente no painel de acompanhamento abaixo. A etapa geral será concluída quando ambas estiverem completas.
        </p>
      </div>
    );
  }

  return null;
}