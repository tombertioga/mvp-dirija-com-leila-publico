/**
 * Centraliza o conteúdo com o grid global do projeto (máx. 1280px, margens generosas).
 * @param {{ as?: React.ElementType, size?: "default"|"narrow"|"wide", className?: string, children?: React.ReactNode }} props
 */
export default function Container({ as: Tag = "div", size = "default", className = "", children }) {
  const sizes = {
    default: "max-w-7xl",
    narrow: "max-w-3xl",
    wide: "max-w-[88rem]",
  };
  return (
    <Tag className={`mx-auto w-full px-6 lg:px-10 ${sizes[size] || sizes.default} ${className}`}>
      {children}
    </Tag>
  );
}