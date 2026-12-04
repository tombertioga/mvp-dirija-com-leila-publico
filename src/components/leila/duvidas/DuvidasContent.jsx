import { useState } from "react";
import { Container } from "@/components/ds/index";
import { Plus, Minus } from "lucide-react";
import { PROGRAMS, PROGRAM_CATEGORIES } from "@/components/leila/programas/programsData";

export default function DuvidasContent() {
  const [activeCategory, setActiveCategory] = useState(PROGRAM_CATEGORIES[0].id);

  const filteredPrograms = PROGRAMS.filter((p) => p.category === activeCategory);

  return (
    <section className="bg-background pb-12 sm:pb-16 lg:pb-20">
      <Container>
        {/* Category tabs */}
        <div className="mx-auto flex max-w-2xl flex-col gap-3 sm:flex-row sm:justify-center">
          {PROGRAM_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`flex-1 rounded-2xl border px-4 py-3 text-left transition-all sm:px-5 sm:py-3.5 ${
                activeCategory === cat.id
                  ? "border-primary bg-primary text-primary-foreground shadow-soft"
                  : "border-border bg-card text-foreground hover:border-primary/30"
              }`}
            >
              <span className="block font-heading text-base font-semibold sm:text-lg">
                {cat.title}
              </span>
              <span className={`mt-1 block text-body-sm ${activeCategory === cat.id ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                {cat.short}
              </span>
            </button>
          ))}
        </div>

        {/* Category description */}
        <p className="mx-auto mt-5 max-w-2xl text-center text-body leading-relaxed text-muted-foreground sm:mt-6 sm:text-body-lg">
          {PROGRAM_CATEGORIES.find((c) => c.id === activeCategory)?.description}
        </p>

        {/* FAQs for selected category */}
        <div className="mx-auto mt-8 max-w-3xl space-y-8 sm:mt-10 sm:space-y-10">
          {filteredPrograms.map((program) => (
            <div key={program.id}>
              <h2 className="font-heading text-h3 font-semibold text-petrol">
                {program.title}
              </h2>
              <div className="mt-3 divide-y divide-border border-y border-border sm:mt-4">
                {program.faqs.map((item, i) => (
                  <FAQItem key={i} item={item} defaultOpen={i === 0} />
                ))}
              </div>
            </div>
          ))}
        </div>

      </Container>
    </section>
  );
}

function FAQItem({ item, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-4 py-4 text-left focus-ring rounded-sm sm:gap-6 sm:py-5"
        aria-expanded={open}
      >
        <span className="font-heading text-base font-medium text-petrol">{item.q}</span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-petrol">
          {open ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        </span>
      </button>
      <div className={`grid transition-all duration-300 ${open ? "grid-rows-[1fr] pb-5 opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
        <p className="overflow-hidden text-base leading-relaxed text-muted-foreground">{item.a}</p>
      </div>
    </div>
  );
}