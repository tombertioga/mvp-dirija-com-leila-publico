import ShowcaseSection from "./ShowcaseSection";

const PETROL = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const SUCCESS = [50, 100, 200, 300, 400, 500, 600, 700];
const NEUTRAL = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

function Swatch({ label, scale, prefix }) {
  return (
    <div>
      <h3 className="font-heading text-h6 font-semibold text-petrol-700">{label}</h3>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-11">
        {scale.map((n) => (
          <div key={n} className="overflow-hidden rounded-lg border border-border/60">
            <div className={`h-16 bg-${prefix}-${n}`} />
            <div className="px-2 py-1.5 text-caption text-muted-foreground">
              <span className="font-medium text-foreground">{n}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Semantic({ label, token, colorClass }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border/60">
      <div className={`h-20 ${colorClass}`} />
      <div className="px-4 py-3">
        <div className="font-heading text-body-sm font-semibold text-foreground">{label}</div>
        <div className="text-caption text-muted-foreground">{token}</div>
      </div>
    </div>
  );
}

export default function ColorsShow() {
  return (
    <ShowcaseSection
      id="cores"
      label="01 · Cores"
      title="Paleta de cores"
      description="Branco predominante, azul petróleo como base institucional, cinza claro para superfícies e verde restrito a estados positivos. Vermelho nunca é cor principal."
    >
      <div className="space-y-12">
        <Swatch label="Petrol Blue" scale={PETROL} prefix="petrol" />
        <Swatch label="Success Green" scale={SUCCESS} prefix="success" />
        <Swatch label="Neutral" scale={NEUTRAL} prefix="neutral" />
        <div>
          <h3 className="font-heading text-h6 font-semibold text-petrol-700">Tokens semânticos</h3>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <Semantic label="Background" token="--background" colorClass="bg-background border" />
            <Semantic label="Surface" token="--surface" colorClass="bg-surface" />
            <Semantic label="Primary" token="--primary" colorClass="bg-primary" />
            <Semantic label="Foreground" token="--foreground" colorClass="bg-foreground" />
            <Semantic label="Success" token="--success" colorClass="bg-success" />
            <Semantic label="Border" token="--border" colorClass="bg-border" />
          </div>
        </div>
      </div>
    </ShowcaseSection>
  );
}