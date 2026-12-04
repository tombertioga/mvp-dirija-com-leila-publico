/**
 * Eyebrow — rótulo pequeno em caixa-alta acima de títulos de seção.
 * Cria hierarquia visual sem peso.
 */
/** @param {{ children?: import("react").ReactNode, className?: string }} props */
export function Eyebrow({ children, className = "" }) {
  return (
    <span className={`text-overline font-semibold uppercase text-muted-foreground ${className}`}>
      {children}
    </span>
  );
}

/**
 * SectionHeading — título de seção com alinhamento e subtítulo opcional.
 * @param {{ eyebrow?: import("react").ReactNode, title?: import("react").ReactNode, description?: import("react").ReactNode, align?: string, className?: string }} props
 */
export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className = "",
}) {
  const alignClass = align === "center" ? "text-center mx-auto" : "text-left";
  return (
    <div className={`max-w-2xl ${alignClass} ${className}`}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      {title && (
        <h2 className="mt-3 font-heading text-h2 font-semibold text-petrol-700 text-balance">
          {title}
        </h2>
      )}
      {description && (
        <p className="mt-4 text-body-lg text-muted-foreground text-pretty">{description}</p>
      )}
    </div>
  );
}