import { cva } from "class-variance-authority";
import { CheckCircle2, Info, AlertTriangle, AlertOctagon } from "lucide-react";

const alertVariants = cva(
  "flex items-start gap-3 rounded-xl border p-4 text-body-sm",
  {
    variants: {
      variant: {
        info: "bg-primary/5 border-primary/15 text-foreground",
        success: "bg-success/5 border-success/20 text-foreground",
        warning: "bg-warning/5 border-warning/25 text-foreground",
        destructive: "bg-destructive/5 border-destructive/25 text-foreground",
      },
    },
    defaultVariants: { variant: "info" },
  }
);

const ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  destructive: AlertOctagon,
};

const ICON_COLOR = {
  info: "text-petrol-600",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
};

/**
 * Alert — mensagem de feedback contextual.
 * Não usa vermelho como cor principal; o estado destrutivo é sutil.
 * @param {{ variant?: "info"|"success"|"warning"|"destructive", title?: string, children?: import("react").ReactNode, className?: string }} props
 */
export default function Alert({ variant = "info", title, children, className = "" }) {
  const Icon = ICONS[variant];
  return (
    <div role="alert" className={alertVariants({ variant, className })}>
      {Icon && <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${ICON_COLOR[variant]}`} strokeWidth={1.6} />}
      <div>
        {title && <p className="font-heading font-semibold text-foreground">{title}</p>}
        {children && <div className={title ? "mt-0.5 text-muted-foreground" : "text-muted-foreground"}>{children}</div>}
      </div>
    </div>
  );
}