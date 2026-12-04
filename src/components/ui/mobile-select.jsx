import { Children, isValidElement, useMemo, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Controlled select that preserves native option bindings while presenting a mobile bottom sheet.
 * @param {{ value?: string | number, onChange?: (event: { target: { value: string, name?: string } }) => void, children?: import("react").ReactNode, className?: string, disabled?: boolean, name?: string, id?: string, required?: boolean, "aria-label"?: string }} props
 */
export default function MobileSelect({ value, onChange, children, className, disabled, name, id, required, "aria-label": ariaLabel }) {
  const [open, setOpen] = useState(false);
  const options = useMemo(
    () =>
      Children.toArray(children)
        .filter(isValidElement)
        .map((child) => {
          const option = /** @type {React.ReactElement<any>} */ (child);
          return {
            value: String(option.props.value ?? option.props.children ?? ""),
            label: option.props.children,
            disabled: Boolean(option.props.disabled),
          };
        }),
    [children],
  );
  const selected = options.find((option) => option.value === String(value ?? ""));

  function choose(option) {
    if (option.disabled) return;
    onChange?.({ target: { value: option.value, name } });
    setOpen(false);
  }

  return (
    <>
      <button type="button" id={id} name={name} disabled={disabled} aria-label={ariaLabel}
        aria-haspopup="listbox" aria-expanded={open} aria-required={required || undefined}
        onClick={() => setOpen(true)}
        className={cn("flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-input bg-background px-3 py-2 text-left text-base text-foreground focus-ring disabled:cursor-not-allowed disabled:opacity-50", className)}>
        <span className={cn("min-w-0 flex-1 truncate", !selected && "text-muted-foreground")}>{selected?.label ?? "Selecione…"}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center sm:justify-center" onClick={() => setOpen(false)}>
          <button type="button" aria-label="Fechar opções" className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <section role="dialog" aria-modal="true" aria-label={ariaLabel || "Selecionar opção"} className="relative z-[101] flex max-h-[min(78dvh,40rem)] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-popover pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-popover-foreground shadow-2xl sm:max-w-md sm:rounded-2xl sm:pb-3" onClick={(event) => event.stopPropagation()}>
            <header className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
              <p className="font-heading text-base font-semibold">{ariaLabel || "Selecione uma opção"}</p>
              <button type="button" onClick={() => setOpen(false)} aria-label="Fechar" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-muted focus-ring"><X className="h-5 w-5" /></button>
            </header>
            <div role="listbox" className="min-h-0 overflow-y-auto overscroll-contain p-2">
              {options.map((option, index) => {
                const active = String(value ?? "") === option.value;
                return (
                  <button key={`${option.value}-${index}`} type="button" role="option" aria-selected={active} disabled={option.disabled} onClick={() => choose(option)} className={cn("flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left text-base transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40", active && "bg-primary/10 font-semibold text-primary")}>
                    <span>{option.label}</span>{active && <Check className="h-5 w-5 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
