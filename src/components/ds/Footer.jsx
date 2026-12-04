import Container from "./Container";

/**
 * Footer — rodapé institucional em petróleo profundo.
 * Props em colunas para flexibilidade: brand, columns[], bottom.
 */
export default function Footer({ brand, columns = [], bottom, className = "" }) {
  return (
    <footer className={`bg-primary text-primary-foreground ${className}`}>
      <Container className="py-16 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {brand && <div className="lg:col-span-4">{brand}</div>}
          {columns.map((col, i) => (
            <div key={i} className={col.className || "lg:col-span-2"}>
              {col.title && (
                <h3 className="font-heading text-overline font-semibold uppercase text-primary-foreground/60">
                  {col.title}
                </h3>
              )}
              <div className="mt-5">{col.content}</div>
            </div>
          ))}
        </div>
        {bottom && (
          <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-primary-foreground/15 pt-8 text-caption text-primary-foreground/60 sm:flex-row">
            {bottom}
          </div>
        )}
      </Container>
    </footer>
  );
}