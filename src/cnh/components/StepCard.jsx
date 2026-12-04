import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ArrowRightCircle,
  Lock,
  Clock,
  Hourglass,
  AlertTriangle,
  Minus,
  Circle,
  ChevronRight,
  Info,
  FileText,
  Smartphone,
  Building2,
  Stethoscope,
  GraduationCap,
  ClipboardCheck,
  Car,
  CreditCard,
  Calendar,
  Award,
} from "lucide-react";
import { STATUS_META, TIPO_META } from "@/cnh/lib/jornadaLogic";

const STATUS_ICONS = {
  CheckCircle2,
  ArrowRightCircle,
  Lock,
  Clock,
  Hourglass,
  AlertTriangle,
  Minus,
  Circle,
};

const TIPO_ICONS = {
  Info,
  FileText,
  Smartphone,
  Building2,
  Stethoscope,
  GraduationCap,
  ClipboardCheck,
  Car,
  CreditCard,
  Calendar,
  Award,
};

const STATUS_STYLES = {
  CONCLUIDA: "border-success/30 bg-success/5",
  DISPONIVEL: "border-primary/30 bg-primary/5 ring-1 ring-primary/10",
  BLOQUEADA: "border-border bg-muted/30 opacity-70",
  EM_ANDAMENTO: "border-warning/30 bg-warning/5",
  AGUARDANDO: "border-warning/30 bg-warning/5",
  ATENCAO: "border-destructive/30 bg-destructive/5",
  NAO_APLICAVEL: "border-border bg-muted/20 opacity-50",
  NAO_INICIADA: "border-border bg-card",
};

export default function StepCard({ etapa, status, progresso, to = null }) {
  const meta = STATUS_META[status] || STATUS_META.NAO_INICIADA;
  const StatusIcon = STATUS_ICONS[meta.icon] || Circle;
  const tipoMeta = TIPO_META[etapa.tipo] || TIPO_META.INFORMATIVA;
  const TipoIcon = TIPO_ICONS[tipoMeta.icon] || Info;

  const card = (
    <div
      className={`flex items-start gap-3 rounded-2xl border p-3.5 transition-colors sm:items-center sm:p-4 ${STATUS_STYLES[status] || STATUS_STYLES.NAO_INICIADA} ${to ? "hover:border-primary/40" : ""}`}
    >
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
          status === "CONCLUIDA"
            ? "bg-success/10 text-success"
            : status === "DISPONIVEL" || status === "EM_ANDAMENTO"
            ? "bg-primary/10 text-primary"
            : "bg-muted text-muted-foreground"
        }`}
      >
        <TipoIcon className="h-5 w-5" strokeWidth={1.8} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Etapa {etapa.codigo}
          </span>
          <StatusIcon
            className={`h-4 w-4 ${
              status === "CONCLUIDA"
                ? "text-success"
                : status === "DISPONIVEL"
                ? "text-primary"
                : "text-muted-foreground"
            }`}
            strokeWidth={2}
          />
          <span className="text-xs font-medium text-muted-foreground">{meta.label}</span>
        </div>
        <h3 className="mt-1 whitespace-normal break-words font-heading text-sm font-semibold leading-snug text-foreground sm:mt-0.5">
          {etapa.titulo}
        </h3>
        {etapa.subtitulo && (
          <p className="mt-1 whitespace-normal break-words text-xs leading-relaxed text-muted-foreground sm:mt-0">{etapa.subtitulo}</p>
        )}
      </div>

      {to && status !== "BLOQUEADA" && status !== "NAO_APLICAVEL" && (
        <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
      )}
    </div>
  );

  if (to && status !== "BLOQUEADA" && status !== "NAO_APLICAVEL") {
    return (
      <Link to={to} className="block focus-ring rounded-xl">
        {card}
      </Link>
    );
  }

  return card;
}