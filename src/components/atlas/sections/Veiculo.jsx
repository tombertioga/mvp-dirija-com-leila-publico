import EntityCrud from "@/components/atlas/EntityCrud";
import FinancingPanel from "@/components/atlas/FinancingPanel";
import FuelPanel from "@/components/atlas/FuelPanel";
import { useEntityCollection } from "@/hooks/useEntityCollection";
import { Pill } from "../atlasPrimitives";
import { Receipt, Wallet, Clock } from "lucide-react";

const fmtBRL = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const V_FIELDS = [
  { key: "model", label: "Modelo", required: true, placeholder: "Renault Kwid 1.0" },
  { key: "plate", label: "Placa", placeholder: "ABC-1234" },
  { key: "year", label: "Ano", placeholder: "2023" },
  { key: "fuelType", label: "Combustível", type: "select", options: ["Gasolina", "Etanol", "Flex", "Diesel"] },
  { key: "odometer", label: "Hodômetro (km)", type: "number", placeholder: "38420" },
  { key: "lastServiceDate", label: "Última revisão", type: "date" },
  { key: "nextServiceKm", label: "Próxima revisão (km)", type: "number", placeholder: "45000" },
  { key: "finTotalInstallments", label: "Financ. — total de parcelas", type: "number", placeholder: "48" },
  { key: "finInstallmentValue", label: "Financ. — valor da parcela (R$)", type: "number", placeholder: "1882.90" },
  { key: "finStartDate", label: "Financ. — vencimento da 1ª parcela", type: "date" },
  { key: "notes", label: "Observações", type: "textarea", full: true },
];

const V_COLUMNS = [
  { key: "model", className: "min-w-[160px] flex-1", render: (v) => <span className="font-medium text-petrol-700">{v || "—"}</span> },
  { key: "plate", className: "min-w-[90px]", render: (v) => <span className="text-body-sm text-muted-foreground">{v || "—"}</span> },
  { key: "odometer", className: "hidden sm:block min-w-[120px]", render: (v) => (v ? <span className="text-body-sm text-muted-foreground">{Number(v).toLocaleString("pt-BR")} km</span> : "—") },
  { key: "finTotalInstallments", className: "hidden md:block min-w-[100px]", render: (v) => v ? <span className="text-body-sm text-muted-foreground">{v} parcelas contratadas</span> : "—" },
];

const M_STATUS = ["Em dia", "Verificar", "Vencido"];
const mTone = { "Em dia": "success", Verificar: "warning", Vencido: "danger" };

const M_FIELDS = [
  { key: "veiculoId", label: "Veículo", type: "select", options: [], required: true, full: true },
  { key: "item", label: "Serviço / manutenção", required: true, placeholder: "Troca de óleo, revisão, pneus..." },
  { key: "tipoManutencao", label: "Categoria", type: "select", options: [
    { value: "Preventiva", label: "Preventiva" }, { value: "Corretiva", label: "Corretiva / reparo" },
    { value: "Revisao", label: "Revisão" }, { value: "Pneus", label: "Pneus" }, { value: "Oleo", label: "Óleo e filtros" },
    { value: "Freios", label: "Freios" }, { value: "Documentacao", label: "Documentação" }, { value: "Outro", label: "Outro" },
  ] },
  { key: "date", label: "Data", type: "date", required: true },
  { key: "valor", label: "Valor (R$)", type: "number", placeholder: "250.00" },
  { key: "statusPagamento", label: "Pagamento", type: "select", options: [{ value: "pago", label: "Pago" }, { value: "pendente", label: "Pendente" }] },
  { key: "fornecedor", label: "Oficina / fornecedor", placeholder: "Nome da oficina" },
  { key: "odometro", label: "Hodômetro (km)", type: "number" },
  { key: "status", label: "Situação da manutenção", type: "select", options: M_STATUS },
  { key: "notes", label: "Observações", type: "textarea", full: true },
];

const M_COLUMNS = [
  { key: "item", className: "min-w-[160px] flex-1", render: (v, rec) => <div><p className="font-medium text-petrol-700">{v || "—"}</p><p className="text-caption text-muted-foreground">{rec.vehicleLabel || ""} · {rec.tipoManutencao || "Preventiva"}</p></div> },
  { key: "date", className: "hidden sm:block min-w-[100px]", render: (v) => (v ? <span className="text-body-sm text-muted-foreground">{new Date(v + "T00:00").toLocaleDateString("pt-BR")}</span> : "—") },
  { key: "valor", className: "min-w-[110px]", render: (v) => <span className="text-body-sm font-medium text-petrol-700">{v == null ? "—" : fmtBRL(v)}</span> },
  { key: "statusPagamento", className: "min-w-[90px]", render: (v) => <Pill tone={v === "pago" ? "success" : "warning"}>{v === "pago" ? "Pago" : "Pendente"}</Pill> },
  { key: "status", className: "min-w-[100px]", render: (v) => <Pill tone={mTone[v] || "neutral"}>{v || "—"}</Pill> },
];

function VehicleCostSummary({ veiculos }) {
  const { items: manutencoes, loading: loadingManutencoes, error: errorManutencoes } = useEntityCollection("Manutencao", { sort: "-date", limit: 500, cursorPagination: true });
  const { items: servicos, loading: loadingServicos, error: errorServicos } = useEntityCollection("DespesaVeiculo", { sort: "-data", limit: 500, cursorPagination: true });
  const { items: abastecimentos, loading: loadingAbastecimentos, error: errorAbastecimentos } = useEntityCollection("Abastecimento", { sort: "-date", limit: 500, cursorPagination: true });
  const { items: pagamentos, loading: loadingPagamentos, error: errorPagamentos } = useEntityCollection("PagamentoFinanciamento", { sort: "-paymentDate", limit: 500, cursorPagination: true });
  const loading = loadingManutencoes || loadingServicos || loadingAbastecimentos || loadingPagamentos;
  const error = errorManutencoes || errorServicos || errorAbastecimentos || errorPagamentos;
  if (loading) return <div className="rounded-xl border border-border bg-card p-4 text-body-sm text-muted-foreground">Calculando custos por veículo...</div>;
  if (error) return <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-body-sm text-destructive">Não foi possível carregar todas as despesas. O resumo por veículo foi ocultado para evitar totais incompletos.</div>;
  return (
    <section className="space-y-4">
      <div>
        <p className="text-overline font-medium uppercase tracking-[0.18em] text-petrol-700/70">Visão consolidada</p>
        <h2 className="mt-1 font-heading text-h4 font-semibold text-petrol-700">Custos por veículo</h2>
        <p className="mt-1 text-body-sm text-muted-foreground">Totais históricos por veículo, separados por tipo de gasto. Somente registros com pagamento confirmado entram nos custos pagos.</p>
      </div>
      {veiculos.length === 0 ? <div className="rounded-xl border border-border bg-card p-5 text-body-sm text-muted-foreground">Cadastre um veículo para começar a acompanhar os custos.</div> : (
        <div className="grid gap-4 xl:grid-cols-2">
          {veiculos.map((vehicle) => {
            const maintenancePaid = manutencoes.filter((item) => item.veiculoId === vehicle.id && item.statusPagamento === "pago").reduce((sum, item) => sum + (Number(item.valor) || 0), 0);
            const servicesPaid = servicos.filter((item) => item.veiculoId === vehicle.id && item.status === "pago").reduce((sum, item) => sum + (Number(item.valor) || 0), 0);
            const fuelPaid = abastecimentos.filter((item) => item.veiculoId === vehicle.id).reduce((sum, item) => sum + (Number(item.totalValue) || 0), 0);
            const financingPaid = pagamentos.filter((item) => item.veiculoId === vehicle.id).reduce((sum, item) => sum + (Number(item.amountPaid) || 0), 0);
            const pendingMaintenance = manutencoes.filter((item) => item.veiculoId === vehicle.id && item.statusPagamento === "pendente").reduce((sum, item) => sum + (Number(item.valor) || 0), 0);
            const pendingServices = servicos.filter((item) => item.veiculoId === vehicle.id && item.status === "pendente").reduce((sum, item) => sum + (Number(item.valor) || 0), 0);
            const total = maintenancePaid + servicesPaid + fuelPaid + financingPaid;
            return <div key={vehicle.id} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div><h3 className="font-heading text-h5 font-semibold text-petrol-700">{vehicle.model}</h3><p className="text-caption text-muted-foreground">{vehicle.plate || "Sem placa cadastrada"}</p></div>
                <div className="text-right"><p className="text-caption text-muted-foreground">Total pago</p><p className="font-heading text-h5 font-semibold text-petrol-700">{fmtBRL(total)}</p></div>
              </div>
              <div className="divide-y divide-border">
                {[["Combustível", fuelPaid], ["Manutenção", maintenancePaid], ["Serviços e despesas", servicesPaid], ["Financiamento", financingPaid]].map(([label, value]) => <div key={label} className="flex items-center justify-between gap-3 py-2 text-body-sm"><span className="text-muted-foreground">{label}</span><strong className="text-petrol-700">{fmtBRL(value)}</strong></div>)}
              </div>
              {(pendingMaintenance + pendingServices) > 0 && <div className="mt-3 rounded-lg bg-warning/10 px-3 py-2 text-body-sm text-foreground">Despesas pendentes: <strong>{fmtBRL(pendingMaintenance + pendingServices)}</strong></div>}
            </div>;
          })}
        </div>
      )}
    </section>
  );
}

export default function Veiculo() {
  const { items: veiculos, reload: reloadVeiculos } = useEntityCollection("Veiculo", { sort: "-created_date" });
  const vehicleOptions = veiculos.map((v) => ({ value: v.id, label: `${v.model}${v.plate ? ` — ${v.plate}` : ""}` }));
  const maintenanceFields = M_FIELDS.map((field) => field.key === "veiculoId" ? { ...field, options: vehicleOptions } : field);
  const maintenanceColumns = M_COLUMNS.map((column) => column.key === "item" ? {
    ...column,
    render: (value, record) => <div><p className="font-medium text-petrol-700">{value || "—"}</p><p className="text-caption text-muted-foreground">{vehicleOptions.find((option) => option.value === record.veiculoId)?.label || "Veículo não identificado"} · {record.tipoManutencao || "Preventiva"}</p></div>,
  } : column);
  const maintenanceStats = (items) => {
    const paid = items.filter((item) => item.statusPagamento === "pago").reduce((sum, item) => sum + (Number(item.valor) || 0), 0);
    const pending = items.filter((item) => item.statusPagamento === "pendente").reduce((sum, item) => sum + (Number(item.valor) || 0), 0);
    return [
      { label: "Manutenção paga", value: fmtBRL(paid), icon: Receipt, tone: "success" },
      { label: "Manutenção pendente", value: fmtBRL(pending), icon: Clock, tone: "warning" },
      { label: "Total de manutenção", value: fmtBRL(paid + pending), icon: Wallet, tone: "petrol" },
    ];
  };
  const expenseFields = [
    { key: "veiculoId", label: "Veículo", type: "select", options: vehicleOptions, required: true, full: true },
    { key: "tipo", label: "Categoria", type: "select", options: [
      { value: "Servico", label: "Serviço" },
      { value: "Instalacao", label: "Instalação / personalização" },
      { value: "Acessorio", label: "Acessório" },
      { value: "Estetica", label: "Estética automotiva" },
      { value: "Documentacao", label: "Documentação / taxas" },
      { value: "Outro", label: "Outro" },
    ], required: true },
    { key: "descricao", label: "Descrição", required: true, placeholder: "Instalação de insulfilm e adesivos", full: true },
    { key: "data", label: "Data do serviço", type: "date", required: true },
    { key: "valor", label: "Valor (R$)", type: "number", required: true, placeholder: "850.00" },
    { key: "status", label: "Pagamento", type: "select", options: [{ value: "pago", label: "Pago" }, { value: "pendente", label: "Pendente" }], required: true },
    { key: "formaPagamento", label: "Forma de pagamento", type: "select", options: [
      { value: "pix", label: "Pix" }, { value: "dinheiro", label: "Dinheiro" }, { value: "debito", label: "Débito" },
      { value: "credito", label: "Crédito" }, { value: "transferencia", label: "Transferência" }, { value: "outro", label: "Outro" },
    ] },
    { key: "fornecedor", label: "Fornecedor / oficina", placeholder: "Nome da empresa" },
    { key: "odometro", label: "Hodômetro (km)", type: "number", placeholder: "9000" },
    { key: "comprovanteUrl", label: "Link do comprovante", placeholder: "https://..." },
    { key: "observacoes", label: "Observações", type: "textarea", full: true },
  ];
  const expenseStats = (items) => {
    const paid = items.filter((i) => i.status === "pago").reduce((sum, i) => sum + (Number(i.valor) || 0), 0);
    const pending = items.filter((i) => i.status === "pendente").reduce((sum, i) => sum + (Number(i.valor) || 0), 0);
    return [
      { label: "Total pago", value: fmtBRL(paid), icon: Receipt, tone: "success" },
      { label: "Pendente", value: fmtBRL(pending), icon: Clock, tone: "warning" },
      { label: "Total registrado", value: fmtBRL(paid + pending), icon: Wallet, tone: "petrol" },
    ];
  };
  const expenseColumns = [
    { key: "descricao", className: "min-w-[180px] flex-1", render: (v, rec) => <div><p className="font-medium text-petrol-700">{v || "—"}</p><p className="text-caption text-muted-foreground">{vehicleOptions.find((o) => o.value === rec.veiculoId)?.label || "Veículo não identificado"} · {rec.tipo || "Serviço"}</p></div> },
    { key: "data", className: "min-w-[90px]", render: (v) => <span className="text-body-sm text-muted-foreground">{v ? new Date(v + "T00:00").toLocaleDateString("pt-BR") : "—"}</span> },
    { key: "valor", className: "min-w-[110px]", render: (v) => <span className="font-medium text-petrol-700">{fmtBRL(v)}</span> },
    { key: "status", className: "min-w-[90px]", render: (v) => <Pill tone={v === "pago" ? "success" : "warning"}>{v === "pago" ? "Pago" : "Pendente"}</Pill> },
  ];

  return (
    <div className="space-y-12">
      <FinancingPanel veiculos={veiculos} onVehicleUpdated={reloadVeiculos} />
      <FuelPanel veiculos={veiculos} />
      <VehicleCostSummary veiculos={veiculos} />
      <EntityCrud
        entityName="Veiculo"
        title="Veículo"
        eyebrow="Veículo de instrução"
        description="Cadastre o veículo usado nas aulas."
        addLabel="Novo veículo"
        fields={V_FIELDS}
        columns={V_COLUMNS}
        sort="-created_date"
      />
      <EntityCrud
        entityName="DespesaVeiculo"
        title="Serviços e Despesas do Veículo"
        eyebrow="Custos adicionais"
        description="Registre serviços, instalações, acessórios, personalização, documentação e outras despesas. Cada lançamento fica vinculado ao veículo e pode ser pago ou pendente."
        addLabel="Novo serviço / despesa"
        fields={expenseFields}
        columns={expenseColumns}
        stats={expenseStats}
        sort="-data"
      />
      <EntityCrud
        entityName="Manutencao"
        title="Manutenção"
        eyebrow="Itens de manutenção"
        description="Registre cada manutenção com veículo, categoria, valor, pagamento, oficina e hodômetro. Os custos ficam separados por carro e moto."
        addLabel="Novo item"
        fields={maintenanceFields}
        columns={maintenanceColumns}
        stats={maintenanceStats}
        sort="-created_date"
      />
    </div>
  );
}