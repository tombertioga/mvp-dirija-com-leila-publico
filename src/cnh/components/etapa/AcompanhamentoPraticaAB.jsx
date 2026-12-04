import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Loader2, Save, AlertTriangle } from "lucide-react";
import { loadProgressoFormacaoPratica, salvarProgressoFormacaoPratica } from "@/cnh/lib/cnhApi";

const FORMACOES = [
  { codigo: "A", titulo: "Formação A — Moto", icone: "🏍️" },
  { codigo: "B", titulo: "Formação B — Carro", icone: "🚗" },
];

export default function AcompanhamentoPraticaAB({ processoId, progressoEtapaId, onUpdated }) {
  const [registros, setRegistros] = useState([]);
  const [horas, setHoras] = useState({ A: "0", B: "0" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const carregar = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const dados = await loadProgressoFormacaoPratica(processoId);
      setRegistros(dados);
      setHoras({
        A: String(Number(dados.find((item) => item.categoria === "A")?.horas_concluidas) || 0),
        B: String(Number(dados.find((item) => item.categoria === "B")?.horas_concluidas) || 0),
      });
    } catch (err) {
      console.error("Falha ao carregar as horas práticas:", err);
      setError("Não foi possível carregar o acompanhamento das aulas. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }, [processoId]);

  useEffect(() => { carregar(); }, [carregar]);

  async function salvar(categoria) {
    setSaving(categoria);
    setError("");
    setSuccess("");
    try {
      const valor = Math.max(0, Math.min(2, Number(horas[categoria]) || 0));
      const dados = await salvarProgressoFormacaoPratica({
        processoId, categoria, horasConcluidas: valor, progressoEtapaId,
      });
      setRegistros(dados);
      setHoras({
        A: String(Number(dados.find((item) => item.categoria === "A")?.horas_concluidas) || 0),
        B: String(Number(dados.find((item) => item.categoria === "B")?.horas_concluidas) || 0),
      });
      setSuccess("Acompanhamento salvo.");
      await onUpdated?.();
    } catch (err) {
      console.error("Falha ao salvar as horas práticas:", err);
      setError(err.message || "Não foi possível salvar. Tente novamente.");
    } finally {
      setSaving("");
    }
  }

  const completas = FORMACOES.every((formacao) =>
    registros.some((registro) => registro.categoria === formacao.codigo && Number(registro.horas_concluidas) >= 2)
  );

  return (
    <section className="rounded-2xl border border-primary/20 bg-card p-5 shadow-card" aria-labelledby="acompanhamento-pratico-titulo">
      <div>
        <h2 id="acompanhamento-pratico-titulo" className="font-heading text-lg font-bold text-foreground">
          Acompanhamento das aulas práticas
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Registre separadamente as horas de cada categoria. Nesta jornada, cada formação está configurada para 2 horas; confirme sempre a carga exigida para o seu caso com o órgão de trânsito ou instrutor.
        </p>
      </div>
      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando seu progresso…
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {FORMACOES.map((formacao) => {
            const valor = Math.max(0, Math.min(2, Number(horas[formacao.codigo]) || 0));
            const concluida = valor >= 2;
            return (
              <div key={formacao.codigo} className="rounded-xl border border-border bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-foreground">{formacao.icone} {formacao.titulo}</h3>
                  {concluida ? (
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-success">
                      <CheckCircle2 className="h-4 w-4" /> Completa
                    </span>
                  ) : (
                    <span className="text-sm text-muted-foreground">{valor.toLocaleString("pt-BR")} de 2 horas</span>
                  )}
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-border">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(valor / 2) * 100}%` }} />
                </div>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                  <label className="flex-1 text-sm font-medium text-foreground">
                    Horas concluídas
                    <input
                      type="number" min="0" max="2" step="0.5" inputMode="decimal"
                      value={horas[formacao.codigo]}
                      onChange={(event) => setHoras((atual) => ({ ...atual, [formacao.codigo]: event.target.value }))}
                      className="mt-1 min-h-11 w-full rounded-lg border border-border bg-card px-3 text-base text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      aria-label={`Horas concluídas de ${formacao.titulo}`}
                    />
                  </label>
                  <button type="button" onClick={() => salvar(formacao.codigo)} disabled={Boolean(saving) || loading}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50">
                    {saving === formacao.codigo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Salvar {formacao.codigo === "A" ? "Moto" : "Carro"}
                  </button>
                </div>
              </div>
            );
          })}
          {completas && (
            <div className="flex items-start gap-2 rounded-xl bg-success/10 p-3 text-sm text-success">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              As duas formações estão registradas como completas. A etapa geral da jornada foi concluída.
            </div>
          )}
        </div>
      )}
      {error && (
        <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}
      {success && !error && <p role="status" className="mt-3 text-sm font-medium text-success">{success}</p>}
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        O registro é um acompanhamento pessoal da jornada, não um comprovante oficial de aulas ou de cumprimento de exigências legais.
      </p>
    </section>
  );
}
