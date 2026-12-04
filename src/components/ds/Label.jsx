/** Rótulo de campo acessível, com tipografia consistente. */
export default function Label({ htmlFor, className = "", children, required = false }) {
  return (
    <label
      htmlFor={htmlFor}
      className={`mb-2 block font-heading text-body-sm font-medium text-foreground ${className}`}
    >
      {children}
      {required && <span className="ml-1 text-success">*</span>}
    </label>
  );
}