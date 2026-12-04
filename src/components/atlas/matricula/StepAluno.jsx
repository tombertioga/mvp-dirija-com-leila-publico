import { useEffect, useMemo, useState } from "react";
import { useEntityCollection } from "@/hooks/useEntityCollection";
import { base44 } from "@/api/base44Client";
import { Button, Input } from "@/components/ds/index";
import { Search, Loader2, AlertCircle, UserPlus, UserCheck, CheckCircle2 } from "lucide-react";
import AlunoForm from "./AlunoForm";
import { normalizarCpf, formatarCpf, cpfValido } from "@/lib/cpfValidacao";

/** Dados pessoais que podem ser corrigidos já no início do fluxo. */
const CAMPOS_ALUNO = [
  { campo: "name", label: "Nome completo", full: true },
  { campo: "cpf", label: "CPF" },
  { campo: "phone", label: "Telefone" },
  { campo: "whatsapp", label: "WhatsApp" },
  { campo: "endereco", label: "Rua / logradouro", full: true },
  { campo: "numeroEndereco", label: "Número" },
  { campo: "bairro", label: "Bairro" },
  { campo: "cidade", label: "Cidade" },
  { campo: "cep", label: "CEP" },
];

/**
 * Etapa 1 do fluxo: o CPF é o ponto de partida. Se o aluno já existir, a
 * matrícula dele é carregada e os dados pessoais podem ser corrigidos antes
 * de seguir para o pacote. Se o CPF for novo, o aluno é cadastrado aqui.
 * @param {{ aluno: any, matricula: any, onSelecionar: (aluno: any, matricula: any) => any }} props
 */
export default function StepAluno({ aluno, matricula, onSelecionar }) {
  const { items, loading, error } = useEntityCollection("Aluno", { sort: "-created_date", limit: 500, cursorPagination: true });
  const [termo, setTermo] = useState("");
  const [cadastrando, setCadastrando] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [dados, setDados] = useState(aluno || null);
  const [salvando, setSalvando] = useState(false);
  const [retorno, setRetorno] = useState(null);

  useEffect(() => {
    setDados(aluno || null);
    setRetorno(null);
  }, [aluno]);

  const digitos = normalizarCpf(termo);
  const resultados = useMemo(() => {
    const texto = termo.trim();
    if (!texto) return [];
    if (digitos.length >= 3) {
      return items.filter((a) => normalizarCpf(a.cpf).includes(digitos)).slice(0, 8);
    }
    const nome = texto.toLowerCase();
    return items.filter((a) => String(a.name || "").toLowerCase().includes(nome)).slice(0, 8);
  }, [items, termo, digitos]);

  const selecionar = async (a) => {
    setCarregando(true);
    try {
      const ativas = await base44.entities.Matricula.filter(
        { alunoId: a.id, status: "ATIVA" },
        { sort: "-dataMatricula", limit: 5 },
      );
      const lista = Array.isArray(ativas) ? ativas : ativas?.items || [];
      setTermo("");
      onSelecionar(a, lista[0] || null);
    } finally {
      setCarregando(false);
    }
  };

  const salvarDados = async () => {
    if (!dados || salvando) return;
    setSalvando(true);
    setRetorno(null);
    try {
      const digitosCpf = normalizarCpf(dados.cpf);
      if (digitosCpf && !cpfValido(digitosCpf)) {
        setRetorno({ tone: "error", text: "CPF inválido: confira os dígitos informados." });
        return;
      }
      const payload = Object.fromEntries(CAMPOS_ALUNO.map((c) => [c.campo, dados[c.campo] ?? ""]));
      payload.cpf = digitosCpf ? formatarCpf(digitosCpf) : "";
      const resposta = await base44.functions.invoke("atualizarDadosAluno", {
        alunoId: aluno.id,
        ...payload,
      });
      const atualizado = resposta?.data?.aluno;
      if (!atualizado?.id) throw new Error("Atualização do aluno não confirmada.");
      onSelecionar(atualizado, matricula);
      setRetorno({ tone: "success", text: "Dados do aluno atualizados." });
    } catch (err) {
      setRetorno({ tone: "error", text: err?.message || "Não foi possível salvar os dados do aluno." });
    } finally {
      setSalvando(false);
    }
  };

  if (aluno) {
    return (
      <section className="space-y-4">
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <UserCheck className="mt-0.5 h-5 w-5 shrink-0 text-success-700" />
              <div className="min-w-0">
                <p className="font-heading text-body font-semibold text-petrol-700">{aluno.name}</p>
                <p className="text-caption text-muted-foreground">{aluno.cpf || "CPF não informado"}</p>
                <p className="mt-1 text-caption text-muted-foreground">
                  {matricula
                    ? `Matrícula ${matricula.numeroMatricula} · ${matricula.pacoteNome || "pacote"} · ${Number(matricula.quantidadeAulas) || 0} aulas`
                    : "Sem matrícula ativa: escolha o pacote na próxima etapa."}
                </p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onSelecionar(null, null)}>
              Trocar aluno
            </Button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {CAMPOS_ALUNO.map((c) => (
              <div key={c.campo} className={c.full ? "sm:col-span-2" : ""}>
                <label className="mb-1.5 block text-caption font-medium text-muted-foreground">{c.label}</label>
                <Input
                  value={dados?.[c.campo] ?? ""}
                  onChange={(e) => setDados((s) => ({ ...s, [c.campo]: e.target.value }))}
                />
              </div>
            ))}
          </div>

          {retorno && (
            <p
              role="status"
              className={`mt-3 flex items-center gap-1.5 text-body-sm ${retorno.tone === "error" ? "text-destructive" : "text-success-700"}`}
            >
              {retorno.tone === "error" ? <AlertCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
              {retorno.text}
            </p>
          )}

          <div className="mt-3">
            <Button size="sm" onClick={salvarDados} disabled={salvando} className="min-h-11 w-full sm:w-auto">
              {salvando ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Salvar dados do aluno
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <p className="font-heading text-body font-semibold text-petrol-700">CPF do aluno</p>
        <p className="mt-1 text-caption text-muted-foreground">
          Digite o CPF. Se o aluno já existir, a matrícula dele é carregada e você pode corrigir nome, telefone e
          endereço antes de seguir. Cada CPF tem uma única matrícula.
        </p>
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            placeholder="000.000.000-00 ou nome do aluno"
            aria-label="CPF ou nome do aluno"
            inputMode="numeric"
            className="h-11 pl-9"
          />
        </div>
        {carregando ? (
          <p className="mt-3 flex items-center gap-2 text-body-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando a matrícula do aluno...
          </p>
        ) : loading ? (
          <p className="mt-3 flex items-center gap-2 text-body-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando alunos...
          </p>
        ) : error ? (
          <p className="mt-3 flex items-center gap-1.5 text-body-sm text-destructive">
            <AlertCircle className="h-4 w-4" /> {error}
          </p>
        ) : termo.trim() && resultados.length === 0 ? (
          <p className="mt-3 text-body-sm text-muted-foreground">Nenhum aluno com esse CPF. Cadastre o aluno abaixo.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {resultados.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => selecionar(a)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-3 text-left transition-colors hover:bg-surface/70 focus-ring"
                >
                  <span className="min-w-0">
                    <span className="block font-medium text-petrol-700">{a.name}</span>
                    <span className="text-caption text-muted-foreground">
                      {a.cpf || "CPF não informado"}{a.phone ? ` · ${a.phone}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-caption font-medium text-primary">Selecionar</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {cadastrando ? (
        <AlunoForm
          alunos={items}
          onCriado={(novo) => {
            setCadastrando(false);
            onSelecionar(novo, null);
          }}
          onCancelar={() => setCadastrando(false)}
        />
      ) : (
        <Button variant="subtle" size="sm" onClick={() => setCadastrando(true)}>
          <UserPlus className="h-4 w-4" /> Cadastrar novo aluno
        </Button>
      )}
    </section>
  );
}