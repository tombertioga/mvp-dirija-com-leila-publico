/**
 * Table — tabela institucional, com hover na linha e cabeçalho sutil.
 * Composição por composição (children = thead/tbody) para flexibilidade.
 */
export function Table({ className = "", children }) {
  return (
    <div className="w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-border/70 [scrollbar-width:thin] [scrollbar-color:theme(colors.border)_transparent] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-track]:bg-transparent">
      <table className={`w-full min-w-[28rem] border-collapse text-left text-body-sm ${className}`}>{children}</table>
    </div>
  );
}

export function THead({ className = "", children }) {
  return <thead className={`bg-surface ${className}`}>{children}</thead>;
}

export function TBody({ className = "", children }) {
  return <tbody className={`divide-y divide-border ${className}`}>{children}</tbody>;
}

export function TR({ className = "", children }) {
  return (
    <tr className={`transition-colors hover:bg-primary/5 ${className}`}>{children}</tr>
  );
}

export function TH({ className = "", children }) {
  return (
    <th className={`whitespace-nowrap px-3 py-3 font-heading text-caption font-semibold uppercase tracking-wider text-muted-foreground sm:px-5 sm:py-4 ${className}`}>
      {children}
    </th>
  );
}

export function TD({ className = "", children }) {
  return <td className={`px-3 py-3 text-foreground align-top sm:px-5 sm:py-4 ${className}`}>{children}</td>;
}