import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { SectionHeading } from "@/components/ds/index";

const GUIDES = [
  { title: "Como é o exame prático", to: "/programas#programa-exame" },
  { title: "Dicas de baliza", to: "/programas" },
  { title: "Medo de dirigir", to: "/programas#programa-medo" },
];

export default function GuideNextGuides() {
  return (
    <section id="proximos" className="py-12 lg:py-16 border-b border-border scroll-mt-24">
      <SectionHeading eyebrow="Próximos guias" title="Continue aprendendo." />
      <ul className="mt-8 border-y border-border">
        {GUIDES.map((g) => (
          <li key={g.title}>
            <Link to={g.to} className="group flex items-center justify-between gap-4 py-5 focus-ring rounded-sm">
              <span className="font-heading text-body font-medium text-petrol">
                <span className="mr-2 text-primary/60">→</span>
                {g.title}
              </span>
              <ChevronRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-petrol" strokeWidth={1.75} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}