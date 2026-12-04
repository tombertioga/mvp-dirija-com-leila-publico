import { Calendar, BadgeCheck } from "lucide-react";

export default function GuideMetaFooter() {
  return (
    <section className="py-10 lg:py-12">
      <div className="rounded-2xl border border-border bg-surface p-6 lg:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-petrol">
              <Calendar className="h-5 w-5" strokeWidth={1.6} />
            </span>
            <div>
              <p className="font-heading text-overline font-semibold uppercase text-muted-foreground">Última atualização</p>
              <p className="text-body-sm font-medium text-petrol">Agosto de 2026</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <BadgeCheck className="h-5 w-5" strokeWidth={1.6} />
            </span>
            <div>
              <p className="font-heading text-overline font-semibold uppercase text-muted-foreground">Revisado por</p>
              <p className="text-body-sm font-medium text-petrol">Leila Fraleoni — Instrutora Particular</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}