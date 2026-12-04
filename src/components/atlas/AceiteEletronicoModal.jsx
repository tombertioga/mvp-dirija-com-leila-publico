import { useMemo, useState } from "react";
import { X, FileText, Loader2, ShieldCheck, FileCheck2 } from "lucide-react";
import { Button } from "@/components/ds/index";
import { Input } from "@/components/ui/input";
import { urlContrato } from "@/lib/contratoService";
import { registrarAceiteEletronico } from "@/lib/assinaturaContrato";
import { conferirIdentidadeContratante } from "@/lib/aceiteEletronico";
import { useAuth } from "@/lib/AuthContext";

const brl = (v) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 });

/**
 * Tela de leitura e aceite eletrônico do contrato: o contratante lê o
 * documento, se identifica (nome e CPF conferidos contra o snapshot) e marca
 * a concordância expressa. O registro guarda data, hora e o hash SHA-256 do
 * PDF final. Não substitui a conferência pelo validador do ITI.
 *
 * @param {{ contrato: any, onFechar: () => any, onConcluido: (contrato: any) => any }} props
 */
export default function AceiteEletronicoModal({ contrato, onFechar, onConcluido }) {
  const { user } = useAuth();
  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [concordou, setConcordou] = useState(false);
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState("");
  const [abrindoPdf, setAbrindoPdf] = useState(false);

  const conferencia = useMemo(() => conferirIdentidadeContratante(contrato, { nome, cpf }), [contrato, nome, cpf]);
  const podeConfirmar = conferencia.ok && concordou && !processando;

  const abrirPdf = async () => {
    setAbrindoPdf(true);
    setErro("");
    try {
      const { url } = await urlContrato(contrato);
      window.open(url, "_blank", "noopener");
    } catch (err) {
      setErro(err?.message || "Não foi possível abrir o PDF do contrato.");
    } finally {
      setAbrindoPdf(false);
    }
  };

  const confirmar = async () => {
    setProcessando(true);
    setErro("");
    try {
      const atualizado = await registrarAceiteEletronico(contrato, { nome, cpf });
      onConcluido(atualizado);
    } catch (err) {
      setErro(err?.message || "Não foi possível registrar o aceite. Tente novamente.");
    } finally {
      setProcessando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-end justify-center sm:items-center" onClick={onFechar}>
      <button type="button" aria-label="Fechar" className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onFechar} />
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`Aceite eletrônico do contrato ${contrato?.numero_contrato || ""}`}
        className="relative z-[111] max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-border bg-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl sm:max-w-2xl sm:rounded-2xl sm:p-6 sm:pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 font-heading text-body font-semibold text-petrol-700">
              <FileCheck2 className="h-5 w-5" /> Aceite eletrônico do contrato
            </p>
            <p className="mt-1 text-caption text-muted-foreground">
              {contrato?.numero_contrato} · {contrato?.aluno_nome} · {brl(contrato?.valor_total)}
            </p>
          </div>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-surface focus-ring">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-surface/60 p-3 sm:p-4">
            <p className="font-heading text-body-sm font-semibold text-petrol-700">1. Leitura do contrato</p>
            <p className="mt-1 text-body-sm text-muted-foreground">
              Abra o documento e leia todas as cláusulas com o contratante antes de registrar o aceite.
            </p>
            <Button type="button" variant="subtle" size="sm" className="mt-3 min-h-10" onClick={abrirPdf} disabled={abrindoPdf}>
              {abrindoPdf ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />} Abrir o PDF do contrato
            </Button>
          </div>

          <div className="rounded-xl border border-border bg-surface/60 p-3 sm:p-4">
            <p className="font-heading text-body-sm font-semibold text-petrol-700">2. Identificação do contratante</p>
            <p className="mt-1 text-body-sm text-muted-foreground">
              O nome e o CPF devem corresponder ao contratante registrado no contrato.
            </p>
            <div className="mt-3 grid gap-3">
              <label className="block text-caption font-medium text-muted-foreground">
                Nome completo
                <Input
                  value={nome}
                  onChange={(e) => { setNome(e.target.value); setErro(""); }}
                  placeholder="Digite exatamente como no contrato"
                  className="mt-1 h-11"
                  autoComplete="off"
                />
              </label>
              <label className="block text-caption font-medium text-muted-foreground">
                CPF
                <Input
                  value={cpf}
                  onChange={(e) => { setCpf(e.target.value); setErro(""); }}
                  placeholder="Somente números"
                  className="mt-1 h-11"
                  inputMode="numeric"
                  autoComplete="off"
                />
              </label>
            </div>
            {nome && cpf && !conferencia.ok && (
              <ul className="mt-2 list-inside list-disc text-caption text-destructive">
                {conferencia.erros.map((e, i) => <li key={i}>{e}</li>)}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-border bg-surface/60 p-3 sm:p-4">
            <p className="font-heading text-body-sm font-semibold text-petrol-700">3. Concordância expressa</p>
            <label className="mt-2 flex min-h-11 items-start gap-3 text-body-sm text-foreground">
              <input
                type="checkbox"
                checked={concordou}
                onChange={(e) => { setConcordou(e.target.checked); setErro(""); }}
                className="mt-1 h-4 w-4 accent-[hsl(var(--primary))]"
              />
              <span>
                Declaro que li e compreendi todas as cláusulas do contrato, que concordo com elas e que o aceite é registrado com
                meu nome, CPF, data e hora.
              </span>
            </label>
          </div>

          {erro && <p role="alert" className="text-body-sm text-destructive">{erro}</p>}

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="subtle" onClick={onFechar} className="min-h-11" disabled={processando}>
              Cancelar
            </Button>
            <Button type="button" onClick={confirmar} className="min-h-11" disabled={!podeConfirmar}>
              {processando ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />} Registrar aceite eletrônico
            </Button>
          </div>
          <p className="text-caption text-muted-foreground">
            O aceite registra a concordância expressa e gera o PDF final com certificado de aceite e hash SHA-256, guardado em
            armazenamento privado. A conferência no validador do ITI continua disponível quando o aluno assinar pelo gov.br.
          </p>
        </div>
      </section>
    </div>
  );
}