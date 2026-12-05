import { useEffect, useState } from "react";
import AtlasNav, { NAV } from "@/components/atlas/AtlasNav";
import AtlasTopbar from "@/components/atlas/AtlasTopbar";
import DashboardDia from "@/components/atlas/sections/DashboardDia";
import Panorama from "@/components/atlas/sections/Panorama";
import Agenda from "@/components/atlas/sections/Agenda";
import Alunos from "@/components/atlas/sections/Alunos";
import Financeiro from "@/components/atlas/sections/Financeiro";
import FinanceiroEmpresarial from "@/components/atlas/financeiro/FinanceiroEmpresarial";
import Cadastros from "@/components/atlas/sections/Cadastros";
import Contratos from "@/components/atlas/sections/Contratos";
import Matricula from "@/components/atlas/sections/Matricula";
import Veiculo from "@/components/atlas/sections/Veiculo";
import Parceiros from "@/components/atlas/sections/Parceiros";
import Conteudo from "@/components/atlas/sections/Conteudo";
import Configuracoes from "@/components/atlas/sections/Configuracoes";

const SECTIONS = {
  dia: DashboardDia,
  panorama: Panorama,
  agenda: Agenda,
  alunos: Alunos,
  financeiro: Financeiro,
  gestao: FinanceiroEmpresarial,
  cadastros: Cadastros,
  contratos: Contratos,
  matricula: Matricula,
  veiculo: Veiculo,
  parceiros: Parceiros,
  conteudo: Conteudo,
  config: Configuracoes,
};

export default function Atlas() {
  const [active, setActive] = useState("dia");
  const [fontScale, setFontScale] = useState(100);
  const Current = SECTIONS[active];
  const label = NAV.find((n) => n.key === active)?.label || "";

  useEffect(() => {
    const root = document.documentElement;
    const previousFontSize = root.style.fontSize;
    root.style.fontSize = `${fontScale}%`;

    return () => {
      root.style.fontSize = previousFontSize;
    };
  }, [fontScale]);

  return (
    <div className="min-h-screen bg-neutral-50">
      <AtlasNav active={active} onSelect={setActive} />
      <div className="lg:pl-64">
        <AtlasTopbar
          title={label}
          fontScale={fontScale}
          onFontScaleChange={setFontScale}
        />
        <main className="px-4 py-5 sm:px-5 sm:py-6 lg:px-8 lg:py-8">
          <Current onNavigate={setActive} />
        </main>
      </div>
    </div>
  );
}