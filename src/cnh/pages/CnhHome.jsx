import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Car, ChevronRight, ShieldCheck, AlertCircle, HelpCircle, FileText, CreditCard, Globe, AlertTriangle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import CnhSeo from "@/cnh/components/conteudo/CnhSeo";
import BuscaInput from "@/cnh/components/conteudo/BuscaInput";

const EXEMPLOS = [
  "Como criar minha conta gov.br?",
  "Preciso de autoescola?",
  "Como funciona a prova teórica?",
  "Quanto custa tirar a CNH?",
];

export default function CnhHome() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    base44.auth.isAuthenticated().then((authed) => {
      if (authed) navigate("/minha-primeira-cnh/dashboard", { replace: true });
      else setChecking(false);
    });
  }, [navigate]);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <Car className="h-8 w-8 animate-pulse text-primary" />
      </div>
    );
  }

  const irParaBusca = (termo) => {
    navigate(`/minha-primeira-cnh/duvidas?q=${encodeURIComponent(termo)}`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-surface to-white">
      <CnhSeo
        title="Minha Primeira CNH | Leila Instrutora"
        description="Guia passo a passo para quem vai tirar a primeira habilitação em São Paulo. Acompanhe cada etapa, tire dúvidas e organize sua jornada."
        path="/minha-primeira-cnh"
      />

      <header className="px-6 pt-8">
        <div className="mx-auto flex max-w-md items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Car className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <span className="font-heading text-lg font-bold text-foreground">
            Minha Primeira CNH
          </span>
        </div>
      </header>

      <main className="flex flex-1 flex-col justify-center px-6 py-10">
        <div className="mx-auto max-w-md">
          <h1 className="font-heading text-3xl font-bold leading-tight text-foreground sm:text-4xl">
            Vai tirar sua primeira CNH?
          </h1>
          <p className="mt-2 text-sm font-medium text-primary">
            Guia passo a passo para quem vai tirar a primeira habilitação em São Paulo.
          </p>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Descubra o que você precisa fazer, acompanhe cada etapa e saiba qual
            é o próximo passo.
          </p>

          {/* Central de Ajuda — busca */}
          <div className="mt-8 rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-primary" strokeWidth={1.8} />
              <h2 className="font-heading text-base font-bold text-foreground">
                Precisa de ajuda com sua primeira CNH?
              </h2>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Digite sua dúvida...
            </p>
            <div className="mt-3">
              <BuscaInput onSubmit={irParaBusca} placeholder="Digite sua dúvida..." />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {EXEMPLOS.map((ex) => (
                <button
                  key={ex}
                  onClick={() => irParaBusca(ex)}
                  className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground/70 transition-colors hover:border-primary/30 hover:text-primary focus-ring"
                >
                  {ex}
                </button>
              ))}
            </div>
            <Link
              to="/minha-primeira-cnh/duvidas"
              className="mt-3 block text-center text-sm font-semibold text-primary hover:underline focus-ring rounded-lg"
            >
              Ver todas as dúvidas
            </Link>
          </div>

          {/* Recursos */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <Link
              to="/minha-primeira-cnh/problemas"
              className="flex min-h-[72px] flex-col justify-center rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30 focus-ring"
            >
              <AlertTriangle className="h-5 w-5 text-warning" strokeWidth={1.8} />
              <span className="mt-2 text-sm font-semibold text-foreground">Problemas</span>
            </Link>
            <Link
              to="/minha-primeira-cnh/documentos"
              className="flex min-h-[72px] flex-col justify-center rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30 focus-ring"
            >
              <FileText className="h-5 w-5 text-primary" strokeWidth={1.8} />
              <span className="mt-2 text-sm font-semibold text-foreground">Documentos</span>
            </Link>
            <Link
              to="/minha-primeira-cnh/custos"
              className="flex min-h-[72px] flex-col justify-center rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30 focus-ring"
            >
              <CreditCard className="h-5 w-5 text-primary" strokeWidth={1.8} />
              <span className="mt-2 text-sm font-semibold text-foreground">Custos</span>
            </Link>
            <Link
              to="/minha-primeira-cnh/links"
              className="flex min-h-[72px] flex-col justify-center rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30 focus-ring"
            >
              <Globe className="h-5 w-5 text-primary" strokeWidth={1.8} />
              <span className="mt-2 text-sm font-semibold text-foreground">Links Oficiais</span>
            </Link>
          </div>

          <div className="mt-6 space-y-5">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Primeira vez aqui?
              </p>
              <Link
                to="/minha-primeira-cnh/login"
                className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-primary px-6 font-heading font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary/90 focus-ring"
              >
                Começar minha jornada
                <ChevronRight className="ml-2 h-5 w-5" />
              </Link>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Já tem conta?
              </p>
              <Link
                to="/minha-primeira-cnh/login"
                className="flex min-h-[52px] w-full items-center justify-center rounded-xl border border-border bg-card px-6 font-heading font-semibold text-foreground transition-colors hover:bg-surface focus-ring"
              >
                Já tenho uma conta
              </Link>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Seu progresso fica salvo na sua conta para você poder voltar depois.
            </p>
            <Link
              to="/minha-primeira-cnh/como-tirar-primeira-cnh"
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl text-sm font-semibold text-primary transition-colors hover:text-primary/80 focus-ring"
            >
              Como tirar a primeira CNH passo a passo
            </Link>
          </div>

          <div className="mt-8 flex items-start gap-3 rounded-xl border border-border bg-card p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.8} />
            <p className="text-sm leading-relaxed text-muted-foreground">
              Informações orientativas. Os procedimentos oficiais são realizados
              diretamente nos canais dos órgãos responsáveis.
            </p>
          </div>

          <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-success" strokeWidth={1.8} />
            <span>Seus dados ficam salvos na sua conta.</span>
          </div>
        </div>
      </main>

      <footer className="px-6 pb-8 text-center">
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} Minha Primeira CNH · Leila Instrutora
        </p>
      </footer>
    </div>
  );
}