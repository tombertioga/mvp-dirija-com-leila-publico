import { useEffect, useMemo, useState } from "react";
import { useEntityCollection } from "@/hooks/useEntityCollection";
import { dedupeRecebimentos } from "@/lib/recebimentosDuplicados";
import { AtlasStat, Pill } from "../atlasPrimitives";
import { Button, Input } from "@/components/ds/index";
import JornadaPanel from "../JornadaPanel";
import {
  ETAPAS,
  etapaDoAluno,
  etapaTone,
  resumoAluno,
  aulasConcluidasPorMatricula,
  MODALIDADE_LABEL,
} from "@/lib/matriculaResumo";
import { Loader2, AlertCircle, Users, Car, GraduationCap, ChevronRight, Search, SlidersHorizontal, BookOpen, Wallet } from "lucide-react";
import MobileSelect from "@/components/ui/mobile-select";

const fmtBRL = (v) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 });

const selectClass =
  "flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground focus-ring";

/** Lista de alunos com matrículas, progresso e pagamentos derivados da Matricula. */
export default function Alunos({ onNavigate }) {
  const { items, loading, error, update } = useEntityCollection("Aluno", { sort: "-created_date" });
  const { items: matriculas, reload: reloadMatriculas } = useEntityCollection("Matricula", { sort: "-dataMatricula", limit: 500, cursorPagination: true });
  const { items: aulas, reload: reloadAulas } = useEntityCollection("Aula", { sort: "-date", limit: 500, cursorPagination: true });
  const { items: recebimentos, reload: reloadRecebimentos } = useEntityCollection("RecebimentoAluno", { sort: "-data", limit: 500, cursorPagination: true });

  useEffect(() => {
    const refresh = () => {
      reloadMatriculas();
      reloadAulas();
      reloadRecebimentos();
    };
    window.addEventListener("atlas:recebimentos-alunos-alterados", refresh);
    window.addEventListener("atlas:matriculas-alteradas", refresh);
    return () => {
      window.removeEventListener("atlas:recebimentos-alunos-alterados", refresh);
      window.removeEventListener("atlas:matriculas-alteradas", refresh);
    };
  }, [reloadMatriculas, reloadAulas, reloadRecebimentos]);

  const recebimentosUnicos = useMemo(() => dedupeRecebimentos(recebimentos), [recebimentos]);

  // Resumo por aluno calculado a partir das matrículas, aulas e recibos.
  const resumoPorAluno = useMemo(() => {
    const porAluno = new Map();
    const adicionar = (alunoId, chave, registro) => {
      const atual = porAluno.get(alunoId) || { matriculas: [], aulas: [], recebimentos: [] };
      atual[chave].push(registro);
      porAluno.set(alunoId, atual);
    };
    for (const m of matriculas) adicionar(m.alunoId, "matriculas", m);
    for (const a of aulas) adicionar(a.alunoId, "aulas", a);
    for (const r of recebimentosUnicos) adicionar(r.alunoId, "recebimentos", r);

    const resumos = new Map();
    for (const [alunoId, dados] of porAluno) {
      const concluidas = aulasConcluidasPorMatricula(dados.aulas);
      resumos.set(alunoId, {
        etapa: etapaDoAluno(dados.matriculas, concluidas),
        ...resumoAluno(dados.matriculas, dados.aulas, dados.recebimentos),
        matriculasAtivas: dados.matriculas
          .filter((m) => m.status !== "CANCELADA")
          .sort((a, b) => String(b.dataMatricula || "").localeCompare(String(a.dataMatricula || ""))),
      });
    }
    return resumos;
  }, [matriculas, aulas, recebimentosUnicos]);

  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("todos");
  const [paymentFilter, setPaymentFilter] = useState("todos");

  const normalize = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  const filteredItems = useMemo(() => {
    return items.filter((rec) => {
      const resumo = resumoPorAluno.get(rec.id) || { etapa: "cadastro", statusPagamento: "pendente", matriculasAtivas: [] };
      const termo = normalize(search.trim());
      const camposBusca = [
        rec.numeroCadastro, rec.name, rec.cpf, rec.phone, rec.whatsapp, rec.email,
        ...resumo.matriculasAtivas.map((m) => m.numeroMatricula),
        ...resumo.matriculasAtivas.map((m) => m.pacoteNome),
      ];
      const matchesSearch = !termo || camposBusca.some((v) => normalize(v).includes(termo));
      const matchesStage = stageFilter === "todos" || resumo.etapa === stageFilter;
      const matchesPayment = paymentFilter === "todos" || resumo.statusPagamento === paymentFilter;
      return matchesSearch && matchesStage && matchesPayment;
    });
  }, [items, resumoPorAluno, search, stageFilter, paymentFilter]);

  const stats = [
    { label: "Total de alunos", value: items.length, icon: Users },
    { label: "Em aulas", value: [...resumoPorAluno.values()].filter((r) => r.etapa === "em_aulas").length, icon: Car, tone: "petrol" },
    { label: "No exame", value: [...resumoPorAluno.values()].filter((r) => r.etapa === "exame").length, icon: GraduationCap, tone: "warning" },
    { label: "Concluídos", value: [...resumoPorAluno.values()].filter((r) => r.etapa === "concluido").length, icon: GraduationCap, tone: "success" },
  ];

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-petrol-900 via-petrol-800 to-petrol-700 px-5 py-6 text-white shadow-soft sm:px-7 sm:py-8">
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-overline font-semibold uppercase tracking-[0.18em] text-white/60">Gestão acadêmica</p>
            <h1 className="mt-2 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Alunos</h1>
            <p className="mt-2 max-w-xl text-body-sm leading-relaxed text-white/75 sm:text-body">Acompanhe cadastros, matrículas, aulas e pagamentos de cada aluno. A Matrícula é a fonte única de cada contratação, com número próprio.</p>
          </div>
          <Button size="sm" onClick={() => onNavigate?.("matricula")} className="min-h-11 bg-white text-petrol-900 hover:bg-white/90">
            <GraduationCap className="h-4 w-4" /> Nova matrícula
          </Button>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full border border-white/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-2 -top-8 h-40 w-40 rounded-full border border-white/10" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((s, i) => (
          <AtlasStat key={i} label={s.label} value={s.value} icon={s.icon} tone={s.tone} />
        ))}
      </div>

      <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="border-b border-border bg-surface/60 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome, CPF, telefone, matrícula ou pacote..." aria-label="Buscar alunos" className="h-11 pl-9" />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:w-[420px]">
              <div className="relative">
                <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <MobileSelect className={`${selectClass} pl-9`} value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} aria-label="Filtrar por etapa">
                  <option value="todos">Todas as etapas</option>
                  {ETAPAS.map((etapa) => <option key={etapa.key} value={etapa.key}>{etapa.label}</option>)}
                </MobileSelect>
              </div>
              <MobileSelect className={selectClass} value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)} aria-label="Filtrar por pagamento">
                <option value="todos">Todos os pagamentos</option>
                <option value="pendente">Pendente</option>
                <option value="parcial">Parcial</option>
                <option value="pago">Pago</option>
              </MobileSelect>
            </div>
          </div>
          <p className="mt-3 text-caption text-muted-foreground">{filteredItems.length} {filteredItems.length === 1 ? "aluno encontrado" : "alunos encontrados"}</p>
        </div>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Carregando...
          </div>
        ) : error ? (
          <div className="flex items-center justify-center gap-2 py-16 text-destructive">
            <AlertCircle className="h-5 w-5" /> {error}
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-body-sm text-muted-foreground">Nenhum aluno cadastrado ainda.</p>
            <Button onClick={() => onNavigate?.("matricula")} variant="subtle" size="sm" className="mt-4">
              <GraduationCap className="h-4 w-4" /> Fazer a primeira matrícula
            </Button>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {filteredItems.map((rec) => {
              const resumo = resumoPorAluno.get(rec.id) || { etapa: "cadastro", statusPagamento: "pendente", aulasFeitas: 0, aulasTotal: 0, pago: 0, saldo: 0, matriculasAtivas: [] };
              const progress = resumo.aulasTotal ? Math.min(100, Math.round((resumo.aulasFeitas / resumo.aulasTotal) * 100)) : 0;
              const principal = resumo.matriculasAtivas[0];
              return (
                <li key={rec.id}>
                  <button type="button" onClick={() => setSelected(rec)} className="group flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-surface/70 focus-ring sm:gap-4 sm:px-5 sm:py-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-heading text-sm font-semibold text-petrol-700">{(rec.name || "?").trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-heading text-body font-semibold text-petrol-800 group-hover:text-primary">{rec.name || "Nome não informado"}</span>
                        {rec.numeroCadastro && <span className="shrink-0 rounded-md bg-surface px-1.5 py-0.5 font-mono text-caption text-muted-foreground">#{rec.numeroCadastro}</span>}
                        <Pill tone={etapaTone[resumo.etapa] || "neutral"}>{ETAPAS.find((e) => e.key === resumo.etapa)?.label || resumo.etapa}</Pill>
                      </span>
                      <span className="mt-1 block truncate text-body-sm text-muted-foreground">
                        {rec.cpf || "CPF não informado"}{rec.phone ? ` · ${rec.phone}` : ""}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5">
                        {resumo.matriculasAtivas.length === 0 ? (
                          <span className="text-caption text-muted-foreground">Sem matrícula registrada</span>
                        ) : resumo.matriculasAtivas.slice(0, 2).map((m) => (
                          <span key={m.id} className="rounded-md bg-surface px-1.5 py-0.5 font-mono text-caption text-petrol-700">
                            {m.numeroMatricula}{m.status !== "ATIVA" ? ` · ${m.status.toLowerCase()}` : ""}
                          </span>
                        ))}
                        {resumo.matriculasAtivas.length > 2 && (
                          <span className="text-caption text-muted-foreground">+{resumo.matriculasAtivas.length - 2}</span>
                        )}
                        {principal && (
                          <span className="text-caption text-muted-foreground">
                            {principal.pacoteNome || "Pacote não identificado"} · {MODALIDADE_LABEL[principal.modalidade] || principal.modalidade}
                          </span>
                        )}
                      </span>
                      <span className="mt-3 flex items-center gap-2 md:hidden">
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface"><span className="block h-full rounded-full bg-primary" style={{ width: `${progress}%` }} /></span>
                        <span className="shrink-0 text-caption tabular-nums text-muted-foreground">{resumo.aulasFeitas}/{resumo.aulasTotal || "—"} aulas</span>
                      </span>
                    </span>
                    <span className="hidden w-36 shrink-0 md:block">
                      <span className="flex items-center gap-1.5 text-body-sm font-medium text-foreground"><BookOpen className="h-4 w-4 text-muted-foreground" />{resumo.aulasFeitas}/{resumo.aulasTotal || "—"} aulas</span>
                      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-surface"><span className="block h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} /></span>
                    </span>
                    <span className="hidden w-40 shrink-0 lg:block">
                      <span className="flex items-center gap-1.5 text-body-sm text-muted-foreground"><Wallet className="h-4 w-4" /> Pago {fmtBRL(resumo.pago)}</span>
                      <span className={`mt-1 block text-caption ${resumo.saldo > 0 ? "font-medium text-warning" : "text-success-700"}`}>{resumo.saldo > 0 ? `Em aberto ${fmtBRL(resumo.saldo)}` : "Sem saldo pendente"}</span>
                    </span>
                    <span className="hidden shrink-0 sm:block"><Pill tone={resumo.statusPagamento === "pago" ? "success" : resumo.statusPagamento === "parcial" ? "petrol" : "warning"}>{resumo.statusPagamento}</Pill></span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </button>
                </li>
              );
            })}
            {filteredItems.length === 0 && <li className="px-5 py-12 text-center"><p className="font-medium text-foreground">Nenhum aluno encontrado</p><p className="mt-1 text-body-sm text-muted-foreground">Ajuste a busca ou os filtros para ver outros cadastros.</p></li>}
          </ul>
        )}
      </div>

      {/* Painel de jornada */}
      {selected && (
        <JornadaPanel
          aluno={selected}
          onNavigate={onNavigate}
          onClose={() => setSelected(null)}
          onUpdate={async (data) => {
            const { id, ...campos } = data;
            await update(id, campos);
            setSelected((s) => (s && s.id === id ? { ...s, ...campos } : s));
          }}
        />
      )}
    </div>
  );
}