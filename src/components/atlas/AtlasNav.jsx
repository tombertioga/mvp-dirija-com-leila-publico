import { LayoutDashboard, CalendarDays, Wallet, Car, Users, Handshake, BookOpen, ClipboardList, FileText, Settings, GraduationCap, BarChart3, PieChart } from "lucide-react";

export const NAV = [
  { key: "dia", label: "Dashboard do Dia", icon: LayoutDashboard },
  { key: "panorama", label: "Visão Geral", icon: PieChart },
  { key: "agenda", label: "Agenda", icon: CalendarDays },
  { key: "alunos", label: "Alunos", icon: Users },
  { key: "matricula", label: "Matrícula", icon: GraduationCap },
  { key: "financeiro", label: "Financeiro", icon: Wallet },
  { key: "gestao", label: "Gestão Financeira", icon: BarChart3 },
  { key: "cadastros", label: "Cadastros", icon: ClipboardList },
  { key: "contratos", label: "Contratos", icon: FileText },
  { key: "veiculo", label: "Veículo", icon: Car },
  { key: "parceiros", label: "Parceiros", icon: Handshake },
  { key: "conteudo", label: "Conteúdo", icon: BookOpen },
  { key: "config", label: "Configurações", icon: Settings },
];

export default function AtlasNav({ active, onSelect }) {
  return (
    <aside className="bg-petrol-900 lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:flex lg:flex-col">
      <div className="hidden items-center gap-2.5 border-b border-white/10 px-5 lg:flex lg:h-16">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-card/15 font-heading text-sm font-bold text-white">A</span>
        <div className="leading-tight">
          <p className="font-heading text-lg font-semibold text-white">Atlas</p>
          <p className="text-[0.65rem] uppercase tracking-[0.18em] text-white/50">Leila Fraleoni</p>
        </div>
      </div>

      <nav
        aria-label="Navegação do Atlas"
        className="flex gap-1 overflow-x-auto px-3 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-col lg:overflow-visible lg:px-3 lg:py-4"
      >
        {NAV.map((item) => {
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelect(item.key)}
              aria-current={isActive ? "page" : undefined}
              aria-label={item.label}
              className={`flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 font-heading text-body-sm font-medium transition-colors focus-ring ${
                isActive
                  ? "bg-card/15 text-white ring-1 ring-inset ring-white/20"
                  : "text-white/70 hover:bg-card/10 hover:text-white focus-visible:bg-card/10 focus-visible:text-white"
              }`}
            >
              <item.icon className="h-4 w-4 shrink-0" strokeWidth={isActive ? 2 : 1.6} />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}