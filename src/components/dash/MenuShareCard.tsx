import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { Link2, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SITE_URL } from "@/lib/customer-email-view";
import { useI18n } from "@/lib/i18n";

const COPY = {
  pt: { title: "Menu público", copyLink: "Copiar link", copyQr: "Copiar QR", linkCopied: "Link copiado", qrCopied: "Código QR copiado", qrSaved: "Código QR descarregado", alt: "Código QR do menu público" },
  en: { title: "Public menu", copyLink: "Copy link", copyQr: "Copy QR", linkCopied: "Link copied", qrCopied: "QR code copied", qrSaved: "QR code downloaded", alt: "Public menu QR code" },
} as const;

/** Small card beside the daily specials: QR code and link of the venue's main public menu. */
export function MenuShareCard({ slug }: { slug: string }) {
  const { lang, t } = useI18n();
  const c = COPY[lang];
  const url = `${SITE_URL}/r/${slug}`;
  const [png, setPng] = useState("");
  useEffect(() => { void QRCode.toDataURL(`${url}?src=qr`, { margin: 2, width: 768, color: { dark: "#000000", light: "#FFFFFF" }, errorCorrectionLevel: "M" }).then(setPng); }, [url]);
  const copyLink = async () => { try { await navigator.clipboard.writeText(url); toast.success(c.linkCopied); } catch { toast.error(t("common.error")); } };
  const copyQr = async () => {
    if (!png) return;
    try {
      const blob = await (await fetch(png)).blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast.success(c.qrCopied);
    } catch {
      // Browsers that cannot put images on the clipboard get the file instead.
      const a = document.createElement("a"); a.href = png; a.download = `${slug}-qr.png`; a.click();
      toast.success(c.qrSaved);
    }
  };
  return <section className="menu-share" aria-label={c.title}>
    <div className="min-w-0 text-center"><h2 className="text-sm font-semibold">{c.title}</h2><a href={url} target="_blank" rel="noreferrer" className="block truncate text-xs text-muted-foreground hover:underline">{url.replace(/^https?:\/\//, "")}</a></div>
    <div className="menu-share-qr">{png && <img src={png} alt={c.alt} width={112} height={112} />}</div>
    <div className="menu-share-actions">
      <Button variant="ghost" size="sm" onClick={() => void copyLink()}><Link2 />{c.copyLink}</Button>
      <Button variant="ghost" size="sm" disabled={!png} onClick={() => void copyQr()}><QrCode />{c.copyQr}</Button>
    </div>
  </section>;
}
