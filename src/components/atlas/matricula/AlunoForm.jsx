import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button, Input, Textarea } from "@/components/ds/index";
import MobileSelect from "@/components/ui/mobile-select";
import { Loader2, AlertCircle, Plus } from "lucide-react";
import { normalizarCpf, cpfValido } from "@/lib/cpfValidacao";
import { PROGRAMS } from "@/components/atlas/JornadaPanel";

const selectClass =
  "flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground focus-ring";

const ORIGENS = ["Instagram", "WhatsApp", "Indicacao", "Parceiro", "Google", "Passagem em frente", "Outro"];

function vazio() {
  return {
    name: "",
    cpf: "",
    dataNascimento: "",
    idade: "",
    phone: "",
    whatsapp: "",
    email: "",
    endereco: "",
    numeroEndereco: "",
    bairro: "",
    cidade: "Bertioga",
    estado: "SP",
    cep: "",
    origemCadastro: "",
    program: PROGRAMS[0],
    notes: "",
  };
}

/**
 * Formulário de cadastro de aluno novo dentro do wizard de matrícula.
 * @param {{ alunos: any[], onCriado: (aluno: any) => any, onCancelar: () => any }} props
 */
export default function AlunoForm({ alunos, onCriado, onCancelar }) {
  const [form, setForm] = useState(vazio());
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  const set = (campo) => (e) => setForm((s) => ({ ...s, [campo]: e.target.value }));

  const salvar = async (e) => {
    e.preventDefault();
    const nome = form.name.trim();
    if (!nome) {
      setErro("Preencha o nome do aluno.");
      return;
    }
    const digitosCpf = normalizarCpf(form.cpf);
    if (!digitosCpf) {
      setErro("Informe o CPF do aluno: cada CPF tem uma única matrícula.");
      return;
    }
    if (!cpfValido(digitosCpf)) {
      setErro("CPF inválido: confira os dígitos informados.");
      return;
    }
    const duplicado = digitosCpf && alunos.find((a) => normalizarCpf(a.cpf) === digitosCpf);
    if (duplicado) {
      setErro(`Este CPF já está cadastrado para ${duplicado.name}. Selecione o aluno existente na busca em vez de duplicar.`);
      return;
    }
    setSalvando(true);
    setErro("");
    try {
      // Cadastro pessoal único no backend: valida o CPF (dígito verificador) e impede duplicidade.
      const resposta = await base44.functions.invoke("cadastrarAluno", {
        name: nome,
        cpf: digitosCpf,
        dataNascimento: form.dataNascimento,
        idade: form.idade,
        phone: form.phone,
        whatsapp: form.whatsapp,
        email: form.email,
        endereco: form.endereco,
        numeroEndereco: form.numeroEndereco,
        bairro: form.bairro,
        cidade: form.cidade,
        estado: form.estado,
        cep: form.cep,
        origemCadastro: form.origemCadastro,
        program: form.program,
        notes: form.notes,
      });
      const criado = resposta?.data?.aluno;
      if (!criado?.id) throw new Error("Cadastro não confirmado.");
      onCriado(criado);
    } catch (err) {
      const detalhe = err?.response?.data?.error || err?.message || "Não foi possível cadastrar o aluno. Tente novamente.";
      setErro(detalhe);
    } finally {
      setSalvando(false);
    }
  };

  const label = "mb-1.5 block text-caption font-medium text-muted-foreground";

  return (
    <form onSubmit={salvar} className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div>
        <p className="font-heading text-body font-semibold text-petrol-700">Cadastrar novo aluno</p>
        <p className="mt-1 text-caption text-muted-foreground">
          Os mesmos campos do cadastro de Alunos. Ao salvar, o aluno é persistido e o ID é mantido para as próximas etapas.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={label}>Nome completo *</label>
          <Input value={form.name} onChange={set("name")} placeholder="Marina Souza" />
        </div>
        <div>
          <label className={label}>CPF *</label>
          <Input value={form.cpf} onChange={set("cpf")} placeholder="000.000.000-00" />
        </div>
        <div>
          <label className={label}>Data de nascimento</label>
          <Input type="date" value={form.dataNascimento} onChange={set("dataNascimento")} />
        </div>
        <div>
          <label className={label}>Idade</label>
          <Input type="number" min="18" max="100" value={form.idade} onChange={set("idade")} placeholder="25" />
        </div>
        <div>
          <label className={label}>Programa</label>
          <MobileSelect className={selectClass} value={form.program} onChange={set("program")}>
            {PROGRAMS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </MobileSelect>
        </div>
        <div>
          <label className={label}>Telefone</label>
          <Input value={form.phone} onChange={set("phone")} placeholder="(13) 99999-9999" />
        </div>
        <div>
          <label className={label}>WhatsApp</label>
          <Input value={form.whatsapp} onChange={set("whatsapp")} placeholder="5513999999999" />
        </div>
        <div className="sm:col-span-2">
          <label className={label}>E-mail</label>
          <Input value={form.email} onChange={set("email")} placeholder="aluno@email.com" />
        </div>
        <div className="sm:col-span-2">
          <label className={label}>Rua / logradouro</label>
          <Input value={form.endereco} onChange={set("endereco")} placeholder="Nome da rua ou avenida" />
        </div>
        <div>
          <label className={label}>Número</label>
          <Input value={form.numeroEndereco} onChange={set("numeroEndereco")} placeholder="Nº ou s/n" />
        </div>
        <div>
          <label className={label}>Bairro</label>
          <Input value={form.bairro} onChange={set("bairro")} placeholder="Bairro" />
        </div>
        <div>
          <label className={label}>Cidade</label>
          <Input value={form.cidade} onChange={set("cidade")} placeholder="Cidade" />
        </div>
        <div>
          <label className={label}>Estado (UF)</label>
          <Input value={form.estado} maxLength={2} onChange={(e) => setForm((s) => ({ ...s, estado: e.target.value.toUpperCase() }))} placeholder="SP" />
        </div>
        <div>
          <label className={label}>CEP</label>
          <Input value={form.cep} onChange={set("cep")} placeholder="00000-000" />
        </div>
        <div>
          <label className={label}>Como conheceu a Leila?</label>
          <MobileSelect className={selectClass} value={form.origemCadastro} onChange={set("origemCadastro")}>
            <option value="">Não informado</option>
            {ORIGENS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </MobileSelect>
        </div>
        <div className="sm:col-span-2">
          <label className={label}>Observações</label>
          <Textarea value={form.notes} onChange={set("notes")} placeholder="Anotações iniciais..." className="min-h-[70px]" />
        </div>
      </div>
      {erro && (
        <p className="flex items-center gap-1.5 text-body-sm text-destructive">
          <AlertCircle className="h-4 w-4" /> {erro}
        </p>
      )}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:gap-3">
        <Button type="submit" size="sm" disabled={salvando} className="min-h-11 w-full sm:w-auto">
          {salvando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Salvar aluno
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancelar} className="min-h-11 w-full sm:w-auto">
          Cancelar
        </Button>
      </div>
    </form>
  );
}