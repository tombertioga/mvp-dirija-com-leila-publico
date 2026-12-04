import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import CnhSeo from "@/cnh/components/conteudo/CnhSeo";
import CnhPublicHeader from "@/cnh/components/conteudo/CnhPublicHeader";
import BuscaInput from "@/cnh/components/conteudo/BuscaInput";
import ResultadoCard from "@/cnh/components/conteudo/ResultadoCard";
import ResultadoVazio from "@/cnh/components/conteudo/ResultadoVazio";
import CTAJornada from "@/cnh/components/conteudo/CTAJornada";
import { buscarConteudos } from "@/cnh/lib/buscaConteudo";

export default function CentralAjuda() {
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
      const res = await buscarConteudos(termo, 20);
      setResultados(res);
    } catch {
      setResultados([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (q) {
      executarBusca(q);
    } else {
      executarBusca("");
    }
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
        title="Central de Ajuda | Minha Primeira CNH"
        description="Encontre respostas simples para as principais dúvidas da primeira habilitação em São Paulo."
        path="/minha-primeira-cnh/duvidas"
      />
      <CnhPublicHeader />

      <main className="mx-auto max-w-3xl px-4 py-8 lg:px-6 lg:py-12">
        <h1 className="font-heading text-3xl font-bold leading-tight text-foreground sm:text-4xl">
          Central de Ajuda
        </h1>
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
          Encontre respostas simples para as principais dúvidas da primeira
          habilitação em São Paulo.
        </p>

        <div className="mt-6">
          <BuscaInput
            onSubmit={handleSubmit}
            placeholder="Digite sua dúvida ou o que está tentando fazer"
            initialValue={q}
            large
          />
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : resultados.length > 0 ? (
            <div className="space-y-4">
              {buscou && termoAtual && (
                <p className="text-sm text-muted-foreground">
                  {resultados.length} resultado{resultados.length !== 1 ? "s" : ""} para
                  {" "}
                  <span className="font-semibold text-foreground">"{termoAtual}"</span>
                </p>
              )}
              {resultados.map((c) => (
                <ResultadoCard key={c.id} conteudo={c} />
              ))}
            </div>
          ) : (
            <ResultadoVazio termo={termoAtual} onSugestaoClick={handleSugestao} />
          )}
        </div>

        <div className="mt-12">
          <CTAJornada />
        </div>
      </main>
    </div>
  );
}