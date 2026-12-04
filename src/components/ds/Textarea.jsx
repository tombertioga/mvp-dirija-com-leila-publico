/**
 * Textarea — área de texto multiline alinhada ao Input.
 * @param {{ id?: string, label?: string, error?: boolean, rows?: number, className?: string } & import("react").TextareaHTMLAttributes<HTMLTextAreaElement>} props
 */
export default function Textarea({ id, label, error = false, rows = 4, className = "", ...props }) {
  const field = (
    <textarea
      id={id}
      rows={rows}
      aria-invalid={error || undefined}
      className={`w-full rounded-lg border bg-card px-4 py-3 text-body text-foreground placeholder:text-muted-foreground
        focus-ring transition-colors resize-y
        ${error ? "border-destructive/60 focus-visible:ring-destructive/40" : "border-input hover:border-primary/30 focus:border-primary"}
        disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    />
  );

  if (!label) return field;
  return (
    <div className="w-full">
      <label htmlFor={id} className="mb-2 block font-heading text-body-sm font-medium text-foreground">
        {label}
      </label>
      {field}
    </div>
  );
}