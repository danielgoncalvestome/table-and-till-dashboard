import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, LogOut, Maximize2, Minimize2, Moon, PanelBottom, PanelLeftOpen, Sun } from "lucide-react";
import { usePanelTheme } from "@/lib/panel-theme";
import { Button } from "@/components/ui/button";
import { useNotificationCopy } from "@/lib/i18n";
import { useNotifications } from "./NotificationProvider";

type FsElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
type FsDocument = Document & { webkitExitFullscreen?: () => Promise<void> | void; webkitFullscreenElement?: Element | null };

/** Ecrã inteiro do dispositivo, com queda para a API webkit (Safari) e sem falhas quando não é suportado. */
function useFullscreen() {
  const [state, setState] = useState({ full: false, supported: false });
  useEffect(() => {
    const el = document.documentElement as FsElement;
    const doc = document as FsDocument;
    const supported = typeof el.requestFullscreen === "function" || typeof el.webkitRequestFullscreen === "function";
    const read = () => !!(document.fullscreenElement || doc.webkitFullscreenElement);
    setState({ full: read(), supported });
    const onChange = () => setState((s) => ({ ...s, full: read() }));
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
    };
  }, []);
  const toggle = () => {
    const el = document.documentElement as FsElement;
    const doc = document as FsDocument;
    const done = (p: Promise<void> | void) => { if (p && typeof p.catch === "function") p.catch(() => {}); };
    try {
      if (document.fullscreenElement || doc.webkitFullscreenElement) {
        done(doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen?.());
      } else {
        done(el.requestFullscreen ? el.requestFullscreen({ navigationUI: "hide" }) : el.webkitRequestFullscreen?.());
      }
    } catch {
      /* alguns navegadores recusam o pedido fora de um gesto válido */
    }
  };
  return { ...state, toggle };
}

function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const i = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(i); }, []);
  return now ? now.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Lisbon" }) : "--:--";
}

/** Theme, notifications, clock, sign-out and sidebar/dock switch, as a list (sidebar) or mini bar (dock). */
export function SystemControls({ variant, onSignOut, onCollapse, dockActive }: { variant: "list" | "mini" | "bar"; onSignOut: () => void; onCollapse?: () => void; dockActive?: boolean }) {
  const { dark, toggle } = usePanelTheme();
  const time = useClock();
  const { full, supported, toggle: toggleFull } = useFullscreen();
  const c = useNotificationCopy();
  const { centerOpen, setCenterOpen, items } = useNotifications();
  const bell = (size: string) => <span className="relative grid place-items-center"><Bell className={size} />{items.length > 0 && <span data-testid="notification-dot" className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-destructive" aria-hidden />}</span>;
  const toggleCenter = () => setCenterOpen((open) => !open);
  const ThemeIcon = dark ? Sun : Moon;
  if (variant === "bar") {
    const b = "grid h-6 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.08] hover:text-foreground";
    return (
      <>
        {supported && (
          <button type="button" onClick={toggleFull} className={b} title={full ? "Sair do ecrã inteiro" : "Ecrã inteiro"} aria-label={full ? "Sair do ecrã inteiro" : "Ecrã inteiro"} aria-pressed={full}>
            {full ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        )}
        <button type="button" onClick={toggle} className={b} title={dark ? "Modo claro" : "Modo escuro"} aria-label={dark ? "Modo claro" : "Modo escuro"}><ThemeIcon className="h-3.5 w-3.5" /></button>
        <Button type="button" variant="ghost" size="icon" onClick={toggleCenter} aria-expanded={centerOpen} className={b} title={c.title} aria-label={c.title}>{bell("h-3.5 w-3.5")}</Button>
        <span className="px-1 text-[11px] font-medium tabular-nums text-muted-foreground">{time}</span>
      </>
    );
  }
  if (variant === "mini") {
    const b = "grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.08] hover:text-foreground";
    return (
      <>
        <button type="button" onClick={toggle} className={b} title={dark ? "Modo claro" : "Modo escuro"} aria-label={dark ? "Modo claro" : "Modo escuro"}><ThemeIcon className="h-3.5 w-3.5" /></button>
        <button type="button" onClick={onSignOut} className={b} title="Sair" aria-label="Sair"><LogOut className="h-3.5 w-3.5" /></button>
        <Button type="button" variant="ghost" size="icon" onClick={toggleCenter} aria-expanded={centerOpen} className={b} title={c.title} aria-label={c.title}>{bell("h-3.5 w-3.5")}</Button>
        <span className="px-1.5 text-[11px] font-medium tabular-nums text-muted-foreground">{time}</span>
        {onCollapse && <button type="button" onClick={onCollapse} className={b} title="Menu lateral" aria-label="Voltar ao menu lateral"><PanelLeftOpen className="h-3.5 w-3.5" /></button>}
      </>
    );
  }
  const r = "flex h-auto min-w-0 flex-1 flex-col items-center gap-1 rounded-md px-0.5 py-1.5 text-[10px] leading-none text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground";
  const themeLabel = dark ? "Modo claro" : "Modo escuro";
  const switchLabel = dockActive ? "Mudar para menu lateral" : "Mudar para Dock";
  const cap = (text: string) => <span className="max-w-full truncate">{text}</span>;
  return (
    <>
      <button type="button" onClick={toggle} className={r} title={themeLabel} aria-label={themeLabel}><ThemeIcon className="h-4 w-4" />{cap(dark ? "Claro" : "Escuro")}</button>
      <Button type="button" variant="ghost" onClick={toggleCenter} aria-expanded={centerOpen} className={r} title={c.title} aria-label={c.title}>{bell("h-4 w-4")}{cap("Avisos")}</Button>
      {onCollapse && <button type="button" onClick={onCollapse} className={r} title={switchLabel} aria-label={switchLabel}>{dockActive ? <PanelLeftOpen className="h-4 w-4" /> : <PanelBottom className="h-4 w-4" />}{cap(dockActive ? "Menu" : "Dock")}</button>}
      <button type="button" onClick={onSignOut} className={r} title="Sair" aria-label="Sair"><LogOut className="h-4 w-4" />{cap("Sair")}</button>
      <span className="flex min-w-0 flex-1 flex-col items-center gap-1 px-0.5 py-1.5 text-[10px] leading-none text-muted-foreground"><span className="grid h-4 place-items-center text-[11px] font-medium tabular-nums">{time}</span>{cap("Hora")}</span>
    </>
  );
}
