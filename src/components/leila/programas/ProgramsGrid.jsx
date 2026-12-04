import { Container, Card, CardHeader, CardBody } from "@/components/ds/index";
import { ArrowRight } from "lucide-react";
import PhotoPlaceholder from "../PhotoPlaceholder";
import { PROGRAMS } from "./programsData";

export default function ProgramsGrid({ category }) {
  const programs = category
    ? PROGRAMS.filter((p) => p.category === category)
    : PROGRAMS;

  return (
    <section className="bg-surface pb-14 sm:pb-16 lg:pb-20">
      <Container>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4 lg:gap-6">
          {programs.map((p, i) => (
            <Card
              key={p.id}
              variant="flat"
              className={`group overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover ${
                p.highlight ? "ring-2 ring-primary/30" : ""
              }`}
            >
              <div className="relative">
                <PhotoPlaceholder label={`Foto — ${p.title}`} aspect="aspect-[16/9]" className="rounded-none" />
                {p.badge && (
                  <span className="absolute left-4 top-4 inline-flex items-center rounded-full bg-success/10 px-2 py-0.5 font-heading text-[0.7rem] font-medium text-success-700">
                    {p.badge}
                  </span>
                )}
              </div>
              <CardHeader>
                <span className="font-heading text-sm font-medium text-muted-foreground">0{i + 1}</span>
                <h2 className="mt-2 font-heading text-xl font-semibold leading-snug text-petrol">{p.title}</h2>
              </CardHeader>
              <CardBody>
                <p className="text-body-sm leading-relaxed text-muted-foreground">{p.short}</p>
                <a
                  href={`#${p.id}`}
                  className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-sm font-heading text-body-sm font-semibold text-petrol transition-colors group-hover:text-primary focus-ring sm:mt-5"
                >
                  Conhecer este programa
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </a>
              </CardBody>
            </Card>
          ))}
        </div>
      </Container>
    </section>
  );
}