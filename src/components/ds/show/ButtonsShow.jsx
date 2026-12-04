import ShowcaseSection from "./ShowcaseSection";
import { Button, Badge } from "../index";

export default function ButtonsShow() {
  return (
    <ShowcaseSection
      id="botoes"
      label="03 · Botões"
      title="Botões e estados"
      description="Altura mínima de 48px para acessibilidade. Primário petróleo, secundário sutil, contornado, ghost e positivo. Estados hover e focus visíveis."
    >
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <h3 className="font-heading text-h6 font-semibold text-petrol-700">Variantes</h3>
          <div className="mt-5 flex flex-wrap gap-4">
            <Button>Primário</Button>
            <Button variant="subtle">Secundário</Button>
            <Button variant="outline">Contornado</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="success">Positivo</Button>
          </div>
        </div>
        <div>
          <h3 className="font-heading text-h6 font-semibold text-petrol-700">Tamanhos</h3>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <Button size="sm">Pequeno</Button>
            <Button size="md">Médio</Button>
            <Button size="lg">Grande</Button>
          </div>
        </div>
        <div>
          <h3 className="font-heading text-h6 font-semibold text-petrol-700">Estados</h3>
          <div className="mt-5 flex flex-wrap gap-4">
            <Button>Padrão</Button>
            <Button disabled>Desativado</Button>
            <Button variant="outline" className="focus-ring">Foco visível</Button>
          </div>
        </div>
        <div>
          <h3 className="font-heading text-h6 font-semibold text-petrol-700">Badges</h3>
          <div className="mt-5 flex flex-wrap gap-3">
            <Badge>Neutro</Badge>
            <Badge variant="primary">Primário</Badge>
            <Badge variant="success">Sucesso</Badge>
            <Badge variant="outline">Contorno</Badge>
          </div>
        </div>
      </div>
    </ShowcaseSection>
  );
}