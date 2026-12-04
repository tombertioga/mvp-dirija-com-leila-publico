import { SlidersHorizontal, LayoutGrid, GraduationCap, ClipboardCheck, Car, HeartPulse, Scale, FileText, Lightbulb, MapPin } from "lucide-react";
import { useSiteConfig } from "@/lib/SiteConfigContext";

const FILTERS = [
  { label: "Todos", icon: LayoutGrid },
  { label: "Primeira Habilitação", icon: GraduationCap },
  { label: "Exame Prático", icon: ClipboardCheck },
  { label: "Baliza", icon: Car },
  { label: "Medo de Dirigir", icon: HeartPulse },
  { label: "Legislação", icon: Scale },
  { label: "Documentação", icon: FileText },
  { label: "Dicas da Leila", icon: Lightbulb },
];

/**
 * Filtros controlados por categoria do Centro de Conhecimento.
 * @param {{ value?: string, onChange?: (value: string) => void }} props
 */
export default function Filtro({ value = "Todos", onChange = () => {} }) {
  const { site } = useSiteConfig();
  const filters = [...FILTERS, { label: site.city, icon: MapPin }];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex items-center gap-1.5 font-heading text-body-sm font-medium text-muted-foreground">
        <SlidersHorizontal className="h-4 w-4" strokeWidth={1.6} />
        Filtrar:
      </span>
      {filters.map((f) => (
        <button
          key={f.label}
          type="button"
          aria-pressed={value === f.label}
          onClick={() => onChange(f.label)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 font-heading text-caption font-medium transition-colors focus-ring ${
            value === f.label
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-petrol hover:bg-surface"
          }`}
        >
          <f.icon className="h-3.5 w-3.5" strokeWidth={1.6} />
          {f.label}
        </button>
      ))}
    </div>
  );
}