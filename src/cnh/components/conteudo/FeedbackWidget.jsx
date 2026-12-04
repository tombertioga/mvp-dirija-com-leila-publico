import { useState } from "react";
import { Link } from "react-router-dom";
import { ThumbsUp, ThumbsDown, Check } from "lucide-react";
import { base44 } from "@/api/base44Client";

export default function FeedbackWidget({ conteudoId, autenticado }) {
  const [enviado, setEnviado] = useState(false);
  const [loading, setLoading] = useState(false);

  const enviar = async (tipo) => {
    if (!autenticado || loading) return;
    setLoading(true);
    try {
      const user = await base44.auth.me();
      await base44.entities.FeedbackConteudo.create({
        conteudo_id: conteudoId,
        user_id: user.id,
        tipo,
      });
      setEnviado(true);
    } catch {
      setEnviado(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-surface p-5 text-center">
      {enviado ? (
        <div className="flex flex-col items-center gap-2">
          <Check className="h-6 w-6 text-success" strokeWidth={2} />
          <p className="text-sm font-medium text-foreground">Obrigado pelo seu feedback!</p>
        </div>
      ) : (
        <>
          <p className="font-heading text-base font-semibold text-foreground">
            Esta explicação ajudou?
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <button
              onClick={() => enviar("AJUDOU")}
              disabled={!autenticado || loading}
              className="flex min-h-[48px] items-center gap-2 rounded-xl border border-border bg-card px-6 text-sm font-semibold text-foreground transition-colors hover:border-success/30 hover:text-success focus-ring disabled:opacity-50"
            >
              <ThumbsUp className="h-5 w-5" /> Sim
            </button>
            <button
              onClick={() => enviar("NAO_AJUDOU")}
              disabled={!autenticado || loading}
              className="flex min-h-[48px] items-center gap-2 rounded-xl border border-border bg-card px-6 text-sm font-semibold text-foreground transition-colors hover:border-destructive/30 hover:text-destructive focus-ring disabled:opacity-50"
            >
              <ThumbsDown className="h-5 w-5" /> Não
            </button>
          </div>
          {!autenticado && (
            <p className="mt-3 text-sm text-muted-foreground">
              Entre para enviar uma{" "}
              <Link to="/minha-primeira-cnh/login" className="font-semibold text-primary hover:underline">
                sugestão
              </Link>
              .
            </p>
          )}
        </>
      )}
    </div>
  );
}