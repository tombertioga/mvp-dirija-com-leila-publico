import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import CnhSeo from "@/cnh/components/conteudo/CnhSeo";
import CnhPublicHeader from "@/cnh/components/conteudo/CnhPublicHeader";
import BuscaInput from "@/cnh/components/conteudo/BuscaInput";
import ProblemaCard from "@/cnh/components/problemas/ProblemaCard";
import ProblemaVazio from "@/cnh/components/problemas/ProblemaVazio";
import CTAJornada from "@/cnh/components/conteudo/CTAJornada";
import { buscarProblemas } from "@/cnh/lib/buscaProblemas";

const EXEMPLOS = [
  "não consigo agendar",
  "curso não aparece",
  "não consigo entrar",
  "fui reprovado",
  "não encontrei horário",
];

export default function Problemas() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [resultados, setResultados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [buscou, setBuscou] = useState(false);
  const [termoAtual, setTermoAtual] = useState("");

  const q = searchParams.get("q") || "";

  const executarBusca = useCallback(async (termo) => {
    setLoading(true);
    setBuscou(true);
    setTermoAtual(termo);
    try {
      const res = await buscarProblemas(termo, 20);
      setResultados(res);
    } catch {
      setResultados([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    executarBusca(q);
  }, [q, executarBusca]);

  const handleSubmit = (termo) => {
    setSearchParams({ q: termo });
  };

  const handleSugestao = (sug) => {
    setSearchParams({ q: sug });
  };

  return (
    <div className="min-h-screen bg-surface">
      <CnhSeo
        title="Deu algum problema? | Minha Primeira CNH"
        description="Encontre uma orientação para as situações mais comuns da primeira habilitação em São Paulo."
        path="/minha-primeira-cnh/problemas"
      />
      <CnhPublicHeader />

      <main className="mx-auto max-w-3xl px-4 py-8 lg:px-6 lg:py-12">
        <h1 className="font-heading text-3xl font-bold leading-tight text-foreground sm:text-4xl">
          Deu algum problema?
        </h1>
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
          Encontre uma orientação para as situações mais comuns da primeira
          habilitação.
        </p>

        <div className="mt-6">
          <BuscaInput
            onSubmit={handleSubmit}
            placeholder="Descreva o que aconteceu..."
            initialValue={q}
            large
          />
        </div>

        {!q && (
          <div className="mt-4 flex flex-wrap gap-2">
            {EXEMPLOS.map((ex) => (
              <button
                key={ex}
                onClick={() => handleSugestao(ex)}
                className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground/70 transition-colors hover:border-primary/30 hover:text-primary focus-ring"
              >
                {ex}
              </button>
            ))}
          </div>
        )}

        <div className="mt-8">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : resultados.length > 0 ? (
            <div className="space-y-4">
              {buscou && termoAtual && (
                <p className="text-sm text-muted-foreground">
                  {resultados.length} resultado{resultados.length !== 1 ? "s" : ""} para{" "}
                  <span className="font-semibold text-foreground">"{termoAtual}"</span>
                </p>
              )}
              {resultados.map((p) => (
                <ProblemaCard key={p.id} problema={p} />
              ))}
            </div>
          ) : (
            <ProblemaVazio termo={termoAtual} onSugestaoClick={handleSugestao} />
          )}
        </div>

        <div className="mt-12">
          <CTAJornada />
        </div>
      </main>
    </div>
  );
}