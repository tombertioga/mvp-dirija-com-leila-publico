import { useMemo, useState } from "react";
import { useEntityCollection } from "@/hooks/useEntityCollection";
import { resolveStatusAssinatura, statusAssinaturaInfo } from "@/lib/assinaturaContrato";
import ContratoAssinaturaToolbar from "@/components/atlas/ContratoAssinaturaToolbar";
import ContratoGeracaoModal from "@/components/atlas/ContratoGeracaoModal";
import { AtlasStat, Pill } from "../atlasPrimitives";
import { Button, Input } from "@/components/ds/index";
import MobileSelect from "@/components/ui/mobile-select";
import {
  FileText,
  PenLine,
  FileSignature,
  ShieldCheck,
  Loader2,
  Search,
  AlertCircle,
  SlidersHorizontal,
  Plus,
  GraduationCap,
} from "lucide-react";

const selectClass =
  "flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground focus-ring";

const brl = (v) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
const fmtDate = (v) => (v ? new Date(v + "T00:00:00").toLocaleDateString("pt-BR") : "—");

const STATUS_FILTRO = [
  "gerado",
  "aguardando_assinatura",
  "assinado_recebido",
  "assinatura_validada",
  "assinatura_invalida",
  "assinado_legado",
  "cancelado",
];

const CONDICAO_LABEL = { entrada_40: "Entrada de 40%", integral: "Pagamento integral", personalizado: "Personalizada" };

const normalizar = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function Contratos() {
  const { items: contratos, loading, error, reload } = useEntityCollection("ContratoAluno", {
    sort: "-data_contratacao",
    limit: 500,
    cursorPagination: true,
  });
  const { items: matriculas, loading: carregandoMatriculas } = useEntityCollection("Matricula", {
    sort: "-dataMatricula",
    limit: 500,
    cursorPagination: true,
  });

  const [busca, setBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState("todos");
  const [periodoDe, setPeriodoDe] = useState("");
  const [periodoAte, setPeriodoAte] = useState("");
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const [matriculaSelecionada, setMatriculaSelecionada] = useState(null);

  const filtrados = useMemo(
    () =>
      contratos.filter((c) => {
        const termo = normalizar(busca.trim());
        const casaBusca =
          !termo ||
          [c.numero_contrato, c.aluno_nome, c.aluno_cpf, c.plano_nome, c.aluno_telefone, c.numero_matricula].some((v) =>
            normalizar(v).includes(termo),
          );
        const casaStatus = statusFiltro === "todos" || resolveStatusAssinatura(c) === statusFiltro;
        const data = c.data_contratacao || "";
        const casaDe = !periodoDe || data >= periodoDe;
        const casaAte = !periodoAte || data <= periodoAte;
        return casaBusca && casaStatus && casaDe && casaAte;
      }),
    [contratos, busca, statusFiltro, periodoDe, periodoAte],
  );

  // Matrículas ativas sem contrato: cada contratação gera no máximo um
  // contrato ativo por versão, então basta conferir a existência de qualquer
  // contrato vinculado à matrícula.
  const matriculasSemContrato = useMemo(
    () => matriculas.filter((m) => m.status !== "CANCELADA" && !contratos.some((ct) => ct.matricula_id === m.id)),
    [matriculas, contratos],
  );

  const resumo = [
    { label: "Contratos", value: contratos.length, icon: FileText },
    { label: "Aguardando assinatura", value: contratos.filter((c) => resolveStatusAssinatura(c) === "aguardando_assinatura").length, icon: PenLine, tone: "warning" },
    { label: "Assinados recebidos", value: contratos.filter((c) => resolveStatusAssinatura(c) === "assinado_recebido").length, icon: FileSignature, tone: "petrol" },
    { label: "Assinaturas aceitas", value: contratos.filter((c) => resolveStatusAssinatura(c) === "assinatura_validada").length, icon: ShieldCheck, tone: "success" },
    { label: "Matrículas sem contrato", value: matriculasSemContrato.length, icon: GraduationCap, tone: "neutral" },
  ];

  const comAviso = (mensagem) => {
    setErro("");
    setAviso(mensagem);
  };

  const atualizarContrato = async () => {
    await reload();
  };

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-petrol-900 via-petrol-800 to-petrol-700 px-5 py-6 text-white shadow-soft sm:px-7 sm:py-8">
        <div className="relative z-10 max-w-2xl">
          <p className="text-overline font-semibold uppercase tracking-[0.18em] text-white/60">Documentos</p>
          <h1 className="mt-2 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Gestão de contratos</h1>
          <p className="mt-2 text-body-sm leading-relaxed text-white/75 sm:text-body">
            Contratos gerados a partir das matrículas, com dados completos das partes, condição de pagamento comercial,
            aceite eletrônico ou assinatura no próprio PDF — todo o histórico fica preservado e contratos assinados
            nunca são alterados.
          </p>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full border border-white/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-2 -top-8 h-40 w-40 rounded-full border border-white/10" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {resumo.map((s, i) => (
          <AtlasStat key={i} label={s.label} value={s.value} icon={s.icon} tone={s.tone} />
        ))}
      </div>

      {aviso && (
        <div role="status" className="rounded-xl border border-success/30 bg-success/5 p-3 text-body-sm text-success-700">
          {aviso}
          <button type="button" className="ml-3 underline" onClick={() => setAviso("")}>Fechar</button>
        </div>
      )}
      {erro && (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-body-sm text-destructive">
          {erro}
          <button type="button" className="ml-3 underline" onClick={() => setErro("")}>Fechar</button>
        </div>
      )}

      <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="border-b border-border bg-surface/60 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por aluno, contrato, matrícula, CPF ou plano..."
                aria-label="Buscar contratos"
                className="h-11 pl-9"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:w-[520px]">
              <div className="relative">
                <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <MobileSelect className={`${selectClass} pl-9`} value={statusFiltro} onChange={(e) => setStatusFiltro(e.target.value)} aria-label="Filtrar por status">
                  <option value="todos">Todos os status</option>
                  {STATUS_FILTRO.map((valor) => (
                    <option key={valor} value={valor}>{statusAssinaturaInfo(valor).label}</option>
                  ))}
                </MobileSelect>
              </div>
              <label className="text-caption text-muted-foreground">
                De
                <input type="date" value={periodoDe} max={periodoAte || undefined} onChange={(e) => setPeriodoDe(e.target.value)} className="mt-1 flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground" />
              </label>
              <label className="text-caption text-muted-foreground">
                Até
                <input type="date" value={periodoAte} min={periodoDe || undefined} onChange={(e) => setPeriodoAte(e.target.value)} className="mt-1 flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground" />
              </label>
            </div>
          </div>
          <p className="mt-3 text-caption text-muted-foreground">
            {filtrados.length} {filtrados.length === 1 ? "contrato encontrado" : "contratos encontrados"}
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Carregando...
          </div>
        ) : error ? (
          <div className="flex items-center justify-center gap-2 py-16 text-destructive">
            <AlertCircle className="h-5 w-5" /> {error}
          </div>
        ) : filtrados.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-body-sm text-muted-foreground">Nenhum contrato encontrado com os filtros atuais.</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {filtrados.map((c) => {
              const statusAssinatura = resolveStatusAssinatura(c);
              const infoAssinatura = statusAssinaturaInfo(statusAssinatura);
              const versao = Number(c.versao) || 1;
              const quitado = (Number(c.valor_pago) || 0) >= (Number(c.valor_total) || 0) && (Number(c.valor_total) || 0) > 0;
              return (
                <li key={c.id} className="atlas-crud-row grid min-w-0 gap-3 py-5 lg:grid-cols-[minmax(220px,1fr)_minmax(150px,190px)_minmax(130px,160px)_minmax(110px,140px)_minmax(150px,190px)] lg:items-start lg:gap-x-8 lg:gap-y-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-surface px-1.5 py-0.5 font-mono text-caption text-muted-foreground">{c.numero_contrato || "—"}</span>
                      {versao > 1 && <Pill tone="petrol">versão {versao}</Pill>}
                      {quitado && <Pill tone="success">Quitado</Pill>}
                      <span className="font-medium text-petrol-700">{c.aluno_nome || "Aluno"}</span>
                    </p>
                    <p className="mt-1 text-caption text-muted-foreground">
                      {c.aluno_cpf || "CPF não informado"}{c.numero_matricula ? ` · matrícula ${c.numero_matricula}` : ""}
                    </p>
                  </div>
                  <div className="min-w-[130px]">
                    <p className="text-body-sm text-petrol-700">{c.plano_nome || "—"}</p>
                    <p className="text-caption text-muted-foreground">{Number(c.quantidade_aulas) || 0} aulas · {c.duracao_aula || "—"}</p>
                    <p className="mt-1 text-caption text-muted-foreground">{CONDICAO_LABEL[c.condicao_pagamento] || "Entrada de 40%"}</p>
                  </div>
                  <div className="min-w-[130px]">
                    <p className="font-medium text-petrol-700">{brl(c.valor_total)}</p>
                    <p className="text-caption text-muted-foreground">Recebido {brl(c.valor_pago)} · Saldo {brl(c.saldo_restante)}</p>
                    {Number(c.valor_entrada) > 0 && (
                      <p className="text-caption text-muted-foreground">Entrada {brl(c.valor_entrada)}</p>
                    )}
                  </div>
                  <div className="min-w-[100px]">
                    <p className="text-body-sm text-muted-foreground">{fmtDate(c.data_contratacao)}</p>
                    {c.data_assinatura && <p className="text-caption text-muted-foreground">Assinado {fmtDate(c.data_assinatura)}</p>}
                    {c.modo_assinatura === "aceite_eletronico" && (
                      <p className="text-caption text-petrol-700">Aceite eletrônico</p>
                    )}
                  </div>
                  <div className="min-w-0">
                    <Pill tone={infoAssinatura.tone}>{infoAssinatura.label}</Pill>
                    {c.pdf_assinado_url && <p className="mt-1 text-caption text-muted-foreground">PDF assinado anexado</p>}
                    {c.hash_pdf_assinado && (
                      <p className="mt-1 break-all font-mono text-[10px] leading-snug text-muted-foreground" title="SHA-256 do PDF assinado">
                        SHA-256: {c.hash_pdf_assinado.slice(0, 16)}…
                      </p>
                    )}
                  </div>
                  <div className="col-span-full border-t border-border/70 pt-3">
                    <ContratoAssinaturaToolbar contrato={c} onUpdate={atualizarContrato} onAviso={comAviso} onErro={setErro} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <section className="min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-5 lg:p-6">
        <div className="mb-4">
          <p className="text-overline font-medium uppercase tracking-[0.18em] text-petrol-700/70">Matrículas sem contrato</p>
          <h2 className="mt-1 font-heading text-h5 font-semibold text-petrol-700">Gerar contrato pendente</h2>
          <p className="mt-1 text-body-sm text-muted-foreground">
            Matrículas ativas que ainda não geraram contrato digital. O contrato usa exclusivamente os dados da
            matrícula e dos cadastros das partes, com a condição de pagamento comercial escolhida na geração.
          </p>
        </div>
        {carregandoMatriculas ? (
          <p role="status" className="py-4 text-body-sm text-muted-foreground">Carregando matrículas...</p>
        ) : matriculasSemContrato.length === 0 ? (
          <p className="py-4 text-body-sm text-muted-foreground">Todas as matrículas ativas já possuem contrato.</p>
        ) : (
          <ul className="divide-y divide-border">
            {matriculasSemContrato.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <p className="font-medium text-petrol-700">{m.alunoNome || "Aluno"}</p>
                  <p className="text-caption text-muted-foreground">
                    {m.numeroMatricula} · {m.pacoteNome || "pacote não identificado"} · {brl(m.valorContratado)} · {fmtDate(m.dataMatricula)}
                  </p>
                </div>
                <Button size="sm" variant="subtle" onClick={() => setMatriculaSelecionada(m)}>
                  <Plus className="h-4 w-4" /> Gerar contrato
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {matriculaSelecionada && (
        <ContratoGeracaoModal
          matricula={matriculaSelecionada}
          onFechar={() => setMatriculaSelecionada(null)}
          onGerado={async (contrato) => {
            setMatriculaSelecionada(null);
            comAviso(`Contrato ${contrato.numero_contrato} gerado e aberto.`);
            await reload();
          }}
        />
      )}

      <p className="text-caption text-muted-foreground">
        Cada matrícula gera no máximo um contrato por versão; pedidos repetidos devolvem o contrato existente. Contratos
        assinados nunca são alterados: mudanças geram nova versão, preservando a anterior no histórico. A geração não cria
        pagamento algum — a quitação aparece apenas quando os recebimentos registrados cobrem o valor contratado. A
        assinatura é aceita pelo próprio PDF devolvido pelo aluno, sem exigir validação no ITI (a conferência em
        validar.iti.gov.br fica opcional para quem assinar pelo gov.br); o aceite eletrônico registra concordância
        expressa com identificação, data, hora e hash SHA-256 do PDF final.
      </p>
    </div>
  );
}