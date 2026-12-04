import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Loader2, ChevronLeft, MapPin, AlertTriangle, ListChecks, Building2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { base44 } from "@/api/base44Client";
import CnhSeo from "@/cnh/components/conteudo/CnhSeo";
import CnhPublicHeader from "@/cnh/components/conteudo/CnhPublicHeader";
import Breadcrumb from "@/cnh/components/conteudo/Breadcrumb";
import FonteOficialBlock from "@/cnh/components/conteudo/FonteOficialBlock";
import AvisoConfiabilidade from "@/cnh/components/conteudo/AvisoConfiabilidade";
import CTAJornada from "@/cnh/components/conteudo/CTAJornada";
import { formatarData } from "@/cnh/lib/conteudoMetadata";
import { getProblemaBySlug, getProblemasRelacionados } from "@/cnh/lib/buscaProblemas";
import { resolverFonteOficial } from "@/cnh/lib/cnhApi";
import ProblemaCard from "@/cnh/components/problemas/ProblemaCard";

export default function ProblemaDetalhe() {
  const { slug } = useParams();
  const [problema, setProblema] = useState(null);
  const [fonte, setFonte] = useState(null);
  const [etapa, setEtapa] = useState(null);
  const [relacionados, setRelacionados] = useState([]);
  const [authed, setAuthed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setProblema(null);
    setFonte(null);
    setEtapa(null);
    setRelacionados([]);

    (async () => {
      const isAuthed = await base44.auth.isAuthenticated().catch(() => false);
      if (!mounted) return;
      setAuthed(isAuthed);

      const p = await getProblemaBySlug(slug).catch(() => null);
      if (!mounted) return;
      setProblema(p);
      if (!p) { setLoading(false); return; }

      const promises = [];

      if (p.fonte_principal_id) {
        promises.push(
          resolverFonteOficial(p.fonte_principal_id)
            .then((resolved) => { if (mounted) setFonte(resolved); })
        );
      }

      if (isAuthed && p.etapa_id) {
        promises.push(
          base44.entities.EtapaCNH.get(p.etapa_id)
            .then(setEtapa).catch(() => {})
        );
      }

      promises.push(
        getProblemasRelacionados(p, 6).then(setRelacionados).catch(() => {})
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

  if (!problema) {
    return (
      <div className="min-h-screen bg-surface">
        <CnhPublicHeader />
        <main className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h1 className="font-heading text-2xl font-bold text-foreground">
            Orientação não encontrada
          </h1>
          <p className="mt-3 text-muted-foreground">
            A orientação que você procura não está disponível ou foi movida.
          </p>
          <Link
            to="/minha-primeira-cnh/problemas"
            className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline focus-ring rounded-lg"
          >
            <ChevronLeft className="h-4 w-4" /> Voltar para Problemas
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      <CnhSeo
        title={`${problema.titulo} | Minha Primeira CNH`}
        description={problema.resumo || problema.titulo}
        path={`/minha-primeira-cnh/problemas/${problema.slug}`}
      />
      <CnhPublicHeader />

      <main className="mx-auto max-w-3xl px-4 py-8 lg:px-6 lg:py-12">
        <Breadcrumb
          items={[
            { label: "Minha Primeira CNH", to: "/minha-primeira-cnh" },
            { label: "Problemas", to: "/minha-primeira-cnh/problemas" },
            { label: problema.titulo },
          ]}
        />

        {problema.categoria && (
          <span className="mt-4 inline-block rounded-full bg-warning/10 px-3 py-1 text-xs font-semibold text-warning">
            {problema.categoria}
          </span>
        )}

        <h1 className="mt-3 font-heading text-2xl font-bold leading-tight text-foreground sm:text-3xl">
          {problema.titulo}
        </h1>

        {problema.resumo && (
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            {problema.resumo}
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

        {/* Relação com a jornada */}
        {authed && etapa && (
          <div className="mt-4 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-muted-foreground">
            Isso está relacionado a uma etapa da sua jornada.{" "}
            <Link to="/minha-primeira-cnh/jornada" className="font-semibold text-primary hover:underline">
              Ver minha jornada
            </Link>
          </div>
        )}

        {/* O que verificar */}
        {problema.solucao && (
          <section className="mt-8">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" strokeWidth={1.8} />
              <h2 className="font-heading text-lg font-bold text-foreground">
                O que verificar
              </h2>
            </div>
            <div className="mt-3 space-y-3 text-base leading-relaxed text-foreground">
              <ReactMarkdown
                components={{
                  p: ({ node, ...props }) => <p className="text-muted-foreground" {...props} />,
                  ul: ({ node, ...props }) => <ul className="list-disc pl-6 space-y-1" {...props} />,
                  ol: ({ node, ...props }) => <ol className="list-decimal pl-6 space-y-1" {...props} />,
                  strong: ({ node, ...props }) => <strong className="font-semibold text-foreground" {...props} />,
                }}
              >
                {problema.solucao}
              </ReactMarkdown>
            </div>
          </section>
        )}

        {/* Passos */}
        {problema.passos && (
          <section className="mt-8">
            <div className="flex items-center gap-2">
              <ListChecks className="h-5 w-5 text-primary" strokeWidth={1.8} />
              <h2 className="font-heading text-lg font-bold text-foreground">
                Passos
              </h2>
            </div>
            <div className="mt-3 space-y-3 text-base leading-relaxed text-foreground">
              <ReactMarkdown
                components={{
                  p: ({ node, ...props }) => <p className="text-muted-foreground" {...props} />,
                  ul: ({ node, ...props }) => <ul className="list-disc pl-6 space-y-1" {...props} />,
                  ol: ({ node, ...props }) => <ol className="list-decimal pl-6 space-y-1" {...props} />,
                  strong: ({ node, ...props }) => <strong className="font-semibold text-foreground" {...props} />,
                }}
              >
                {problema.passos}
              </ReactMarkdown>
            </div>
          </section>
        )}

        {/* Quando procurar o órgão */}
        {problema.quando_procurar_orgao && (
          <section className="mt-8">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" strokeWidth={1.8} />
              <h2 className="font-heading text-lg font-bold text-foreground">
                Quando procurar o órgão responsável
              </h2>
            </div>
            <div className="mt-3 space-y-3 text-base leading-relaxed text-muted-foreground">
              <ReactMarkdown
                components={{
                  p: ({ node, ...props }) => <p {...props} />,
                  ul: ({ node, ...props }) => <ul className="list-disc pl-6 space-y-1" {...props} />,
                  ol: ({ node, ...props }) => <ol className="list-decimal pl-6 space-y-1" {...props} />,
                  strong: ({ node, ...props }) => <strong className="font-semibold text-foreground" {...props} />,
                }}
              >
                {problema.quando_procurar_orgao}
              </ReactMarkdown>
            </div>
          </section>
        )}

        {/* Fonte oficial */}
        {fonte && (
          <div className="mt-8">
            <FonteOficialBlock fonte={fonte} />
          </div>
        )}

        {/* Data de verificação */}
        {problema.data_verificacao && (
          <p className="mt-4 text-xs text-muted-foreground">
            Última verificação: {formatarData(problema.data_verificacao)}
          </p>
        )}

        {/* Avisos */}
        <div className="mt-8">
          <AvisoConfiabilidade />
        </div>

        {/* Problemas relacionados */}
        {relacionados.length > 0 && (
          <section className="mt-12">
            <h2 className="font-heading text-lg font-bold text-foreground">
              Orientações relacionadas
            </h2>
            <div className="mt-4 space-y-4">
              {relacionados.map((r) => (
                <ProblemaCard key={r.id} problema={r} />
              ))}
            </div>
          </section>
        )}

        {/* CTA */}
        <div className="mt-12">
          <CTAJornada />
        </div>
      </main>
    </div>
  );
}