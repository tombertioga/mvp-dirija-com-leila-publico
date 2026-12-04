import { Link } from "react-router-dom";
import { Home, MessageCircle } from "lucide-react";
import { whatsappLink } from "@/components/leila/site";

export default function PageNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-6 py-16">
      <div className="max-w-lg text-center">
        <span className="font-heading text-[5rem] font-semibold leading-none text-petrol/20 sm:text-[7rem]">
          404
        </span>
        <h1 className="mt-6 font-heading text-3xl font-semibold leading-tight text-petrol sm:text-4xl text-balance">
          Parece que você entrou em uma rua sem saída.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">
          Vamos voltar para um caminho conhecido?
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-primary px-7 font-heading font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-ring"
          >
            <Home className="h-5 w-5" strokeWidth={1.75} />
            Voltar para a Home
          </Link>
          <a
            href={whatsappLink("Olá, Leila! Vim pelo site e acabei caindo em uma página que não existe.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-primary/30 bg-white px-7 font-heading font-semibold text-petrol transition-colors hover:bg-surface focus-ring"
          >
            <MessageCircle className="h-5 w-5" strokeWidth={1.75} />
            Falar com a Leila
          </a>
        </div>
      </div>
    </div>
  );
}