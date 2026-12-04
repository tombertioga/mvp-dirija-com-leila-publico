import { useState } from "react";
import { Plus, Minus } from "lucide-react";

/**
 * FAQItem — item de accordion (pergunta/resposta) para FAQ.
 * Controlado individualmente (state interno) ou via props open/onToggle.
 */
export default function FAQItem({ question, answer, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-border">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-6 py-5 text-left focus-ring rounded-sm"
      >
        <span className="font-heading text-body-lg font-medium text-petrol-700">{question}</span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-petrol-700">
          {open ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        </span>
      </button>
      <div
        className={`grid transition-all duration-300 ease-in-out ${
          open ? "grid-rows-[1fr] pb-5 opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <p className="overflow-hidden text-body text-muted-foreground">{answer}</p>
      </div>
    </div>
  );
}