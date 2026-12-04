import EntityCrud from "@/components/atlas/EntityCrud";
import { Pill } from "../atlasPrimitives";
import { Lightbulb, PencilLine, CheckCircle2 } from "lucide-react";

const STATUS = ["ideia", "rascunho", "publicado"];
const statusTone = { ideia: "warning", rascunho: "petrol", publicado: "success" };

const fields = [
  { key: "title", label: "Título", required: true, placeholder: "Baliza passo a passo" },
  { key: "status", label: "Status", type: "select", options: STATUS },
  { key: "stage", label: "Etapa", placeholder: "Roteiro, Revisão, Pronto" },
  { key: "date", label: "Data", type: "date" },
  { key: "notes", label: "Observações", type: "textarea", full: true },
];

const fmtDate = (v) => (v ? new Date(v + "T00:00").toLocaleDateString("pt-BR") : "—");

const columns = [
  { key: "status", className: "min-w-[90px]", render: (v) => <Pill tone={statusTone[v] || "neutral"}>{v || "—"}</Pill> },
  { key: "title", className: "min-w-[180px] flex-1", render: (v) => <span className="font-medium text-petrol-700">{v || "—"}</span> },
  { key: "stage", className: "hidden sm:block min-w-[120px]", render: (v) => <span className="text-body-sm text-muted-foreground">{v || "—"}</span> },
  { key: "date", className: "hidden md:block min-w-[90px]", render: (v) => <span className="text-body-sm text-muted-foreground">{fmtDate(v)}</span> },
];

function stats(items) {
  return [
    { label: "Ideias", value: items.filter((i) => i.status === "ideia").length, icon: Lightbulb, tone: "neutral" },
    { label: "Rascunhos", value: items.filter((i) => i.status === "rascunho").length, icon: PencilLine, tone: "petrol" },
    { label: "Publicados", value: items.filter((i) => i.status === "publicado").length, icon: CheckCircle2, tone: "success" },
  ];
}

export default function Conteudo() {
  return (
    <EntityCrud
      entityName="Conteudo"
      title="Conteúdo"
      eyebrow="Centro de Conhecimento"
      description="Pipeline das ideias que viram artigos."
      addLabel="Novo conteúdo"
      fields={fields}
      columns={columns}
      stats={stats}
      sort="-created_date"
    />
  );
}