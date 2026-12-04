// Informações padrão do site (fallback).
// Podem ser editadas pelo painel Atlas (Configurações) e persistidas na
// entidade SiteConfig — o site público lê esses valores em tempo real.
export const SITE = {
  name: "Leila",
  fullName: "Instrutora Exemplo",
  tagline: "Educação no Trânsito",
  role: "Instrutora Particular",
  city: "Bertioga",
  whatsappNumber: "5500000000000",
  phoneDisplay: "(00) 00000-0000",
  instagram: "@instrutora_exemplo",
  instagramUrl: "https://www.instagram.com/",
  facebook: "Página demonstrativa",
  facebookUrl: "https://www.facebook.com/",
  address: "Atendimento em Bertioga/SP — consulte a região atendida",
  hours: "Seg. a Sáb. · 07h às 18h",
  defaultWhatsappMessage: "Olá, Leila! Vi seu site e gostaria de informações sobre as aulas de direção em Bertioga.",
  shareTitle: "Leila Fraleoni — Instrutora Particular | Bertioga",
  shareDescription: "Aprenda a dirigir com confiança em Bertioga.",
};

export function whatsappLink(message = SITE.defaultWhatsappMessage) {
  const text = encodeURIComponent(message);
  return `https://wa.me/${SITE.whatsappNumber}?text=${text}`;
}