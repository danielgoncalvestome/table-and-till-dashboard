import { useVenuePlan } from "@/lib/use-plans";
import { planFeature } from "@/lib/billing-rules";
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Trash2,
  ArrowUpRight,
  BarChart3,
  Bell,
  Brain,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ChefHat,
  Clock,
  Flame,
  Users,
  Utensils, Pin, ExternalLink, Copy, Pencil, Palette, Sun,
} from "lucide-react";
import { dailyTitle } from "@/lib/daily-dishes";
import { WidgetList } from "./WidgetList";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useResData } from "@/components/res/data";
import { useRestaurant } from "@/lib/restaurant";
import { useCatalog } from "@/lib/use-catalog";
import { useI18n, useWorkspaceCopy } from "@/lib/i18n";
import { fetchEvents, summarize } from "@/lib/analytics";
import {
  fetchReservations,
  menuInsights,
  reservationInsights,
  summarizeReservations,
} from "@/lib/insights";
import { canAccess } from "@/lib/team-rules";
import { hhmm, isLate, tableState, todayStr } from "@/lib/reservations";
import { formatPrice } from "@/lib/menu";
import { ORDER_STATUSES, ORDER_STATUS_LABEL, type CartLine } from "@/lib/orders";
import type { SectionId } from "@/lib/overview-layout";
import { RoomWidget } from "./RoomWidget";
import { DishGridWidget } from "./DishGridWidget";
import { DailyDishesWidget } from "./DailyDishesWidget";
import { MENU_STAT_WIDGETS, MenuStatsWidget, type MenuStatId } from "./MenuStatsWidgets";

export function useOverviewData() {
  const { restaurant: r, refresh } = useRestaurant();
  const { data: venuePlan } = useVenuePlan(r.id);
  const { lang } = useI18n();
  const c = useWorkspaceCopy();
  const qc = useQueryClient();
  const { tables, res, zones } = useResData(todayStr());
  const { data: cat } = useCatalog(r.id);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(interval);
  }, []);
  const ordersQuery = useQuery({
    queryKey: ["orders", r.id],
    refetchInterval: 15000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("table_orders")
        .select("*")
        .eq("restaurant_id", r.id)
        .eq("cleared", false)
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });
  const dailyOrdersQuery = useQuery({
    queryKey: ["daily-orders", r.id, todayStr()],
    refetchInterval: 30000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("table_orders")
        .select("*")
        .eq("restaurant_id", r.id)
        .gte("created_at", new Date(todayStr() + "T00:00:00").toISOString());
      if (error) throw error;
      return data;
    },
  });
  const { data: events } = useQuery({
    queryKey: ["events", r.id],
    queryFn: () => fetchEvents(r.id),
  });
  const { data: res30 } = useQuery({
    queryKey: ["res-intel", r.id],
    queryFn: () => fetchReservations(r.id, 30),
  });
  const { data: wait = [] } = useQuery({
    queryKey: ["waitlist", r.id],
    queryFn: async () =>
      (
        await supabase
          .from("waitlist")
          .select("*")
          .eq("restaurant_id", r.id)
          .eq("status", "waiting")
      ).data ?? [],
  });
  const active = tables.filter((t) => t.active),
    dishes = (cat?.dishes ?? []).filter((d) => !d.archived);
  const seated = res.filter((x) => x.status === "seated"),
    completed = res.filter((x) => x.status === "completed");
  const valid = res.filter((x) => !["cancelled", "no_show"].includes(x.status));
  const occupancy = active.length
    ? Math.round(
        (active.filter(
          (t) => tableState(t.id, res, r.late_tolerance_minutes, now).state === "seated",
        ).length /
          active.length) *
          100,
      )
    : 0;
  const covers = valid.reduce((sum, x) => sum + x.party, 0),
    currentGuests = seated.reduce((sum, x) => sum + x.party, 0);
  const openOrders = (ordersQuery.data ?? []).filter(
    (o) => !["delivered", "cancelled"].includes(o.status),
  );
  const dailyOrders = (dailyOrdersQuery.data ?? []).filter((o) => o.status !== "cancelled");
  const ticket = dailyOrders.length
    ? dailyOrders.reduce((sum, x) => sum + Number(x.total), 0) / dailyOrders.length
    : null;
  const completedDurations = completed
    .map((x) => (Date.parse(x.updated_at) - Date.parse(x.starts_at)) / 60000)
    .filter((x) => x > 0 && x < 720);
  const duration = completedDurations.length
    ? Math.round(completedDurations.reduce((a, b) => a + b, 0) / completedDurations.length)
    : null;
  const hours = Array.from({ length: 13 }, (_, i) => i + 11);
  const curve = hours.map((hour) => {
    const at = new Date(todayStr() + `T${String(hour).padStart(2, "0")}:00:00`).getTime();
    const occupied = new Set(
      valid
        .filter((x) => x.table_id && Date.parse(x.starts_at) <= at && Date.parse(x.ends_at) > at)
        .map((x) => x.table_id),
    );
    return active.length ? Math.round((occupied.size / active.length) * 100) : 0;
  });
  const peopleByHour = hours.map((hour) =>
    valid
      .filter((x) => new Date(x.starts_at).getHours() === hour)
      .reduce((sum, x) => sum + x.party, 0),
  );
  const maxPeople = Math.max(...peopleByHour),
    peak = maxPeople ? hours[peopleByHour.indexOf(maxPeople)] : null;
  const upcoming = valid
    .filter((x) => ["pending", "confirmed"].includes(x.status) && Date.parse(x.starts_at) > now)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const s = events ? summarize(events) : null;
  const intelligence = [
    ...(s && cat ? menuInsights(s, cat, lang === "pt") : []),
    ...(res30 ? reservationInsights(summarizeReservations(res30), lang === "pt") : []),
  ];
  const popular = useMemo(() => {
    const totals = new Map<string, { name: string; qty: number }>();
    for (const o of dailyOrders)
      for (const line of o.items as CartLine[]) {
        const old = totals.get(line.dish_id);
        totals.set(line.dish_id, { name: line.name, qty: (old?.qty ?? 0) + line.qty });
      }
    return [...totals.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
  }, [dailyOrders]);
  const alerts: {
    id: string;
    title: string;
    detail: string;
    tone: string;
    icon: typeof Bell;
    to: "/dashboard/reservations" | "/dashboard/orders" | "/dashboard/menus";
  }[] = [];
  upcoming
    .filter((x) => Date.parse(x.starts_at) - now <= 30 * 60000)
    .slice(0, 3)
    .forEach((x) =>
      alerts.push({
        id: `upcoming:${x.id}`,
        title: `${c.coming} ${Math.max(1, Math.round((Date.parse(x.starts_at) - now) / 60000))} min`,
        detail: `${x.table_id ? `${c.table} ${tables.find((t) => t.id === x.table_id)?.label ?? "—"}` : x.name} · ${x.party} ${c.party.toLowerCase()}`,
        tone: "reserved",
        icon: CalendarDays,
        to: "/dashboard/reservations",
      }),
    );
  res
    .filter((x) => isLate(x.status, x.starts_at, r.late_tolerance_minutes, now))
    .slice(0, 2)
    .forEach((x) =>
      alerts.push({
        id: `late-reservation:${x.id}`,
        title: c.lateReservation,
        detail: `${x.name} · ${hhmm(x.starts_at)}`,
        tone: "seated",
        icon: CalendarDays,
        to: "/dashboard/reservations",
      }),
    );
  openOrders
    .filter((o) => now - Date.parse(o.created_at) > 15 * 60000)
    .slice(0, 2)
    .forEach((o) =>
      alerts.push({
        id: `late-order:${o.id}`,
        title: c.lateOrder,
        detail: `${c.table} ${o.table_label} · ${Math.round((now - Date.parse(o.created_at)) / 60000)} min`,
        tone: "seated",
        icon: ChefHat,
        to: "/dashboard/orders",
      }),
    );
  if (wait.length)
    alerts.push({
      id: `waitlist:${wait.map((x) => x.id).sort().join(",")}`,
      title: `${wait.length} ${c.waiting}`,
      detail: wait
        .map((x) => x.name)
        .slice(0, 2)
        .join(", "),
      tone: "neutral",
      icon: Users,
      to: "/dashboard/reservations",
    });
  const unavailable = dishes.filter((d) => !d.available);
  if (unavailable.length)
    alerts.push({
      id: `unavailable:${unavailable.map((x) => x.id).sort().join(",")}`,
      title: c.availability,
      detail: `${unavailable.length} ${c.unavailable}`,
      tone: "neutral",
      icon: Utensils,
      to: "/dashboard/menus",
    });
  async function setStatus(id: string, status: string) {
    const { error } = await supabase
      .from("table_orders")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    void ordersQuery.refetch();
    void qc.invalidateQueries({ queryKey: ["orders", r.id] });
  }
  async function cancel(id: string) {
    if (!window.confirm(c.confirmCancel)) return;
    const { error } = await supabase
      .from("table_orders")
      .update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    void ordersQuery.refetch();
  }
  async function flag(key: "published" | "booking_enabled" | "orders_enabled" | "takeaway_enabled" | "booking_require_confirmation", v: boolean) {
    const patch: { published?: boolean; booking_enabled?: boolean; orders_enabled?: boolean; takeaway_enabled?: boolean; booking_require_confirmation?: boolean } = {};
    if (!planFeature(venuePlan ?? null, key === "takeaway_enabled" ? "takeaway" : key === "orders_enabled" ? "table" : key.startsWith("booking_") ? "booking" : "menus")) return;
    patch[key] = v;
    const { error } = await supabase.from("restaurants").update(patch).eq("id", r.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    refresh();
  }
  async function availability(id: string, v: boolean) {
    const { error } = await supabase.from("dishes").update({ available: v }).eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    void qc.invalidateQueries({ queryKey: ["catalog", r.id] });
  }
  return {
    r,
    venuePlan: venuePlan ?? null,
    c,
    lang,
    now,
    tables,
    res,
    zones,
    active,
    dishes,
    cat,
    occupancy,
    covers,
    currentGuests,
    valid,
    seated,
    completed,
    openOrders,
    allOrders: ordersQuery.data ?? [],
    ticket,
    duration,
    hours,
    curve,
    peak,
    maxPeople,
    upcoming,
    intelligence,
    menuSummary: s,
    menuEvents: events ?? [],
    popular,
    alerts,
    unavailable,
    setStatus,
    cancel,
    flag,
    availability,
    served: new Set(completed.map((x) => x.table_id).filter(Boolean)).size,
  };
}
type Data = ReturnType<typeof useOverviewData>;
const Empty = ({
  children,
  icon: Icon = CheckCircle2,
}: {
  children: ReactNode;
  icon?: typeof Users;
}) => (
  <div className="widget-empty">
    <Icon className="h-7 w-7 opacity-40" />
    <p>{children}</p>
  </div>
);
function WidgetTitle({
  icon: Icon,
  title,
  action,
}: {
  icon: typeof Users;
  title: string;
  action?: ReactNode;
}) {
  return (
    <header className="widget-drag-handle widget-title mb-3 flex shrink-0 items-center gap-2">
      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
      <h2 className="min-w-0 flex-1 break-words text-sm font-semibold">{title}</h2>
      {action}
    </header>
  );
}
function Capsule({
  label,
  value,
  sub,
  icon: Icon,
  leading,
  children,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  icon?: typeof Users;
  leading?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="widget-drag-handle kpi-capsule">
      {leading ??
        (Icon ? (
          <span className="kpi-symbol">
            <Icon className="h-5 w-5" />
          </span>
        ) : null)}
      <div className="min-w-0 flex-1">
        <p className="kpi-value">{value}</p>
        <p className="break-words text-xs text-muted-foreground">{sub ?? label}</p>
      </div>
      {children}
    </div>
  );
}
type WidgetNotification = { id: string | number; title: ReactNode; detail: ReactNode; icon?: typeof Users; to?: string; pinned?: boolean };

export function OverviewWidget({ id, data: d, notifications, onPin, onClearHistory }: { id: SectionId; data: Data; notifications: WidgetNotification[]; onPin?: (id: string | number) => void; onClearHistory?: () => void }) {
  const c = d.c;
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);
  const [orderOptionsOpen, setOrderOptionsOpen] = useState(false);
  const order = d.openOrders.find((o) => o.id === selectedOrder) ?? d.openOrders[0];
  const orderLabel = order?.order_type === "takeaway" ? "Take-away" : `${c.table} ${order?.table_label ?? ""}`;
  if (id === "floor") return <RoomWidget now={d.now} />;
  if (id === "occupancy")
    return (
      <Capsule
        label={c.occupancy}
        value={`${d.occupancy}%`}
        leading={
          <span
            className="occupancy-ring"
            role="img"
            aria-label={`${d.occupancy}% ${c.occupancy.toLowerCase()}`}
          >
            <svg viewBox="0 0 52 52" aria-hidden="true" className="occupancy-ring-arc -rotate-90">
              <circle cx={26} cy={26} r={23} fill="none" className="stroke-muted" strokeWidth={4} />
              <circle
                cx={26}
                cy={26}
                r={23}
                fill="none"
                className="stroke-st-free"
                strokeWidth={4}
                strokeLinecap="round"
                strokeDasharray={`${(d.occupancy / 100) * 144.5} 144.5`}
              />
            </svg>
            <span className="kpi-symbol">
              <Users className="h-5 w-5" />
            </span>
          </span>
        }
      />
    );
  if (id === "reservations")
    return <Capsule label={c.reservations} value={d.valid.length} icon={CalendarDays} />;
  if (id === "people")
    return (
      <Capsule
        label={c.people}
        value={d.covers}
        sub={`${c.people} · ${d.currentGuests} ${c.now.toLowerCase()}`}
        icon={Users}
      />
    );
  if (id === "clock")
    return (
      <Capsule
        label={c.clock}
        value={new Date(d.now).toLocaleTimeString(d.lang === "pt" ? "pt-PT" : "en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Europe/Lisbon",
        })}
        sub={new Date(d.now).getHours() < 16 ? c.lunch : c.dinner}
        icon={Clock}
      />
    );
  if (id === "peak")
    return (
      <Capsule
        label={c.peak}
        value={d.peak ? `${d.peak}:00` : "—"}
        sub={d.peak ? `${c.peak} · ${d.maxPeople} ${c.party.toLowerCase()}` : c.noPeak}
        icon={Flame}
      />
    );
  if (id === "orders")
    return (
      <div className="flex h-full min-h-0 flex-col">
        <WidgetTitle
          icon={ChefHat}
          title={`${c.orders} (${d.openOrders.length})`}
          action={
            <Button asChild size="icon" variant="ghost" className="!h-6 !w-6">
              <Link to="/dashboard/orders" aria-label={c.orders}>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          }
        />
        {order ? (
          <>
            <WidgetList className="order-stack" rowHeight={210}>
              {[order, ...d.openOrders.filter((o) => o.id !== order.id)].map((o, index) => {
                const label = o.order_type === "takeaway" ? "Take-away" : `${c.table} ${o.table_label}`;
                return (
                  <div key={o.id} className={`order-glass-card${index ? " is-behind" : ""}`} style={{ "--i": Math.min(index, 3), zIndex: 20 - Math.min(index, 19) } as CSSProperties}>
                  {/* Panel buttons are always unfilled, so the glass sits on the wrapper and the button only takes the click. */}
                  <button
                    type="button"
                    onClick={() => { setSelectedOrder(o.id); setOrderOptionsOpen(true); }}
                    aria-label={`${c.options} · ${label}`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span className={`status-dot status-${o.status === "new" ? "seated" : o.status === "ready" ? "free" : "reserved"}`} />
                      <strong className={`min-w-0 flex-1 truncate ${index ? "text-xs" : "text-sm"}`}>{label}</strong>
                      <span className="text-[10px] text-muted-foreground">{Math.max(0, Math.floor((d.now - Date.parse(o.created_at)) / 60000))} min</span>
                    </span>
                    {index === 0 && (
                      <>
                        <ul className="mt-2 space-y-1 text-xs">
                          {(o.items as CartLine[]).map((line, i) => (
                            <li key={i}>
                              {line.qty} × {line.name}
                              {line.note && <span className="block text-muted-foreground">{line.note}</span>}
                            </li>
                          ))}
                        </ul>
                        <p className="mt-2 text-xs font-semibold text-muted-foreground">{formatPrice(Number(o.total))}</p>
                      </>
                    )}
                  </button>
                  </div>
                );
              })}
            </WidgetList>
            <Dialog open={orderOptionsOpen} onOpenChange={setOrderOptionsOpen}>
              <DialogContent className="max-w-sm">
                <div className="flex items-center gap-2 pr-8">
                  <DialogTitle className="min-w-0 truncate">{orderLabel}</DialogTitle>
                  <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">{ORDER_STATUS_LABEL[d.lang][order.status as keyof typeof ORDER_STATUS_LABEL.pt] ?? order.status}</span>
                  {(() => { const i = ORDER_STATUSES.indexOf(order.status as (typeof ORDER_STATUSES)[number]); const next = i >= 0 && i < ORDER_STATUSES.length - 2 ? ORDER_STATUSES[i + 1] : null; return next && canAccess(d.r.role, d.r.permissions, "orders") ? <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" aria-label={ORDER_STATUS_LABEL[d.lang][next as keyof typeof ORDER_STATUS_LABEL.pt]} title={ORDER_STATUS_LABEL[d.lang][next as keyof typeof ORDER_STATUS_LABEL.pt]} onClick={() => void d.setStatus(order.id, next)}><ChevronRight className="h-4 w-4" /></Button> : null; })()}
                </div>
                {order.order_type === "takeaway" && (order.customer_name || order.customer_phone) && <div className="text-sm">{order.customer_name && <p className="font-medium">{order.customer_name}</p>}{order.customer_phone && <a className="text-muted-foreground" href={`tel:${order.customer_phone}`}>{order.customer_phone}</a>}</div>}
                <ul className="max-h-60 space-y-2 overflow-y-auto text-sm">{(order.items as CartLine[]).map((line, i) => <li key={i}>{line.qty} × {line.name}{line.note && <span className="block text-xs text-muted-foreground">{line.note}</span>}</li>)}</ul>
                <p className="text-sm font-semibold">{formatPrice(Number(order.total))}</p>
                {canAccess(d.r.role, d.r.permissions, "orders") && (
                  <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                    <Select
                      value={order.status}
                      onValueChange={(v) => {
                        if (v === order.status) return;
                        if (v === "cancelled") {
                          void d.cancel(order.id);
                          setOrderOptionsOpen(false);
                          return;
                        }
                        void d.setStatus(order.id, v);
                      }}
                    >
                      <SelectTrigger className="h-8 w-44 text-xs" aria-label={c.orderStatus}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ORDER_STATUSES.map((s) => (
                          <SelectItem key={s} value={s} className="text-xs">
                            {ORDER_STATUS_LABEL[d.lang][s as keyof typeof ORDER_STATUS_LABEL.pt]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={async () => { await d.cancel(order.id); setOrderOptionsOpen(false); }}>{c.cancelOrder}</Button>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </>
        ) : (
          <Empty icon={ChefHat}>{c.noOrders}</Empty>
        )}
      </div>
    );
  if (id === "alerts")
    return (
      <div className="flex h-full min-h-0 flex-col">
        <WidgetTitle
          icon={Bell}
          title={c.alerts}
          action={<div className="flex shrink-0 items-center gap-1"><span className="widget-counter">{notifications.length}</span>{onClearHistory && <Button type="button" variant="ghost" size="icon" className="!h-6 !w-6" title={d.lang === "pt" ? "Limpar histórico (mantém as fixadas)" : "Clear history (keeps pinned)"} aria-label={d.lang === "pt" ? "Limpar histórico" : "Clear history"} disabled={!notifications.some((item) => !item.pinned)} onClick={onClearHistory}><Trash2 className="h-3.5 w-3.5" /></Button>}</div>}
        />
        <WidgetList>
          {notifications.length ? (
            notifications.map((a) => {
              const Icon = a.icon ?? Bell;
              const tone = a.to === "/dashboard/reservations" ? "reserved" : a.to === "/dashboard/orders" ? "seated" : "neutral";
              const body = (
                <>
                  <span className={`alert-symbol tone-${tone}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block text-xs font-semibold">{a.title}</strong>
                    <span className="block text-[11px] text-muted-foreground">{a.detail}</span>
                  </span>
                </>
              );
              const row = "flex min-w-0 flex-1 items-center gap-2";
              const pinLabel = a.pinned ? c.unpin : c.pin;
              return (
                <div key={a.id} className="operational-alert">
                  {a.to ? (
                    <Link to={a.to} className={row}>
                      {body}
                    </Link>
                  ) : (
                    <div className={row}>{body}</div>
                  )}
                  <button
                    type="button"
                    title={pinLabel}
                    aria-label={pinLabel}
                    aria-pressed={!!a.pinned}
                    onClick={() => onPin?.(a.id)}
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors hover:bg-foreground/[0.08] hover:text-foreground ${a.pinned ? "text-foreground" : "text-muted-foreground"}`}
                  >
                    <Pin className={`h-3.5 w-3.5 ${a.pinned ? "fill-current" : ""}`} />
                  </button>
                </div>
              );
            })
          ) : (
            <Empty>{c.noAlerts}</Empty>
          )}
        </WidgetList>
      </div>
    );
  if (id === "summary")
    return (
      <div className="flex h-full min-h-0 flex-col">
        <WidgetTitle icon={BarChart3} title={c.summary} />
        <div className="daily-summary-grid flex-1">
          {[
            [c.served, d.served],
            [
              c.duration,
              d.duration ? `${Math.floor(d.duration / 60)}h ${d.duration % 60}min` : "—",
            ],
            [c.ticket, d.ticket !== null ? formatPrice(d.ticket) : "—"],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <p className="summary-value">{value}</p>
              <p className="text-[11px] text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      </div>
    );
  if (id === "curve") return <OccupancyCurve data={d} />;
  if (id === "intelligence")
    return (
      <div className="flex h-full min-h-0 flex-col">
        <WidgetTitle icon={Brain} title={c.intelligence} />
        <WidgetList rowHeight={64}>
          {d.intelligence.length ? (
              d.intelligence.map((text, i) => (
                <div key={i} className="mb-3 flex gap-2 text-xs">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-chart-4" />
                  {text}
                </div>
              ))
          ) : (
            <Empty icon={Brain}>{c.noData}</Empty>
          )}
        </WidgetList>
      </div>
    );
  if (id === "popular")
    return (
      <div className="flex h-full min-h-0 flex-col">
        <WidgetTitle icon={Utensils} title={c.popular} />
        <div className="min-h-0 flex-1 overflow-hidden">
          {d.popular.length ? (
            d.popular.map((x, i) => (
              <div className="mb-3" key={x.name}>
                <div className="mb-1 flex gap-2 text-xs">
                  <span className="text-muted-foreground">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{x.name}</span>
                  <strong>{x.qty}</strong>
                </div>
                <div className="h-1.5 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-chart-2"
                    style={{ width: `${(x.qty / (d.popular[0]?.qty ?? 1)) * 100}%` }}
                  />
                </div>
              </div>
            ))
          ) : (
            <Empty icon={Utensils}>{c.noData}</Empty>
          )}
        </div>
      </div>
    );
  if (id === "menu")
    return (
      <div className="flex h-full min-h-0 flex-col">
        <WidgetTitle icon={Utensils} title={c.menu} />
        <div className="menu-control min-h-0 flex-1 overflow-y-auto">
          <p className="mb-2 text-2xl font-semibold tabular-nums">
            {d.dishes.length}
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              {d.lang === "pt" ? "produtos" : "items"}
            </span>
          </p>
          {(
            [
              ["published", c.published, "menus"],
              ["booking_enabled", c.booking, "reservations"],
              ["orders_enabled", c.ordering, "orders"],
              ["takeaway_enabled", "Take-away", "orders"],
              ["booking_require_confirmation", d.lang === "pt" ? "Confirmação manual de reservas" : "Manual booking confirmation", "reservations"],
            ] as const
          ).filter(([key]) => planFeature(d.venuePlan, key === "takeaway_enabled" ? "takeaway" : key === "orders_enabled" ? "table" : key.startsWith("booking_") ? "booking" : "menus")).map(([key, label, perm]) => (
            <label
              key={key}
              className="flex items-center justify-between gap-2 border-t py-2 text-xs"
            >
              <span className="min-w-0 truncate">{label}</span>
              <Switch
                checked={!!d.r[key]}
                disabled={!canAccess(d.r.role, d.r.permissions, perm)}
                onCheckedChange={(v) => void d.flag(key, v)}
              />
            </label>
          ))}
          <div className="menu-control-actions border-t pt-2">
            <Button variant="ghost" size="sm" asChild><a href={`/r/${d.r.slug}`} target="_blank" rel="noreferrer"><ExternalLink />{d.lang === "pt" ? "Ver menu" : "View menu"}</a></Button>
            <Button variant="ghost" size="sm" onClick={() => void navigator.clipboard.writeText(`${window.location.origin}/r/${d.r.slug}`).then(() => toast.success(d.lang === "pt" ? "Link copiado" : "Link copied"))}><Copy />{d.lang === "pt" ? "Copiar link" : "Copy link"}</Button>
            {canAccess(d.r.role, d.r.permissions, "menus") && <>
              <Button variant="ghost" size="sm" asChild><Link to="/dashboard/menus"><Pencil />{d.lang === "pt" ? "Editar menu" : "Edit menu"}</Link></Button>
              <Button variant="ghost" size="sm" asChild><Link to="/dashboard/design"><Palette />Design</Link></Button>
            </>}
          </div>
        </div>
      </div>
    );
  if ((MENU_STAT_WIDGETS as readonly string[]).includes(id))
    return <MenuStatsWidget id={id as MenuStatId} data={d} title={c[id]} />;
  if (id === "daily")
    return (
      <div className="flex h-full min-h-0 flex-col">
        <WidgetTitle icon={Sun} title={dailyTitle(d.r.text_styles, d.lang)} />
        <DailyDishesWidget data={d} />
      </div>
    );
  if (id === "dishes")
    return (
      <div className="flex h-full min-h-0 flex-col">
        <WidgetTitle icon={Utensils} title={c.dishes} />
        <DishGridWidget data={d} />
      </div>
    );
  if (id === "allergens" || id === "availability")
    return (
      <div className="flex h-full min-h-0 flex-col">
        <WidgetTitle icon={id === "allergens" ? AlertTriangle : Utensils} title={c[id]} />
        <WidgetList rowHeight={46}>
          {(id === "allergens" ? d.dishes.filter((dish) => dish.allergens.length > 0) : d.dishes).map((dish) => (
            <div key={dish.id} className="flex items-center gap-2 border-b py-2.5 text-xs">
              {dish.image_url && (
                <img
                  src={dish.image_url}
                  alt=""
                  loading="lazy"
                  className="h-8 w-8 rounded-md object-cover"
                />
              )}
              <span className="min-w-0 flex-1 truncate">{dish.name}</span>
              {id === "availability" ? (
                <Switch
                  disabled={!canAccess(d.r.role, d.r.permissions, "menus")}
                  checked={dish.available}
                  aria-label={`${dish.name} ${c.available}`}
                  onCheckedChange={(v) => void d.availability(dish.id, v)}
                />
              ) : (
                <span className="text-muted-foreground">{dish.allergens.length}</span>
              )}
            </div>
          ))}
          {id === "allergens" && !d.dishes.filter((dish) => dish.allergens.length > 0).length && <Empty>{d.lang === "pt" ? "Sem produtos com alergénios indicados." : "No products with listed allergens."}</Empty>}
        </WidgetList>
      </div>
    );
  const list =
    id === "arrivals"
      ? d.upcoming
      : [...d.seated].sort((a, b) => Date.parse(a.ends_at) - Date.parse(b.ends_at));
  return (
    <div className="flex h-full min-h-0 flex-col">
      <WidgetTitle icon={CalendarDays} title={c[id]} />
      <WidgetList rowHeight={60}>
        {list.length ? (
          list.map((x) => (
            <div key={x.id} className="flex gap-2 border-b py-3">
              <span className="text-xs font-semibold tabular-nums">
                {hhmm(id === "arrivals" ? x.starts_at : x.ends_at)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">{x.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {!d.r.booking_simple_mode && <>{c.table} {d.tables.find((t) => t.id === x.table_id)?.label ?? "—"} · </>}{x.party}{" "}
                  {c.party.toLowerCase()}
                </p>
              </div>
            </div>
          ))
        ) : (
          <Empty icon={Clock}>{id === "arrivals" ? c.emptyReservations : c.noSeated}</Empty>
        )}
      </WidgetList>
    </div>
  );
}
function OccupancyCurve({ data: d }: { data: Data }) {
  const c = d.c;
  const points = d.curve.map((v, i) => ({
    x: 10 + (i * 380) / (d.curve.length - 1),
    y: 68 - v * 0.56,
  }));
  const line = points
    .map((p, i) => {
      const previous = points[i - 1];
      return previous
        ? `C${previous.x + (p.x - previous.x) / 2},${previous.y} ${previous.x + (p.x - previous.x) / 2},${p.y} ${p.x},${p.y}`
        : `M${p.x},${p.y}`;
    })
    .join(" ");
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="widget-drag-handle flex shrink-0 flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{c.curve}</h2>
        <span className="text-[10px] text-muted-foreground">{c.estimated}</span>
      </header>
      <div className="flex min-h-0 flex-1 items-center gap-3">
        <div className="occupancy-plot flex h-full min-h-0 min-w-0 flex-1 flex-col">
        <svg
          viewBox="0 0 400 72"
          className="min-h-0 w-full flex-1 overflow-visible"
          preserveAspectRatio="none"
          role="img"
          aria-label={c.estimated}
        >
          <defs>
            <linearGradient id="occupancy-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--chart-1)" stopOpacity=".4" />
              <stop offset="1" stopColor="var(--chart-1)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[20, 44, 68].map((y) => (
            <path
              key={y}
              d={`M10 ${y}H390`}
              className="stroke-border"
              strokeWidth=".6"
              fill="none"
            />
          ))}
          <path d={`${line} L390,70 L10,70Z`} fill="url(#occupancy-area)" />
          <path
            d={line}
            className="stroke-chart-1"
            strokeWidth={2.5}
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
          />
        </svg>
        <div className="occupancy-axis flex shrink-0 justify-between gap-1 text-[10px] text-muted-foreground tabular-nums">
          {d.hours.filter((_, i) => i % 3 === 0).map((h) => <span key={h}>{h}:00</span>)}
        </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-2xl font-semibold tabular-nums">{d.occupancy}%</p>
          <p className="text-[10px] text-muted-foreground">{c.clock.toLowerCase()}</p>
        </div>
      </div>
    </div>
  );
}
