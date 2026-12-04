import { Receipt, GraduationCap, TrendingUp, Wallet, TrendingDown, PiggyBank, Gauge, Coins } from "lucide-react";
import { AtlasStat } from "../atlasPrimitives";
import { moeda, numero } from "@/lib/financeiroEmpresarial";

/** Indicadores do mês: separa contratos, aulas, receita reconhecida e caixa. */
export default function KpisFinanceiros({ calculo }) {
  const lucro = calculo.dre.find((linha) => linha.label.includes("Lucro líquido"))?.valor || 0;
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <AtlasStat
        label="Contratos vendidos"
        value={numero(calculo.contratos.quantidade)}
        hint={`${moeda(calculo.contratos.valor)} contratados · ${numero(calculo.contratos.aulasContratadas)} aulas`}
        icon={Receipt}
      />
      <AtlasStat
        label="Aulas realizadas"
        value={numero(calculo.aulas.realizadas)}
        hint={`Meta do mês: ${numero(calculo.premissas.metaAulasRealizadasMes)} aulas`}
        icon={GraduationCap}
        tone="success"
      />
      <AtlasStat
        label="Receita reconhecida"
        value={moeda(calculo.receitaReconhecida)}
        hint="Competência: aulas concluídas"
        icon={TrendingUp}
        tone="success"
      />
      <AtlasStat
        label="Dinheiro recebido"
        value={moeda(calculo.dinheiroRecebido)}
        hint={`Alunos ${moeda(calculo.entradas.alunos)} · outras ${moeda(calculo.entradas.outras)}`}
        icon={Wallet}
      />
      <AtlasStat
        label="Despesas pagas"
        value={moeda(calculo.dinheiroPago)}
        hint="Custos, fixas, impostos e retirada"
        icon={TrendingDown}
      />
      <AtlasStat
        label="Lucro líquido"
        value={moeda(lucro)}
        hint="Receita reconhecida − custos − retirada"
        icon={PiggyBank}
        tone={lucro >= 0 ? "success" : "neutral"}
      />
      <AtlasStat
        label="Saldo do mês"
        value={moeda(calculo.saldoPeriodo)}
        hint="Dinheiro recebido − dinheiro pago"
        icon={Gauge}
      />
      <AtlasStat
        label="Ticket médio ponderado"
        value={moeda(calculo.indicadores.ticketMedio)}
        hint={`Carteira: ${numero(calculo.contratos.carteiraAulas)} aulas · alvo ${moeda(calculo.premissas.ticketMedioAlvo)}`}
        icon={Coins}
      />
    </div>
  );
}