import { cva } from "class-variance-authority";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2.5 rounded-full font-heading font-semibold transition-colors duration-200 focus-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:bg-primary/90",
        outline:
          "border border-primary/30 bg-transparent text-petrol-700 hover:border-primary/60 hover:bg-surface",
        subtle: "bg-surface text-petrol-700 hover:bg-primary/10",
        ghost: "text-petrol-700 hover:bg-surface",
        success: "bg-success text-success-foreground hover:bg-success/90",
        link: "text-petrol-700 underline-offset-4 hover:underline px-0",
      },
      size: {
        sm: "min-h-[44px] px-5 text-body-sm",
        md: "min-h-[48px] px-6 text-body-sm",
        lg: "min-h-[56px] px-7 text-body",
        icon: "h-11 w-11",
      },
      block: { true: "w-full", false: "" },
    },
    defaultVariants: { variant: "primary", size: "md", block: false },
  }
);

/**
 * Button — botão padrão do Design System.
 * Use `as="a"` para links. Min. 44px de área de toque (mobile-first).
 * @param {{ as?: React.ElementType, variant?: "primary"|"outline"|"subtle"|"ghost"|"success"|"link", size?: "sm"|"md"|"lg"|"icon", block?: boolean, className?: string, children?: React.ReactNode, [key: string]: any }} props
 */
export default function Button({
  as = "button",
  variant = "primary",
  size = "md",
  block = false,
  className = "",
  children,
  ...props
}) {
  const Tag = as;
  return (
    <Tag className={buttonVariants({ variant, size, block, className })} {...props}>
      {children}
    </Tag>
  );
}

export { buttonVariants };