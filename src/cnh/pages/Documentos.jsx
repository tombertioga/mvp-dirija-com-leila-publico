import { useEffect, useState } from "react";
import { Loader2, FileText } from "lucide-react";
import { base44 } from "@/api/base44Client";
import CnhSeo from "@/cnh/components/conteudo/CnhSeo";
import CnhPublicHeader from "@/cnh/components/conteudo/CnhPublicHeader";
import CTAJornada from "@/cnh/components/conteudo/CTAJornada";
import AvisoConfiabilidade from "@/cnh/components/conteudo/AvisoConfiabilidade";
import DocumentoCard from "@/cnh/components/documentos/DocumentoCard";
import { CATEGORIA_LABELS } from "@/cnh/lib/conteudoMetadata";
import { resolverFonteOficial } from "@/cnh/lib/cnhApi";

const ORDEM_CATEGORIAS = ["TODAS", "A", "B", "A_B"];

export default function Documentos() {
  const [documentos, setDocumentos] = useState([]);
  const [fontes, setFontes] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const docs = await base44.entities.DocumentoCNH.filter(
          { publicado: true },
          "nome",
          100
        );
        if (!mounted) return;
        setDocumentos(docs);

        const referenciasFonte = [...new Set(docs.map((d) => d.fonte_id).filter(Boolean))];
        const fonteMap = {};
        await Promise.all(
          referenciasFonte.map(async (referencia) => {
            const fonte = await resolverFonteOficial(referencia);
            if (fonte) fonteMap[referencia] = fonte;
          })
        );
        if (mounted) setFontes(fonteMap);
      } catch {
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => { mounted = false; };
  }, []);

  const agrupado = ORDEM_CATEGORIAS.map((cat) => ({
    categoria: cat,
    label: CATEGORIA_LABELS[cat] || cat,
    docs: documentos.filter((d) => (d.categoria_cnh || "TODAS") === cat),
  })).filter((g) => g.docs.length > 0);

  return (
    <div className="min-h-screen bg-surface">
      <CnhSeo
        title="Documentos | Minha Primeira CNH"
        description="Conheça os documentos necessários para cada etapa da primeira habilitação em São Paulo."
        path="/minha-primeira-cnh/documentos"
      />
      <CnhPublicHeader />

      <main className="mx-auto max-w-3xl px-4 py-8 lg:px-6 lg:py-12">
        <h1 className="font-heading text-3xl font-bold leading-tight text-foreground sm:text-4xl">
          Documentos
        </h1>
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
          Conheça os documentos necessários para cada etapa da primeira
          habilitação.
        </p>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : documentos.length === 0 ? (
          <div className="mt-8 rounded-xl border border-border bg-card p-8 text-center">
            <FileText className="mx-auto h-10 w-10 text-muted-foreground" strokeWidth={1.5} />
            <p className="mt-3 text-sm text-muted-foreground">
              Nenhum documento disponível no momento.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-10">
            {agrupado.map((grupo) => (
              <section key={grupo.categoria}>
                <h2 className="font-heading text-lg font-bold text-foreground">
                  {grupo.label}
                </h2>
                <div className="mt-4 space-y-4">
                  {grupo.docs.map((doc) => (
                    <DocumentoCard
                      key={doc.id}
                      documento={doc}
                      fonte={doc.fonte_id ? fontes[doc.fonte_id] : null}
                    />
                  ))}
                </div>
              </section>
            ))}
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