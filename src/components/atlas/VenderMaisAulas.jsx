import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button, Input } from "@/components/ds/index";
import { gerarNovaVersaoContrato } from "@/lib/contratoService";
import { Loader2, Plus, AlertCircle, CheckCircle2, RefreshCw } from "lucide-react";

const fmtBRL = (v) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 });

export default function VenderMaisAulas({ matricula, contrato, onSaved }) {
  const [aberto, setAberto] = useState(false);
  const [aulas, setAulas] = useState("");
  const [valor, setValor] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [contratoPendente, setContratoPendente] = useState(false);
  const [operacaoId, setOperacaoId] = useState(null);
  const assinado = ["assinado_recebido", "assinatura_validada"].includes(contrato?.status_assinatura);

  const sincronizarContrato = async () => {
    if (!contrato?.id) return;
    if (assinado) {
      await gerarNovaVersaoContrato(contrato);
    } else {
      const resposta = await base44.functions.invoke("gerarContratoAluno", { matriculaId: matricula.id });
      if (resposta?.data?.error || !resposta?.data?.contrato?.id) throw new Error(resposta?.data?.error || "Não foi possível sincronizar o contrato.");
    }
    window.dispatchEvent(new Event("atlas:ContratoAluno-alterados"));
    setContratoPendente(false);
  };

  const tentarSincronizarContrato = async () => {
    if (sincronizando) return;
    setSincronizando(true);
    setErro("");
    try {
      await sincronizarContrato();
      setSucesso("Contrato atualizado. A venda já estava registrada e não foi repetida.");
      try { await onSaved?.(); } catch { /* A venda já está confirmada. */ }
    } catch (err) {
      setErro(err?.response?.data?.error || err?.message || "Não foi possível sincronizar o contrato. A venda permanece registrada.");
    } finally {
      setSincronizando(false);
    }
  };

  const vender = async () => {
    const adicionais = Number(aulas);
    const valorAdicional = Number(String(valor).replace(",", "."));
    if (!Number.isSafeInteger(adicionais) || adicionais <= 0) return setErro("Informe quantas aulas serão vendidas.");
    if (!Number.isFinite(valorAdicional) || valorAdicional < 0) return setErro("Informe um valor válido para as aulas adicionais.");
    setSalvando(true);
    setErro("");
    setSucesso("");
    const chave = operacaoId || crypto.randomUUID();
    setOperacaoId(chave);
    try {
      const resposta = await base44.functions.invoke("venderAulasAdicionais", { matriculaId: matricula.id, operacaoId: chave, quantidadeAulas: adicionais, valorAdicional });
      if (resposta?.data?.error || !resposta?.data?.ok) throw new Error(resposta?.data?.error || "Não foi possível confirmar a venda adicional.");
      const venda = resposta.data.venda || { quantidadeAulas: adicionais, valorAdicional };
      const quantidadeConfirmada = Number(venda.quantidadeAulas) || adicionais;
      const valorConfirmado = Number(venda.valorAdicional) || 0;
      setOperacaoId(null);
      setAulas("");
      setValor("");
      setAberto(false);
      setSucesso(`${quantidadeConfirmada} aula(s) adicionadas por ${fmtBRL(valorConfirmado)}.`);
      window.dispatchEvent(new Event("atlas:matriculas-alteradas"));
      try { await onSaved?.(); } catch { /* Não desfaz nem invalida uma venda já confirmada. */ }
      if (contrato?.id) {
        try {
          await sincronizarContrato();
          setSucesso(`${quantidadeConfirmada} aula(s) adicionadas por ${fmtBRL(valorConfirmado)}. Contrato atualizado.`);
        } catch (err) {
          setContratoPendente(true);
          setErro(`A venda foi registrada, mas o contrato ainda precisa ser atualizado: ${err?.response?.data?.error || err?.message || "falha na sincronização"}`);
        }
      }
    } catch (err) {
      // Mantém a chave se a resposta for incerta: a repetição será reconhecida pelo backend.
      setErro(err?.response?.data?.error || err?.message || "Não foi possível confirmar a venda. Tente novamente com a mesma operação.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="mt-3 rounded-xl border border-border bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-caption font-medium text-foreground">Vender mais aulas</p>
        <Button size="sm" variant="subtle" onClick={() => { setAberto((v) => !v); setErro(""); }} disabled={salvando || contratoPendente}>
          <Plus className="h-4 w-4" /> {aberto ? "Fechar" : "Adicionar aulas"}
        </Button>
      </div>
      <p className="mt-1 text-caption text-muted-foreground">Hoje: {Number(matricula.quantidadeAulas) || 0} aulas · {fmtBRL(matricula.valorContratado)}</p>
      {aberto && (
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <label className="text-caption text-muted-foreground">Aulas adicionais<Input className="mt-1 h-11" type="number" min="1" step="1" value={aulas} onChange={(e) => setAulas(e.target.value)} placeholder="4" /></label>
          <label className="text-caption text-muted-foreground">Valor cobrado (R$)<Input className="mt-1 h-11" type="number" min="0" step="0.01" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="400" /></label>
          <div className="flex items-end"><Button size="sm" onClick={vender} disabled={salvando} className="min-h-11 w-full">{salvando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Registrar venda</Button></div>
        </div>
      )}
      {contratoPendente && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning/30 bg-warning/5 p-2"><p className="text-caption text-muted-foreground">Venda confirmada. Falta atualizar o contrato.</p><Button size="sm" variant="subtle" onClick={tentarSincronizarContrato} disabled={sincronizando}>{sincronizando ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Tentar atualizar contrato</Button></div>}
      {erro && <p role="alert" className="mt-2 flex items-start gap-1.5 text-caption text-destructive"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {erro}</p>}
      {sucesso && <p role="status" className="mt-2 flex items-center gap-1.5 text-caption text-success-700"><CheckCircle2 className="h-3.5 w-3.5" /> {sucesso}</p>}
    </div>
  );
}
