import { useState } from "react";
import { useResumoFinanceiroMatricula } from "@/hooks/useResumoFinanceiroMatricula";
import { base44 } from "@/api/base44Client";
import { Pill } from "./atlasPrimitives";
import { Button, Input, Textarea } from "@/components/ds/index";
import MobileSelect from "@/components/ui/mobile-select";
import ScheduleLessonPanel from "./ScheduleLessonPanel";
import AgendarExame from "./AgendarExame";
import VenderMaisAulas from "./VenderMaisAulas";
import RegistrarPagamentoModal from "./RegistrarPagamentoModal";
import { MODALIDADE_LABEL, etapaDaMatricula } from "@/lib/matriculaResumo";
import { FORMAS_PADRAO } from "@/lib/formasPagamento";
import { resolveStatusAssinatura, statusAssinaturaInfo } from "@/lib/assinaturaContrato";
import { Loader2, Receipt, FileText, Car, ArrowRight, Trophy, RotateCcw, Flag, MessageCircle, ShieldCheck, CalendarDays } from "lucide-react";
import {
  linkWhatsApp,
  mensagemAulasAgendadas,
  resumoPacote,
} from "@/lib/agendamentoAula";

const fmtBRL = (v) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
const fmtData = (v) => (v ? new Date(v + "T00:00:00").toLocaleDateString("pt-BR") : "—");

const STATUS_TONE = { ATIVA: "success", CONCLUIDA: "blue", PAUSADA: "warning", CANCELADA: "red" };
const STATUS_LABEL = { ATIVA: "Ativa", CONCLUIDA: "Concluída", PAUSADA: "Pausada", CANCELADA: "Cancelada" };

const selectClass =
  "flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground focus-ring";

/**
 * MatriculaCard — a jornada completa de UMA matrícula: pacote, modalidade,
 * progresso das aulas, saldo, contrato, exame e ações. A Matricula é a fonte
 * de verdade; nada aqui lê os campos antigos do cadastro do aluno.
 */
export default function MatriculaCard({ aluno, matricula, aulas, contratos, onReload, onNovaMatricula }) {
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [showPagamento, setShowPagamento] = useState(false);
  const [editandoCondicoes, setEditandoCondicoes] = useState(false);
  const [operacaoAjusteId, setOperacaoAjusteId] = useState(matricula.contratoSincronizacaoOperacaoId || null);
  const [contratoCondicoesPendente, setContratoCondicoesPendente] = useState(matricula.statusSincronizacaoContrato === "pendente");
  const [sincronizandoCondicoes, setSincronizandoCondicoes] = useState(false);
  const [condicoes, setCondicoes] = useState({
    quantidadeAulas: String(matricula.quantidadeAulas ?? ""),
    valorContratado: String(matricula.valorContratado ?? ""),
    formaPagamento: matricula.formaPagamento || "",
    condicaoPagamento: matricula.condicaoPagamento || "personalizado",
    valorEntrada: String(matricula.valorEntrada ?? 0),
    condicoesPagamentoDescricao: matricula.condicoesPagamentoDescricao || "",
    validadeAte: matricula.validadeAte || "",
    observacoes: matricula.observacoes || "",
  });
  const contratoMaisRecente = contratos
    .filter((c) => c.matricula_id === matricula.id)
    .sort((a, b) => (Number(b.versao) || 1) - (Number(a.versao) || 1))[0];
  const contratoAssinado = Boolean(contratoMaisRecente &&
    (["assinado_recebido", "assinatura_validada"].includes(contratoMaisRecente.status_assinatura) || contratoMaisRecente.status_contrato === "assinado"));
  const [exame, setExame] = useState({
    resultadoExame: matricula.resultadoExame || "pendente",
    agendamentoExame: matricula.agendamentoExame || "pendente",
    feedbackExame: matricula.feedbackExame || "",
  });

  const aulasDa = aulas.filter((a) => a.matriculaId === matricula.id);
  const { resumo: financeiro, loading: carregandoFinanceiro, error: erroFinanceiro, reload: recarregarFinanceiro } = useResumoFinanceiroMatricula(matricula.id);
  const recebimentosDa = financeiro?.recebimentos || [];
  const contratosDa = contratos.filter((c) => c.matricula_id === matricula.id);
  const pago = financeiro?.valorPago ?? null;
  const contratado = financeiro?.valorContratado ?? null;
  const saldo = financeiro?.saldo ?? null;
  // O exame prático é evento de agenda, não aula do pacote: não conta na cota.
  // Cada categoria tem o seu próprio exame: A (moto) e B (carro).
  const exames = aulasDa.filter((a) => a.type === "Exame Prático" && a.status !== "cancelada");
  const modalidade = String(matricula.modalidade || "").toUpperCase();
  const categoriasExame = modalidade === "CARRO_E_MOTO" ? ["B", "A"] : modalidade === "MOTO" ? ["A"] : ["B"];
  const exameDaCategoria = (cat) =>
    exames.find((e) => (e.categoria || (modalidade === "MOTO" ? "A" : "B")) === cat);
  const concluidas = aulasDa.filter((a) => a.status === "concluida" && a.type !== "Exame Prático").length;
  const total = Number(matricula.quantidadeAulas) || 0;
  const etapa = etapaDaMatricula(matricula, concluidas);
  const progresso = total ? Math.min(100, Math.round((concluidas / total) * 100)) : 0;
  const encaminhado =
    Boolean(matricula.encaminhadoExame) ||
    matricula.agendamentoExame === "sim" ||
    matricula.resultadoExame === "reprovou";
  const setExameField = (k, v) => setExame((s) => ({ ...s, [k]: v }));

  const atualizar = async (patch) => {
    if (salvando) return;
    setSalvando(true);
    setErro("");
    try {
      await base44.entities.Matricula.update(matricula.id, patch);
      window.dispatchEvent(new Event("atlas:matriculas-alteradas"));
      await onReload();
    } catch (err) {
      setErro(err?.message || "Não foi possível atualizar a matrícula.");
    } finally {
      setSalvando(false);
    }
  };

  const registrarEstadoSincronizacao = async (acao, operacaoId, erroSync = "") => {
    const resposta = await base44.functions.invoke("ajustarCondicoesMatricula", {
      acao,
      matriculaId: matricula.id,
      operacaoId,
      erro: erroSync,
    });
    if (resposta?.data?.error || !resposta?.data?.ok) {
      throw new Error(resposta?.data?.error || "Não foi possível registrar o estado da sincronização.");
    }
  };

  const sincronizarContratoCondicoes = async (operacaoId = operacaoAjusteId || matricula.contratoSincronizacaoOperacaoId) => {
    if (!operacaoId) throw new Error("Não foi encontrada a identificação do ajuste para sincronizar o contrato.");
    if (!contratoMaisRecente) {
      await registrarEstadoSincronizacao("finalizar_sincronizacao", operacaoId);
      setContratoCondicoesPendente(false);
      return;
    }
    const payload = {
      matriculaId: matricula.id,
      ...(contratoAssinado ? {
        forcar_nova_versao: true,
        condicao_pagamento: condicoes.condicaoPagamento || "personalizado",
        valor_entrada: condicoes.condicaoPagamento === "entrada_40"
          ? Math.round(Number(condicoes.valorContratado) * 0.4 * 100) / 100
          : Number(condicoes.valorEntrada || 0),
        condicoes_pagamento_descricao: condicoes.condicoesPagamentoDescricao.trim(),
      } : {}),
    };
    const resposta = await base44.functions.invoke("gerarContratoAluno", payload);
    if (resposta?.data?.error || !resposta?.data?.contrato?.id) {
      throw new Error(resposta?.data?.error || "Não foi possível sincronizar o contrato.");
    }
    await registrarEstadoSincronizacao("finalizar_sincronizacao", operacaoId);
    window.dispatchEvent(new Event("atlas:ContratoAluno-alterados"));
    setContratoCondicoesPendente(false);
  };

  const tentarSincronizarCondicoes = async () => {
    if (sincronizandoCondicoes) return;
    setSincronizandoCondicoes(true);
    setErro("");
    try {
      await sincronizarContratoCondicoes(operacaoAjusteId || matricula.contratoSincronizacaoOperacaoId);
      setOperacaoAjusteId(null);
      await onReload();
    } catch (err) {
      const operacaoId = operacaoAjusteId || matricula.contratoSincronizacaoOperacaoId;
      if (operacaoId) {
        await registrarEstadoSincronizacao("falha_sincronizacao", operacaoId, err?.message || "Falha ao atualizar o contrato.").catch(() => {});
      }
      setContratoCondicoesPendente(true);
      setErro(err?.response?.data?.error || err?.message || "As condições foram salvas, mas o contrato continua pendente de atualização.");
    } finally {
      setSincronizandoCondicoes(false);
    }
  };

  const salvarCondicoes = async () => {
    const quantidade = Number(condicoes.quantidadeAulas);
    const valor = Number(condicoes.valorContratado);
    if (!Number.isSafeInteger(quantidade) || quantidade <= 0) {
      setErro("A quantidade de aulas deve ser um número inteiro maior que zero.");
      return;
    }
    if (quantidade !== Number(matricula.quantidadeAulas)) {
      setErro("A quantidade de aulas não pode ser alterada nesta edição. Use “Vender mais aulas” para registrar aulas adicionais.");
      return;
    }
    if (!Number.isFinite(valor) || valor < 0) {
      setErro("Informe um valor negociado válido, igual ou maior que zero.");
      return;
    }
    const valorEntrada = Number(condicoes.valorEntrada || 0);
    if (!Number.isFinite(valorEntrada) || valorEntrada < 0 || valorEntrada > valor) {
      setErro("O sinal deve ser válido e não pode ultrapassar o valor contratado.");
      return;
    }
    if (condicoes.condicaoPagamento === "entrada_40" && valorEntrada !== 0 && Math.abs(valorEntrada - valor * 0.4) > 0.01) {
      setErro("Na condição de entrada de 40%, o valor do sinal é calculado automaticamente.");
      return;
    }
    const operacaoId = operacaoAjusteId || crypto.randomUUID();
    setOperacaoAjusteId(operacaoId);
    setSalvando(true);
    setErro("");
    try {
      const resposta = await base44.functions.invoke("ajustarCondicoesMatricula", {
        matriculaId: matricula.id,
        operacaoId,
        quantidadeAulas: quantidade,
        valorContratado: valor,
        formaPagamento: condicoes.formaPagamento,
        condicaoPagamento: condicoes.condicaoPagamento || "personalizado",
        valorEntrada: condicoes.condicaoPagamento === "entrada_40"
          ? Math.round(valor * 0.4 * 100) / 100
          : valorEntrada,
        condicoesPagamentoDescricao: condicoes.condicoesPagamentoDescricao.trim(),
        validadeAte: condicoes.validadeAte,
        observacoes: condicoes.observacoes.trim(),
      });
      if (resposta?.data?.error || !resposta?.data?.ok) {
        throw new Error(resposta?.data?.error || "Não foi possível salvar as condições.");
      }
      setCondicoes((s) => ({
        ...s,
        quantidadeAulas: String(quantidade),
        valorContratado: String(valor),
        valorEntrada: String(condicoes.condicaoPagamento === "entrada_40" ? Math.round(valor * 0.4 * 100) / 100 : condicoes.condicaoPagamento === "integral" ? valor : valorEntrada),
      }));
      window.dispatchEvent(new Event("atlas:matriculas-alteradas"));
      setEditandoCondicoes(false);
      if (contratoMaisRecente) {
        try {
          await sincronizarContratoCondicoes();
          setOperacaoAjusteId(null);
        } catch (syncError) {
          await registrarEstadoSincronizacao("falha_sincronizacao", operacaoId, syncError?.message || "Falha ao atualizar o contrato.").catch(() => {});
          setContratoCondicoesPendente(true);
          setErro(`Condições salvas. O contrato precisa ser atualizado: ${syncError?.response?.data?.error || syncError?.message || "falha na sincronização"}`);
        }
      } else {
        try {
          await registrarEstadoSincronizacao("finalizar_sincronizacao", operacaoId);
          setOperacaoAjusteId(null);
        } catch (syncError) {
          setContratoCondicoesPendente(true);
          setErro(`Condições salvas. Não foi possível registrar a conclusão do fluxo: ${syncError?.message || "erro inesperado"}`);
        }
      }
      await onReload();
    } catch (err) {
      setErro(err?.response?.data?.error || err?.message || "Não foi possível salvar as condições.");
    } finally {
      setSalvando(false);
    }
  };

  /** Envia, em uma só mensagem, todas as aulas agendadas desta matrícula. */
  const enviarTodasAsAulas = () => {
    const agendadas = aulasDa
      .filter((a) => !["cancelada", "faltou", "concluida"].includes(a.status))
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
    if (!agendadas.length) {
      setErro("Nenhuma aula agendada nesta matrícula. Marque as aulas e envie depois.");
      return;
    }
    const href = linkWhatsApp(
      aluno?.whatsapp || aluno?.phone,
      mensagemAulasAgendadas({
        alunoNome: aluno?.name,
        aulas: agendadas,
        local: agendadas.find((a) => a.location)?.location,
        pacoteNome: matricula.pacoteNome,
        resumo: resumoPacote({
          matricula,
          aulas: aulasDa,
          agendadas: agendadas.filter((aula) => aula.type !== "Exame Prático").length,
        }),
      }),
    );
    if (!href) {
      setErro("O aluno não tem WhatsApp cadastrado. Complete o telefone no cadastro.");
      return;
    }
    setErro("");
    window.open(href, "_blank", "noopener,noreferrer");
  };


  return (
    <li className="rounded-xl border border-border bg-surface/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-card px-1.5 py-0.5 font-mono text-caption font-medium text-petrol-700">
            {matricula.numeroMatricula || "—"}
          </span>
          <Pill tone={STATUS_TONE[matricula.status] || "neutral"}>{STATUS_LABEL[matricula.status] || matricula.status}</Pill>
          <span className="text-caption text-muted-foreground">
            {MODALIDADE_LABEL[matricula.modalidade] || matricula.modalidade || "—"} · {fmtData(matricula.dataMatricula)}
          </span>
        </p>
        <p className="text-body-sm font-medium text-petrol-700">
          {matricula.pacoteNome || "Pacote não identificado"} · {total} aulas · {carregandoFinanceiro ? "Calculando financeiro…" : erroFinanceiro ? "Financeiro indisponível" : fmtBRL(contratado)}
        </p>
      </div>

      {/* Progresso do pacote */}
      <div className="mt-3">
        <div className="flex justify-between text-caption text-muted-foreground">
          <span>Aulas concluídas</span>
          <span>{concluidas}/{total || "—"} ({progresso}%)</span>
        </div>
        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-card">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progresso}%` }} />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <p className="flex items-center gap-1.5 text-caption font-medium text-muted-foreground">
            <FileText className="h-3.5 w-3.5" /> Contrato
          </p>
          {contratosDa.length === 0 ? (
            <p className="mt-1 text-caption text-muted-foreground">Sem contrato vinculado</p>
          ) : (
            <ul className="mt-1 space-y-1">
              {contratosDa.map((c) => {
                const info = statusAssinaturaInfo(resolveStatusAssinatura(c));
                return (
                  <li key={c.id} className="flex items-center gap-2 text-caption">
                    <span className="font-mono">{c.numero_contrato}</span>
                    <Pill tone="neutral">v{Number(c.versao) || 1}</Pill>
                    <Pill tone={info.tone}>{info.label}</Pill>
                    {c.substituido_por_id && <span className="text-[11px] text-muted-foreground">Versão substituída</span>}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-caption font-medium text-muted-foreground">
            <Receipt className="h-3.5 w-3.5" /> Pagamentos
          </p>
          <p className="mt-1 text-caption text-foreground">{carregandoFinanceiro ? "Consultando financeiro…" : erroFinanceiro ? "Valores indisponíveis" : `Pago ${fmtBRL(pago)} · Saldo ${fmtBRL(saldo)}`}</p>
          {erroFinanceiro && <div role="alert" className="text-caption text-destructive">{erroFinanceiro}<Button size="sm" variant="ghost" className="ml-1" onClick={recarregarFinanceiro}>Tentar novamente</Button></div>}
          {carregandoFinanceiro && <p className="text-caption text-muted-foreground">Aguardando confirmação do servidor</p>}
          <p className="text-caption text-muted-foreground">
            {recebimentosDa.length} {recebimentosDa.length === 1 ? "recebimento considerado" : "recebimentos considerados"}
          </p>
          <p className="mt-1 text-caption text-muted-foreground">Documentação: {matricula.statusDocumentacao === "REGULAR" ? "Regular" : matricula.statusDocumentacao === "IRREGULAR" ? "Irregular" : "Pendente"}</p>
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-caption font-medium text-muted-foreground">
            <Car className="h-3.5 w-3.5" /> Aulas
          </p>
          <p className="mt-1 text-caption text-foreground">{concluidas}/{aulasDa.length} concluídas</p>
          <p className="text-caption text-muted-foreground">Total do pacote: {total}</p>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-border bg-card p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-caption font-medium text-foreground">Condições da contratação</p>
          <Button size="sm" variant="subtle" onClick={() => setEditandoCondicoes((v) => !v)} disabled={salvando}>{editandoCondicoes ? "Fechar edição" : contratoAssinado ? "Alterar condições e emitir nova versão" : "Editar condições"}</Button>
          {contratoAssinado && <Pill tone="blue">A versão assinada será preservada</Pill>}
        </div>
        {editandoCondicoes ? (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-caption text-muted-foreground">Quantidade de aulas
              <Input className="mt-1" type="number" min="1" step="1" value={condicoes.quantidadeAulas} onChange={(e) => setCondicoes((s) => ({ ...s, quantidadeAulas: e.target.value }))} />
            </label>
            <label className="text-caption text-muted-foreground">Valor negociado (R$)
              <Input className="mt-1" type="number" min="0" step="0.01" value={condicoes.valorContratado} onChange={(e) => setCondicoes((s) => ({ ...s, valorContratado: e.target.value }))} />
            </label>
            <label className="text-caption text-muted-foreground">Forma de pagamento
              <MobileSelect className={`${selectClass} mt-1`} value={condicoes.formaPagamento} onChange={(e) => setCondicoes((s) => ({ ...s, formaPagamento: e.target.value }))}>
                <option value="">A combinar</option>
                {FORMAS_PADRAO.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </MobileSelect>
            </label>
            <label className="text-caption text-muted-foreground">Condição de pagamento
              <MobileSelect className={`${selectClass} mt-1`} value={condicoes.condicaoPagamento} onChange={(e) => setCondicoes((s) => ({ ...s, condicaoPagamento: e.target.value, valorEntrada: e.target.value === "entrada_40" ? String(Math.round(Number(s.valorContratado || 0) * 0.4 * 100) / 100) : s.valorEntrada }))}>
                <option value="personalizado">Condição negociada / personalizada</option>
                <option value="entrada_40">Entrada de 40%</option>
                <option value="integral">Pagamento integral</option>
              </MobileSelect>
            </label>
            <label className="text-caption text-muted-foreground">Sinal / entrada acordada (R$)
              <Input className="mt-1" type="number" min="0" step="0.01" max={Number(condicoes.valorContratado) || 0} value={condicoes.valorEntrada} disabled={condicoes.condicaoPagamento === "entrada_40"} onChange={(e) => setCondicoes((s) => ({ ...s, valorEntrada: e.target.value }))} />
            </label>
            <label className="text-caption text-muted-foreground sm:col-span-2">Parcelas e vencimentos acordados
              <Textarea className="mt-1" value={condicoes.condicoesPagamentoDescricao} onChange={(e) => setCondicoes((s) => ({ ...s, condicoesPagamentoDescricao: e.target.value }))} placeholder="Ex.: sinal de R$ ... na assinatura e saldo em ... parcelas de R$ ... nos dias ..." />
            </label>
            <label className="text-caption text-muted-foreground">Validade até
              <Input className="mt-1" type="date" value={condicoes.validadeAte} onChange={(e) => setCondicoes((s) => ({ ...s, validadeAte: e.target.value }))} />
            </label>
            <label className="text-caption text-muted-foreground sm:col-span-2">Observações/condições adicionais
              <Textarea className="mt-1" value={condicoes.observacoes} onChange={(e) => setCondicoes((s) => ({ ...s, observacoes: e.target.value }))} />
            </label>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <Button size="sm" onClick={salvarCondicoes} disabled={salvando}>Salvar condições</Button>
              <Button size="sm" variant="ghost" onClick={() => setEditandoCondicoes(false)} disabled={salvando}>Cancelar</Button>
            </div>
          </div>
        ) : <p className="mt-1 text-caption text-muted-foreground">{total} aulas · {carregandoFinanceiro ? "Calculando…" : erroFinanceiro ? "Valor indisponível" : fmtBRL(contratado)} · {FORMAS_PADRAO.find((f) => f.value === matricula.formaPagamento)?.label || "Forma a combinar"}</p>}
      </div>

      {recebimentosDa.length > 0 && (
        <ul className="mt-3 divide-y divide-border">
          {recebimentosDa.slice(0, 3).map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="text-caption text-foreground">
                {fmtData(r.data)} · {r.formaPagamento || "—"}{r.referencia ? ` · ${r.referencia}` : ""}
              </span>
              <span className="flex items-center gap-2">
                <span className="text-caption font-medium text-petrol-700">{fmtBRL(r.valor)}</span>
                <Pill tone={r.status === "pago" ? "success" : "warning"}>{r.status === "pago" ? "Recebido" : "A receber"}</Pill>
              </span>
            </li>
          ))}
        </ul>
      )}

      {contratoCondicoesPendente && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning/30 bg-warning/5 p-2">
          <p className="text-caption text-muted-foreground">As condições foram salvas na matrícula. Falta atualizar o contrato.</p>
          <Button size="sm" variant="subtle" onClick={tentarSincronizarCondicoes} disabled={sincronizandoCondicoes}>
            {sincronizandoCondicoes ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
            Tentar atualizar contrato
          </Button>
        </div>
      )}

      {erro && (
        <p role="alert" className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 p-2 text-caption text-destructive">
          {erro}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {matricula.status !== "CANCELADA" && (
          <Button size="sm" variant="subtle" onClick={() => setShowPagamento(true)} disabled={salvando || carregandoFinanceiro || Boolean(erroFinanceiro) || !financeiro}>
            <Receipt className="h-4 w-4" /> Registrar pagamento
          </Button>
        )}
        {matricula.status !== "CANCELADA" && (
          <label className="inline-flex items-center gap-2 text-caption text-muted-foreground">
            <ShieldCheck className="h-4 w-4" /> Documentação
            <MobileSelect className="h-9 min-w-[145px]" value={matricula.statusDocumentacao || "PENDENTE"} onChange={(e) => atualizar({
              statusDocumentacao: e.target.value,
              documentacaoVerificadaEm: new Date().toISOString(),
            })} disabled={salvando} aria-label="Situação da documentação">
              <option value="PENDENTE">Pendente</option>
              <option value="REGULAR">Regular</option>
              <option value="IRREGULAR">Irregular</option>
            </MobileSelect>
          </label>
        )}
        {matricula.status !== "CANCELADA" && (
          <Button size="sm" onClick={enviarTodasAsAulas} disabled={salvando}>
            <MessageCircle className="h-4 w-4" /> Enviar todas as aulas no WhatsApp
          </Button>
        )}
        {matricula.status !== "CANCELADA" && !encaminhado && etapa !== "fim_pacote" && (
          <Button size="sm" variant="subtle" onClick={onNovaMatricula} disabled={salvando}>
            <RotateCcw className="h-4 w-4" /> Nova matrícula
          </Button>
        )}
        {salvando && <span className="inline-flex items-center gap-1 text-caption text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Salvando…</span>}
      </div>

      {matricula.status === "ATIVA" && (
        <VenderMaisAulas matricula={matricula} contrato={contratoMaisRecente} onSaved={onReload} />
      )}

      {/* Fim de pacote / exame — tudo registrado na própria matrícula */}
      {matricula.status !== "CANCELADA" && (
        <div className="mt-3 rounded-xl border border-border bg-card p-3">
          {matricula.status === "CONCLUIDA" ? (
            <p className="flex items-center gap-1.5 text-body-sm text-success-700">
              <Trophy className="h-4 w-4" /> Matrícula concluída{matricula.resultadoExame === "passou" ? " — aprovado no exame prático" : ""}.
            </p>
          ) : encaminhado ? (
            <div className="space-y-3">
              <p className="flex items-center gap-1.5 text-body-sm font-medium text-petrol-700">
                <ArrowRight className="h-4 w-4" /> Exame prático desta matrícula
              </p>
              {categoriasExame.map((cat) => (
                <AgendarExame
                  key={cat}
                  matricula={matricula}
                  categoria={cat}
                  aulaExame={exameDaCategoria(cat)}
                  onSaved={onReload}
                />
              ))}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-caption font-medium text-muted-foreground">Conseguiu agendar?
                  <MobileSelect className={`${selectClass} mt-1`} value={exame.agendamentoExame} onChange={(e) => setExameField("agendamentoExame", e.target.value)}>
                    <option value="pendente">pendente</option>
                    <option value="sim">Sim, conseguiu</option>
                    <option value="nao">Não conseguiu</option>
                  </MobileSelect>
                </label>
                <label className="block text-caption font-medium text-muted-foreground">Resultado
                  <MobileSelect className={`${selectClass} mt-1`} value={exame.resultadoExame} onChange={(e) => setExameField("resultadoExame", e.target.value)}>
                    <option value="pendente">pendente</option>
                    <option value="passou">passou</option>
                    <option value="reprovou">reprovou</option>
                  </MobileSelect>
                </label>
                <label className="block text-caption font-medium text-muted-foreground sm:col-span-2">Feedback do aluno
                  <Textarea value={exame.feedbackExame} onChange={(e) => setExameField("feedbackExame", e.target.value)} placeholder="Retorno do aluno sobre o agendamento/exame." className="mt-1 min-h-[70px]" />
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() =>
                    atualizar({
                      resultadoExame: exame.resultadoExame,
                      agendamentoExame: exame.agendamentoExame,
                      feedbackExame: exame.feedbackExame,
                    })
                  }
                  disabled={salvando}
                >
                  Salvar exame
                </Button>
                {exame.resultadoExame === "passou" && (
                  <Button size="sm" onClick={() => atualizar({ ...exame, status: "CONCLUIDA" })} disabled={salvando}>
                    <Trophy className="h-4 w-4" /> Concluir matrícula
                  </Button>
                )}
                {exame.resultadoExame === "reprovou" && (
                  <Button
                    size="sm"
                    variant="subtle"
                    onClick={() => {
                      const reset = { resultadoExame: "pendente", agendamentoExame: "pendente", feedbackExame: exame.feedbackExame };
                      setExame(reset);
                      atualizar(reset);
                    }}
                    disabled={salvando}
                  >
                    <RotateCcw className="h-4 w-4" /> Agendar novamente
                  </Button>
                )}
              </div>
              <p className="text-caption text-muted-foreground">Registre aqui o feedback e o resultado. O exame lançado acima aparece na agenda e no Google Agenda.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="flex items-center gap-1.5 text-body-sm font-medium text-petrol-700">
                <CalendarDays className="h-4 w-4" /> Exame prático desta matrícula
              </p>
              {categoriasExame.map((cat) => (
                <AgendarExame
                  key={cat}
                  matricula={matricula}
                  categoria={cat}
                  aulaExame={exameDaCategoria(cat)}
                  onSaved={onReload}
                />
              ))}
              <div className="flex flex-wrap items-center gap-2">
                {etapa === "fim_pacote" && (
                  <Button size="sm" onClick={() => atualizar({ encaminhadoExame: true })} disabled={salvando}>
                    <ArrowRight className="h-4 w-4" /> Encaminhar para exame
                  </Button>
                )}
                <p className="flex w-full items-center gap-1.5 text-caption text-muted-foreground">
                  <Flag className="h-3.5 w-3.5" />
                  {etapa === "fim_pacote"
                    ? "Todas as aulas do pacote foram concluídas. Registre a decisão desta matrícula."
                    : `Aulas concluídas: ${concluidas} de ${total}. A data do exame pode ser registrada a qualquer momento; o exame não consome aulas do pacote.`}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {matricula.status !== "CANCELADA" && (() => {
        // Contrato e documentação ficam registrados na ficha, mas não bloqueiam o agendamento.
        if (matricula.status !== "ATIVA") {
          return (
            <div className="mt-4 rounded-xl border border-warning/30 bg-warning/5 p-3 text-body-sm text-muted-foreground">
              <p className="font-medium text-foreground">Agendamento indisponível</p>
              <p className="mt-1">A matrícula precisa estar ativa para receber aulas.</p>
            </div>
          );
        }
        return <ScheduleLessonPanel aluno={aluno} matricula={matricula} onChanged={onReload} />;
      })()}

      {showPagamento && (
        <RegistrarPagamentoModal
          aluno={aluno}
          matricula={matricula}
          saldoAberto={saldo ?? 0}
          onClose={() => setShowPagamento(false)}
          onSaved={async () => {
            setShowPagamento(false);
            await onReload();
            await recarregarFinanceiro();
            window.dispatchEvent(new Event("atlas:recebimentos-alunos-alterados"));
          }}
        />
      )}
    </li>
  );
}