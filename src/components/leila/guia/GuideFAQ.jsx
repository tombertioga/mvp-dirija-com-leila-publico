import { SectionHeading } from "@/components/ds/index";
import Accordion from "./Accordion";
import { useSiteConfig } from "@/lib/SiteConfigContext";

const FAQS = [
  { q: "Com quantos anos posso tirar a primeira CNH?", a: "É necessário ter 18 anos completos para obter a primeira habilitação. A autorização de um responsável não substitui a idade mínima legal." },
  { q: "Quanto tempo leva todo o processo?", a: "Depende dos prazos do Detran e do seu ritmo de aprendizado. Sem pressa, dá para avançar com calma." },
  { q: "Posso fazer as aulas práticas antes da teórica?", a: "Você deve seguir a ordem e as liberações que aparecem no processo oficial. Consulte o App CNH do Brasil e o Detran-SP para confirmar quando poderá iniciar cada etapa." },
  { q: "Se eu reprovar no exame prático, posso refazer?", a: "O Detran-SP informa que pode haver reteste sem nova taxa estadual, solicitado imediatamente após a reprovação ao presidente da comissão examinadora, no mesmo dia e local. A regra tem condições e exceções; confirme no serviço oficial e verifique a disponibilidade do veículo." },
  { q: "Quais exames são exigidos?", a: "O processo inclui exame de aptidão física e mental e avaliação psicológica. Para processos de primeira habilitação iniciados a partir de 17 de junho de 2026, o Detran-SP também informa a exigência de exame toxicológico negativo e válido para a emissão da CNH." },
  { q: "Onde faço as aulas práticas?", a: "As aulas acontecem em Bertioga e região, em vias combinadas conforme o seu nível." },
  { q: "Posso agendar aulas no fim de semana?", a: "Os horários são combinados comigo. Quanto antes combinar, mais fácil de encaixar." },
  { q: "A CNH sai no mesmo dia da aprovação?", a: "Não. A emissão segue o prazo do Detran. Depois de aprovado, é só aguardar." },
  { q: "Preciso levar documentos originais?", a: "Sim, os documentos exigidos pelo Detran. Combinamos tudo antes do dia." },
  { q: "Quantas aulas práticas são obrigatórias?", a: "Para a primeira habilitação nas categorias A e B, o Detran-SP informa o mínimo de 2 horas de aulas práticas. Você pode precisar de aulas adicionais para desenvolver segurança e estar preparado para o exame." },
  { q: "O que acontece se eu faltar uma aula?", a: "Combinamos a remarcação. Avisar com antecedência ajuda a manter o seu ritmo." },
];

export default function GuideFAQ() {
  const { site } = useSiteConfig();
  const localizedFaqs = FAQS.map((item) => ({
    ...item,
    a: item.a.replaceAll("Bertioga", site.city),
  }));

  return (
    <section id="faq" className="py-12 lg:py-16 scroll-mt-24">
      <SectionHeading eyebrow="Perguntas frequentes" title={`${FAQS.length} perguntas frequentes`} />
      <div className="mt-10 max-w-3xl">
        <Accordion items={localizedFaqs} />
      </div>
    </section>
  );
}