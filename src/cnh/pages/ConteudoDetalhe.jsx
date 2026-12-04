import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Loader2, ChevronLeft, ExternalLink, MapPin } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { base44 } from "@/api/base44Client";
import CnhSeo from "@/cnh/components/conteudo/CnhSeo";
import CnhPublicHeader from "@/cnh/components/conteudo/CnhPublicHeader";
import Breadcrumb from "@/cnh/components/conteudo/Breadcrumb";
import TipoBadge from "@/cnh/components/conteudo/TipoBadge";
import FonteOficialBlock from "@/cnh/components/conteudo/FonteOficialBlock";
import AvisoConfiabilidade from "@/cnh/components/conteudo/AvisoConfiabilidade";
import AcompanhamentoOficial from "@/cnh/components/conteudo/AcompanhamentoOficial";
import ConteudoRelacionado from "@/cnh/components/conteudo/ConteudoRelacionado";
import FeedbackWidget from "@/cnh/components/conteudo/FeedbackWidget";
import CTAJornada from "@/cnh/components/conteudo/CTAJornada";
import { CATEGORIA_LABELS, formatarData } from "@/cnh/lib/conteudoMetadata";
import { getConteudoBySlug, getConteudosRelacionados } from "@/cnh/lib/buscaConteudo";
import { resolverFonteOficial } from "@/cnh/lib/cnhApi";

export default function ConteudoDetalhe() {
  const { slug } = useParams();
  const [conteudo, setConteudo] = useState(null);
  const [fonte, setFonte] = useState(null);
  const [etapa, setEtapa] = useState(null);
  const [relacionados, setRelacionados] = useState([]);
  const [authed, setAuthed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setConteudo(null);
    setFonte(null);
    setEtapa(null);
    setRelacionados([]);

    (async () => {
      const isAuthed = await base44.auth.isAuthenticated().catch(() => false);
      if (!mounted) return;
      setAuthed(isAuthed);

      const c = await getConteudoBySlug(slug).catch(() => null);
      if (!mounted) return;
      setConteudo(c);
      if (!c) { setLoading(false); return; }

      const promises = [];

      if (c.fonte_principal_id) {
        promises.push(
          resolverFonteOficial(c.fonte_principal_id)
            .then((resolved) => { if (mounted) setFonte(resolved); })
        );
      }

      if (isAuthed && c.etapa_id) {
        promises.push(
          base44.entities.EtapaCNH.get(c.etapa_id)
            .then(setEtapa).catch(() => {})
        );
      }

      promises.push(
        getConteudosRelacionados(c, 6).then(setRelacionados).catch(() => {})
      );

      await Promise.all(promises);
      if (mounted) setLoading(false);
    })();

    return () => { mounted = false; };
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!conteudo) {
    return (
      <div className="min-h-screen bg-surface">
        <CnhPublicHeader />
        <main className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h1 className="font-heading text-2xl font-bold text-foreground">
            Conteúdo não encontrado
          </h1>
          <p className="mt-3 text-muted-foreground">
            O conteúdo que você procura não está disponível ou foi movido.
          </p>
          <Link
            to="/minha-primeira-cnh/duvidas"
            className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline focus-ring rounded-lg"
          >
            <ChevronLeft className="h-4 w-4" /> Voltar para a Central de Ajuda
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      <CnhSeo
        title={conteudo.meta_title || `${conteudo.titulo} | Minha Primeira CNH`}
        description={conteudo.meta_description || conteudo.resumo || conteudo.titulo}
        path={`/minha-primeira-cnh/duvidas/${conteudo.slug}`}
        noindex={!conteudo.indexavel}
        ogTitle={conteudo.og_title || conteudo.titulo}
        ogDescription={conteudo.og_description || conteudo.resumo}
      />
      <CnhPublicHeader />

      <main className="mx-auto max-w-3xl px-4 py-8 lg:px-6 lg:py-12">
        <Breadcrumb
          items={[
            { label: "Minha Primeira CNH", to: "/minha-primeira-cnh" },
            { label: "Central de Ajuda", to: "/minha-primeira-cnh/duvidas" },
            { label: conteudo.titulo },
          ]}
        />

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <TipoBadge tipo={conteudo.tipo} />
          {conteudo.categoria_cnh && conteudo.categoria_cnh !== "TODAS" && (
            <span className="text-xs font-medium text-muted-foreground">
              {CATEGORIA_LABELS[conteudo.categoria_cnh] || conteudo.categoria_cnh}
            </span>
          )}
        </div>

        <h1 className="mt-3 font-heading text-2xl font-bold leading-tight text-foreground sm:text-3xl">
          {conteudo.titulo}
        </h1>

        {conteudo.resumo && (
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            {conteudo.resumo}
          </p>
        )}

        {/* Etapa relacionada */}
        {etapa && (
          <div className="mt-6 flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-3">
            <MapPin className="h-4 w-4 text-primary" strokeWidth={1.8} />
            <span className="text-sm text-muted-foreground">
              Relacionado à etapa:{" "}
              <span className="font-semibold text-foreground">{etapa.titulo}</span>
            </span>
          </div>
        )}

        {/* Conteúdo principal */}
        {conteudo.conteudo && (
          <div className="mt-8 space-y-4 text-base leading-relaxed text-foreground">
            <ReactMarkdown
              components={{
                h2: ({ node, ...props }) => <h2 className="font-heading text-xl font-bold mt-6" {...props} />,
                h3: ({ node, ...props }) => <h3 className="font-heading text-lg font-semibold mt-4" {...props} />,
                p: ({ node, ...props }) => <p className="text-muted-foreground" {...props} />,
                a: ({ node, ...props }) => <a className="text-primary underline" target="_blank" rel="noopener noreferrer" {...props} />,
                ul: ({ node, ...props }) => <ul className="list-disc pl-6 space-y-1" {...props} />,
                ol: ({ node, ...props }) => <ol className="list-decimal pl-6 space-y-1" {...props} />,
                strong: ({ node, ...props }) => <strong className="font-semibold text-foreground" {...props} />,
              }}
            >
              {conteudo.conteudo}
            </ReactMarkdown>
          </div>
        )}

        {/* Relação com a jornada */}
        {authed && etapa && (
          <div className="mt-6 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-muted-foreground">
            Esta informação está relacionada a uma etapa da sua jornada.{" "}
            <Link to="/minha-primeira-cnh/jornada" className="font-semibold text-primary hover:underline">
              Ver minha jornada
            </Link>
          </div>
        )}

        {/* Fonte oficial */}
        {fonte && (
          <div className="mt-8">
            <FonteOficialBlock fonte={fonte} />
          </div>
        )}

        {/* Data de verificação */}
        {conteudo.data_verificacao && (
          <p className="mt-4 text-xs text-muted-foreground">
            Última verificação: {formatarData(conteudo.data_verificacao)}
          </p>
        )}

        {/* Avisos */}
        <div className="mt-8">
          <AvisoConfiabilidade />
        </div>

        {/* Acompanhamento oficial */}
        <div className="mt-6">
          <AcompanhamentoOficial />
        </div>

        {/* Feedback */}
        <div className="mt-8">
          <FeedbackWidget conteudoId={conteudo.id} autenticado={authed} />
        </div>

        {/* Conteúdos relacionados */}
        {relacionados.length > 0 && (
          <div className="mt-12">
            <ConteudoRelacionado conteudos={relacionados} />
          </div>
        )}

        {/* CTA */}
        <div className="mt-12">
          <CTAJornada />
        </div>
      </main>
    </div>
  );
}