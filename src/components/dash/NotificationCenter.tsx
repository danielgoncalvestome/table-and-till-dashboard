import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal, flushSync } from "react-dom";
import { useNavigate } from "@tanstack/react-router";
import { Bell, BellOff, BellPlus, ChevronUp, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useNotificationMute } from "@/lib/notification-preferences";
import { MUTE_COPY, muteDeadline, type MuteDuration } from "@/lib/notification-mute";
import { VenueAlertDialog } from "./VenueAlerts";
import { useI18n, useNotificationCopy } from "@/lib/i18n";
import { groupNotifications, notificationSwipe } from "@/lib/notification-rules";
import { useNotifications, type HistoryEntry } from "./NotificationProvider";

type Bar = { left: number; bottom: number };

/** Slide a closed notification away and fold its space, then run the removal. */
function leave(element: Element | null, done: () => void) {
  if (!(element instanceof HTMLElement) || typeof element.animate !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { done(); return; }
  const style = getComputedStyle(element);
  const options = { fill: "forwards" as const, easing: "cubic-bezier(.4,0,.2,1)" };
  const slide = element.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(36px) scale(.96)" }], { ...options, duration: 170 });
  slide.onfinish = () => {
    element.style.overflow = "hidden";
    const fold = element.animate(
      [
        { height: `${element.offsetHeight}px`, paddingTop: style.paddingTop, paddingBottom: style.paddingBottom, marginBottom: "0px" },
        { height: "0px", paddingTop: "0px", paddingBottom: "0px", marginBottom: `-${parseFloat(element.parentElement ? getComputedStyle(element.parentElement).rowGap : "0") || 0}px` },
      ],
      { ...options, duration: 190 },
    );
    // Remove it from the page before letting go of the animation, so it never flashes back.
    fold.onfinish = () => { flushSync(done); slide.cancel(); fold.cancel(); element.style.overflow = ""; };
  };
}

/** Tuck an open group back behind its first notification, then run the collapse. */
function tuck(group: Element | null, done: () => void) {
  const cards = group instanceof HTMLElement ? [...group.querySelectorAll<HTMLElement>(":scope > .notification-card")] : [];
  const head = group?.querySelector<HTMLElement>(":scope > .notification-group-head");
  const first = cards[0];
  if (!(group instanceof HTMLElement) || !first || !head || typeof group.animate !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { done(); return; }
  const options = { fill: "forwards" as const, easing: "cubic-bezier(.4,0,.2,1)", duration: 300 };
  const gap = parseFloat(getComputedStyle(group).rowGap) || 0;
  const target = first.offsetHeight + 35;
  const running = [
    group.animate([{ height: `${group.offsetHeight}px` }, { height: `${target}px` }], options),
    head.animate([{ opacity: 1, marginTop: "0px" }, { opacity: 0, marginTop: `-${head.offsetHeight + gap}px` }], options),
    ...cards.slice(1).map((card) => card.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateY(-${card.offsetTop - first.offsetTop}px) scale(.94)` }], options)),
  ];
  const main = running[0];
  if (!main) { done(); return; }
  main.onfinish = () => {
    // Swap to the closed stack before letting go of the animation, so the hidden cards never flash back.
    flushSync(done);
    for (const animation of running) animation.cancel();
    const settled = group.offsetHeight;
    if (Math.abs(settled - target) > 1) group.animate([{ height: `${target}px` }, { height: `${settled}px` }], { duration: 120, easing: "ease-out" });
  };
}

function Card({ item, extra, reveal, onOpen, onClose, closeLabel, onSwipe }: { onSwipe?: (() => void) | undefined; item: HistoryEntry; extra?: string; reveal?: number; onOpen: () => void; onClose: (button: HTMLElement) => void; closeLabel: string }) {
  const Icon = item.icon ?? Bell;
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const horizontal = useRef(false);
  const suppressClick = useRef(false);
  const [dx, setDx] = useState(0);
  const reset = () => { start.current = null; horizontal.current = false; setDx(0); };

  return (
    // Panel buttons are always unfilled, so the glass sits on this wrapper and the buttons inside only take the clicks.
    <div className={`notification-card${reveal ? " notification-card-reveal" : ""}`}
      style={{ ...(reveal ? { "--i": reveal } : {}), ...(dx ? { transform: `translateX(${dx}px)`, opacity: Math.max(.25, 1 - Math.abs(dx) / 350), transition: "none" } : {}), touchAction: "pan-y" } as CSSProperties}
      onClickCapture={event => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); suppressClick.current = false; } }}
      onPointerDown={event => {
        if (event.pointerType !== "touch" || !onSwipe || !window.matchMedia("(max-width: 767px)").matches) return;
        suppressClick.current = false;
        start.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
      }}
      onPointerMove={event => {
        const first = start.current;
        if (!first || first.id !== event.pointerId) return;
        const x = event.clientX - first.x, y = event.clientY - first.y;
        if (!horizontal.current) {
          if (Math.abs(y) > 12 && Math.abs(y) >= Math.abs(x)) { reset(); return; }
          if (Math.abs(x) <= 12 || Math.abs(x) <= Math.abs(y) * 1.5) return;
          horizontal.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        suppressClick.current = true;
        setDx(x);
      }}
      onPointerUp={event => {
        const first = start.current;
        const swiped = first && horizontal.current && notificationSwipe(event.clientX - first.x, event.clientY - first.y, event.currentTarget.clientWidth);
        reset();
        if (swiped) leave(event.currentTarget, () => onSwipe?.());
      }}
      onPointerCancel={reset}>
      <button type="button" className="notification-card-open" onClick={onOpen}>
        <span className="notification-card-icon"><Icon className="h-4 w-4" /></span>
        <span className="block min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span className="notification-card-title min-w-0 flex-1 break-words">{item.title}</span>
            <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">{new Date(item.at).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}</span>
          </span>
          {item.detail && <span className="notification-card-detail block break-words">{item.detail}</span>}
          {extra && <span className="mt-1 block text-[11px] font-medium text-muted-foreground">{extra}</span>}
        </span>
      </button>
      <button type="button" className="notification-card-close" title={closeLabel} aria-label={closeLabel} onClick={(event) => onClose(event.currentTarget)}><X className="h-3 w-3" /></button>
    </div>
  );
}

/** Notification screen: recent notifications stacked by subject under the top bar, over a blurred page. */
export function NotificationCenter() {
  const { items, log, clearHistory, remove, dismiss, centerOpen, setCenterOpen, canCreate, overview: { r } } = useNotifications();
  const c = useNotificationCopy();
  const { lang } = useI18n();
  const m = MUTE_COPY[lang];
  const mute = useNotificationMute(r.id);
  const [createOpen, setCreateOpen] = useState(false);
  const [muteOpen, setMuteOpen] = useState(false);
  const [muteError, setMuteError] = useState(false);
  const changeMute = async (duration: MuteDuration | null) => {
    setMuteError(false);
    try {
      await mute.save.mutateAsync(duration ? muteDeadline(duration, r.timezone) : null);
      setMuteOpen(false);
    } catch { setMuteError(true); }
  };
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState<string[]>([]);
  const [bar, setBar] = useState<Bar>({ left: 0, bottom: 0 });

  const [shown, setShown] = useState(false);
  const [closing, setClosing] = useState(false);

  // Stay on screen while the closing animation plays.
  useEffect(() => {
    if (centerOpen) { setShown(true); setClosing(false); return; }
    if (!shown) return;
    setClosing(true);
    const timer = setTimeout(() => { setShown(false); setClosing(false); setExpanded([]); }, 260);
    return () => clearTimeout(timer);
  }, [centerOpen, shown]);

  useEffect(() => {
    if (!centerOpen) return;
    const measure = () => {
      const rect = document.querySelector(".dashboard-menubar")?.getBoundingClientRect();
      setBar(rect && rect.height ? { left: Math.max(0, rect.left), bottom: Math.max(0, rect.bottom) } : { left: 0, bottom: 0 });
    };
    measure();
    const onKey = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape" && !document.querySelector("[role=dialog]")) setCenterOpen(false); };
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure, true); window.removeEventListener("keydown", onKey); };
  }, [centerOpen, setCenterOpen]);

  if (!shown || typeof document === "undefined") return null;
  const close = () => setCenterOpen(false);
  const labels: Record<string, string> = { "/dashboard/orders": c.groupOrders, "/dashboard/reservations": c.groupReservations, "/dashboard/menus": c.groupMenus, "/dashboard/intelligence": "Menu Intelligence", "/dashboard/analytics": c.statsTitle, team: c.team, contacts: c.contacts, system: c.title };
  // Opening a notification leads to its subject and takes it off this screen; it stays in the history.
  const open = (item: HistoryEntry) => { if (!item.to) return; close(); void navigate({ to: item.to }); setTimeout(() => dismiss([item.id]), 300); };
  const groups = groupNotifications(items);

  return createPortal(
    <div className={`notification-center${closing ? " is-closing" : ""}`} role="region" aria-label={c.title}>
      {bar.left > 0 && bar.bottom > 0 && <div className="notification-center-blur" style={{ top: 0, left: 0, width: bar.left, height: bar.bottom }} onClick={close} />}
      <div className="notification-center-blur notification-center-scroll" style={{ top: bar.bottom, left: 0, right: 0, bottom: 0 }} onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
        <div className="notification-center-list" onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
          {groups.length === 0 && <p className="notification-center-empty">{c.noNotifications}</p>}
          {groups.map(({ group, items: list }) => {
            const first = list[0];
            if (!first) return null;
            const label = labels[group] ?? c.title;
            const all = list.map((item) => item.id);
            const closeBlock = (button: HTMLElement) => leave(button.closest("[data-notification-block]"), () => dismiss(all));
            if (list.length === 1) return <div key={group} data-notification-block><Card item={first} closeLabel={c.close} onSwipe={log.find(x => x.id === first.id)?.pinned ? undefined : () => remove(first.id)} onOpen={() => open(first)} onClose={closeBlock} /></div>;
            if (!expanded.includes(group)) return (
              <div key={group} data-notification-block className="notification-stack">
                <Card item={first} extra={`+${list.length - 1} ${c.more} · ${label}`} closeLabel={c.closeAll} onSwipe={log.find(x => x.id === first.id)?.pinned ? undefined : () => remove(first.id)} onOpen={() => setExpanded((old) => [...old, group])} onClose={closeBlock} />
                <span className="notification-stack-layer" aria-hidden />
                {list.length > 2 && <span className="notification-stack-layer notification-stack-layer-2" aria-hidden />}
              </div>
            );
            return (
              <div key={group} data-notification-block className="notification-group">
                <div className="notification-group-head">
                  <span className="min-w-0 flex-1 truncate">{label}</span>
                  <button type="button" className="notification-group-action" onClick={(event) => tuck(event.currentTarget.closest(".notification-group"), () => setExpanded((old) => old.filter((g) => g !== group)))}><ChevronUp className="h-3 w-3" />{c.showLess}</button>
                  <button type="button" className="notification-group-action" title={c.closeAll} aria-label={c.closeAll} onClick={(event) => closeBlock(event.currentTarget)}><X className="h-3 w-3" /></button>
                </div>
                {list.map((item, index) => <Card key={item.id} item={item} reveal={index} closeLabel={c.close} onSwipe={log.find(x => x.id === item.id)?.pinned ? undefined : () => remove(item.id)} onOpen={() => open(item)} onClose={(button) => leave(button.closest(".notification-card"), () => dismiss([item.id]))} />)}
              </div>
            );
          })}
          <div className="notification-center-actions" data-testid="notification-center-actions">
            {mute.muted && <p role="status" className="mb-2 text-center text-xs text-muted-foreground">{m.active}{mute.until && mute.until !== "forever" ? ` · ${m.until} ${new Date(mute.until).toLocaleString(lang === "pt" ? "pt-PT" : "en-GB", { timeZone: r.timezone, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : ""}</p>}
            <div className="flex flex-wrap items-center justify-center gap-1">
              <Button type="button" variant="ghost" size="sm" disabled={!log.some(item => !item.pinned)} onClick={clearHistory}><Trash2 className="h-4 w-4" />{lang === "pt" ? "Limpar todas" : "Clear all"}</Button>
              <Button type="button" variant="ghost" size="sm" disabled={!canCreate} title={canCreate ? c.create : c.permission} onClick={() => setCreateOpen(true)}><BellPlus className="h-4 w-4" />{c.create}</Button>
              <Button type="button" variant="ghost" size="sm" disabled={!canCreate || !mute.ready} title={!canCreate ? c.permission : undefined} onClick={() => { setMuteError(false); setMuteOpen(true); }}>{mute.muted ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}{mute.muted ? m.resume : m.title}</Button>
            </div>
          </div>
        </div>
      </div>
      <VenueAlertDialog open={createOpen} onOpenChange={setCreateOpen} />
      <Dialog open={muteOpen} onOpenChange={setMuteOpen}>
        <DialogContent className="max-w-sm">
          <DialogTitle className="flex items-center gap-2 pr-6"><BellOff className="h-5 w-5" />{m.title}</DialogTitle>
          <DialogDescription>{m.description}</DialogDescription>
          <div className="grid gap-1">
            {(Object.keys(m.duration) as MuteDuration[]).map((duration) => <Button key={duration} type="button" variant="ghost" className="justify-start" disabled={mute.save.isPending} onClick={() => void changeMute(duration)}>{m.duration[duration]}</Button>)}
            {mute.muted && <Button type="button" variant="ghost" className="justify-start" disabled={mute.save.isPending} onClick={() => void changeMute(null)}><Bell className="h-4 w-4" />{m.resume}</Button>}
          </div>
          {muteError && <p role="alert" className="text-sm text-destructive">{m.failed}</p>}
        </DialogContent>
      </Dialog>
    </div>,
    document.body,
  );
}
