import { useEffect, useState } from "react";
import { Loader2, Globe } from "lucide-react";
import { base44 } from "@/api/base44Client";
import CnhSeo from "@/cnh/components/conteudo/CnhSeo";
import CnhPublicHeader from "@/cnh/components/conteudo/CnhPublicHeader";
import CTAJornada from "@/cnh/components/conteudo/CTAJornada";
import LinkCard from "@/cnh/components/links/LinkCard";

export default function LinksOficiais() {
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    base44.entities.LinkOficial.filter({ ativo: true }, "ordem", 100)
      .then((res) => {
        if (mounted) setLinks(res || []);
      })
      .catch(() => {
        if (mounted) setLinks([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => { mounted = false; };
  }, []);

  const agrupado = links.reduce((acc, link) => {
    const cat = link.categoria || "Outros";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(link);
    return acc;
  }, {});

  const categorias = Object.keys(agrupado).sort();

  return (
    <div className="min-h-screen bg-surface">
      <CnhSeo
        title="Links Oficiais | Minha Primeira CNH"
        description="Acesse os sites oficiais dos órgãos responsáveis pela primeira habilitação em São Paulo."
        path="/minha-primeira-cnh/links"
      />
      <CnhPublicHeader />

      <main className="mx-auto max-w-3xl px-4 py-8 lg:px-6 lg:py-12">
        <h1 className="font-heading text-3xl font-bold leading-tight text-foreground sm:text-4xl">
          Links Oficiais
        </h1>
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
          Acesse os sites oficiais dos órgãos responsáveis pela primeira
          habilitação.
        </p>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : links.length === 0 ? (
          <div className="mt-8 rounded-xl border border-border bg-card p-8 text-center">
            <Globe className="mx-auto h-10 w-10 text-muted-foreground" strokeWidth={1.5} />
            <p className="mt-3 text-sm text-muted-foreground">
              Nenhum link disponível no momento.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-10">
            {categorias.map((cat) => (
              <section key={cat}>
                <h2 className="font-heading text-lg font-bold text-foreground">
                  {cat}
                </h2>
                <div className="mt-4 space-y-4">
                  {agrupado[cat].map((link) => (
                    <LinkCard key={link.id} link={link} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        <div className="mt-8">
          <CTAJornada />
        </div>
      </main>
    </div>
  );
}