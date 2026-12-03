import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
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
import { insightAllowed } from "@/lib/notification-rules";

type Destination = "/dashboard/orders" | "/dashboard/reservations" | "/dashboard/menus" | "/dashboard/intelligence" | "/dashboard/analytics";
type Entry = { id: string; title: string; detail: string; icon?: typeof Bell; to?: Destination; claim?: () => Promise<boolean>; enabled?: () => boolean };
type HistoryEntry = { id: string | number; title: ReactNode; detail: ReactNode; at: number };

export function useVenueNotificationPreferences(restaurantId: string) {
  return useQuery({
    queryKey: ["notification-preferences", restaurantId],
    queryFn: async () => {
      const { data, error } = await supabase.from("venue_notification_preferences").select("*").eq("restaurant_id", restaurantId).maybeSingle();
      if (error) throw error;
      return data ?? { restaurant_id: restaurantId, intelligence_enabled: true, statistics_enabled: true };
    },
    staleTime: 60000,
    refetchInterval: 60000,
  });
}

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

type Context = { overview: ReturnType<typeof useOverviewData>; alerts: ReturnType<typeof useVenueAlerts>; history: HistoryEntry[]; canCreate: boolean };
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
  const prefs = useRef(preferences.data);
  prefs.current = preferences.data;
  const { data: admin } = useIsAdmin();
  const { data: adminAlerts } = useAdminAlerts(!!admin);
  const { data: userId } = useQuery({ queryKey: ["notification-user"], queryFn: async () => (await supabase.auth.getUser()).data.user?.id ?? null, staleTime: Infinity });
  const { toasts } = useSonner();
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const captured = useRef(new Set<string | number>());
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
    setReady(true);
  }, [storageKey]);

  useEffect(() => {
    for (const item of toasts) {
      if (item.delete || item.type === "loading" || captured.current.has(item.id)) continue;
      captured.current.add(item.id);
      setHistory((items) => [{ id: item.id, title: typeof item.title === "function" ? item.title() : item.title, detail: typeof item.description === "function" ? item.description() : item.description, at: Date.now() }, ...items].slice(0, 50));
    }
  }, [toasts]);

  useEffect(() => {
    if (!entry || !ready || !storageKey) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const advance = () => { if (alive) setQueue((items) => items.slice(1)); };
    void (async () => {
      if (seen.current.has(entry.id) || (entry.enabled && !entry.enabled())) { advance(); return; }
      try {
        if (entry.claim && !(await entry.claim())) { advance(); return; }
        if (!alive) return;
        seen.current.add(entry.id);
        try { sessionStorage.setItem(storageKey, JSON.stringify([...seen.current].slice(-1000))); } catch { /* memory fallback */ }
        const Icon = entry.icon ?? Bell;
        const destination = entry.to;
        toast(entry.title, { id: `${r.id}:${entry.id}`, description: entry.detail, icon: <Icon className="h-4 w-4" />, ...(destination ? { action: { label: c.details, onClick: () => navigate({ to: destination }) } } : {}) });
        timer = setTimeout(advance, 4350);
      } catch { queued.current.delete(entry.id); advance(); }
    })();
    return () => { alive = false; if (timer) clearTimeout(timer); };
  }, [entry, ready, storageKey, r.id, navigate, c.details]);

  useEffect(() => {
    if (!ready) return;
    const allowed = (to: Destination) => canAccess(r.role, r.permissions, to === "/dashboard/orders" ? "orders" : to === "/dashboard/reservations" ? "reservations" : "menus");
    for (const alert of overview.alerts) {
      if (allowed(alert.to)) enqueue({ id: alert.id, title: alert.title, detail: alert.detail, icon: alert.icon, to: alert.to });
    }
    if (canAccess(r.role, r.permissions, "orders")) {
      for (const order of overview.allOrders) {
        const id = `order:${order.id}`;
        const previous = status.current.get(id);
        if ((previous && previous !== order.status) || (!previous && !["delivered", "cancelled"].includes(order.status))) {
          const labels = ORDER_STATUS_LABEL[overview.lang];
          const label = labels[order.status as keyof typeof labels] ?? order.status;
          enqueue({ id: `${id}:${order.status}`, title: previous ? copy.order : copy.newOrder, detail: `${order.order_type === "takeaway" ? `Take-away · ${order.customer_name ?? ""}` : `${c.table} ${order.table_label}`} · ${label}`, icon: ChefHat, to: "/dashboard/orders" });
        }
        status.current.set(id, order.status);
      }
    }
    if (canAccess(r.role, r.permissions, "reservations")) {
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

  return <NotificationContext.Provider value={{ overview, alerts, history, canCreate: canAccess(r.role, r.permissions, "settings") }}>{children}</NotificationContext.Provider>;
}