import { useState } from "react";
import { X, Loader2, Save, AlertTriangle } from "lucide-react";
import { Button, Input, Textarea } from "@/components/ds/index";
import { salvarEdicaoContratoPendente } from "@/lib/contratoService";

export default function ContratoEdicaoModal({ contrato, onFechar, onSalvo }) {
  const [form, setForm] = useState({
    dias_aulas: contrato.dias_aulas || "",
    horarios_aulas: contrato.horarios_aulas || "",
    observacoes: contrato.observacoes || "",
  });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const set = (key, value) => setForm((s) => ({ ...s, [key]: value }));

  const salvar = async () => {
    setSalvando(true); setErro(""); setAviso("");
    try {
      const atualizado = await salvarEdicaoContratoPendente(contrato, {
        ...form,
      });
      setAviso("Dados complementares atualizados. As condições comerciais permanecem vinculadas à matrícula.");
      await onSalvo?.(atualizado);
    } catch (e) {
      setErro(e?.message || "Não foi possível salvar a edição.");
    } finally { setSalvando(false); }
  };

  const campo = (label, key, props = {}) => (
    <label className="block text-caption font-medium text-muted-foreground">{label}
      <Input className="mt-1" value={form[key]} onChange={(e) => set(key, e.target.value)} {...props} />
    </label>
  );

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/45 backdrop-blur-[2px] sm:items-center" onMouseDown={onFechar}>
      <section role="dialog" aria-modal="true" aria-label={`Editar contrato ${contrato.numero_contrato}`}
        className="relative max-h-[94dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-border bg-card p-4 shadow-2xl sm:rounded-2xl sm:p-6"
        onMouseDown={(e) => e.stopPropagation()}>
        <header className="mb-4 flex items-start justify-between gap-3">
          <div><p className="font-heading text-lg font-semibold text-petrol-700">Editar contrato antes do envio</p>
            <p className="mt-1 text-caption text-muted-foreground">{contrato.numero_contrato} · versão {Number(contrato.versao) || 1} · {contrato.aluno_nome}</p></div>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="rounded-lg p-2 hover:bg-surface"><X className="h-5 w-5" /></button>
        </header>
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/5 p-3 text-caption text-muted-foreground">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          Esta edição só é permitida antes da assinatura. Ao salvar, o PDF será refeito. Contratos assinados ou validados permanecem imutáveis; alterações neles exigem nova versão.
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2 rounded-lg border border-border bg-surface/60 p-3 text-caption text-muted-foreground">
            Dados pessoais do aluno são obtidos do cadastro principal. Corrija nome, CPF, telefone ou endereço no cadastro do aluno para manter uma única fonte de verdade.
          </div>
          <div className="sm:col-span-2 rounded-xl border border-border bg-surface/60 p-3 text-body-sm text-muted-foreground">
            <strong>Condições comerciais protegidas:</strong> pacote, modalidade, quantidade de aulas, preço, desconto e pagamento são definidos na matrícula. Para alterá-los, use a edição de condições da matrícula; este editor não cria uma segunda fonte de valores.
            <div className="mt-2 font-medium text-foreground">
              {contrato.plano_nome || "Pacote"} · {contrato.modalidade || "—"} · {Number(contrato.quantidade_aulas) || 0} aulas · R$ {Number(contrato.valor_total || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            </div>
          </div>
          {campo("Dias das aulas", "dias_aulas", { placeholder: "Ex.: segunda, quarta e sexta" })}
          {campo("Horários", "horarios_aulas", { placeholder: "Ex.: a combinar com a instrutora" })}
          <div className="sm:col-span-2 rounded-lg border border-border bg-surface/60 p-3 text-caption text-muted-foreground">
            Condição de pagamento: {contrato.condicao_pagamento || "personalizado"} · Entrada: R$ {Number(contrato.valor_entrada || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            {contrato.condicoes_pagamento_descricao ? <p className="mt-1">{contrato.condicoes_pagamento_descricao}</p> : null}
            Para alterar entrada, parcelas ou forma de pagamento, utilize as condições da matrícula.
          </div>
          <label className="block text-caption font-medium text-muted-foreground sm:col-span-2">Observações e cláusulas particulares
            <Textarea className="mt-1 min-h-20" value={form.observacoes} onChange={(e) => set("observacoes", e.target.value)} placeholder="Condições específicas combinadas com o aluno." />
          </label>
        </div>
        {erro && <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-body-sm text-destructive">{erro}</p>}
        {aviso && <p role="status" className="mt-4 rounded-lg border border-success/30 bg-success/5 p-3 text-body-sm text-success-700">{aviso}</p>}
        <footer className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="subtle" onClick={onFechar} disabled={salvando}>Fechar</Button>
          <Button onClick={salvar} disabled={salvando}>{salvando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Salvar alterações</Button>
        </footer>
      </section>
    </div>
  );
}
