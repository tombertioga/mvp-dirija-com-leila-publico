/** Bloco de seção da página-guia do Design System. */
export default function ShowcaseSection({ id, label, title, description, children, surface = "white" }) {
  const bg = surface === "surface" ? "bg-surface" : "bg-background";
  return (
    <section id={id} className={`${bg} py-16 lg:py-24`}>
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="max-w-2xl">
          <span className="text-overline font-semibold uppercase text-muted-foreground">{label}</span>
          <h2 className="mt-3 font-heading text-h2 font-semibold text-petrol-700 text-balance">{title}</h2>
          {description && <p className="mt-3 text-body-lg text-muted-foreground text-pretty">{description}</p>}
        </div>
        <div className="mt-12">{children}</div>
      </div>
    </section>
  );
}