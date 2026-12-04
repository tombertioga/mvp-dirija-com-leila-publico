import { Container, SectionHeading, Card, CardHeader, CardBody } from "@/components/ds/index";
import { Heart, ShieldCheck, User, TrendingUp, Users, ClipboardCheck } from "lucide-react";

/**
 * Bloco 3 — Método de ensino e diferenciais.
 * Consolida pilares de ensino, valores, missão e motivos para escolher a Leila
 * em uma única seção, eliminando conceitos equivalentes repetidos.
 */
const PILLARS = [
  { icon: Heart, title: "Paciência", text: "Cada pessoa aprende no seu tempo. A aula acompanha o seu ritmo, sem atropelar." },
  { icon: ShieldCheck, title: "Segurança e confiança", text: "Prática responsável e direção defensiva desde a primeira aula. A confiança é construída aos poucos, com transparência." },
  { icon: User, title: "Atendimento personalizado", text: "Um plano de aulas pensado para o seu momento e objetivo. Você fala comigo, não com uma empresa." },
  { icon: TrendingUp, title: "Evolução no seu ritmo", text: "Avançamos conforme você ganha confiança, nunca antes disso." },
  { icon: Users, title: "Respeito", text: "Ao aluno, ao trânsito e ao tempo de cada pessoa." },
  { icon: ClipboardCheck, title: "Organização e compromisso", text: "Planejamento claro em cada etapa, com dedicação real à sua evolução ao volante." },
];

export default function TeachingPillars() {
  return (
    <section id="ensinar" className="bg-background py-16 lg:py-24">
      <Container>
        <SectionHeading
          eyebrow="Minha forma de ensinar"
          title="O que guia cada aula."
          description="Ajudar cada pessoa a dirigir com confiança, segurança e tranquilidade — respeitando o tempo de cada uma."
        />
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {PILLARS.map((p) => (
            <Card key={p.title} variant="outlined">
              <CardHeader>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface text-petrol">
                  <p.icon className="h-5 w-5" strokeWidth={1.6} />
                </span>
                <h3 className="mt-4 font-heading text-lg font-semibold text-petrol">{p.title}</h3>
              </CardHeader>
              <CardBody>
                <p className="text-body-sm leading-relaxed text-muted-foreground">{p.text}</p>
              </CardBody>
            </Card>
          ))}
        </div>
      </Container>
    </section>
  );
}