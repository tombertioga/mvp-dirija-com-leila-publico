/**
 * BrandLoader — tela de abertura do site.
 * Sem spinner. Apenas a marca, com calma.
 */
const LOGO_WEBP = (w) =>
  `https://media.base44.com/images/public/6a760a88f1640a4816a1521f/13c494ceb_ChatGPTImage8deagode202608_23_18.png/v1/fit/w_${w},h_${w},q_90,usm_0.66_1.00_0.01,enc_webp,quality_auto/13c494ceb_ChatGPTImage8deagode202608_23_18.webp`;

export default function BrandLoader() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background px-6 text-center text-foreground">
      <img
        src={LOGO_WEBP(680)}
        srcSet={`${LOGO_WEBP(340)} 1x, ${LOGO_WEBP(680)} 2x, ${LOGO_WEBP(1020)} 3x`}
        alt="Leila Fraleoni — Instrutora Particular de Direção"
        width={1024}
        height={683}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="max-h-[280px] w-auto animate-[fadeIn_0.6s_ease-out] sm:max-h-[340px]"
      />
    </div>
  );
}