import ShowcaseSection from "./ShowcaseSection";

const SCALE = [
  { cls: "text-display", meta: "display · 3.5rem", tag: "Display" },
  { cls: "text-h1", meta: "h1 · 3rem", tag: "Título 1" },
  { cls: "text-h2", meta: "h2 · 2.25rem", tag: "Título 2" },
  { cls: "text-h3", meta: "h3 · 1.75rem", tag: "Título 3" },
  { cls: "text-h4", meta: "h4 · 1.5rem", tag: "Título 4" },
  { cls: "text-h5", meta: "h5 · 1.25rem", tag: "Título 5" },
  { cls: "text-h6", meta: "h6 · 1.125rem", tag: "Título 6" },
];

const BODY = [
  { cls: "text-body-lg", meta: "body-lg · 1.25rem" },
  { cls: "text-body", meta: "body · 1.125rem" },
  { cls: "text-body-sm", meta: "body-sm · 1rem" },
  { cls: "text-caption", meta: "caption · 0.875rem" },
  { cls: "text-overline", meta: "overline · 0.75rem" },
];

export default function TypographyShow() {
  return (
    <ShowcaseSection
      id="tipografia"
      label="02 · Tipografia"
      title="Tipografia"
      description="Poppins para títulos com espaçamento negativo; Inter para texto corrido. Escala harmônica e legível em todas as densidades."
      surface="surface"
    >
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <h3 className="font-heading text-h6 font-semibold text-petrol-700">Poppins — Títulos</h3>
          <div className="mt-5 space-y-5">
            {SCALE.map((s) => (
              <div key={s.cls} className="border-b border-border/60 pb-4">
                <div className={`${s.cls} font-heading font-semibold text-foreground`}>{s.tag}</div>
                <div className="mt-1 text-caption text-muted-foreground">{s.meta}</div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h3 className="font-heading text-h6 font-semibold text-petrol-700">Inter — Texto</h3>
          <div className="mt-5 space-y-5">
            {BODY.map((b) => (
              <div key={b.cls} className="border-b border-border/60 pb-4">
                <div className={`${b.cls} font-body text-foreground`}>
                  Texto temporário para demonstração da escala tipográfica.
                </div>
                <div className="mt-1 text-caption text-muted-foreground">{b.meta}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ShowcaseSection>
  );
}