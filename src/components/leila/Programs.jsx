import { Link } from "react-router-dom";
import { GraduationCap, Car, ArrowRight } from "lucide-react";
import { Container } from "@/components/ds/index";

const CATEGORIES = [
  {
    id: "primeira",
    icon: GraduationCap,
    title: "1ª Habilitação",
    text: "Nunca dirigi ou estou começando do zero. Quero tirar a CNH com calma e segurança.",
    programs: ["Primeira Habilitação", "Exame Prático"],
  },
  {
    id: "habilitado",
    icon: Car,
    title: "Já Habilitado",
    text: "Já tenho CNH e quero superar o medo de dirigir ou aperfeiçoar minha direção.",
    programs: ["Medo de Dirigir", "Aperfeiçoamento"],
  },
];

export default function Programs() {
  return (
    <section id="programas" className="bg-surface py-12 sm:py-16 lg:py-20">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Programas
          </span>
          <h2 className="mt-3 font-heading text-3xl font-semibold leading-tight text-petrol sm:text-4xl">
            Em que momento da sua habilitação você está?
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:mt-4 sm:text-lg">
            Escolha a opção que melhor representa o seu momento e veja os
            programas detalhados.
          </p>
        </div>

        <div className="mx-auto mt-8 grid max-w-4xl grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-6 lg:gap-8">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              to={`/programas?cat=${cat.id}`}
              className="group flex flex-col rounded-3xl bg-card p-5 shadow-[0_1px_0_0_rgba(11,61,71,0.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-20px_rgba(11,61,71,0.18)] sm:p-6 lg:p-8"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface text-petrol">
                <cat.icon className="h-6 w-6" strokeWidth={1.6} />
              </span>
              <h3 className="mt-6 font-heading text-2xl font-semibold leading-snug text-petrol">
                {cat.title}
              </h3>
              <p className="mt-3 flex-1 text-base leading-relaxed text-muted-foreground">
                {cat.text}
              </p>
              <ul className="mt-5 space-y-1.5">
                {cat.programs.map((p) => (
                  <li key={p} className="text-body-sm font-medium text-petrol/70">
                    · {p}
                  </li>
                ))}
              </ul>
              <span className="mt-6 inline-flex items-center gap-2 font-heading text-body-sm font-semibold text-petrol transition-colors group-hover:text-primary">
                Ver programas
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={1.75} />
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            to="/duvidas"
            className="font-heading text-body-sm font-semibold text-petrol underline-offset-4 transition-colors hover:text-primary hover:underline"
          >
            Ver dúvidas frequentes
          </Link>
        </div>
      </Container>
    </section>
  );
}