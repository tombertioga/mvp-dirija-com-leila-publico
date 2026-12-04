import ShowcaseSection from "./ShowcaseSection";
import { Card, CardHeader, CardBody, CardFooter, Button, Input, Textarea, Label, Alert } from "../index";

export default function ComponentsShow() {
  return (
    <ShowcaseSection
      id="componentes"
      label="04 · Componentes"
      title="Componentes base"
      description="Átomos reutilizáveis que compõem as seções futuras: programas, depoimentos, artigos e FAQ. Variantes flat, outlined e elevated."
      surface="surface"
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <Card variant="outlined">
          <CardHeader>
            <span className="text-overline font-semibold uppercase text-muted-foreground">Programa</span>
            <h3 className="mt-2 font-heading text-h5 font-semibold text-petrol-700">Título do card</h3>
          </CardHeader>
          <CardBody>
            <p className="text-body-sm text-muted-foreground">Texto temporário descrevendo o conteúdo do cartão reutilizável.</p>
          </CardBody>
          <CardFooter>
            <Button variant="outline" size="sm">Ver detalhes</Button>
          </CardFooter>
        </Card>

        <Card variant="elevated">
          <CardHeader>
            <span className="text-overline font-semibold uppercase text-muted-foreground">Depoimento</span>
            <h3 className="mt-2 font-heading text-h5 font-semibold text-petrol-700">Título do card</h3>
          </CardHeader>
          <CardBody>
            <p className="text-body-sm text-muted-foreground">Texto temporário para o cartão elevado com sombra suave.</p>
          </CardBody>
          <CardFooter>
            <Button variant="ghost" size="sm">Ler mais</Button>
          </CardFooter>
        </Card>

        <Card variant="flat">
          <CardHeader>
            <span className="text-overline font-semibold uppercase text-muted-foreground">Artigo</span>
            <h3 className="mt-2 font-heading text-h5 font-semibold text-petrol-700">Título do card</h3>
          </CardHeader>
          <CardBody>
            <p className="text-body-sm text-muted-foreground">Texto temporário do cartão plano sobre superfície clara.</p>
          </CardBody>
          <CardFooter>
            <Button variant="ghost" size="sm">Continuar lendo</Button>
          </CardFooter>
        </Card>
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border/60 bg-card p-8">
          <h3 className="font-heading text-h6 font-semibold text-petrol-700">Formulário base</h3>
          <div className="mt-5 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="ds-name">Campo de texto</Label>
              <Input id="ds-name" placeholder="Placeholder temporário" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ds-msg">Área de texto</Label>
              <Textarea id="ds-msg" placeholder="Mensagem temporária" rows={3} />
            </div>
          </div>
        </div>
        <div className="space-y-5">
          <Alert title="Informação">Mensagem temporária do tipo informativa do sistema.</Alert>
          <Alert variant="success" title="Sucesso">Mensagem temporária de estado positivo.</Alert>
          <Alert variant="warning" title="Atenção">Mensagem temporária de alerta ao usuário.</Alert>
        </div>
      </div>
    </ShowcaseSection>
  );
}