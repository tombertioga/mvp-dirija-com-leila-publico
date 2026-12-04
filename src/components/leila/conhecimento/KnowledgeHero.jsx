/**
 * KnowledgeHero — hero do Centro de Conhecimento.
 */
export default function KnowledgeHero({ title = "Aprenda no seu ritmo.", subtitle = "Reúno aqui o que costumo explicar nas aulas: dúvidas frequentes, cuidados importantes e o que ajuda a dirigir com mais tranquilidade." }) {
  return (
    <section className="bg-surface pt-24 pb-10 sm:pt-28 sm:pb-12 lg:pt-32 lg:pb-14">
      <div className="mx-auto w-full max-w-7xl px-6 lg:px-10">
        <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-caption font-medium uppercase tracking-[0.16em] text-petrol shadow-card">
          Centro de Conhecimento
        </span>
        <h1 className="mt-4 max-w-3xl font-heading text-[2.25rem] font-bold leading-[1.05] tracking-tight text-petrol sm:text-h1">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl text-body leading-relaxed text-muted-foreground">{subtitle}</p>
      </div>
    </section>
  );
}