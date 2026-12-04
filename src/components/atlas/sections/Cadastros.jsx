import EntityCrud from "@/components/atlas/EntityCrud";
import { Pill } from "../atlasPrimitives";

const fmt = (v) =>
  v == null || v === "" ? "—" : "R$ " + Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2 });

const CODIGOS = [
  { value: "pix", label: "Pix" },
  { value: "dinheiro", label: "Dinheiro" },
  { value: "debito", label: "Débito" },
  { value: "credito", label: "Crédito" },
  { value: "transferencia", label: "Transferência" },
  { value: "outro", label: "Outro" },
];

const TIPOS = [
  { value: "PACOTE", label: "Pacote de aulas" },
  { value: "AULA_AVULSA", label: "Aula avulsa" },
  { value: "SERVICO", label: "Serviço" },
  { value: "TAXA", label: "Taxa / exame" },
];

const PROGRAMAS = [
  { value: "TODOS", label: "Todos os programas" },
  { value: "PRIMEIRA_HABILITACAO", label: "Primeira Habilitação" },
  { value: "APERFEICOAMENTO", label: "Aperfeiçoamento" },
  { value: "EXAME_PRATICO", label: "Exame Prático" },
  { value: "MEDO_DE_DIRIGIR", label: "Medo de Dirigir" },
  { value: "BALIZA", label: "Baliza" },
  { value: "OUTRO", label: "Outro" },
];

const labelOf = (lista, valor) => lista.find((item) => item.value === valor)?.label || valor || "—";

const formaFields = [
  { key: "nome", label: "Nome", required: true, placeholder: "Pix", full: true },
  { key: "codigo", label: "Código usado nos registros", type: "select", options: CODIGOS, required: true },
  { key: "ordem", label: "Ordem de exibição", type: "number", placeholder: "1" },
  { key: "taxaPercentual", label: "Taxa cobrada (%)", type: "number", placeholder: "0" },
  { key: "prazoRecebimentoDias", label: "Prazo para cair na conta (dias)", type: "number", placeholder: "0" },
  { key: "status", label: "Status", type: "select", options: [{ value: "ativo", label: "Ativo" }, { value: "inativo", label: "Inativo" }] },
  { key: "observacao", label: "Observações", type: "textarea", full: true },
];

const formaColumns = [
  {
    key: "nome",
    className: "min-w-[170px] flex-1",
    render: (v, r) => (
      <div>
        <p className="font-medium text-petrol-700">{v || "—"}</p>
        <p className="text-caption text-muted-foreground">Código: {r.codigo || "—"}</p>
      </div>
    ),
  },
  {
    key: "taxaPercentual",
    className: "min-w-[100px]",
    render: (v) => <span className="text-body-sm text-muted-foreground">{Number(v) > 0 ? `${Number(v)}%` : "Sem taxa"}</span>,
  },
  {
    key: "prazoRecebimentoDias",
    className: "min-w-[110px]",
    render: (v) => (
      <span className="text-body-sm text-muted-foreground">{Number(v) > 0 ? `${Number(v)} dias` : "Na hora"}</span>
    ),
  },
  {
    key: "status",
    className: "min-w-[90px]",
    render: (v) => <Pill tone={v === "inativo" ? "neutral" : "success"}>{v === "inativo" ? "Inativo" : "Ativo"}</Pill>,
  },
];

const pacoteFields = [
  { key: "nome", label: "Nome", required: true, placeholder: "Pacote de 10 aulas" },
  { key: "tipo", label: "Tipo", type: "select", options: TIPOS },
  { key: "programa", label: "Programa", type: "select", options: PROGRAMAS, full: true },
  { key: "quantidadeAulas", label: "Quantidade de aulas", type: "number", required: true, placeholder: "10" },
  { key: "valorReferencia", label: "Preço de tabela (R$)", type: "number", placeholder: "1000.00" },
  { key: "validadeDias", label: "Validade (dias)", type: "number", placeholder: "90" },
  { key: "ordem", label: "Ordem de exibição", type: "number", placeholder: "1" },
  { key: "status", label: "Status", type: "select", options: [{ value: "ativo", label: "Ativo" }, { value: "inativo", label: "Inativo" }] },
  { key: "descricao", label: "Descrição / regras", type: "textarea", full: true },
];

const pacoteColumns = [
  {
    key: "nome",
    className: "min-w-[170px] flex-1",
    render: (v, r) => (
      <div>
        <p className="font-medium text-petrol-700">{v || "—"}</p>
        <p className="text-caption text-muted-foreground">{r.descricao || "Sem descrição"}</p>
      </div>
    ),
  },
  {
    key: "tipo",
    className: "min-w-[110px]",
    render: (v) => <span className="text-body-sm text-muted-foreground">{labelOf(TIPOS, v || "PACOTE")}</span>,
  },
  {
    key: "quantidadeAulas",
    className: "min-w-[85px]",
    render: (v) => <span className="text-body-sm text-muted-foreground">{Number(v) || 0} aulas</span>,
  },
  {
    key: "valorReferencia",
    className: "min-w-[110px]",
    render: (v) => <span className="font-medium text-petrol-700">{v == null || v === "" ? "Não definido" : fmt(v)}</span>,
  },
  {
    key: "validadeDias",
    className: "min-w-[100px]",
    render: (v) => (
      <span className="text-body-sm text-muted-foreground">{v ? `${Number(v)} dias` : "Sem validade"}</span>
    ),
  },
  {
    key: "status",
    className: "min-w-[90px]",
    render: (v) => <Pill tone={v === "inativo" ? "neutral" : "success"}>{v === "inativo" ? "Inativo" : "Ativo"}</Pill>,
  },
];

export default function Cadastros() {
  return (
    <div className="min-w-0 space-y-8 pb-6">
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <p className="text-overline font-medium uppercase tracking-[0.18em] text-petrol-700/70">Cadastros base</p>
        <h1 className="mt-1 font-heading text-h3 font-semibold text-petrol-700">Formas de pagamento e pacotes</h1>
        <p className="mt-2 max-w-3xl text-body-sm leading-relaxed text-muted-foreground">
          Estes cadastros alimentam os recebimentos, as contratações e os relatórios. Alterar o preço de tabela de um
          pacote não muda valores já negociados com alunos.
        </p>
      </div>

      <EntityCrud
        entityName="FormaPagamento"
        title="Formas de pagamento"
        eyebrow="Como o dinheiro entra"
        description="Cada forma usa um código fixo que fica gravado nos recebimentos. A taxa e o prazo servem para calcular quanto realmente entra na conta."
        addLabel="Nova forma"
        fields={formaFields}
        columns={formaColumns}
        sort="ordem"
      />

      <EntityCrud
        entityName="PacoteAulas"
        title="Pacotes e serviços"
        eyebrow="Catálogo de preços"
        description="Modelos de pacote, aula avulsa, serviços e taxas, com preço de tabela e validade. O preço de tabela é referência: o valor final é negociado na contratação de cada aluno."
        addLabel="Novo item"
        fields={pacoteFields}
        columns={pacoteColumns}
        sort="nome"
      />
    </div>
  );
}