import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, BellPlus, Clock, LogOut, Maximize2, Minimize2, Moon, PanelBottom, PanelLeftOpen, Sun } from "lucide-react";
import { usePanelTheme } from "@/lib/panel-theme";
import { Button } from "@/components/ui/button";
import { useNotificationCopy } from "@/lib/i18n";
import { useNotifications } from "./NotificationProvider";
import { VenueAlertDialog } from "./VenueAlerts";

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
  const { canCreate, centerOpen, setCenterOpen, items } = useNotifications();
  const bell = (size: string) => <span className="relative grid place-items-center"><Bell className={size} />{items.length > 0 && <span data-testid="notification-dot" className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-destructive" aria-hidden />}</span>;
  const toggleCenter = () => setCenterOpen((open) => !open);
  const [createOpen, setCreateOpen] = useState(false);
  const dialogs = <VenueAlertDialog open={createOpen} onOpenChange={setCreateOpen} />;
  const ThemeIcon = dark ? Sun : Moon;
  if (variant === "bar") {
    const b = "grid h-6 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.08] hover:text-foreground";
    return (
      <>
        {dialogs}
        <Button type="button" variant="ghost" size="icon" onClick={() => setCreateOpen(true)} disabled={!canCreate} className={b} title={canCreate ? c.create : c.permission} aria-label={c.create}><BellPlus className="h-3.5 w-3.5" /></Button>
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
        {dialogs}
        <Button type="button" variant="ghost" size="icon" onClick={() => setCreateOpen(true)} disabled={!canCreate} className={b} title={c.create} aria-label={c.create}><BellPlus className="h-3.5 w-3.5" /></Button>
        <button type="button" onClick={toggle} className={b} title={dark ? "Modo claro" : "Modo escuro"} aria-label={dark ? "Modo claro" : "Modo escuro"}><ThemeIcon className="h-3.5 w-3.5" /></button>
        <button type="button" onClick={onSignOut} className={b} title="Sair" aria-label="Sair"><LogOut className="h-3.5 w-3.5" /></button>
        <Button type="button" variant="ghost" size="icon" onClick={toggleCenter} aria-expanded={centerOpen} className={b} title={c.title} aria-label={c.title}>{bell("h-3.5 w-3.5")}</Button>
        <span className="px-1.5 text-[11px] font-medium tabular-nums text-muted-foreground">{time}</span>
        {onCollapse && <button type="button" onClick={onCollapse} className={b} title="Menu lateral" aria-label="Voltar ao menu lateral"><PanelLeftOpen className="h-3.5 w-3.5" /></button>}
      </>
    );
  }
  const r = "flex w-full items-center gap-2.5 rounded-md px-2.5 py-[5px] text-left text-[13px] text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground";
  return (
    <>
      {dialogs}
      <Button type="button" variant="ghost" onClick={() => setCreateOpen(true)} disabled={!canCreate} className={r}><BellPlus className="h-4 w-4" />{c.create}</Button>
      <button type="button" onClick={toggle} className={r}><ThemeIcon className="h-4 w-4" />{dark ? "Modo claro" : "Modo escuro"}</button>
      <Button type="button" variant="ghost" onClick={toggleCenter} aria-expanded={centerOpen} className={r}>{bell("h-4 w-4")}{c.title}</Button>
      <div className={`${r} pointer-events-none`}><Clock className="h-4 w-4" /><span className="tabular-nums">{time}</span></div>
      <button type="button" onClick={onSignOut} className={r}><LogOut className="h-4 w-4" />Sair</button>
      {onCollapse && (dockActive ? (
        <button type="button" onClick={onCollapse} className={r}><PanelLeftOpen className="h-4 w-4" />Mudar para menu lateral</button>
      ) : (
        <button type="button" onClick={onCollapse} className={r}><PanelBottom className="h-4 w-4" />Mudar para Dock</button>
      ))}
    </>
  );
}
