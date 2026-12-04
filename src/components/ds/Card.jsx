/**
 * Card — superfície base reutilizável.
 * variants: flat | outlined | elevated
 * @param {{ as?: React.ElementType, variant?: "flat"|"outlined"|"elevated", className?: string, children?: React.ReactNode, [key: string]: any }} props
 */
export default function Card({ as: Tag = "div", variant = "flat", className = "", children, ...props }) {
  const variants = {
    flat: "bg-card border border-border/60 shadow-card",
    outlined: "bg-card border border-primary/15",
    elevated: "bg-card border border-border/60 shadow-soft",
  };
  return (
    <Tag className={`rounded-2xl ${variants[variant] || variants.flat} ${className}`} {...props}>
      {children}
    </Tag>
  );
}

export function CardHeader({ className = "", children }) {
  return <div className={`p-6 lg:p-7 ${className}`}>{children}</div>;
}

export function CardBody({ className = "", children }) {
  return <div className={`px-6 pb-6 lg:px-7 lg:pb-7 ${className}`}>{children}</div>;
}

export function CardFooter({ className = "", children }) {
  return (
    <div className={`flex items-center px-6 pb-6 lg:px-7 lg:pb-7 ${className}`}>{children}</div>
  );
}