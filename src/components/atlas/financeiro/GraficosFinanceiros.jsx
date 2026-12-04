import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
} from "recharts";
import { AtlasCard } from "../atlasPrimitives";
import { moeda } from "@/lib/financeiroEmpresarial";

const eixo = { fontSize: 11, fill: "#647073" };
const tooltipStyle = { borderRadius: 12, border: "1px solid #e5e7eb", fontSize: 12 };

/** Evolução dos últimos 6 meses: receita reconhecida, despesas pagas e lucro. */
export default function GraficosFinanceiros({ calculo }) {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <AtlasCard title="Receita reconhecida x despesas pagas">
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={calculo.serie} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
              <XAxis dataKey="label" tick={eixo} axisLine={false} tickLine={false} />
              <YAxis
                tick={eixo}
                axisLine={false}
                tickLine={false}
                width={52}
                tickFormatter={(valor) => (Math.abs(valor) >= 1000 ? `${Math.round(valor / 1000)}k` : valor)}
              />
              <Tooltip formatter={(valor) => moeda(valor)} contentStyle={tooltipStyle} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="receita" name="Receita" fill="#0c484f" radius={[6, 6, 0, 0]} />
              <Bar dataKey="despesas" name="Despesas" fill="#c5a35a" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </AtlasCard>

      <AtlasCard title="Lucro líquido por mês">
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={calculo.serie} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
              <XAxis dataKey="label" tick={eixo} axisLine={false} tickLine={false} />
              <YAxis
                tick={eixo}
                axisLine={false}
                tickLine={false}
                width={52}
                tickFormatter={(valor) => (Math.abs(valor) >= 1000 ? `${Math.round(valor / 1000)}k` : valor)}
              />
              <Tooltip formatter={(valor) => moeda(valor)} contentStyle={tooltipStyle} />
              <Line
                type="monotone"
                dataKey="lucro"
                name="Lucro líquido"
                stroke="#0c484f"
                strokeWidth={2.5}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </AtlasCard>
    </div>
  );
}