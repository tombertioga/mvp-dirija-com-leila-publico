import { MessageCircle, CalendarDays, X } from "lucide-react";
import { useSiteConfig } from "@/lib/SiteConfigContext";

export default function BookingSummary({
  sortedSelected,
  removeSlot,
  studentName,
  setStudentName,
  studentAddress,
  setStudentAddress,
  studentAge,
  setStudentAge,
  selectedCount,
  formIsValid,
  ageIsValid,
  whatsappHref,
}) {
  const { site } = useSiteConfig();

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5 lg:sticky lg:top-24">
      <h3 className="font-heading text-body-lg font-semibold text-foreground">
        Resumo da solicitação
      </h3>

      {/* Horários selecionados */}
      <div className="mt-3">
        {sortedSelected.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border bg-surface px-3 py-4 text-center text-caption text-muted-foreground">
            Nenhum horário selecionado. Escolha um dia no calendário.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {sortedSelected.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <CalendarDays className="h-4 w-4 shrink-0 text-petrol" strokeWidth={1.75} />
                  <span className="min-w-0 truncate text-body-sm font-medium text-foreground">
                    {s.weekday}, {s.readableDate}
                  </span>
                  <span className="shrink-0 text-body-sm font-semibold text-petrol">
                    {s.hourLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeSlot(s.id)}
                  aria-label={`Remover ${s.weekday} ${s.readableDate} às ${s.hourLabel}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-ring"
                >
                  <X className="h-4 w-4" strokeWidth={2} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Cadastro */}
      <div className="mt-4 space-y-3">
        <div>
          <label htmlFor="student-name" className="mb-1.5 block text-caption font-semibold uppercase tracking-wide text-muted-foreground">
            Nome completo
          </label>
          <input
            id="student-name"
            type="text"
            autoComplete="name"
            maxLength={120}
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            placeholder="Seu nome"
            className="min-h-[48px] w-full rounded-lg border border-input bg-card px-4 text-body-sm text-foreground placeholder:text-muted-foreground/50 focus-ring"
          />
        </div>
        <div>
          <label htmlFor="student-address" className="mb-1.5 block text-caption font-semibold uppercase tracking-wide text-muted-foreground">
            Endereço
          </label>
          <input
            id="student-address"
            type="text"
            autoComplete="street-address"
            maxLength={200}
            value={studentAddress}
            onChange={(e) => setStudentAddress(e.target.value)}
            placeholder={`Rua, número, bairro — ${site.city}`}
            className="min-h-[48px] w-full rounded-lg border border-input bg-card px-4 text-body-sm text-foreground placeholder:text-muted-foreground/50 focus-ring"
          />
        </div>
        <div>
          <label htmlFor="student-age" className="mb-1.5 block text-caption font-semibold uppercase tracking-wide text-muted-foreground">
            Idade
          </label>
          <input
            id="student-age"
            type="number"
            inputMode="numeric"
            min="18"
            max="100"
            step="1"
            value={studentAge}
            onChange={(e) => setStudentAge(e.target.value)}
            aria-invalid={studentAge.trim() !== "" && !ageIsValid}
            aria-describedby="student-age-help"
            placeholder="Sua idade"
            className="min-h-[48px] w-full rounded-lg border border-input bg-card px-4 text-body-sm text-foreground placeholder:text-muted-foreground/50 focus-ring"
          />
          <p id="student-age-help" className="mt-1 text-caption text-muted-foreground">Informe uma idade inteira entre 18 e 100 anos.</p>
          {studentAge.trim() !== "" && !ageIsValid && <p role="alert" className="mt-1 text-caption text-destructive">Confira a idade informada.</p>}
        </div>
      </div>

      {/* Consulta comercial, sem valores públicos */}
      <div className="mt-4 rounded-xl border border-border bg-surface p-4">
        <p className="text-body-sm font-semibold text-foreground">
          {selectedCount} aula{selectedCount !== 1 ? "s" : ""} selecionada{selectedCount !== 1 ? "s" : ""}
        </p>
        <p className="mt-2 text-body-sm text-muted-foreground">
          Consulte valores e condições diretamente com a Leila. Ela orientará você pelo WhatsApp.
        </p>
      </div>

      {/* CTA */}
      <a
        href={formIsValid ? whatsappHref : undefined}
        target="_blank"
        rel="noopener noreferrer"
        aria-disabled={!formIsValid}
        tabIndex={formIsValid ? undefined : -1}
        className={`mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-full px-6 text-body-sm font-semibold transition-colors focus-ring ${
          formIsValid
            ? "bg-success text-success-foreground hover:bg-success/90"
            : "cursor-not-allowed bg-muted text-muted-foreground"
        }`}
      >
        <MessageCircle className="h-5 w-5" strokeWidth={1.75} />
        {formIsValid ? "Consultar valores pelo WhatsApp" : "Selecione horários e dados"}
      </a>

      {/* Notas */}
      {selectedCount === 0 && (
        <p className="mt-3 text-center text-caption text-muted-foreground">
          Selecione pelo menos um horário para solicitar
        </p>
      )}
      {selectedCount > 0 && !formIsValid && (
        <p className="mt-3 text-center text-caption text-muted-foreground">
          Preencha nome, endereço e idade para enviar
        </p>
      )}
      {formIsValid && (
        <p className="mt-3 text-center text-caption text-muted-foreground">
          Sua solicitação será enviada pelo WhatsApp. Valores, condições e horários serão confirmados diretamente pela Leila.
        </p>
      )}
    </div>
  );
}