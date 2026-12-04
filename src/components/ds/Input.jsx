/**
 * Input — campo de texto com estados clear/hover/focus/disabled/erro.
 * Mobile-first: min-height 48px.
 * @param {{ id?: string, label?: string, error?: boolean, hint?: string, className?: string, required?: boolean } & import("react").InputHTMLAttributes<HTMLInputElement>} props
 */
export default function Input({
  id,
  label,
  error = false,
  hint,
  className = "",
  required = false,
  ...props
}) {
  const field = (
    <input
      id={id}
      aria-invalid={error || undefined}
      className={`h-12 w-full rounded-lg border bg-card px-4 text-body text-foreground placeholder:text-muted-foreground
        focus-ring transition-colors
        ${error ? "border-destructive/60 focus-visible:ring-destructive/40" : "border-input hover:border-primary/30 focus:border-primary"}
        disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    />
  );

  if (!label && !hint) return field;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="mb-2 block font-heading text-body-sm font-medium text-foreground">
          {label}{required && <span className="ml-1 text-success">*</span>}
        </label>
      )}
      {field}
      {hint && (
        <p className={`mt-1.5 text-caption ${error ? "text-destructive" : "text-muted-foreground"}`}>
          {hint}
        </p>
      )}
    </div>
  );
}