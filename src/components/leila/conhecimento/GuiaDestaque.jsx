import { Link } from "react-router-dom";
import { BookOpen, ArrowRight } from "lucide-react";

/**
 * GuiaDestaque — banner do Guia dentro do Centro de Conhecimento.
 */
export default function GuiaDestaque() {
  return (
    <Link
      to="/guia-primeira-habilitacao"
      className="group flex flex-col gap-4 rounded-2xl border border-primary/20 bg-primary/5 p-5 transition-colors hover:bg-primary/10 focus-ring sm:flex-row sm:items-center sm:justify-between lg:p-6"
    >
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-petrol">
          <BookOpen className="h-6 w-6" strokeWidth={1.6} />
        </span>
        <div>
          <p className="text-caption font-medium uppercase tracking-[0.16em] text-petrol">Guia completo</p>
          <h2 className="mt-1 font-heading text-h5 font-semibold text-petrol">Guia da Primeira Habilitação</h2>
          <p className="mt-1 text-body-sm text-muted-foreground">
            Documentos, etapas, prazos e o que levar no dia da prova — em um só lugar.
          </p>
        </div>
      </div>
      <span className="inline-flex items-center gap-2 font-heading text-body-sm font-semibold text-petrol">
        Abrir o guia
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={1.75} />
      </span>
    </Link>
  );
}