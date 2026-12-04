import { dedupeRecebimentos } from "./recebimentosDuplicados";

/**
 * Motor de cálculo da gestão financeira empresarial da Dirija com Leila.
 *
 * Separa explicitamente quatro conceitos que NÃO podem ser somados entre si:
 * - contratos vendidos (valor total contratado, independente de pagamento);
 * - aulas realizadas (aulas concluídas no período);
 * - receita reconhecida (competência: valor da aula conforme o contrato vigente);
 * - dinheiro recebido (caixa: recebimentos efetivamente pagos no período).
 *
 * Ticket médio ponderado = valor total dos contratos ÷ aulas contratadas,
 * com os descontos e negociações já embutidos no valor de cada contrato.
 *
 * Premissas (valores editáveis de planejamento) nunca são somadas como
 * lançamentos reais: elas alimentam indicadores, provisões e metas.
 */

const n = (valor) => (Number.isFinite(Number(valor)) ? Number(valor) : 0);
const arred = (valor) => Math.round(valor * 100) / 100;
const soma = (lista, campo) => lista.reduce((total, item) => total + n(item?.[campo]), 0);

export const PREMISSAS_PADRAO = {
  nome: "Premissas financeiras",
  carroValor: 62000,
  carroParcela: 1850,
  carroTotalParcelas: 48,
  carroParcelasPagas: 3,
  carroKmMes: 1000,
  carroAnosTroca: 8,
  motoValor: 21300,
  motoParcela: 901,
  motoTotalParcelas: 48,
  motoParcelasPagas: 0,
  motoKmMes: 700,
  motoAnosTroca: 6,
  combustivelMes: 1000,
  seguroMotoMes: 210,
  seguroCarroMes: 0,
  manutencaoMes: 300,
  ipvaAnual: 0,
  licenciamentoAnual: 0,
  inssMes: 0,
  impostosMes: 0,
  outrasFixasMes: 0,
  retiradaMes: 4000,
  metaAulasMes: 150,
  metaAulasRealizadasMes: 150,
  ticketMedioAlvo: 110,
  metaReceitaMes: 16500,
  metaDespesasMes: 8261,
  metaLucroMes: 8239,
  metaSaldoCaixaMes: 0,
  mesesReserva: 3,
  observacoes: "",
};

/** Preenche valores ausentes com a premissa padrão (nunca deixa NaN no cálculo). */
export function normalizarPremissas(registro) {
  const base = { ...PREMISSAS_PADRAO };
  Object.keys(PREMISSAS_PADRAO).forEach((chave) => {
    const valor = registro?.[chave];
    if (chave === "observacoes" || chave === "nome") {
      if (valor) base[chave] = valor;
      return;
    }
    if (valor !== undefined && valor !== null && valor !== "") base[chave] = n(valor);
  });
  return base;
}

export const mesDe = (data) => (typeof data === "string" && data.length >= 7 ? data.slice(0, 7) : "");

const NOMES_MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export const rotuloMes = (mes) => {
  const [ano, numero] = String(mes || "").split("-");
  const indice = Number(numero) - 1;
  return NOMES_MES[indice] ? `${NOMES_MES[indice]}/${ano}` : String(mes || "—");
};

export const moeda = (valor) =>
  "R$ " + Number(valor || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const numero = (valor) => Number(valor || 0).toLocaleString("pt-BR");

const normalizarTexto = (valor) =>
  String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const REGRAS_CATEGORIA = [
  { grupo: "retirada", termos: ["retirada", "prolabore", "salario", "distribuicao"] },
  { grupo: "imposto", termos: ["imposto", "tributo", "das", "iss", "irpf", "mei"] },
  {
    grupo: "fixa",
    termos: ["financ", "parcela", "inss", "contab", "aluguel", "internet", "telefone", "celular", "software", "assinatura", "tarifa", "banco", "juros", "anuidade"],
  },
  {
    grupo: "variavel",
    termos: ["combust", "gasolina", "etanol", "alcool", "abastec", "manut", "revis", "pneu", "oleo", "lubrific", "seguro", "ipva", "licenc", "document", "lava", "estetic", "peca", "funilar"],
  },
];

/** Classifica a categoria do lançamento em variável, fixa, imposto, retirada ou outra. */
export function classificarCategoria(categoria) {
  const palavras = normalizarTexto(categoria)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  for (const regra of REGRAS_CATEGORIA) {
    if (regra.termos.some((termo) => palavras.some((palavra) => palavra.startsWith(termo)))) return regra.grupo;
  }
  return "outra";
}

export function calcularFinanceiro({
  mes,
  contratos = [],
  aulas = [],
  recebimentos = [],
  lancamentos = [],
  abastecimentos = [],
  manutencoes = [],
  despesasVeiculo = [],
  pagamentos = [],
  previsoes = [],
  premissas = {},
}) {
  const p = normalizarPremissas(premissas);
  const noMes = (data) => mesDe(data) === mes;
  const recebimentosUnicos = dedupeRecebimentos(recebimentos);

  // ---------- Contratos vendidos e ticket médio ponderado ----------
  const contratosValidos = contratos.filter((c) => c.status_contrato !== "cancelado");
  const aulasContratadasCarteira = contratosValidos.reduce((t, c) => t + n(c.quantidade_aulas), 0);
  const valorCarteira = contratosValidos.reduce((t, c) => t + n(c.valor_total), 0);
  const ticketMedio = aulasContratadasCarteira > 0 ? arred(valorCarteira / aulasContratadasCarteira) : 0;

  const contratosDoMes = contratosValidos.filter(
    (c) => noMes(c.data_contratacao) || (!c.data_contratacao && noMes(c.created_date)),
  );
  const aulasContratadasMes = contratosDoMes.reduce((t, c) => t + n(c.quantidade_aulas), 0);
  const valorContratosMes = contratosDoMes.reduce((t, c) => t + n(c.valor_total), 0);
  const ticketMedioMes = aulasContratadasMes > 0 ? arred(valorContratosMes / aulasContratadasMes) : 0;

  // ---------- Aulas realizadas e receita reconhecida ----------
  const contratoPorMatricula = new Map();
  const contratoPorAluno = new Map();
  contratosValidos.forEach((c) => {
    if (c.matricula_id) contratoPorMatricula.set(c.matricula_id, c);
    if (c.aluno_id && !contratoPorAluno.has(c.aluno_id)) contratoPorAluno.set(c.aluno_id, c);
  });

  const receitaDoMes = (mesAlvo) =>
    aulas
      .filter((a) => mesDe(a.date) === mesAlvo && a.status === "concluida")
      .reduce((total, aula) => {
        const contrato =
          contratoPorMatricula.get(aula.matriculaId) || contratoPorAluno.get(aula.alunoId);
        if (!contrato) return total + ticketMedio;
        return total + n(contrato.valor_total) / Math.max(1, n(contrato.quantidade_aulas));
      }, 0);

  const aulasDoMes = aulas.filter((a) => noMes(a.date) && a.status === "concluida");
  const aulasRealizadas = aulasDoMes.length;
  const receitaBruta = arred(receitaDoMes(mes));

  // ---------- Dinheiro efetivamente recebido ----------
  const recebimentosPagos = recebimentosUnicos.filter((r) => r.status === "pago" && noMes(r.data));
  const lancamentosMes = lancamentos.filter((l) => noMes(l.date));
  const receitasLancadas = lancamentosMes.filter((l) => l.type === "receita" && l.status === "pago");
  const dinheiroRecebido = arred(soma(recebimentosPagos, "valor") + soma(receitasLancadas, "value"));

  // ---------- Despesas reais pagas, agrupadas ----------
  const grupos = {
    variavel: { label: "Custos variáveis", itens: [], total: 0 },
    fixa: { label: "Despesas fixas", itens: [], total: 0 },
    imposto: { label: "Impostos e tributos", itens: [], total: 0 },
    retirada: { label: "Retirada da sócia (pró-labore)", itens: [], total: 0 },
    outra: { label: "Outras despesas", itens: [], total: 0 },
  };
  const mapa = new Map();
  const addItem = (grupo, label, valor) => {
    if (!valor) return;
    const chave = `${grupo}|${label}`;
    mapa.set(chave, (mapa.get(chave) || 0) + valor);
  };

  lancamentosMes
    .filter((l) => l.type === "despesa" && l.status === "pago")
    .forEach((l) => addItem(classificarCategoria(l.category), l.category || "Sem categoria", n(l.value)));
  abastecimentos
    .filter((a) => noMes(a.date))
    .forEach((a) => addItem("variavel", "Combustível", n(a.totalValue) || n(a.liters) * n(a.pricePerLiter)));
  manutencoes
    .filter((m) => noMes(m.date) && m.statusPagamento !== "pendente")
    .forEach((m) => addItem("variavel", m.tipoManutencao ? `Manutenção — ${m.tipoManutencao}` : "Manutenção", n(m.valor)));
  despesasVeiculo
    .filter((d) => noMes(d.data) && d.status !== "pendente")
    .forEach((d) => addItem("variavel", d.tipo ? `Serviços do veículo — ${d.tipo}` : "Serviços do veículo", n(d.valor)));
  pagamentos
    .filter((pg) => noMes(pg.paymentDate))
    .forEach((pg) => addItem("fixa", "Parcelas de financiamento", n(pg.amountPaid)));

  for (const [chave, valor] of mapa) {
    const [grupo, label] = chave.split("|");
    grupos[grupo].itens.push({ label, valor: arred(valor) });
  }
  Object.values(grupos).forEach((g) => {
    g.itens.sort((a, b) => b.valor - a.valor);
    g.total = arred(g.itens.reduce((t, i) => t + i.valor, 0));
  });

  const despesasPagas = arred(
    grupos.variavel.total + grupos.fixa.total + grupos.imposto.total + grupos.outra.total,
  );
  const retiradaPaga = grupos.retirada.total;
  const dinheiroPago = arred(despesasPagas + retiradaPaga);
  const saldoPeriodo = arred(dinheiroRecebido - dinheiroPago);

  // ---------- DRE (competência) ----------
  const custosVariaveis = grupos.variavel.total;
  const margemContribuicao = arred(receitaBruta - custosVariaveis);
  const despesasFixas = arred(grupos.fixa.total + grupos.imposto.total + grupos.outra.total);
  const resultadoAntesRetirada = arred(margemContribuicao - despesasFixas);
  const lucroLiquido = arred(resultadoAntesRetirada - retiradaPaga);

  const depreciacaoCarro = arred((p.carroValor * 0.8) / (Math.max(1, p.carroAnosTroca) * 12));
  const depreciacaoMoto = arred((p.motoValor * 0.8) / (Math.max(1, p.motoAnosTroca) * 12));
  const depreciacaoMensal = arred(depreciacaoCarro + depreciacaoMoto);
  const resultadoAposDepreciacao = arred(lucroLiquido - depreciacaoMensal);

  const dre = [
    { tipo: "linha", label: "Receita bruta reconhecida (aulas realizadas)", valor: receitaBruta },
    { tipo: "linha", label: "(-) Custos variáveis", valor: -custosVariaveis },
    { tipo: "subtotal", label: "= Margem de contribuição", valor: margemContribuicao },
    { tipo: "linha", label: "(-) Despesas fixas, impostos e outras", valor: -despesasFixas },
    { tipo: "subtotal", label: "= Resultado antes da retirada", valor: resultadoAntesRetirada },
    { tipo: "linha", label: "(-) Retirada da Leila", valor: -retiradaPaga },
    { tipo: "total", label: "= Lucro líquido", valor: lucroLiquido },
    { tipo: "linha", label: "(-) Depreciação dos veículos (provisão)", valor: -depreciacaoMensal },
    { tipo: "subtotal", label: "= Resultado econômico após depreciação", valor: resultadoAposDepreciacao },
  ];

  // ---------- Contas a pagar e a receber ----------
  const contasAPagar = [
    ...lancamentosMes
      .filter((l) => l.type === "despesa" && l.status === "pendente")
      .map((l) => ({ descricao: l.description || l.category || "Despesa", vencimento: l.date, valor: n(l.value), origem: "Lançamento" })),
    ...manutencoes
      .filter((m) => noMes(m.date) && m.statusPagamento === "pendente")
      .map((m) => ({ descricao: m.item || "Manutenção", vencimento: m.date, valor: n(m.valor), origem: "Manutenção" })),
    ...despesasVeiculo
      .filter((d) => noMes(d.data) && d.status === "pendente")
      .map((d) => ({ descricao: d.descricao || "Serviço do veículo", vencimento: d.data, valor: n(d.valor), origem: "Veículo" })),
  ].sort((a, b) => String(a.vencimento).localeCompare(String(b.vencimento)));

  const contasAReceber = [
    ...previsoes
      .filter((pv) => pv.status === "pendente" && noMes(pv.dataVencimento))
      .map((pv) => ({ descricao: pv.descricao || pv.alunoNome || "Previsão de recebimento", vencimento: pv.dataVencimento, valor: n(pv.valor), origem: "Previsão" })),
    ...recebimentosUnicos
      .filter((r) => r.status === "pendente" && noMes(r.data))
      .map((r) => ({ descricao: r.alunoNome || "Recebimento pendente", vencimento: r.data, valor: n(r.valor), origem: "Aluno" })),
    ...lancamentosMes
      .filter((l) => l.type === "receita" && l.status === "pendente")
      .map((l) => ({ descricao: l.description || "Receita pendente", vencimento: l.date, valor: n(l.value), origem: "Lançamento" })),
  ].sort((a, b) => String(a.vencimento).localeCompare(String(b.vencimento)));

  const totalPagar = arred(contasAPagar.reduce((t, c) => t + c.valor, 0));
  const totalReceber = arred(contasAReceber.reduce((t, c) => t + c.valor, 0));
  const totalPagarGeral = arred(
    lancamentos.filter((l) => l.type === "despesa" && l.status === "pendente").reduce((t, l) => t + n(l.value), 0) +
      manutencoes.filter((m) => m.statusPagamento === "pendente").reduce((t, m) => t + n(m.valor), 0) +
      despesasVeiculo.filter((d) => d.status === "pendente").reduce((t, d) => t + n(d.valor), 0),
  );
  const totalReceberGeral = arred(
    previsoes.filter((pv) => pv.status === "pendente").reduce((t, pv) => t + n(pv.valor), 0) +
      recebimentosUnicos.filter((r) => r.status === "pendente").reduce((t, r) => t + n(r.valor), 0) +
      lancamentos.filter((l) => l.type === "receita" && l.status === "pendente").reduce((t, l) => t + n(l.value), 0),
  );

  // ---------- Provisões, patrimônio e metas de caixa (premissas) ----------
  const fundoRenovacaoCarro = arred(p.carroValor / (Math.max(1, p.carroAnosTroca) * 12));
  const fundoRenovacaoMoto = arred(p.motoValor / (Math.max(1, p.motoAnosTroca) * 12));
  const fundoRenovacao = arred(fundoRenovacaoCarro + fundoRenovacaoMoto);

  const fixasPrevistas = arred(p.carroParcela + p.motoParcela + p.inssMes + p.impostosMes + p.outrasFixasMes);
  const variaveisPrevistas = arred(
    p.combustivelMes + p.seguroMotoMes + p.seguroCarroMes + p.manutencaoMes + p.ipvaAnual / 12 + p.licenciamentoAnual / 12,
  );
  const retiradaPrevista = arred(p.retiradaMes);
  const custoFixoMensal = arred(fixasPrevistas + retiradaPrevista);
  const reservaAlvo = arred(p.mesesReserva * (custoFixoMensal + variaveisPrevistas));
  const necessidadeMensalCaixa = arred(fixasPrevistas + variaveisPrevistas + retiradaPrevista + fundoRenovacao);

  const financiamentoCarroSaldo = arred(Math.max(0, p.carroTotalParcelas - p.carroParcelasPagas) * p.carroParcela);
  const financiamentoMotoSaldo = arred(Math.max(0, p.motoTotalParcelas - p.motoParcelasPagas) * p.motoParcela);

  const kmTotal = p.carroKmMes + p.motoKmMes;
  const custoPorKm = kmTotal > 0 ? arred((fixasPrevistas + variaveisPrevistas) / kmTotal) : 0;
  const pontoEquilibrioAulas =
    ticketMedio > 0 ? Math.ceil((fixasPrevistas + retiradaPrevista) / ticketMedio) : 0;
  const margemLiquida = receitaBruta > 0 ? arred((lucroLiquido / receitaBruta) * 100) : 0;
  const custoPorAula = aulasRealizadas > 0 ? arred(despesasPagas / aulasRealizadas) : 0;

  const indicadores = {
    ticketMedio,
    ticketMedioMes,
    margemLiquida,
    custoPorAula,
    custoPorKm,
    pontoEquilibrioAulas,
    reservaAlvo,
    depreciacaoMensal,
    depreciacaoCarro,
    depreciacaoMoto,
    fundoRenovacao,
    fundoRenovacaoCarro,
    fundoRenovacaoMoto,
    necessidadeMensalCaixa,
    custoFixoMensal,
    financiamentoCarroSaldo,
    financiamentoMotoSaldo,
    patrimonioVeiculos: arred(p.carroValor + p.motoValor),
    dividaVeiculos: arred(financiamentoCarroSaldo + financiamentoMotoSaldo),
  };

  const metas = [
    { key: "aulasContratadas", label: "Aulas contratadas", meta: p.metaAulasMes, realizado: aulasContratadasMes, unidade: "aulas" },
    { key: "aulasRealizadas", label: "Aulas realizadas", meta: p.metaAulasRealizadasMes, realizado: aulasRealizadas, unidade: "aulas" },
    { key: "receita", label: "Receita reconhecida", meta: p.metaReceitaMes, realizado: receitaBruta, unidade: "R$" },
    { key: "despesas", label: "Despesas pagas", meta: p.metaDespesasMes, realizado: dinheiroPago, unidade: "R$", limite: true },
    { key: "lucro", label: "Lucro líquido", meta: p.metaLucroMes, realizado: lucroLiquido, unidade: "R$" },
    { key: "saldo", label: "Saldo de caixa", meta: p.metaSaldoCaixaMes, realizado: saldoPeriodo, unidade: "R$" },
  ].map((meta) => ({
    ...meta,
    percentual: meta.meta > 0 ? Math.max(0, Math.round((meta.realizado / meta.meta) * 100)) : null,
  }));

  // ---------- Série dos últimos 6 meses ----------
  const despesasPagasDoMes = (mesAlvo) =>
    arred(
      lancamentos
        .filter((l) => l.type === "despesa" && l.status === "pago" && mesDe(l.date) === mesAlvo)
        .reduce((t, l) => t + n(l.value), 0) +
        abastecimentos
          .filter((a) => mesDe(a.date) === mesAlvo)
          .reduce((t, a) => t + (n(a.totalValue) || n(a.liters) * n(a.pricePerLiter)), 0) +
        manutencoes
          .filter((m) => m.statusPagamento !== "pendente" && mesDe(m.date) === mesAlvo)
          .reduce((t, m) => t + n(m.valor), 0) +
        despesasVeiculo
          .filter((d) => d.status !== "pendente" && mesDe(d.data) === mesAlvo)
          .reduce((t, d) => t + n(d.valor), 0) +
        pagamentos
          .filter((pg) => mesDe(pg.paymentDate) === mesAlvo)
          .reduce((t, pg) => t + n(pg.amountPaid), 0),
    );

  const serie = [];
  const [ano, numeroMes] = String(mes || "").split("-").map(Number);
  if (Number.isFinite(ano) && Number.isFinite(numeroMes)) {
    for (let i = 5; i >= 0; i -= 1) {
      const data = new Date(Date.UTC(ano, numeroMes - 1 - i, 1));
      const chave = data.toISOString().slice(0, 7);
      const receita = arred(receitaDoMes(chave));
      const despesas = despesasPagasDoMes(chave);
      serie.push({
        mes: chave,
        label: rotuloMes(chave),
        receita,
        despesas,
        lucro: arred(receita - despesas),
        aulas: aulas.filter((a) => mesDe(a.date) === chave && a.status === "concluida").length,
      });
    }
  }

  return {
    mes,
    label: rotuloMes(mes),
    premissas: p,
    contratos: {
      quantidade: contratosDoMes.length,
      valor: arred(valorContratosMes),
      aulasContratadas: aulasContratadasMes,
      carteiraQuantidade: contratosValidos.length,
      carteiraValor: arred(valorCarteira),
      carteiraAulas: aulasContratadasCarteira,
    },
    aulas: { realizadas: aulasRealizadas, contratadas: aulasContratadasMes },
    receitaReconhecida: receitaBruta,
    entradas: {
      alunos: arred(soma(recebimentosPagos, "valor")),
      outras: arred(soma(receitasLancadas, "value")),
    },
    dinheiroRecebido,
    dinheiroPago,
    saldoPeriodo,
    despesas: { total: despesasPagas, grupos, retirada: retiradaPaga },
    contas: { aPagar: contasAPagar, totalPagar, aReceber: contasAReceber, totalReceber, totalPagarGeral, totalReceberGeral },
    dre,
    indicadores,
    previsoesPremissas: {
      fixas: fixasPrevistas,
      variaveis: variaveisPrevistas,
      retirada: retiradaPrevista,
      fundoRenovacao,
      reservaAlvo,
      custoFixoMensal,
      necessidadeMensalCaixa,
    },
    metas,
    serie,
  };
}