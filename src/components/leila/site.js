// Informações padrão do site (fallback).
// Podem ser editadas pelo painel Atlas (Configurações) e persistidas na
// entidade SiteConfig — o site público lê esses valores em tempo real.
export const SITE = {
  name: "Leila",
  fullName: "Leila Fraleoni",
  tagline: "Educação no Trânsito",
  role: "Instrutora Particular",
  city: "Bertioga",
  whatsappNumber: "5513991598450",
  phoneDisplay: "(13) 99159-8450",
  instagram: "@leila_fraleoni",
  instagramUrl: "https://www.instagram.com/leila_fraleoni",
  facebook: "Leila Fraleoni",
  facebookUrl: "https://web.facebook.com/leila.fraleoni?locale=pt_BR",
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