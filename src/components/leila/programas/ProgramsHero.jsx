import { Container } from "@/components/ds/index";
import { Award } from "lucide-react";
import { useSiteConfig } from "@/lib/SiteConfigContext";

export default function ProgramsHero() {
  const { site } = useSiteConfig();

  return (
    <section id="topo" className="bg-surface pt-24 pb-10 sm:pt-28 sm:pb-12 lg:pt-32 lg:pb-14">
      <Container>
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-caption font-medium uppercase tracking-[0.16em] text-petrol shadow-card">
            <Award className="h-4 w-4" strokeWidth={1.6} />
            Mais de 12 anos ajudando alunos em {site.city}
          </span>

          <p className="mt-4 text-body-lg leading-relaxed text-muted-foreground sm:mt-5">
            Você não precisa aprender sozinho.
          </p>

          <h1 className="mt-2 font-heading text-[2.25rem] font-bold leading-[1.1] tracking-tight text-petrol text-balance sm:text-h1">
            Em que momento da sua habilitação você está?
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-body leading-relaxed text-muted-foreground text-pretty sm:mt-5 sm:text-body-lg">
            Cada aluno possui uma necessidade diferente. Escolha a opção que
            melhor representa o seu momento.
          </p>
        </div>
      </Container>
    </section>
  );
}