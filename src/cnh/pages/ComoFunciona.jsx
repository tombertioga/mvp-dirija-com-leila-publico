import { Link } from "react-router-dom";
import { ChevronRight, Map, FileText, Car, ShieldCheck, AlertCircle } from "lucide-react";
import CnhSeo from "@/cnh/components/conteudo/CnhSeo";
import CnhPublicHeader from "@/cnh/components/conteudo/CnhPublicHeader";
import CTAJornada from "@/cnh/components/conteudo/CTAJornada";
import AvisoConfiabilidade from "@/cnh/components/conteudo/AvisoConfiabilidade";

const TOPICOS = [
  {
    icon: Map,
    titulo: "Por onde começar",
    texto: "O processo começa com o cadastro e a verificação dos requisitos básicos. A plataforma ajuda você a entender o que precisa antes de iniciar.",
  },
  {
    icon: FileText,
    titulo: "As grandes etapas",
    texto: "Da documentação inicial aos exames, cada etapa tem um objetivo. Algumas são sequenciais, outras podem ser feitas em paralelo.",
  },
  {
    icon: Car,
    titulo: "Depende da sua situação",
    texto: "O caminho pode variar conforme a categoria, sua cidade e sua formação anterior. A plataforma se adapta ao seu caso.",
  },
  {
    icon: ShieldCheck,
    titulo: "Processo oficial",
    texto: "O processo de habilitação é conduzido pelos órgãos de trânsito competentes. A plataforma serve para orientar e organizar.",
  },
];

export default function ComoFunciona() {
  return (
    <div className="min-h-screen bg-surface">
      <CnhSeo
        title="Como funciona a primeira habilitação? | Minha Primeira CNH"
        description="Entenda de maneira simples como funciona o processo para tirar sua primeira CNH em São Paulo."
        path="/minha-primeira-cnh/como-funciona"
      />
      <CnhPublicHeader />

      <main className="mx-auto max-w-3xl px-4 py-8 lg:px-6 lg:py-12">
        <h1 className="font-heading text-3xl font-bold leading-tight text-foreground sm:text-4xl">
          Como funciona a primeira habilitação?
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          O processo para obter sua primeira CNH envolve várias etapas, desde a
          documentação inicial até a emissão da carteira. Esta página explica de
          maneira simples como tudo funciona.
        </p>

        <div className="mt-8 space-y-4">
          {TOPICOS.map((topico) => {
            const Icon = topico.icon;
            return (
              <div key={topico.titulo} className="rounded-xl border border-border bg-card p-5 lg:p-6">
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" strokeWidth={1.8} />
                  </span>
                  <div>
                    <h2 className="font-heading text-lg font-bold text-foreground">
                      {topico.titulo}
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {topico.texto}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8">
          <AvisoConfiabilidade />
        </div>

        <div className="mt-8">
          <CTAJornada />
        </div>

        <div className="mt-6 text-center">
          <Link
            to="/minha-primeira-cnh/duvidas"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline focus-ring rounded-lg"
          >
            Ir para a Central de Ajuda
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </main>
    </div>
  );
}