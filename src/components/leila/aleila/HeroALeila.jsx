import { Container } from "@/components/ds/index";
import WhatsAppButton from "../WhatsAppButton";
import PhotoPlaceholder from "../PhotoPlaceholder";
import { useSiteConfig } from "@/lib/SiteConfigContext";

export default function HeroALeila() {
  const { site } = useSiteConfig();

  return (
    <section id="topo" className="bg-background pt-24 pb-12 lg:pt-28 lg:pb-16">
      <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="order-1 lg:order-2 lg:col-span-6">
            <PhotoPlaceholder
              label="Foto principal da Leila"
              aspect="aspect-[4/5]"
              className="w-full shadow-soft"
            />
          </div>
          <div className="order-2 lg:order-1 lg:col-span-6">
            <h1 className="font-heading text-[2.5rem] font-bold leading-[1.05] tracking-tight text-petrol sm:text-5xl lg:text-[3.5rem]">
              Prazer, eu sou Leila Fraleoni.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground lg:text-xl">
              Sou instrutora de direção em {site.city}. Há mais de 12 anos
              acompanho alunos na primeira habilitação, na preparação para o
              exame e no retorno de quem quer dirigir com segurança. Gosto de
              ensinar com calma, no ritmo de cada um.
            </p>
            <div className="mt-9">
              <WhatsAppButton message="Olá, Leila! Vim pela página 'A Leila' e gostaria de conversar.">
                Conversar no WhatsApp
              </WhatsAppButton>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}