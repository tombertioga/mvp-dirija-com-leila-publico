import { MapPin, Car, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useSiteConfig } from "@/lib/SiteConfigContext";
import WhatsAppButton from "./WhatsAppButton";
import Button from "@/components/ds/Button";
import { Image } from "@/components/ui/image";

const VEICULOS_IMG =
  "https://media.base44.com/images/public/6a760a88f1640a4816a1521f/85d1e0eae_generated_image.png";

export default function Hero() {
  const { site } = useSiteConfig();

  return (
    <section id="topo" className="relative overflow-hidden bg-background pt-24 pb-8 sm:pt-24 sm:pb-10 lg:pt-28 lg:pb-14">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-6 px-5 sm:gap-10 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-10">
        {/* Texto */}
        <div>
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.16em] text-petrol">
            <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
            {site.city} · Litoral Norte
          </div>

          <h1 className="font-heading text-[2rem] font-bold leading-[1.08] tracking-tight text-petrol sm:text-4xl lg:text-[3.25rem]">
            Aprenda a dirigir com confiança em {site.city}.
          </h1>

          <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground sm:mt-4 sm:text-lg">
            Atendimento personalizado para primeira habilitação, exame prático,
            aperfeiçoamento e quem quer dirigir com mais segurança.
          </p>

          <div className="mt-5 flex flex-col gap-3 sm:mt-6 sm:flex-row sm:items-center">
            <WhatsAppButton message="Olá, Leila! Gostaria de conversar sobre as aulas.">
              Falar com a Leila
            </WhatsAppButton>
            <Button as={Link} to="/programas" variant="outline" size="lg">
              Conhecer os Programas
            </Button>
          </div>

          <Link
            to="/minha-primeira-cnh"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-petrol/80 transition-colors hover:text-petrol"
          >
            <Car className="h-4 w-4" strokeWidth={1.75} />
            Vai tirar sua primeira CNH? Comece aqui
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>

        {/* Veículos da auto escola */}
        <div className="flex justify-center lg:order-2">
          <div className="relative flex aspect-[1.18/1] w-full max-w-[300px] items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-surface to-white p-3 shadow-[0_18px_45px_-24px_rgba(11,61,71,0.18)] sm:aspect-square sm:max-w-md sm:p-4 lg:max-w-lg">
            <Image
              src={VEICULOS_IMG}
              alt="Veículos da Auto Escola Leila Fraleoni — carro Renault Kwid e moto Yamaha"
              fittingType="fit"
              className="block h-full w-full rounded-2xl"
            />
          </div>
        </div>
      </div>
    </section>
  );
}