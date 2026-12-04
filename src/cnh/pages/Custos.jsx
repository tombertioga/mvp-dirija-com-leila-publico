import { useEffect, useState } from "react";
import { Loader2, CreditCard, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import CnhSeo from "@/cnh/components/conteudo/CnhSeo";
import CnhPublicHeader from "@/cnh/components/conteudo/CnhPublicHeader";
import CTAJornada from "@/cnh/components/conteudo/CTAJornada";
import AvisoConfiabilidade from "@/cnh/components/conteudo/AvisoConfiabilidade";
import CustoCard from "@/cnh/components/custos/CustoCard";

export default function Custos() {
  const [custos, setCustos] = useState([]);
  const [fontes, setFontes] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const lista = await base44.entities.CustoCNH.filter(
          { vigente: true },
          "servico",
          100
        );
        if (!mounted) return;
        setCustos(lista);

        const fonteIds = [...new Set(lista.map((c) => c.fonte_id).filter(Boolean))];
        const fonteMap = {};
        await Promise.all(
          fonteIds.map(async (fid) => {
            try {
              const f = await base44.entities.FonteOficial.get(fid);
              fonteMap[fid] = f;
            } catch {}
          })
        );
        if (mounted) setFontes(fonteMap);
      } catch {
        if (mounted) setLoadError(true);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => { mounted = false; };
  }, []);

  const taxasOficiais = custos.filter((c) => (c.tipo || "TAXA_OFICIAL") === "TAXA_OFICIAL");
  const custosVariaveis = custos.filter((c) => c.tipo === "CUSTO_VARIAVEL");

  return (
    <div className="min-h-screen bg-surface">
      <CnhSeo
        title="Custos | Minha Primeira CNH"
        description="Conheça as taxas e serviços oficiais, além dos custos que podem variar na primeira habilitação."
        path="/minha-primeira-cnh/custos"
      />
      <CnhPublicHeader />

      <main className="mx-auto max-w-3xl px-4 py-8 lg:px-6 lg:py-12">
        <h1 className="font-heading text-3xl font-bold leading-tight text-foreground sm:text-4xl">
          Custos
        </h1>
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
          Conheça as taxas oficiais e os custos que podem variar durante o
          processo da primeira habilitação.
        </p>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : loadError ? (
          <div className="mt-8 rounded-xl border border-warning/30 bg-card p-6 text-center" role="alert">
            <AlertCircle className="mx-auto h-8 w-8 text-warning" strokeWidth={1.5} />
            <p className="mt-3 text-sm text-muted-foreground">
              Não foi possível carregar os custos agora. Tente atualizar a página; não interprete esta falha como ausência de taxas cadastradas.
            </p>
          </div>
        ) : custos.length === 0 ? (
          <div className="mt-8 rounded-xl border border-border bg-card p-8 text-center">
            <CreditCard className="mx-auto h-10 w-10 text-muted-foreground" strokeWidth={1.5} />
            <p className="mt-3 text-sm text-muted-foreground">
              Nenhuma informação de custo disponível no momento.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-10">
            {taxasOficiais.length > 0 && (
              <section>
                <h2 className="font-heading text-lg font-bold text-foreground">
                  Taxas e Serviços Oficiais
                </h2>
                <div className="mt-4 space-y-4">
                  {taxasOficiais.map((c) => (
                    <CustoCard
                      key={c.id}
                      custo={c}
                      fonte={c.fonte_id ? fontes[c.fonte_id] : null}
                    />
                  ))}
                </div>
              </section>
            )}

            {custosVariaveis.length > 0 && (
              <section>
                <h2 className="font-heading text-lg font-bold text-foreground">
                  Custos que podem variar
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Os custos variáveis dependem do profissional ou estabelecimento escolhido.
                </p>
                <div className="mt-4 space-y-4">
                  {custosVariaveis.map((c) => (
                    <CustoCard
                      key={c.id}
                      custo={c}
                      fonte={c.fonte_id ? fontes[c.fonte_id] : null}
                    />
                  ))}
                </div>
              </section>
            )}

            <div className="flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/5 p-4">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" strokeWidth={1.8} />
              <p className="text-sm leading-relaxed text-muted-foreground">
                Os valores apresentados são orientativos e podem ser alterados pelos órgãos
                responsáveis. Não apresentamos um custo total da CNH nesta fase.
              </p>
            </div>
          </div>
        )}

        <div className="mt-8">
          <AvisoConfiabilidade />
        </div>

        <div className="mt-8">
          <CTAJornada />
        </div>
      </main>
    </div>
  );
}