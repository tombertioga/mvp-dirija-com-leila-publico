import { Quote } from "lucide-react";
import Badge from "./Badge";

/**
 * TestimonialCard — depoimento com foto (slot), citação e autoria.
 * Layout elegante, sem cromaticidade agressiva.
 */
export default function TestimonialCard({ quote, name, context, media, className = "" }) {
  return (
    <figure className={`flex flex-col overflow-hidden rounded-2xl bg-surface ${className}`}>
      {media && <div className="aspect-[4/3] w-full">{media}</div>}
      <figcaption className="flex flex-1 flex-col p-7">
        <Quote className="h-7 w-7 text-primary/30" strokeWidth={1.5} />
        <blockquote className="mt-4 flex-1 text-body leading-relaxed text-foreground/90 text-pretty">
          {quote}
        </blockquote>
        <div className="mt-6 flex items-center gap-3 border-t border-border pt-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-heading text-body-sm font-semibold text-petrol-700">
            {name.charAt(0)}
          </span>
          <div>
            <div className="font-heading font-semibold text-petrol-700">{name}</div>
            <Badge variant="neutral" size="sm" className="mt-1">
              {context}
            </Badge>
          </div>
        </div>
      </figcaption>
    </figure>
  );
}