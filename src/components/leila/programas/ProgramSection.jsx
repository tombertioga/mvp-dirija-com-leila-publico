import ProgramHero from "./ProgramHero";
import ParaQuem from "./ParaQuem";
import ComoFunciona from "./ComoFunciona";
import Incluso from "./Incluso";
import Investimento from "./Investimento";
import ProximoPrograma from "./ProximoPrograma";
import { Container } from "@/components/ds/index";
import DicaDaLeila from "../humano/DicaDaLeila";

/**
 * ProgramSection — compõe todos os blocos de um programa.
 * Cada bloco é um sub-componente focado, respeitando o Design System.
 */
export default function ProgramSection({
  program,
  index,
  tone = "white",
  nextProgram,
}) {
  const bg = tone === "surface" ? "bg-surface" : "bg-background";
  return (
    <section id={program.id} className={`${bg} scroll-mt-24`}>
      <ProgramHero program={program} index={index} />
      <ParaQuem program={program} />
      <ComoFunciona program={program} />
      <Incluso program={program} />
      <Investimento program={program} />
      <div className="py-12 lg:py-16">
        <Container>
          <DicaDaLeila />
        </Container>
      </div>
      <ProximoPrograma nextProgram={nextProgram} />
    </section>
  );
}