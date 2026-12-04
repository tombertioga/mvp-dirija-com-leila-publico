import { useEffect, useState } from "react";
import { CalendarCheck, Users, Wallet, CheckCircle2, Clock, CalendarOff, Loader2 } from "lucide-react";
import { AtlasStat, AtlasCard } from "../atlasPrimitives";
import { base44 } from "@/api/base44Client";
import { fetchAllCursorPages } from "@/lib/cursorPagination";

function fmtBRL(v) {
  return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function todayLocalStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

const STATUS_LABELS = {
  pendente: "Pendente",
  confirmada: "Confirmada",
  concluida: "Concluída",
  cancelada: "Cancelada",
  remarcada: "Remarcada",
  faltou: "Faltou",
};

const STATUS_TONES = {
  pendente: "bg-warning/10 text-warning",
  confirmada: "bg-petrol-100 text-petrol-700",
  concluida: "bg-success/10 text-success",
  cancelada: "bg-destructive/10 text-destructive",
  remarcada: "bg-accent text-accent-foreground",
  faltou: "bg-destructive/10 text-destructive",
};

export default function DashboardDia() {
  const [aulas, setAulas] = useState([]);
  const [alunos, setAlunos] = useState([]);
  const [lancamentos, setLancamentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const today = todayLocalStr();
        const [a, al, la] = await Promise.all([
          fetchAllCursorPages((cursor) =>
            base44.entities.Aula.filter(
              { date: today },
              cursor ? { cursor, limit: 500 } : { limit: 500 },
            ),
          ),
          fetchAllCursorPages((cursor) =>
            base44.entities.Aluno.filter(
              {},
              { sort: "-created_date", limit: 500, ...(cursor ? { cursor } : {}) },
            ),
          ),
          fetchAllCursorPages((cursor) =>
            base44.entities.Lancamento.filter(
              { date: today },
              cursor ? { cursor, limit: 500 } : { limit: 500 },
            ),
          ),
        ]);
        if (!active) return;
        setAulas(a);
        setAlunos(al);
        setLancamentos(la);
      } catch {
        if (active) setError("Não foi possível carregar os dados do dia.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-petrol-700" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-6 py-8 text-center">
        <p className="text-body-sm text-destructive">{error}</p>
      </div>
    );
  }

  const today = todayLocalStr();
  const aulasHoje = aulas
    .filter((a) => a.date === today)
    .sort((a, b) => (a.time || "").localeCompare(b.time || ""));

  const aulasAtivasHoje = aulasHoje.filter(
    (a) => a.status !== "cancelada" && a.status !== "faltou"
  );

  const concluidasHoje = aulasHoje.filter((a) => a.status === "concluida").length;
  const pendentesHoje = aulasHoje.filter((a) => a.status === "pendente").length;
  const confirmadasHoje = aulasHoje.filter((a) => a.status === "confirmada").length;
  const canceladasHoje = aulasHoje.filter((a) => a.status === "cancelada").length;
  const faltasHoje = aulasHoje.filter((a) => a.status === "faltou").length;

  const alunosAtivos = alunos.filter((a) => a.status === "ativo").length;

  const receitasHoje = lancamentos
    .filter((l) => l.date === today && l.type === "receita" && l.status === "pago")
    .reduce((sum, l) => sum + (l.value || 0), 0);

  const proximaAula = aulasAtivasHoje.find((a) => a.status === "confirmada" || a.status === "pendente");

  const temAulas = aulasHoje.length > 0;

  return (
    <div className="space-y-6">
      {/* Briefing */}
      <div className="rounded-2xl bg-petrol-800 px-6 py-6 text-white lg:px-8 lg:py-7">
        <p className="text-caption font-medium uppercase tracking-[0.18em] text-white/60">Olá, Leila</p>
        <h2 className="mt-2 font-heading text-h3 font-semibold leading-snug">
          {temAulas
            ? `Você tem ${aulasAtivasHoje.length} aula${aulasAtivasHoje.length !== 1 ? "s" : ""} hoje.`
            : "Nenhuma aula agendada para hoje."}
        </h2>
        <p className="mt-2 text-body-sm text-white/70">
          {temAulas
            ? `${confirmadasHoje} confirmada(s) · ${pendentesHoje} pendente(s) · ${concluidasHoje} concluída(s)`
            : "Quando você cadastrar aulas na Agenda, elas aparecem aqui automaticamente."}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <AtlasStat
          label="Aulas hoje"
          value={String(aulasHoje.length)}
          hint={`${confirmadasHoje} confirmada(s)`}
          icon={CalendarCheck}
        />
        <AtlasStat
          label="Alunos ativos"
          value={String(alunosAtivos)}
          hint={`${alunos.length} total`}
          icon={Users}
        />
        <AtlasStat
          label="Receita hoje"
          value={fmtBRL(receitasHoje)}
          hint={receitasHoje > 0 ? "Pago hoje" : "Sem receitas hoje"}
          icon={Wallet}
          tone="success"
        />
        <AtlasStat
          label="Concluídas"
          value={`${concluidasHoje}/${aulasHoje.length}`}
          hint={faltasHoje > 0 ? `${faltasHoje} falta(s)` : canceladasHoje > 0 ? `${canceladasHoje} cancelada(s)` : "—"}
          icon={CheckCircle2}
          tone="neutral"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Próxima aula */}
        <AtlasCard title="Próxima aula">
          {proximaAula ? (
            <div className="py-2">
              <div className="flex items-center gap-2 text-body-sm">
                <Clock className="h-4 w-4 text-petrol-700" strokeWidth={1.6} />
                <span className="font-medium text-petrol-700">{proximaAula.time || "—"}</span>
                <span className={`ml-auto rounded-full px-2.5 py-0.5 text-caption font-medium ${STATUS_TONES[proximaAula.status] || ""}`}>
                  {STATUS_LABELS[proximaAula.status] || proximaAula.status}
                </span>
              </div>
              <p className="mt-3 font-heading text-body font-semibold text-foreground">
                {proximaAula.studentName || "Aluno não informado"}
              </p>
              <p className="mt-1 text-body-sm text-muted-foreground">
                {proximaAula.type || "—"}
              </p>
              {proximaAula.location && (
                <p className="mt-1 text-body-sm text-muted-foreground">
                  {proximaAula.location}
                </p>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface text-muted-foreground">
                <Clock className="h-5 w-5" strokeWidth={1.6} />
              </span>
              <p className="mt-4 text-body-sm text-muted-foreground">
                Sem aulas programadas
              </p>
            </div>
          )}
        </AtlasCard>

        {/* Foco de hoje */}
        <AtlasCard title="Resumo do dia" className="lg:col-span-2">
          <div className="grid grid-cols-2 gap-4 py-2 sm:grid-cols-3">
            <div>
              <p className="text-caption text-muted-foreground">Confirmadas</p>
              <p className="mt-1 font-heading text-body font-semibold text-petrol-700">{confirmadasHoje}</p>
            </div>
            <div>
              <p className="text-caption text-muted-foreground">Pendentes</p>
              <p className="mt-1 font-heading text-body font-semibold text-warning">{pendentesHoje}</p>
            </div>
            <div>
              <p className="text-caption text-muted-foreground">Concluídas</p>
              <p className="mt-1 font-heading text-body font-semibold text-success">{concluidasHoje}</p>
            </div>
            <div>
              <p className="text-caption text-muted-foreground">Canceladas</p>
              <p className="mt-1 font-heading text-body font-semibold text-destructive">{canceladasHoje}</p>
            </div>
            <div>
              <p className="text-caption text-muted-foreground">Faltas</p>
              <p className="mt-1 font-heading text-body font-semibold text-destructive">{faltasHoje}</p>
            </div>
            <div>
              <p className="text-caption text-muted-foreground">Total do dia</p>
              <p className="mt-1 font-heading text-body font-semibold text-foreground">{aulasHoje.length}</p>
            </div>
          </div>
        </AtlasCard>
      </div>

      {/* Agenda do dia */}
      <AtlasCard title="Agenda de hoje">
        {temAulas ? (
          <div className="max-w-full overflow-x-auto overscroll-x-contain">
            <table className="w-full min-w-[34rem] text-left text-body-sm">
              <thead>
                <tr className="border-b border-border text-caption uppercase tracking-wide text-muted-foreground">
                  <th className="pb-3 pr-4 font-medium">Horário</th>
                  <th className="pb-3 pr-4 font-medium">Aluno</th>
                  <th className="pb-3 pr-4 font-medium">Tipo</th>
                  <th className="pb-3 pr-4 font-medium">Local</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {aulasHoje.map((a) => (
                  <tr key={a.id} className="py-2">
                    <td className="py-3 pr-4 font-medium text-petrol-700">{a.time || "—"}</td>
                    <td className="py-3 pr-4 text-foreground">{a.studentName || "—"}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{a.type || "—"}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{a.location || "—"}</td>
                    <td className="py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-caption font-medium ${STATUS_TONES[a.status] || ""}`}>
                        {STATUS_LABELS[a.status] || a.status || "—"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface text-muted-foreground">
              <CalendarOff className="h-5 w-5" strokeWidth={1.6} />
            </span>
            <p className="mt-4 text-body-sm font-medium text-petrol-700">
              Agenda vazia
            </p>
            <p className="mt-1 text-caption text-muted-foreground">
              As aulas cadastradas na Agenda aparecem aqui.
            </p>
          </div>
        )}
      </AtlasCard>
    </div>
  );
}