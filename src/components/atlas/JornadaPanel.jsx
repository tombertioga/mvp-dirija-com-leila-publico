import { useEffect, useState } from "react";
import {
  X,
  Check,
  Save,
  GraduationCap,
  Car,
  Flag,
  ArrowRight,
  Trophy,
} from "lucide-react";
import { Pill } from "./atlasPrimitives";
import { base44 } from "@/api/base44Client";
import { Button, Input, Textarea } from "@/components/ds/index";
import MobileSelect from "@/components/ui/mobile-select";
import { normalizarCpf, formatarCpf, cpfValido } from "@/lib/cpfValidacao";
import MatriculasPanel from "./MatriculasPanel";
import { dedupeRecebimentos } from "@/lib/recebimentosDuplicados";
import {
  ETAPAS,
  etapaDoAluno,
  etapaTone,
  resumoAluno,
  aulasConcluidasPorMatricula,
} from "@/lib/matriculaResumo";

export const PROGRAMS = [
  "Primeira Habilitação",
  "Aperfeiçoamento",
  "Exame Prático",
  "Medo de Dirigir",
  "Baliza",
  "Outro",
];

export const SEXO_OPTIONS = ["Feminino", "Masculino", "Outro"];

const ETAPA_ICONS = { cadastro: GraduationCap, em_aulas: Car, fim_pacote: Flag, exame: ArrowRight, concluido: Trophy };
export const STAGES = ETAPAS.map((etapa) => ({ ...etapa, icon: ETAPA_ICONS[etapa.key] }));
export const stageTone = etapaTone;

const selectClass =
  "flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground focus-ring";

/** Campos do cadastro pessoal que a ficha do aluno pode alterar. */
const CAMPOS_CADASTRO = [
  "name",
  "cpf",
  "idade",
  "sexo",
  "phone",
  "whatsapp",
  "email",
  "endereco",
  "numeroEndereco",
  "bairro",
  "cidade",
  "estado",
  "cep",
  "notes",
];

/**
 * Monta apenas os campos editáveis: evita reenviar campos internos do registro
 * (id, datas, created_by_id), que podem fazer a gravação falhar.
 */
function payloadCadastro(form) {
  const payload = {};
  for (const campo of CAMPOS_CADASTRO) {
    if (campo === "cpf") {
      const digitos = normalizarCpf(form.cpf);
      payload.cpf = digitos ? formatarCpf(digitos) : "";
      continue;
    }
    if (campo === "sexo") {
      if (form.sexo) payload.sexo = form.sexo;
      continue;
    }
    if (campo === "idade") {
      const idade = Number(form.idade);
      payload.idade = form.idade === "" || form.idade == null || Number.isNaN(idade) ? null : idade;
      continue;
    }
    payload[campo] = form[campo] ?? "";
  }
  return payload;
}

function Field({ label, children, full = false }) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <label className="mb-1.5 block text-caption font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}

function Section({ title, icon: Icon, children }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h3 className="mb-4 flex items-center gap-2 font-heading text-body font-semibold text-petrol-700">
        <Icon className="h-4 w-4" strokeWidth={1.75} /> {title}
      </h3>
      {children}
    </section>
  );
}

/**
 * JornadaPanel — ficha do aluno.
 * O cadastro guarda identidade e contato; a Matrícula é a fonte de verdade de
 * cada contratação (pacote, modalidade, aulas, pagamentos, contrato e exame).
 */
export default function JornadaPanel({ aluno, onClose, onUpdate, onNavigate }) {
  const [form, setForm] = useState(aluno);
  const [dados, setDados] = useState({ matriculas: [], aulas: [], recebimentos: [], contratos: [] });
  const [loadingDados, setLoadingDados] = useState(true);
  const [erroDados, setErroDados] = useState("");
  const [savingChanges, setSavingChanges] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");

  const carregar = async () => {
    if (!aluno?.id) return;
    setLoadingDados(true);
    setErroDados("");
    try {
      const lista = (r) => (Array.isArray(r) ? r : r?.items || []);
      const [matriculas, aulas, recebimentos, contratos] = await Promise.all([
        base44.entities.Matricula.filter({ alunoId: aluno.id }, { sort: "-dataMatricula", limit: 50 }),
        base44.entities.Aula.filter({ alunoId: aluno.id }, { sort: "-date", limit: 200 }),
        base44.entities.RecebimentoAluno.filter({ alunoId: aluno.id }, { sort: "-data", limit: 200 }),
        base44.entities.ContratoAluno.filter({ aluno_id: aluno.id }, { sort: "-created_date", limit: 50 }),
      ]);
      setDados({
        matriculas: lista(matriculas),
        aulas: lista(aulas),
        recebimentos: lista(recebimentos),
        contratos: lista(contratos),
      });
    } catch {
      setErroDados("Não foi possível carregar as matrículas deste aluno. Feche e abra a ficha novamente.");
    } finally {
      setLoadingDados(false);
    }
  };

  useEffect(() => {
    carregar();
  }, [aluno?.id]);

  useEffect(() => {
    setForm(aluno);
  }, [aluno]);

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const saveAll = async () => {
    if (savingChanges) return;
    setSavingChanges(true);
    setSaveError("");
    setSaveSuccess("");
    try {
      if (!form?.id) throw new Error("Não foi possível identificar o aluno. Feche e abra a jornada novamente.");
      const digitosCpf = normalizarCpf(form.cpf);
      if (digitosCpf && !cpfValido(digitosCpf)) throw new Error("CPF inválido: confira os dígitos informados.");
      if (digitosCpf) {
        const encontrados = /** @type {any} */ (await base44.entities.Aluno.filter({ cpf: formatarCpf(digitosCpf) }));
        const lista = Array.isArray(encontrados) ? encontrados : encontrados?.items || [];
        const conflito = lista.find((a) => a.id !== form.id && normalizarCpf(a.cpf) === digitosCpf);
        if (conflito) throw new Error(`Este CPF já está cadastrado para ${conflito.name}.`);
      }
      const dados = payloadCadastro(form);
      await onUpdate({ id: form.id, ...dados });
      setForm((atual) => ({ ...atual, ...dados }));
      setSaveSuccess("Alterações salvas com sucesso.");
    } catch (error) {
      setSaveError(error?.message || "Não foi possível salvar as alterações. Verifique sua conexão e tente novamente.");
    } finally {
      setSavingChanges(false);
    }
  };

  const concluidas = aulasConcluidasPorMatricula(dados.aulas);
  const etapa = etapaDoAluno(dados.matriculas, concluidas);
  const etapaIdx = ETAPAS.findIndex((e) => e.key === etapa);
  const resumo = resumoAluno(dados.matriculas, dados.aulas, dedupeRecebimentos(dados.recebimentos));
  const fmtMoney = (v) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
  const totalMatriculas = dados.matriculas.filter((m) => m.status !== "CANCELADA").length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-petrol-950/40 backdrop-blur-sm" />
      <div
        className="relative h-full w-full max-w-xl overflow-y-auto bg-surface shadow-soft"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card px-6 py-4">
          <div className="min-w-0">
            <h2 className="truncate font-heading text-h5 font-semibold text-petrol-700">{form.name}</h2>
            <p className="text-caption text-muted-foreground">
              {form.numeroCadastro ? `Cadastro #${form.numeroCadastro} · ` : ""}
              {form.cpf || "CPF não informado"}
              {totalMatriculas > 0 ? ` · ${totalMatriculas} matrícula${totalMatriculas === 1 ? "" : "s"}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface focus-ring"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 px-6 py-6">
          {/* Stepper */}
          <ol className="flex items-center gap-1">
            {STAGES.map((s, i) => (
              <li key={s.key} className="flex flex-1 items-center gap-1">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    i <= etapaIdx ? "bg-primary text-primary-foreground" : "bg-surface text-muted-foreground"
                  }`}
                >
                  <s.icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
                {i < STAGES.length - 1 && (
                  <span className={`h-px flex-1 ${i < etapaIdx ? "bg-primary" : "bg-border"}`} />
                )}
              </li>
            ))}
          </ol>

          <div className="flex flex-wrap items-center gap-2">
            <Pill tone={etapaTone[etapa] || "neutral"}>{ETAPAS[etapaIdx]?.label || etapa}</Pill>
            <Pill tone={resumo.statusPagamento === "pago" ? "success" : resumo.statusPagamento === "parcial" ? "petrol" : "warning"}>
              Pagto: {resumo.statusPagamento}
            </Pill>
            {resumo.saldo > 0 && <Pill tone="warning">A pagar {fmtMoney(resumo.saldo)}</Pill>}
            {resumo.aulasTotal > 0 && <Pill tone="petrol">{resumo.aulasFeitas}/{resumo.aulasTotal} aulas</Pill>}
          </div>

          {/* 1. Cadastro — identidade e contato */}
          <Section title="1. Cadastro" icon={GraduationCap}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Nome">
                <Input value={form.name || ""} onChange={(e) => setField("name", e.target.value)} />
              </Field>
              <Field label="CPF">
                <Input
                  value={form.cpf || ""}
                  onChange={(e) => setField("cpf", e.target.value)}
                  placeholder="000.000.000-00"
                  inputMode="numeric"
                />
              </Field>
              <Field label="Idade">
                <Input
                  type="number"
                  min="18"
                  max="100"
                  value={form.idade ?? ""}
                  onChange={(e) => setField("idade", e.target.value)}
                />
              </Field>
              <Field label="Sexo">
                <MobileSelect
                  className={selectClass}
                  value={form.sexo || ""}
                  onChange={(e) => setField("sexo", e.target.value)}
                >
                  <option value="">—</option>
                  {SEXO_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </MobileSelect>
              </Field>
              <Field label="Telefone">
                <Input value={form.phone || ""} onChange={(e) => setField("phone", e.target.value)} />
              </Field>
              <Field label="WhatsApp">
                <Input value={form.whatsapp || ""} onChange={(e) => setField("whatsapp", e.target.value)} />
              </Field>
              <Field label="E-mail">
                <Input value={form.email || ""} onChange={(e) => setField("email", e.target.value)} />
              </Field>
              <Field label="Rua / logradouro" full>
                <Input
                  value={form.endereco || ""}
                  onChange={(e) => setField("endereco", e.target.value)}
                  placeholder="Nome da rua ou avenida"
                />
              </Field>
              <Field label="Número">
                <Input
                  value={form.numeroEndereco || ""}
                  onChange={(e) => setField("numeroEndereco", e.target.value)}
                  placeholder="Nº ou s/n"
                />
              </Field>
              <Field label="Bairro">
                <Input
                  value={form.bairro || ""}
                  onChange={(e) => setField("bairro", e.target.value)}
                  placeholder="Bairro"
                />
              </Field>
              <Field label="Cidade">
                <Input
                  value={form.cidade || ""}
                  onChange={(e) => setField("cidade", e.target.value)}
                  placeholder="Cidade"
                />
              </Field>
              <Field label="Estado (UF)">
                <Input
                  value={form.estado || ""}
                  maxLength={2}
                  onChange={(e) => setField("estado", e.target.value.toUpperCase())}
                  placeholder="SP"
                />
              </Field>
              <Field label="CEP">
                <Input
                  value={form.cep || ""}
                  onChange={(e) => setField("cep", e.target.value)}
                  placeholder="00000-000"
                />
              </Field>
            </div>
          </Section>

          {/* 2. Matrículas — fonte de verdade de pacote, aulas, pagamentos e exame */}
          <MatriculasPanel
            aluno={form}
            dados={dados}
            loading={loadingDados}
            onReload={carregar}
            onNavigate={(secao) => {
              onClose?.();
              onNavigate?.(secao);
            }}
          />
          {erroDados && (
            <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-body-sm text-destructive">
              {erroDados}
            </p>
          )}

          {/* Observações */}
          <Section title="Observações" icon={Flag}>
            <Textarea
              value={form.notes || ""}
              onChange={(e) => setField("notes", e.target.value)}
              className="min-h-[80px]"
              placeholder="Anotações sobre o aluno..."
            />
          </Section>

          {/* Caixa de ações — salvar */}
          <section className="rounded-2xl border border-primary/30 bg-primary/5 p-5">
            <h3 className="flex items-center gap-2 font-heading text-body font-semibold text-petrol-700">
              <Save className="h-4 w-4" strokeWidth={1.75} /> Salvar alterações
            </h3>
            <p className="mb-4 mt-1 text-caption text-muted-foreground">
              Salva o cadastro pessoal e as observações. Pacote, aulas, pagamentos e exame ficam gravados em cada matrícula.
            </p>
            {saveError && <p role="alert" className="mb-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-body-sm text-destructive">{saveError}</p>}
            {saveSuccess && <p role="status" className="mb-3 rounded-lg border border-success/30 bg-success/10 p-3 text-body-sm text-success-700">{saveSuccess}</p>}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              <Button size="sm" onClick={saveAll} disabled={savingChanges} className="min-h-11 w-full sm:w-auto">
                <Check className="h-4 w-4" /> {savingChanges ? "Salvando..." : "Salvar alterações"}
              </Button>
              <Button variant="ghost" size="sm" onClick={onClose} disabled={savingChanges} className="min-h-11 w-full sm:w-auto">
                Fechar
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}