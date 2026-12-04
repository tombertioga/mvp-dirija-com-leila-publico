import { useEffect, useState } from "react";
import { ExternalLink, Building2 } from "lucide-react";
import { base44 } from "@/api/base44Client";

export default function AcompanhamentoOficial() {
  const [link, setLink] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let mounted = true;
    base44.entities.LinkOficial.filter({
      ativo: true,
      categoria: "detran_sp_acompanhamento",
    }, "ordem", 1)
      .then((res) => {
        if (mounted) setLink(res && res.length > 0 ? res[0] : null);
      })
      .catch(() => { if (mounted) setLoadError(true); })
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, []);

  return (
    <div className="rounded-xl border border-border bg-surface p-5 lg:p-6">
      <div className="flex items-center gap-2">
        <Building2 className="h-5 w-5 text-primary" strokeWidth={1.8} />
        <h3 className="font-heading text-base font-bold text-foreground">
          Quer consultar a situação oficial do seu processo?
        </h3>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        O Minha Primeira CNH ajuda você a entender e organizar as etapas. A situação oficial
        do seu processo deve ser consultada diretamente nos canais do Detran-SP.
      </p>

      {!loading && loadError && (
        <p className="mt-4 text-sm text-muted-foreground" role="status">
          Não foi possível carregar o atalho agora. Acesse o portal oficial do Detran-SP diretamente para consultar seu processo.
        </p>
      )}

      {!loading && !loadError && (!link || !link.url) && (
        <p className="mt-4 text-sm text-muted-foreground" role="status">
          O atalho de consulta está indisponível no momento. Acesse o portal oficial do Detran-SP para consultar seu processo.
        </p>
      )}

      {!loading && link && link.url && (
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-ring"
        >
          Consultar processo no Detran-SP
          <ExternalLink className="h-4 w-4" />
        </a>
      )}
    </div>
  );
}