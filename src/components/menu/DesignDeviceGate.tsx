import { useEffect, useState, type ReactNode } from "react";
import { Monitor, Tablet } from "lucide-react";

/** Match the panel's phone breakpoint, without mounting editors on phones. */
export function DesignDeviceGate({ children, lang }: { children: ReactNode; lang: "pt" | "en" }) {
  const [phone, setPhone] = useState<boolean | null>(null);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setPhone(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  if (phone === false) return children;
  return <section className="relative isolate flex min-h-[65dvh] items-center justify-center overflow-hidden rounded-2xl bg-muted/40 p-6" aria-busy={phone === null}>
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none overflow-hidden p-5 blur-md">
      <div className="mb-6 h-9 rounded-xl bg-muted" />
      <div className="mx-auto max-w-[280px] rounded-3xl border border-border bg-background p-4">
        <div className="mb-5 h-32 rounded-2xl bg-muted" />
        <div className="mb-6 h-5 w-2/3 rounded bg-muted" />
        <div className="grid grid-cols-2 gap-3">{[0, 1, 2, 3].map((item) => <div key={item} className="h-32 rounded-xl bg-muted" />)}</div>
      </div>
    </div>
    {phone === true && <div role="status" className="relative max-w-sm rounded-3xl border border-border/60 bg-background/85 p-7 text-center shadow-lg backdrop-blur-xl">
      <div className="mb-5 flex justify-center gap-3 text-muted-foreground" aria-hidden="true"><Monitor className="size-7" /><Tablet className="size-7" /></div>
      <h1 className="text-lg font-semibold tracking-tight">{lang === "pt" ? "Design no computador ou tablet" : "Design on desktop or tablet"}</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{lang === "pt" ? "Para a melhor experiência, a edição de Design está disponível apenas em computador ou tablet. Abra esta página num desses dispositivos para personalizar o seu espaço." : "For the best experience, Design editing is available only on desktop or tablet. Open this page on one of these devices to personalise your venue."}</p>
    </div>}
  </section>;
}