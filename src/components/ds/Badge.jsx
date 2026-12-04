import { cva } from "class-variance-authority";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full font-heading font-medium focus-ring",
  {
    variants: {
      variant: {
        neutral: "bg-surface text-muted-foreground",
        primary: "bg-primary/10 text-petrol-700",
        outline: "border border-primary/25 text-petrol-700",
        success: "bg-success/10 text-success-700",
        warning: "bg-warning/10 text-warning",
        destructive: "bg-destructive/10 text-destructive",
      },
      size: {
        sm: "px-2.5 py-0.5 text-caption",
        md: "px-3 py-1 text-caption",
        lg: "px-4 py-1.5 text-body-sm",
      },
    },
    defaultVariants: { variant: "neutral", size: "md" },
  }
);

/** @param {{ variant?: "neutral"|"primary"|"outline"|"success"|"warning"|"destructive", size?: "sm"|"md"|"lg", className?: string, children?: import("react").ReactNode }} props */
export default function Badge({ variant = "neutral", size = "md", className = "", children }) {
  return <span className={badgeVariants({ variant, size, className })}>{children}</span>;
}

export { badgeVariants };