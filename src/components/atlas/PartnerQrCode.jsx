import { Download, X, ExternalLink } from "lucide-react";
import { Button } from "@/components/ds/index";

export default function PartnerQrCode({ partner, onClose }) {
  const refUrl = `${window.location.origin}/?ref=${partner.refCode}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&margin=12&color=0B464F&bgcolor=FFFFFF&data=${encodeURIComponent(refUrl)}`;

  const handleDownload = async () => {
    try {
      const res = await fetch(qrUrl);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `qrcode-${partner.refCode}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      window.open(qrUrl, "_blank");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-petrol-950/40 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-soft"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-h5 font-semibold text-petrol-700">QR Code</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface focus-ring"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="text-center">
          <p className="mb-1 font-heading text-body font-semibold text-petrol-700">{partner.name}</p>
          <p className="mb-4 text-caption text-muted-foreground">
            Código: <span className="font-mono font-medium text-foreground">{partner.refCode}</span>
          </p>

          <div className="mx-auto mb-4 overflow-hidden rounded-xl border border-border bg-card p-3">
            <img
              src={qrUrl}
              alt={`QR Code ${partner.name}`}
              width={280}
              height={280}
              className="mx-auto h-auto w-full max-w-[260px]"
            />
          </div>

          <p className="mb-4 break-all rounded-lg bg-surface px-3 py-2 text-caption text-muted-foreground">
            {refUrl}
          </p>

          <div className="flex flex-col gap-2">
            <Button size="sm" onClick={handleDownload}>
              <Download className="h-4 w-4" /> Baixar QR Code
            </Button>
            <Button size="sm" variant="ghost" onClick={() => window.open(refUrl, "_blank")}>
              <ExternalLink className="h-4 w-4" /> Abrir link
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}