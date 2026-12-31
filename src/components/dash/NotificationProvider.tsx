import { planFeature } from "@/lib/billing-rules";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { BarChart3, Bell, Brain, CalendarDays, ChefHat } from "lucide-react";
import { toast, useSonner } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useOverviewData } from "./OverviewWidgets";
import { useNotificationCopy } from "@/lib/i18n";
import { useIsAdmin } from "@/lib/restaurant";
import { useAdminAlerts } from "@/hooks/use-admin-alerts";
import { canAccess } from "@/lib/team-rules";
import { hhmm } from "@/lib/reservations";
import { formatPrice } from "@/lib/menu";
import { ORDER_STATUS_LABEL } from "@/lib/orders";
import { insightAllowed, notificationGroup, persistentNotification, retainedHistory, removeNotification, retiredNotification, sortPinned } from "@/lib/notification-rules";
import { notificationMuteUntil, notificationsMuted } from "@/lib/notification-mute";
import { useNotificationMute, useVenueNotificationPreferences } from "@/lib/notification-preferences";
import { eventOption, feedbackOption, notificationEnabled, optionEnabled, type NotificationOption } from "@/lib/notification-options";
export { useVenueNotificationPreferences } from "@/lib/notification-preferences";

type Destination = "/dashboard/orders" | "/dashboard/reservations" | "/dashboard/menus" | "/dashboard/intelligence" | "/dashboard/analytics";
type Entry = { id: string; title: string; detail: string; icon?: typeof Bell; to?: Destination; claim?: () => Promise<boolean>; enabled?: () => boolean; option?: NotificationOption };
export type NotificationDestination = Destination;
type StoredEntry = { id: string | number; title: string; detail: string; at: number; group: string; to?: Destination };
const groupIcon = (group: string) => (group === "/dashboard/orders" ? ChefHat : group === "/dashboard/reservations" ? CalendarDays : group === "/dashboard/intelligence" ? Brain : group === "/dashboard/analytics" ? BarChart3 : Bell);
export type HistoryEntry = { id: string | number; title: ReactNode; detail: ReactNode; at: number; group: string; icon?: typeof Bell; to?: Destination };

function useVenueAlerts(restaurantId: string) {
  return useQuery({
    queryKey: ["venue-alerts", restaurantId],
    refetchInterval: 30000,
    queryFn: async () => {
      const { data, error } = await supabase.from("venue_alerts").select("*,venue_alert_reads(alert_id)").eq("restaurant_id", restaurantId).eq("cancelled", false).order("scheduled_at").limit(1000);
      if (error) throw error;
      return data ?? [];
    },
  });
}

type Context = { overview: ReturnType<typeof useOverviewData>; alerts: ReturnType<typeof useVenueAlerts>; history: HistoryEntry[]; items: HistoryEntry[]; log: (HistoryEntry & { pinned: boolean })[]; togglePin: (id: string | number) => void; clearHistory: () => void; remove: (id: string | number) => void; dismiss: (ids: (string | number)[]) => void; centerOpen: boolean; setCenterOpen: (open: boolean | ((open: boolean) => boolean)) => void; canCreate: boolean; muted: boolean };
const NotificationContext = createContext<Context | null>(null);
export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error("Notifications outside dashboard provider");
  return context;
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const overview = useOverviewData();
  const { r, c, now } = overview;
  const copy = useNotificationCopy();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const alerts = useVenueAlerts(r.id);
  const preferences = useVenueNotificationPreferences(r.id);
  const { muted } = useNotificationMute(r.id);
  const prefs = useRef(preferences.data);
  prefs.current = preferences.data;
  const { data: admin } = useIsAdmin();
  const { data: adminAlerts } = useAdminAlerts(!!admin);
  const { data: userId } = useQuery({ queryKey: ["notification-user"], queryFn: async () => (await supabase.auth.getUser()).data.user?.id ?? null, staleTime: Infinity });
  const { toasts } = useSonner();
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyCleared, setHistoryCleared] = useState(false);
  const captured = useRef(new Set<string | number>());
  const meta = useRef(new Map<string | number, Pick<HistoryEntry, "group" | "icon" | "to">>());
  const [dismissed, setDismissed] = useState<Set<string | number>>(() => new Set());
  const [centerOpen, setCenterOpen] = useState(false);
  const [pinned, setPinned] = useState<(string | number)[]>([]);
  // Closing a notification only takes it off the notification screen: it stays in the history.
  const dismiss = useCallback((ids: (string | number)[]) => {
    setDismissed((old) => new Set([...old, ...ids]));
  }, []);
  const togglePin = useCallback((id: string | number) => {
    setPinned((old) => (old.includes(id) ? old.filter((x) => x !== id) : [id, ...old]));
  }, []);
  const links = useRef(new Map<string, { id: string; to: Destination }>());
  const queued = useRef(new Set<string>());
  const [queue, setQueue] = useState<Entry[]>([]);
  const entry = queue[0];
  const [tick, setTick] = useState(Date.now());
  const status = useRef(new Map<string, string>());
  const enqueue = useCallback((entry: Entry) => {
    if (queued.current.has(entry.id)) return;
    queued.current.add(entry.id);
    setQueue((items) => [...items, entry]);
  }, []);
  const storageKey = userId ? `crumb-notifications:${userId}:${r.id}` : null;
  const seen = useRef(new Set<string>());
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!storageKey) return;
    try { seen.current = new Set(JSON.parse(sessionStorage.getItem(storageKey) ?? "[]") as string[]); } catch { seen.current = new Set(); }
    // Restore this session's notifications, so a page refresh does not empty the list.
    try {
      const saved = (JSON.parse(localStorage.getItem(`${storageKey}:history`) ?? sessionStorage.getItem(`${storageKey}:history`) ?? "[]") as StoredEntry[]).filter((item) => persistentNotification(item.id) && !retiredNotification(item.id, item.title));
      setDismissed(new Set(JSON.parse(localStorage.getItem(`${storageKey}:closed`) ?? "[]") as (string | number)[]));
      const savedPins = JSON.parse(localStorage.getItem(`${storageKey}:pinned`) ?? "[]") as (string | number)[];
      setPinned(savedPins);
      setHistoryCleared(localStorage.getItem(`${storageKey}:cleared`) === "true");
      for (const item of saved) captured.current.add(item.id);
      setHistory((items) => retainedHistory([...items, ...saved.filter((item) => !items.some((old) => old.id === item.id)).map((item) => ({ ...item, icon: groupIcon(item.group) }))], savedPins, Date.now()));
    } catch { /* start with an empty list */ }
    setReady(true);
  }, [storageKey]);

  useEffect(() => {
    if (!ready || !storageKey) return;
    const stored: StoredEntry[] = [];
    for (const item of retainedHistory(history, pinned, now)) {
      if (!persistentNotification(item.id)) continue;
      if (typeof item.title !== "string" || (item.detail != null && typeof item.detail !== "string")) continue;
      stored.push({ id: item.id, title: item.title, detail: item.detail ?? "", at: item.at, group: item.group, ...(item.to ? { to: item.to } : {}) });
    }
    try {
      localStorage.setItem(`${storageKey}:history`, JSON.stringify(stored));
      localStorage.setItem(`${storageKey}:closed`, JSON.stringify([...dismissed].slice(-500)));
      localStorage.setItem(`${storageKey}:pinned`, JSON.stringify(pinned));
      localStorage.setItem(`${storageKey}:cleared`, String(historyCleared));
    } catch { /* memory fallback */ }
  }, [history, dismissed, pinned, now, historyCleared, ready, storageKey]);

  useEffect(() => {
    for (const item of toasts) {
      if (item.delete || item.type === "loading" || captured.current.has(item.id)) continue;
      if (retiredNotification(item.id, item.title, item.type)) { toast.dismiss(item.id); continue; }
      if (!persistentNotification(item.id)) continue;
      if (!meta.current.has(item.id) && !notificationEnabled(prefs.current, String(item.id).startsWith("announcement:") ? "announcements" : feedbackOption(item.type))) continue;
      captured.current.add(item.id);
      setHistory((items) => [{ id: item.id, title: typeof item.title === "function" ? item.title() : item.title, detail: typeof item.description === "function" ? item.description() : item.description, at: Date.now(), ...(meta.current.get(item.id) ?? { group: "system" }) }, ...items]);
    }
  }, [toasts]);

  useEffect(() => {
    if (!entry || !ready || !storageKey || !preferences.data) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const advance = () => { if (alive) setQueue((items) => items.slice(1)); };
    void (async () => {
      if (seen.current.has(entry.id) || !notificationEnabled(prefs.current, entry.option ?? eventOption(entry.id)) || (entry.enabled && !entry.enabled())) { advance(); return; }
      try {
        if (entry.claim && !(await entry.claim())) { advance(); return; }
        if (!alive) return;
        seen.current.add(entry.id);
        try { sessionStorage.setItem(storageKey, JSON.stringify([...seen.current].slice(-1000))); } catch { /* memory fallback */ }
        const Icon = entry.icon ?? Bell;
        const destination = entry.to;
        meta.current.set(`${r.id}:${entry.id}`, { group: notificationGroup(entry.id, destination), icon: Icon, ...(destination ? { to: destination } : {}) });
        const toastId = `${r.id}:${entry.id}`;
        captured.current.add(toastId);
        setHistory((items) => [{ id: toastId, title: entry.title, detail: entry.detail, at: Date.now(), group: notificationGroup(entry.id, destination), icon: Icon, ...(destination ? { to: destination } : {}) }, ...items]);
        // The whole notification opens its subject: the click is matched through a marker class.
        const marker = destination ? `notification-link-${links.current.size}` : null;
        if (marker && destination) links.current.set(marker, { id: toastId, to: destination });
        if (optionEnabled(prefs.current, "popups") && !notificationsMuted(notificationMuteUntil(prefs.current?.options))) toast(entry.title, { id: toastId, description: entry.detail, icon: <Icon className="h-4 w-4" />, className: `notification-event${marker ? ` notification-link ${marker}` : ""}` });
        timer = setTimeout(advance, 4350);
      } catch { queued.current.delete(entry.id); advance(); }
    })();
    return () => { alive = false; if (timer) clearTimeout(timer); };
  }, [entry, ready, storageKey, r.id, preferences.data]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const element = target?.closest("[data-sonner-toast].notification-link");
      if (!element || target?.closest("button")) return;
      for (const name of element.classList) {
        const link = links.current.get(name);
        if (!link) continue;
        toast.dismiss(link.id);
        dismiss([link.id]);
        void navigate({ to: link.to });
        return;
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [navigate, dismiss]);

  useEffect(() => {
    if (!ready) return;
    const allowed = (to: Destination) => canAccess(r.role, r.permissions, to === "/dashboard/orders" ? "orders" : to === "/dashboard/reservations" ? "reservations" : "menus");
    for (const alert of overview.alerts) {
      if (allowed(alert.to)) enqueue({ id: alert.id, title: alert.title, detail: alert.detail, icon: alert.icon, to: alert.to });
    }
    if (canAccess(r.role, r.permissions, "orders") && planFeature(overview.venuePlan, "orders")) {
      for (const order of overview.allOrders) {
        const id = `order:${order.id}`;
        const previous = status.current.get(id);
        if ((previous && previous !== order.status) || (!previous && !["delivered", "cancelled"].includes(order.status))) {
          const labels = ORDER_STATUS_LABEL[overview.lang];
          const label = labels[order.status as keyof typeof labels] ?? order.status;
          enqueue({ id: `${id}:${order.status}`, option: previous ? eventOption(`${id}:${order.status}`) : order.order_type === "takeaway" ? "takeaway_orders" : "table_orders", title: previous ? copy.order : copy.newOrder, detail: `${order.order_type === "takeaway" ? `Take-away${order.customer_name ? ` · ${order.customer_name}` : ""}` : `${c.table} ${order.table_label}`} · ${label}`, icon: ChefHat, to: "/dashboard/orders" });
        }
        status.current.set(id, order.status);
      }
    }
    if (canAccess(r.role, r.permissions, "reservations") && planFeature(overview.venuePlan, "reservations")) {
      for (const reservation of overview.res) {
        const id = `reservation:${reservation.id}`;
        const previous = status.current.get(id);
        if ((previous && previous !== reservation.status) || (!previous && reservation.status === "pending")) {
          const label = reservation.status === "pending" ? copy.pendingStatus : copy[reservation.status as "confirmed" | "seated" | "completed" | "cancelled" | "no_show"] ?? reservation.status;
          enqueue({ id: `${id}:${reservation.status}`, title: reservation.status === "pending" ? copy.pending : copy.reservation, detail: `${reservation.name} · ${hhmm(reservation.starts_at)} · ${label}`, icon: CalendarDays, to: "/dashboard/reservations" });
        }
        status.current.set(id, reservation.status);
      }
    }
    if (adminAlerts?.messages) enqueue({ id: `contacts:${adminAlerts.messages}`, title: copy.contacts, detail: String(adminAlerts.messages) });
  }, [overview.alerts, overview.allOrders, overview.lang, overview.res, ready, enqueue, r, c, copy, adminAlerts]);

  useEffect(() => {
    const list = alerts.data;
    if (!list || !ready) return;
    const due = list.filter((a) => !a.venue_alert_reads.length && Date.parse(a.scheduled_at) <= tick);
    for (const alert of due) enqueue({ id: `scheduled:${alert.id}`, title: copy.team, detail: alert.message, claim: async () => {
      const { data, error } = await supabase.rpc("claim_venue_alert", { _alert_id: alert.id });
      if (error) throw error;
      void qc.invalidateQueries({ queryKey: ["venue-alerts", r.id] });
      return data;
    } });
    const next = list.find((a) => Date.parse(a.scheduled_at) > tick);
    const delay = next ? Math.max(100, Math.min(Date.parse(next.scheduled_at) - Date.now() + 150, 30000)) : 30000;
    const timer = setTimeout(() => setTick(Date.now()), delay);
    return () => clearTimeout(timer);
  }, [alerts.data, ready, tick, copy.team, enqueue, qc, r.id]);

  useEffect(() => {
    if (!ready || !storageKey || !preferences.data || !canAccess(r.role, r.permissions, "analytics")) return;
    const send = (kind: "intelligence" | "statistics", candidates: string[], enabled: boolean, title: string, icon: typeof Bell, to: Destination) => {
      if (!candidates.length) return;
      const key = `${storageKey}:${kind}`;
      let last: number | null = null;
      try { const saved = localStorage.getItem(key); last = saved ? Number(saved) : null; } catch { /* memory fallback */ }
      if (!insightAllowed(enabled, last, now)) return;
      const index = Math.floor(now / 1800000) % candidates.length;
      const detail = candidates[index];
      if (!detail) return;
      enqueue({ id: `${kind}:${Math.floor(now / 1800000)}`, title, detail, icon, to, enabled: () => !!prefs.current?.[kind === "intelligence" ? "intelligence_enabled" : "statistics_enabled"] });
      try { localStorage.setItem(key, String(now)); } catch { /* memory fallback */ }
    };
    send("intelligence", overview.intelligence, preferences.data.intelligence_enabled, "Menu Intelligence", Brain, "/dashboard/intelligence");
    const stats: string[] = [];
    if (overview.menuSummary?.views) stats.push(`${overview.menuSummary.views} ${copy.views} · ${overview.menuSummary.sessions} ${copy.sessions}`);
    if (overview.covers) stats.push(`${overview.covers} ${copy.covers}`);
    if (overview.ticket !== null) stats.push(`${copy.average}: ${formatPrice(overview.ticket)}`);
    send("statistics", stats, preferences.data.statistics_enabled, copy.statsTitle, BarChart3, "/dashboard/analytics");
  }, [ready, storageKey, now, preferences.data, overview.intelligence, overview.menuSummary, overview.covers, overview.ticket, r, enqueue, copy]);

  useEffect(() => {
    let debounce: ReturnType<typeof setTimeout>;
    const refresh = () => { clearTimeout(debounce); debounce = setTimeout(() => { void qc.invalidateQueries({ queryKey: ["venue-alerts", r.id] }); void qc.invalidateQueries({ queryKey: ["notification-preferences", r.id] }); setTick(Date.now()); }, 150); };
    const channel = supabase.channel(`venue-notifications-${r.id}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "venue_alerts", filter: `restaurant_id=eq.${r.id}` }, refresh)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "venue_alerts", filter: `restaurant_id=eq.${r.id}` }, refresh)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "venue_notification_preferences", filter: `restaurant_id=eq.${r.id}` }, refresh)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "venue_notification_preferences", filter: `restaurant_id=eq.${r.id}` }, refresh)
      .subscribe((state) => { if (state === "SUBSCRIBED") refresh(); });
    const onFocus = () => { setTick(Date.now()); refresh(); };
    window.addEventListener("focus", onFocus);
    return () => { clearTimeout(debounce); window.removeEventListener("focus", onFocus); void supabase.removeChannel(channel); };
  }, [r.id, qc]);

  const fallback = overview.alerts;
  const all = useMemo<HistoryEntry[]>(() => {
    if (history.length || historyCleared) return retainedHistory(history.filter((item) => persistentNotification(item.id)), pinned, now);
    const section = (to: Destination) => (to === "/dashboard/orders" ? "orders" : to === "/dashboard/reservations" ? "reservations" : "menus");
    return fallback
      .filter((a) => canAccess(r.role, r.permissions, section(a.to)) && notificationEnabled(preferences.data, eventOption(a.id)))
      .map((a) => ({ id: `${r.id}:${a.id}`, title: a.title, detail: a.detail, at: now, group: notificationGroup(a.id, a.to), icon: a.icon, to: a.to }));
  }, [history, historyCleared, pinned, fallback, r.id, r.role, r.permissions, now, preferences.data]);
  const clearHistory = () => {
    const removed = all.filter((item) => !pinned.includes(item.id));
    for (const item of removed) toast.dismiss(item.id);
    dismiss(removed.map((item) => item.id));
    setHistory(retainedHistory(all, pinned, now, true));
    setHistoryCleared(true);
  };
  const remove = (id: string | number) => {
    if (pinned.includes(id)) return;
    toast.dismiss(id);
    dismiss([id]);
    setHistory(removeNotification(all, id, pinned));
    setHistoryCleared(true);
  };
  /** Notification screen: what has not been opened or closed yet. */
  const items = useMemo(() => optionEnabled(preferences.data, "enabled") ? all.filter((item) => !dismissed.has(item.id)) : [], [all, dismissed, preferences.data]);
  /** History: everything, with the pinned notifications first. */
  const log = useMemo(() => sortPinned(all, pinned).map((item) => ({ ...item, pinned: pinned.includes(item.id) })), [all, pinned]);

  const hiddenFeedback = (["success", "error", "info", "warning", "loading", "normal"] as const).filter((type) => !notificationEnabled(preferences.data, feedbackOption(type)));
  const hiddenSelectors = hiddenFeedback.map((type) => `html.panel .apple-notifications [data-sonner-toast][data-type="${type}"]:not(.notification-event)`);
  if (!notificationEnabled(preferences.data, "information")) hiddenSelectors.push("html.panel .apple-notifications [data-sonner-toast]:not([data-type]):not(.notification-event)");
  if (muted || !optionEnabled(preferences.data, "enabled") || !optionEnabled(preferences.data, "popups")) hiddenSelectors.push("html.panel .apple-notifications");
  return <NotificationContext.Provider value={{ overview, alerts, history: all, items, log, togglePin, clearHistory, remove, dismiss, centerOpen, setCenterOpen, canCreate: canAccess(r.role, r.permissions, "settings"), muted }}>
    {hiddenSelectors.length > 0 && <style>{`${hiddenSelectors.join(",")} { display: none !important; }`}</style>}
    {children}
  </NotificationContext.Provider>;
}