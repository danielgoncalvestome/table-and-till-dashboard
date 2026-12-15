import { emailReservationConfirmed } from "@/lib/customer-email-notify";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, Armchair, CalendarDays, Check, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Clock, Mail, Minus, Pencil, Phone, Plus, Repeat2, Search, StickyNote, Trash2, UserRound, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useRestaurant } from "@/lib/restaurant";
import { RES_STATUSES, STATUS_LABEL, hhmm, resError, todayStr, type ResStatus } from "@/lib/reservations";
import { normalizeHoursEntries } from "@/lib/venue-hours";
import { dayLoad, findConflicts, isBlocking, matchesSearch, moveProblem, occupancySlots, resKind, snapMinutes } from "@/lib/reservation-calendar";
import { FloorPlan } from "./FloorPlan";
import { NewReservation } from "./RoomShared";
import { AddEventButton, EventChips, EventDialog, useCalendarEvents, type EventTarget } from "./CalendarEvents";
import type { CalendarEvent } from "@/lib/calendar-events";
import { useResData, useResRange } from "./data";

type Res = Tables<"reservations">;
type Table = Tables<"dining_tables">;
export type CalView = "day" | "week" | "month" | "agenda" | "rooms";
const VIEWS: [CalView, string][] = [["day", "Dia"], ["week", "Semana"], ["month", "Mês"], ["agenda", "Agenda"], ["rooms", "Salas"]];
const KIND_CLS: Record<string, string> = {
  confirmed: "bg-res-confirmed border-res-confirmed-edge",
  pending: "bg-res-pending border-res-pending-edge",
  walkin: "bg-res-walkin border-res-walkin-edge",
  seated: "bg-res-confirmed border-res-seated-edge border-l-4",
  done: "bg-muted border-border text-muted-foreground",
  cancelled: "bg-muted/60 border-dashed border-border text-muted-foreground line-through",
};
const DOT_CLS: Record<string, string> = { confirmed: "bg-res-confirmed-edge", pending: "bg-res-pending-edge", walkin: "bg-res-walkin-edge", seated: "bg-res-seated-edge", done: "bg-muted-foreground", cancelled: "bg-muted-foreground" };
const WD = ["S", "T", "Q", "Q", "S", "S", "D"];
const ROW = 36, LABEL_W = 112;
const PROBLEM: Record<string, string> = { table_busy: "Essa mesa já está ocupada nesse horário.", capacity: "O grupo excede a capacidade máxima da mesa." };

const d0 = (s: string) => new Date(`${s}T00:00:00`);
function addDays(s: string, n: number) { const x = d0(s); x.setDate(x.getDate() + n); return todayStr(x); }
function addMonths(s: string, n: number) { const x = d0(s); x.setDate(1); x.setMonth(x.getMonth() + n); return todayStr(x); }
function weekStart(s: string) { const x = d0(s); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return todayStr(x); }
function monthStart(s: string) { return s.slice(0, 8) + "01"; }
function monthGrid(s: string) { return Array.from({ length: 42 }, (_, i) => addDays(weekStart(monthStart(s)), i)); }
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const title = (s: string) => cap(d0(s).toLocaleDateString("pt-PT", { weekday: "long", day: "numeric", month: "long" }));
const monthTitle = (s: string) => cap(d0(s).toLocaleDateString("pt-PT", { month: "long", year: "numeric" }));
const dateOf = (iso: string) => todayStr(new Date(iso));
const tlabel = (tables: Table[], id: string | null) => tables.find((t) => t.id === id)?.label;

function useNow() { const [n, setN] = useState(() => Date.now()); useEffect(() => { const i = setInterval(() => setN(Date.now()), 30000); return () => clearInterval(i); }, []); return n; }

export function ReservationCalendar({ initialView = "day", initialNew = false, canEditRoom, sidebarFooter }: { initialView?: CalView; initialNew?: boolean; canEditRoom: boolean; sidebarFooter?: ReactNode }) {
  const [date, setDate] = useState(todayStr());
  const [view, setView] = useState<CalView>(initialView);
  const [miniMonth, setMiniMonth] = useState(monthStart(todayStr()));
  const [zoneSel, setZoneSel] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(110);
  const [newOpen, setNewOpen] = useState<{ tableId?: string | undefined; walkin?: boolean | undefined } | null>(initialNew ? {} : null);
  const [editing, setEditing] = useState<Res | null>(null);
  const [q, setQ] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const now = useNow();
  const [fitH, setFitH] = useState(700);
  useEffect(() => {
    const fit = () => { const el = rootRef.current; if (!el) return; const main = el.closest("main"); const pb = main ? parseFloat(getComputedStyle(main).paddingBottom) : 24; setFitH(Math.max(0, Math.floor(window.innerHeight - el.getBoundingClientRect().top - pb))); };
    fit(); window.addEventListener("resize", fit); return () => window.removeEventListener("resize", fit);
  }, []);
  const qc = useQueryClient();
  const { restaurant: rest } = useRestaurant();
  const { r, zones, tables, res } = useResData(date);
  const simple = r.booking_simple_mode;
  useEffect(() => { if (simple && view === "rooms") setView("agenda"); }, [simple, view]);
  useEffect(() => { setMiniMonth(monthStart(date)); }, [date]);

  const ms = monthStart(view === "month" ? date : miniMonth);
  const monthRes = useResRange(d0(weekStart(ms)).toISOString(), d0(addDays(weekStart(ms), 42)).toISOString(), `grid-${ms}`).data ?? [];
  const ws = weekStart(date);
  const weekRes = useResRange(d0(ws).toISOString(), d0(addDays(ws, 7)).toISOString(), `week-${ws}`).data ?? [];
  const [eventTarget, setEventTarget] = useState<EventTarget | null>(null);
  const eventsFrom = weekStart(monthStart(date));
  const events = useCalendarEvents(r.id, d0(eventsFrom).toISOString(), d0(addDays(eventsFrom, 42)).toISOString()).data ?? [];
  const openEvent = (event: CalendarEvent) => setEventTarget({ event, date });
  const ordersCount = useQuery({ queryKey: ["orders-count", r.id], refetchInterval: 30000, queryFn: async () => (await supabase.from("table_orders").select("id", { count: "exact", head: true }).eq("restaurant_id", r.id).eq("cleared", false)).count ?? 0 }).data ?? 0;
  const term = q.trim().replace(/[%,()*\\]/g, "");
  const remote = useQuery({ enabled: term.length >= 2, queryKey: ["res-search", r.id, term], queryFn: async () => (await supabase.from("reservations").select("*").eq("restaurant_id", r.id).or(`name.ilike.%${term}%,phone.ilike.%${term}%,email.ilike.%${term}%`).order("starts_at", { ascending: false }).limit(20)).data ?? [] }).data ?? [];

  const activeTables = simple ? [] : tables.filter((t) => t.active);
  const shownTables = activeTables.filter((t) => !zoneSel.length || (t.zone_id && zoneSel.includes(t.zone_id)));
  const inZone = (x: Res) => simple || !zoneSel.length || !x.table_id || shownTables.some((t) => t.id === x.table_id);
  const dayRes = res.filter(inZone);
  const live = dayRes.filter((x) => isBlocking(x.status));
  const covers = live.reduce((a, x) => a + x.party, 0);
  const seats = shownTables.reduce((a, t) => a + t.seats, 0);
  const occ = seats ? Math.min(100, Math.round((covers / seats) * 100)) : 0;
  const openH = r.booking_open ? Number(r.booking_open.slice(0, 2)) : 0;
  const closeH = r.booking_close ? Math.min(24, Number(r.booking_close.slice(0, 2)) + Math.ceil(r.meal_minutes / 60) + 1) : 24;
  const { slots, peak } = occupancySlots(dayRes, seats, d0(date).getTime(), openH, closeH);
  const conflicts = useMemo(() => simple ? new Map<string, { overlap: boolean; capacity: boolean }>() : findConflicts(res, tables, r.buffer_minutes), [simple, res, tables, r.buffer_minutes]);
  const all = useMemo(() => { const m = new Map<string, Res>(); for (const x of [...monthRes, ...weekRes, ...remote, ...res]) m.set(x.id, x); return m; }, [monthRes, weekRes, remote, res]);
  const selected = selectedId ? all.get(selectedId) ?? null : null;
  const results = term ? [...all.values()].filter((x) => matchesSearch(x, term)).sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at)).slice(0, 8) : [];

  const inv = () => { qc.invalidateQueries({ queryKey: ["pending-reservations", r.id] }); qc.invalidateQueries({ queryKey: ["reservations", r.id] }); qc.invalidateQueries({ queryKey: ["reservations-range", r.id] }); qc.invalidateQueries({ queryKey: ["res-search", r.id] }); };
  async function setStatus(id: string, status: string) {
    const { error } = status === "confirmed" && all.get(id)?.status === "pending"
      ? await supabase.rpc("review_reservation", { _id: id, _accept: true })
      : await supabase.from("reservations").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (status === "confirmed") emailReservationConfirmed(id);
    inv(); toast.success(STATUS_LABEL[status as ResStatus] ?? "Atualizada");
  }
  async function move(x: Res, tableId: string | null, start: number, end: number) {
    const sameDay = res.some((y) => y.id === x.id) ? res : [...res, x];
    if (simple) tableId = null;
    const p = simple ? null : moveProblem(sameDay, tables, x.id, tableId, start, end, r.buffer_minutes);
    if (p) { toast.error(PROBLEM[p]); return false; }
    const { error } = await supabase.rpc("reschedule_reservation", { _id: x.id, _start: new Date(start).toISOString(), _end: new Date(end).toISOString(), ...(tableId ? { _table_id: tableId } : {}) });
    if (error) { toast.error(resError(error.message)); return false; }
    inv(); toast.success(`${x.name} · ${hhmm(new Date(start).toISOString())}${tableId ? ` · Mesa ${tlabel(tables, tableId)}` : ""}`); return true;
  }
  function pick(x: Res) { setDate(dateOf(x.starts_at)); setSelectedId(x.id); setQ(""); if (view !== "agenda") setView("day"); }
  const counts = { confirmed: 0, pending: 0, walkin: 0 } as Record<string, number>;
  for (const x of live) { const k = resKind(x); counts[k === "seated" ? "confirmed" : k] = (counts[k === "seated" ? "confirmed" : k] ?? 0) + 1; }

  return (
    <div ref={rootRef} className="res-cal grid gap-4 bg-background lg:h-(--fit-h) lg:grid-cols-[236px_minmax(0,1fr)] lg:overflow-hidden" style={{ "--fit-h": `${fitH}px` } as CSSProperties} data-has-detail={selected ? "true" : undefined}>
      {/* Sidebar */}
      <div className="flex min-h-0 flex-col gap-4">
        <aside className="dash-card flex min-h-0 flex-col gap-5 overflow-y-auto p-4">
        <div className="flex items-center justify-between">
          <Button variant="outline" size="sm" className="rounded-xl" onClick={() => setDate(todayStr())}>Hoje</Button>
          <div className="flex gap-1">
            <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Anterior" onClick={() => setDate(view === "month" ? addMonths(date, -1) : addDays(date, view === "week" ? -7 : -1))}><ChevronLeft className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Seguinte" onClick={() => setDate(view === "month" ? addMonths(date, 1) : addDays(date, view === "week" ? 7 : 1))}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
        <MiniCalendar month={miniMonth} date={date} res={monthRes.filter(inZone)} seats={seats} openH={openH} closeH={closeH} openDays={[...new Set(normalizeHoursEntries((r as { hours?: unknown }).hours).flatMap((e) => e.days))]} onMonth={setMiniMonth} onPick={(d) => { setDate(d); if (view === "rooms") return; }} />
        <nav className="space-y-0.5 text-sm" aria-label="Atalhos">
          <div className="flex items-center gap-3 rounded-xl bg-muted/70 px-3 py-2 font-medium"><CalendarDays className="h-4 w-4" /><span className="flex-1">Reservas</span><span className="tabular-nums text-muted-foreground">{live.length}</span></div>
          <AddEventButton onClick={() => setEventTarget({ date })} />
          <Link to="/dashboard/orders" className="flex items-center gap-3 rounded-xl px-3 py-2 text-foreground/80 hover:bg-muted/50"><ClipboardList className="h-4 w-4" /><span className="flex-1">Pedidos de mesa</span><span className="tabular-nums text-muted-foreground">{ordersCount}</span></Link>
        </nav>
        {!simple && <div>
          <button type="button" className="flex w-full items-center justify-between text-sm font-semibold" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}>Filtros<ChevronDown className={`h-4 w-4 transition-transform ${filtersOpen ? "rotate-180" : ""}`} /></button>
          {filtersOpen && (
            <div className="mt-3 space-y-2.5 text-sm">
              <label className="flex items-center gap-2.5"><input type="checkbox" className="h-4 w-4 accent-[var(--primary)]" checked={!zoneSel.length} onChange={() => setZoneSel([])} />Todas as salas</label>
              {zones.map((z) => <label key={z.id} className="flex items-center gap-2.5"><input type="checkbox" className="h-4 w-4 accent-[var(--primary)]" checked={zoneSel.includes(z.id)} onChange={(e) => setZoneSel(e.target.checked ? [...zoneSel, z.id] : zoneSel.filter((x) => x !== z.id))} />{z.name}</label>)}
              {!zones.length && <p className="text-xs text-muted-foreground">Sem salas criadas.</p>}
            </div>
          )}
        </div>
        }
        {sidebarFooter && <div className="mt-auto flex flex-col gap-2">{sidebarFooter}</div>}
        </aside>
      </div>

      <div className={`grid min-h-0 min-w-0 gap-4 ${selected ? "xl:grid-cols-[minmax(0,1fr)_300px]" : ""}`}>
        <div className="flex min-h-0 min-w-0 flex-col gap-4">
          {/* Header */}
          <header className="res-cal-head dash-card flex shrink-0 flex-wrap items-center gap-2 px-3 py-1.5 pl-4 sm:flex-nowrap">
            <label className="relative flex min-w-0 cursor-pointer items-center gap-1.5 text-lg font-semibold tracking-tight sm:shrink">
              <span className="min-w-0 truncate">{view === "month" ? monthTitle(date) : view === "week" ? `Semana de ${d0(ws).toLocaleDateString("pt-PT", { day: "numeric", month: "short" })}` : title(date)}</span><ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Escolher data" />
            </label>
            <div className="relative order-last w-full sm:order-none sm:ml-auto sm:w-64 sm:min-w-[120px] sm:shrink">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cliente, telefone ou nº reserva" aria-label="Procurar reservas" className="h-9 rounded-xl border-0 bg-transparent pl-9 shadow-none focus-visible:ring-0" style={{ background: "transparent", border: "none", boxShadow: "none" }} />
              {term && (
                <div className="absolute left-0 right-0 top-11 z-40 overflow-hidden rounded-xl border bg-popover shadow-lg">
                  {!results.length ? <p className="p-3 text-sm text-muted-foreground">Sem resultados</p> : results.map((x) => (
                    <button key={x.id} type="button" onClick={() => pick(x)} className="flex w-full items-center gap-3 border-b px-3 py-2 text-left text-sm last:border-0">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${DOT_CLS[resKind(x)]}`} />
                      <span className="min-w-0 flex-1"><span className="block truncate font-medium">{x.name} · {x.party} pax</span><span className="block truncate text-xs text-muted-foreground">{d0(dateOf(x.starts_at)).toLocaleDateString("pt-PT", { day: "numeric", month: "short" })} {hhmm(x.starts_at)}{x.phone ? ` · ${x.phone}` : ""} · #{x.id.slice(0, 6)}</span></span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1 p-1" role="tablist" aria-label="Vista do calendário">
              {VIEWS.filter(([key]) => !simple || key !== "rooms").map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)} className={`rounded-lg px-3 py-1.5 text-sm ${view === k ? "font-semibold" : "text-muted-foreground"}`} style={view === k ? { color: "var(--foreground)", fontWeight: 700 } : { color: "var(--muted-foreground)" }}>{l}</button>)}
            </div>
          </header>

          {/* KPIs */}
          <div className={`grid shrink-0 items-center gap-3 ${selected ? "" : "lg:grid-cols-[minmax(0,3fr)_minmax(180px,2fr)]"}`}>
          <div className="dash-card flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
            <Kpi icon={<CalendarDays className="h-4 w-4" />} value={live.length} label={date === todayStr() ? "Reservas hoje" : "Reservas"} />
            <Sep />
            <Kpi icon={<Users className="h-4 w-4" />} value={covers} label="Pessoas" />
            <Sep />
            {!simple && <>
            <div className="flex items-center gap-2.5">
              <Donut pct={occ} />
              <div><p className="text-lg font-semibold tabular-nums leading-none">{occ}%</p><p className="mt-1 text-[11px] text-muted-foreground">Ocupação prevista</p></div>
            </div>
            {!selected && <div className="flex min-w-[180px] flex-1 items-center gap-3" aria-label="Ocupação ao longo do dia">
              <div className="flex h-8 min-w-0 flex-1 items-end gap-[3px]">{slots.map((s) => <span key={s.t} className={`min-w-[3px] flex-1 rounded-sm ${s.t === peak.t && s.pct ? "bg-primary" : "bg-res-confirmed-edge/50"}`} style={{ height: `${Math.max(8, s.pct)}%` }} title={`${hhmm(new Date(s.t).toISOString())} · ${s.pct}%`} />)}</div>
              <div className="shrink-0 text-right"><p className="text-[11px] text-muted-foreground">Pico {peak.pct ? hhmm(new Date(peak.t).toISOString()) : "—"}</p><p className="text-sm font-semibold tabular-nums leading-tight">{peak.pct}%</p></div>
            </div>}
            </>}
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <Button data-button-fill="action" className="h-14 w-full justify-start gap-3 rounded-lg px-5 text-base font-semibold" onClick={() => setNewOpen({})}><Plus className="size-6! text-muted-foreground" strokeWidth={1.75} />Nova reserva</Button>
            <Button data-button-fill="action" className="h-14 w-full justify-start gap-3 rounded-lg px-5 text-base font-semibold" onClick={() => setNewOpen({ walkin: true })}><Armchair className="size-6! text-muted-foreground" strokeWidth={1.75} />Walk-in</Button>
          </div>
          </div>

          {/* Body */}
          <div className={`flex min-h-0 flex-1 flex-col ${view === "day" && !simple ? "overflow-hidden" : "overflow-auto"}`}>
          {view !== "week" && view !== "month" && <EventChips events={events} date={date} onOpen={openEvent} />}
          {view === "day" && !simple && <DayTimeline date={date} tables={shownTables} res={dayRes} openH={openH} closeH={closeH} zoom={zoom} setZoom={setZoom} now={now} selectedId={selectedId} conflicts={conflicts} counts={counts} onSelect={setSelectedId} onCreate={(tableId) => setNewOpen({ tableId })} onMove={move} />}
          {view === "week" && <WeekView events={events} onEvent={openEvent} start={ws} res={weekRes.filter(inZone)} tables={simple ? [] : tables} selectedId={selectedId} onDay={(d) => { setDate(d); setView("day"); }} onSelect={(x) => setSelectedId(x.id)} />}
          {view === "month" && <MonthView events={events} onEvent={openEvent} date={date} res={monthRes.filter(inZone)} seats={seats} onDay={(d) => { setDate(d); setView("day"); }} />}
          {(view === "agenda" || (simple && view === "day")) && <AgendaView res={dayRes} tables={activeTables} conflicts={conflicts} selectedId={selectedId} onSelect={(x) => setSelectedId(x.id)} onNew={() => setNewOpen({})} />}
          {view === "rooms" && <div className="dash-card p-4"><FloorPlan date={date} live={date === todayStr()} onBook={(tableId) => setNewOpen({ tableId })} /></div>}
          </div>
        </div>

        {selected && <Details x={selected} tables={activeTables} dayRes={dateOf(selected.starts_at) === date ? res : [...res, selected]} conflict={conflicts.get(selected.id)} buffer={r.buffer_minutes} onClose={() => setSelectedId(null)} onEdit={() => setEditing(selected)} onStatus={setStatus} onMove={move} />}
      </div>

      <EventDialog restaurantId={r.id} target={eventTarget} onClose={() => setEventTarget(null)} />
      {newOpen && <NewReservation date={date} tableId={newOpen.tableId} walkin={newOpen.walkin} onClose={() => { setNewOpen(null); inv(); }} />}
      {editing && <EditReservation x={editing} tables={activeTables} restaurantId={rest.id} onClose={() => setEditing(null)} onSaved={inv} onMove={move} />}
    </div>
  );
}

function Kpi({ icon, value, label }: { icon: ReactNode; value: ReactNode; label: string }) {
  return <div className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-full bg-muted text-muted-foreground">{icon}</span><div><p className="text-lg font-semibold tabular-nums leading-none">{value}</p><p className="mt-1 text-[11px] text-muted-foreground">{label}</p></div></div>;
}
const Sep = () => <span className="hidden h-8 w-px shrink-0 bg-border sm:block" aria-hidden />;
function Donut({ pct }: { pct: number }) {
  const c = 2 * Math.PI * 16;
  return <svg viewBox="0 0 40 40" className="h-9 w-9 -rotate-90" aria-hidden><circle cx="20" cy="20" r="16" fill="none" strokeWidth="5" className="stroke-muted" /><circle cx="20" cy="20" r="16" fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-primary transition-all" strokeDasharray={`${(pct / 100) * c} ${c}`} /></svg>;
}

function MiniCalendar({ month, date, res, seats, openH, closeH, openDays, onMonth, onPick }: { month: string; date: string; res: Res[]; seats: number; openH: number; closeH: number; openDays: number[]; onMonth: (m: string) => void; onPick: (d: string) => void }) {
  const byDay = new Map<string, Res[]>();
  for (const x of res) { const k = dateOf(x.starts_at); byDay.set(k, [...(byDay.get(k) ?? []), x]); }
  const LOAD_CLS = { free: "text-st-free", busy: "text-st-reserved", full: "text-destructive", closed: "text-muted-foreground/50" };
  const today = todayStr();
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold">{monthTitle(month)}</span>
        <div className="flex">
          <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Mês anterior" onClick={() => onMonth(addMonths(month, -1))}><ChevronLeft className="h-3.5 w-3.5" /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Mês seguinte" onClick={() => onMonth(addMonths(month, 1))}><ChevronRight className="h-3.5 w-3.5" /></Button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center text-[11px] text-muted-foreground">{WD.map((d, i) => <span key={i} className="py-1">{d}</span>)}</div>
      <div className="grid grid-cols-7 text-center text-[13px]">
        {monthGrid(month).map((d) => {
          const out = d.slice(0, 7) !== month.slice(0, 7), sel = d === date;
          const load = dayLoad(byDay.get(d) ?? [], seats, d0(d).getTime(), openH, closeH, ((d0(d).getDay() + 6) % 7) + 1, openDays);
          return (
            <button key={d} type="button" onClick={() => onPick(d)} aria-label={title(d)} aria-current={sel ? "date" : undefined} className="grid h-8 place-items-center">
              <span className={`grid h-7 w-7 place-items-center rounded-md font-medium ${sel ? "bg-destructive font-bold text-destructive-foreground" : LOAD_CLS[load]} ${d === today && !sel ? "underline underline-offset-2" : ""} ${out ? "opacity-40" : ""}`}>
                {Number(d.slice(8))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

type Drag = { id: string; x0: number; y0: number; dx: number; dy: number; moved: boolean };
function DayTimeline({ date, tables, res, openH, closeH, zoom, setZoom, now, selectedId, conflicts, counts, onSelect, onCreate, onMove }: {
  date: string; tables: Table[]; res: Res[]; openH: number; closeH: number; zoom: number; setZoom: (z: number) => void; now: number; selectedId: string | null;
  conflicts: Map<string, { overlap: boolean; capacity: boolean }>; counts: Record<string, number>;
  onSelect: (id: string) => void; onCreate: (tableId?: string) => void; onMove: (x: Res, tableId: string | null, start: number, end: number) => Promise<boolean>;
}) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const shown = res.filter((x) => x.status !== "cancelled" && x.status !== "no_show");
  const day = d0(date).getTime();
  const minH = Math.min(openH, ...shown.map((x) => new Date(x.starts_at).getHours()));
  const maxH = Math.max(closeH, ...shown.map((x) => Math.min(24, new Date(x.ends_at).getHours() + 1)));
  const hours = Array.from({ length: Math.max(1, maxH - minH) }, (_, i) => minH + i);
  const base = day + minH * 3600000;
  const px = (ms: number) => ((ms - base) / 3600000) * zoom;
  const width = hours.length * zoom;
  const rows: { id: string | null; label: string; cap: string }[] = [
    ...(shown.some((x) => !x.table_id) ? [{ id: null, label: "Sem mesa", cap: "" }] : []),
    ...tables.map((t) => ({ id: t.id, label: t.label, cap: `${t.min_seats === t.max_seats ? t.max_seats : `${t.min_seats}–${t.max_seats}`} pax` })),
  ];
  const nowX = px(now);
  const showNow = date === todayStr(new Date(now)) && nowX >= 0 && nowX <= width;
  useEffect(() => { if (showNow && scroller.current) scroller.current.scrollLeft = Math.max(0, nowX - 240); }, [date]); // eslint-disable-line react-hooks/exhaustive-deps

  const snapDx = (dx: number) => (snapMinutes((dx / zoom) * 60) / 60) * zoom;
  function up(x: Res, rowIdx: number) {
    const d = drag; setDrag(null);
    if (!d || d.id !== x.id) return;
    if (!d.moved) return onSelect(x.id);
    const mins = snapMinutes((d.dx / zoom) * 60);
    const target = rows[Math.max(0, Math.min(rows.length - 1, rowIdx + Math.round(d.dy / ROW)))];
    if (!target) return;
    if (!mins && target.id === x.table_id) return;
    void onMove(x, target.id, Date.parse(x.starts_at) + mins * 60000, Date.parse(x.ends_at) + mins * 60000);
  }

  if (!rows.length) return <div className="dash-card p-8 text-center text-sm text-muted-foreground">Sem mesas nesta sala. Adicione-as na página Salas.</div>;
  return (
    <div className="dash-card flex max-h-full min-h-0 flex-1 flex-col overflow-hidden">
      <div ref={scroller} className="min-h-0 flex-1 overflow-auto max-lg:max-h-[70vh] overscroll-contain" data-testid="res-timeline">
        <div className="relative" style={{ width: LABEL_W + width, minWidth: "100%" }}>
          {/* hour header */}
          <div className="sticky top-0 z-20 flex border-b bg-card" style={{ height: 40 }}>
            <div className="sticky left-0 z-10 flex shrink-0 items-center bg-card px-4 text-sm font-semibold" style={{ width: LABEL_W }}>Mesas ({tables.length})</div>
            <div className="relative" style={{ width }}>
              {hours.map((h, i) => <span key={h} className="absolute top-3 -translate-x-1/2 text-xs tabular-nums text-muted-foreground" style={{ left: i * zoom + (i === 0 ? 18 : 0) }}>{String(h).padStart(2, "0")}:00</span>)}
              {showNow && <span className="absolute top-2 z-10 -translate-x-1/2 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold tabular-nums text-primary-foreground" style={{ left: nowX }}>{hhmm(new Date(now).toISOString())}</span>}
            </div>
          </div>
          {rows.map((row, ri) => (
            <div key={row.id ?? "none"} className="flex border-b border-border/60 last:border-0" style={{ height: ROW }}>
              <div className="sticky left-0 z-10 flex shrink-0 items-center gap-2 border-r bg-card px-4 text-sm" style={{ width: LABEL_W }}>
                {row.id ? <Armchair className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /> : <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-st-reserved" />}
                <span className="truncate font-semibold">{row.label}</span><span className="ml-auto shrink-0 text-[11px] text-muted-foreground">{row.cap}</span>
              </div>
              <div className="relative" style={{ width }} onDoubleClick={(e) => { if (e.target === e.currentTarget && row.id) onCreate(row.id); }} title={row.id ? "Duplo clique para reservar" : undefined}>
                {hours.map((h, i) => <span key={h} className="pointer-events-none absolute inset-y-0 border-l border-border/50" style={{ left: i * zoom }} />)}
                {shown.filter((x) => (row.id ? x.table_id === row.id : !x.table_id)).map((x) => {
                  const left = px(Date.parse(x.starts_at)), w = Math.max(28, px(Date.parse(x.ends_at)) - left);
                  const c = conflicts.get(x.id), k = resKind(x), me = drag?.id === x.id;
                  return (
                    <div key={x.id} tabIndex={0} aria-label={`${x.name}, ${x.party} pessoas, ${hhmm(x.starts_at)} – ${hhmm(x.ends_at)}, ${STATUS_LABEL[x.status as ResStatus] ?? x.status}`} data-testid="res-block"
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(x.id); } }}
                      onPointerDown={(e) => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); setDrag({ id: x.id, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, moved: false }); }}
                      onPointerMove={(e) => { if (!me || !drag) return; const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0; setDrag({ ...drag, dx, dy, moved: drag.moved || Math.abs(dx) > 4 || Math.abs(dy) > 4 }); }}
                      onPointerUp={() => up(x, ri)} onPointerCancel={() => setDrag(null)}
                      className={`absolute top-1 bottom-1 cursor-grab touch-none select-none overflow-hidden rounded-md border px-2 py-0.5 text-[11px] leading-tight text-foreground outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring ${KIND_CLS[k]} ${selectedId === x.id ? "ring-2 ring-primary" : ""} ${c ? "ring-2 ring-destructive" : ""} ${me && drag?.moved ? "z-30 cursor-grabbing shadow-lg opacity-90" : "z-[1]"}`}
                      style={{ left, width: w, transform: me && drag?.moved ? `translate(${snapDx(drag.dx)}px, ${Math.round(drag.dy / ROW) * ROW}px)` : undefined }}>
                      <p className="flex items-center gap-1 truncate font-semibold">{c && <AlertTriangle className="h-3 w-3 shrink-0 text-destructive" />}{k === "pending" && <Clock className="h-3 w-3 shrink-0" />}{k === "walkin" ? "Walk-in" : x.name} · {x.party} pax</p>
                      <p className="truncate tabular-nums opacity-75">{me && drag?.moved ? hhmm(new Date(Date.parse(x.starts_at) + snapMinutes((drag.dx / zoom) * 60) * 60000).toISOString()) : hhmm(x.starts_at)} – {hhmm(x.ends_at)}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          {showNow && <span className="pointer-events-none absolute bottom-0 z-[15] w-0.5 bg-primary" style={{ left: LABEL_W + nowX - 1, top: 40 }} aria-hidden />}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-5 border-t px-4 py-2.5 text-xs text-muted-foreground">
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-res-confirmed border border-res-confirmed-edge" />Confirmada ({counts["confirmed"] ?? 0})</span>
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-res-pending border border-res-pending-edge" />A confirmar ({counts["pending"] ?? 0})</span>
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-res-walkin border border-res-walkin-edge" />Walk-in ({counts["walkin"] ?? 0})</span>
        <span className="hidden md:inline">Arraste para mudar hora ou mesa · duplo clique numa linha para reservar</span>
        <div className="ml-auto flex items-center gap-2">
          <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Reduzir zoom" onClick={() => setZoom(Math.max(50, zoom - 20))}><Minus className="h-3.5 w-3.5" /></Button>
          <input type="range" min={50} max={260} step={10} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="Zoom" className="w-24 accent-[var(--primary)]" />
          <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Aumentar zoom" onClick={() => setZoom(Math.min(260, zoom + 20))}><Plus className="h-3.5 w-3.5" /></Button>
        </div>
      </div>
    </div>
  );
}

function WeekView({ events, onEvent, start, res, tables, selectedId, onDay, onSelect }: { events: CalendarEvent[]; onEvent: (e: CalendarEvent) => void; start: string; res: Res[]; tables: Table[]; selectedId: string | null; onDay: (d: string) => void; onSelect: (x: Res) => void }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const today = todayStr();
  return (
    <div className="dash-card grid min-h-[420px] grid-cols-1 divide-y overflow-hidden sm:grid-cols-7 sm:divide-x sm:divide-y-0">
      {days.map((d) => {
        const items = res.filter((x) => dateOf(x.starts_at) === d && x.status !== "cancelled");
        const live = items.filter((x) => isBlocking(x.status));
        return (
          <div key={d} className="flex min-w-0 flex-col">
            <button type="button" onClick={() => onDay(d)} className="border-b px-3 py-2 text-left">
              <span className={`block text-xs capitalize ${d === today ? "font-semibold text-primary" : "text-muted-foreground"}`}>{d0(d).toLocaleDateString("pt-PT", { weekday: "short" })}</span>
              <span className="block text-lg font-semibold">{Number(d.slice(8))}</span>
              <span className="block text-[11px] text-muted-foreground">{live.length} res · {live.reduce((a, x) => a + x.party, 0)} pax</span>
            </button>
            <div className="flex-1 space-y-1.5 p-2">
              <EventChips compact events={events} date={d} onOpen={onEvent} />
              {items.map((x) => (
                <div key={x.id} tabIndex={0} onClick={() => onSelect(x)} onKeyDown={(e) => e.key === "Enter" && onSelect(x)} className={`cursor-pointer rounded-md border px-2 py-1 text-[11px] leading-tight ${KIND_CLS[resKind(x)]} ${selectedId === x.id ? "ring-2 ring-primary" : ""}`}>
                  <p className="truncate font-semibold">{hhmm(x.starts_at)} {x.name}</p>
                  <p className="truncate opacity-75">{x.party} pax{tlabel(tables, x.table_id) ? ` · Mesa ${tlabel(tables, x.table_id)}` : ""}</p>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MonthView({ events, onEvent, date, res, seats, onDay }: { events: CalendarEvent[]; onEvent: (e: CalendarEvent) => void; date: string; res: Res[]; seats: number; onDay: (d: string) => void }) {
  const today = todayStr();
  return (
    <div className="dash-card overflow-hidden">
      <div className="grid grid-cols-7 border-b text-center text-xs text-muted-foreground">{["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((d) => <span key={d} className="py-2">{d}</span>)}</div>
      <div className="grid grid-cols-7">
        {monthGrid(date).map((d) => {
          const live = res.filter((x) => dateOf(x.starts_at) === d && isBlocking(x.status));
          const pax = live.reduce((a, x) => a + x.party, 0), pct = seats ? Math.min(100, Math.round((pax / seats) * 100)) : 0;
          const out = d.slice(0, 7) !== date.slice(0, 7);
          return (
            <button key={d} type="button" onClick={() => onDay(d)} aria-label={`${title(d)}: ${live.length} reservas`} className={`flex min-h-[92px] flex-col items-start gap-1 border-b border-r p-2 text-left ${out ? "opacity-40" : ""}`}>
              <span className={`text-sm ${d === today ? "font-bold text-primary" : d === date ? "font-bold" : ""}`}>{Number(d.slice(8))}</span>
              <EventChips compact events={events} date={d} onOpen={onEvent} />
              {live.length > 0 && <><span className="text-xs font-medium">{live.length} reservas</span><span className="text-[11px] text-muted-foreground">{pax} pessoas</span><span className="mt-auto h-1 w-full overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></span></>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function AgendaView({ res, tables, conflicts, selectedId, onSelect, onNew }: { res: Res[]; tables: Table[]; conflicts: Map<string, { overlap: boolean; capacity: boolean }>; selectedId: string | null; onSelect: (x: Res) => void; onNew: () => void }) {
  const { restaurant: venue } = useRestaurant();
  const groups = res.reduce<Record<string, Res[]>>((g, x) => { const h = hhmm(x.starts_at).slice(0, 2) + ":00"; (g[h] ||= []).push(x); return g; }, {});
  if (!res.length) return <div className="dash-card flex flex-col items-center gap-3 p-12 text-center"><CalendarDays className="h-6 w-6 text-muted-foreground" /><p className="font-medium">Sem reservas neste dia</p><Button size="sm" variant="outline" className="rounded-xl" onClick={onNew}><Plus className="h-4 w-4" />Criar reserva</Button></div>;
  return (
    <div className="dash-card space-y-5 p-4">
      {Object.entries(groups).map(([h, items]) => (
        <section key={h}>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-muted-foreground"><Clock className="h-3.5 w-3.5" />{h}<span className="h-px flex-1 bg-border" />{items.reduce((a, x) => a + x.party, 0)} pax</div>
          <div className="divide-y rounded-xl border">
            {items.map((x) => (
              <div key={x.id} tabIndex={0} onClick={() => onSelect(x)} onKeyDown={(e) => e.key === "Enter" && onSelect(x)} className={`flex cursor-pointer flex-wrap items-center gap-3 p-3 text-sm hover:bg-muted/40 ${selectedId === x.id ? "bg-muted/50" : ""}`}>
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT_CLS[resKind(x)]}`} />
                <span className="w-24 tabular-nums">{hhmm(x.starts_at)}{!venue.booking_simple_mode && ` – ${hhmm(x.ends_at)}`}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{x.name} <span className="font-normal text-muted-foreground">· {x.party} pax</span></span>
                {conflicts.has(x.id) && <AlertTriangle className="h-4 w-4 text-destructive" aria-label="Conflito" />}
                {!venue.booking_simple_mode && <span className="text-xs text-muted-foreground">{tlabel(tables, x.table_id) ? `Mesa ${tlabel(tables, x.table_id)}` : "Sem mesa"}</span>}
                <span className="w-28 text-right text-xs text-muted-foreground">{STATUS_LABEL[x.status as ResStatus] ?? x.status}</span>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function Details({ x, tables, dayRes, conflict, buffer, onClose, onEdit, onStatus, onMove }: {
  x: Res; tables: Table[]; dayRes: Res[]; conflict?: { overlap: boolean; capacity: boolean } | undefined; buffer: number;
  onClose: () => void; onEdit: () => void; onStatus: (id: string, s: string) => void; onMove: (x: Res, t: string | null, s: number, e: number) => Promise<boolean>;
}) {
  const { restaurant: venue } = useRestaurant();
  const [reassign, setReassign] = useState(false);
  useEffect(() => setReassign(false), [x.id]);
  const label = tlabel(tables, x.table_id);
  const s = Date.parse(x.starts_at), e = Date.parse(x.ends_at);
  const isToday = dateOf(x.starts_at) === todayStr();
  const contact = x.phone ? `tel:${x.phone.replace(/\s/g, "")}` : x.email ? `mailto:${x.email}` : null;
  return (
    <aside className="dash-card flex max-h-full min-h-0 flex-col gap-4 self-start overflow-y-auto p-5" aria-label="Detalhes da reserva">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-muted"><Users className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold">{venue.booking_simple_mode ? x.name : label ? `Mesa ${label}` : "Sem mesa"}</p>
          <span className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${KIND_CLS[resKind(x)]}`}>{x.source === "walk_in" ? "Walk-in · " : ""}{STATUS_LABEL[x.status as ResStatus] ?? x.status}</span>
        </div>
        <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Fechar detalhes" onClick={onClose}><X className="h-4 w-4" /></Button>
      </div>
      <div className="space-y-2.5 border-b pb-4 text-sm">
        <p className="flex items-center gap-3"><CalendarDays className="h-4 w-4 text-muted-foreground" />{isToday ? "Hoje" : d0(dateOf(x.starts_at)).toLocaleDateString("pt-PT", { day: "numeric", month: "short" })}, {hhmm(x.starts_at)}{!venue.booking_simple_mode && ` – ${hhmm(x.ends_at)}`}</p>
        <p className="flex items-center gap-3"><Users className="h-4 w-4 text-muted-foreground" />{x.party} pessoas</p>
      </div>
      <div className="space-y-2.5 text-sm">
        <p className="flex items-center gap-3"><UserRound className="h-4 w-4 text-muted-foreground" />{x.name}</p>
        {x.phone && <a href={`tel:${x.phone.replace(/\s/g, "")}`} className="flex items-center gap-3 hover:underline"><Phone className="h-4 w-4 text-muted-foreground" />{x.phone}</a>}
        {x.email && <a href={`mailto:${x.email}`} className="flex min-w-0 items-center gap-3 hover:underline"><Mail className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="truncate">{x.email}</span></a>}
        <p className="text-xs text-muted-foreground">Reserva #{x.id.slice(0, 6)} · {x.source === "online" ? "Online" : x.source === "walk_in" ? "Walk-in" : "Equipa"}</p>
      </div>
      {x.notes && <p className="flex items-start gap-3 rounded-xl border bg-muted/40 p-3 text-sm"><StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />{x.notes}</p>}
      {conflict && <div className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><div>{conflict.overlap && <p>Sobrepõe-se a outra reserva nesta mesa.</p>}{conflict.capacity && <p>O grupo excede a capacidade da mesa.</p>}</div></div>}
      <div className="flex flex-wrap gap-1.5">
        {x.status === "pending" && <Button size="sm" variant="outline" className="h-8 rounded-lg" onClick={() => onStatus(x.id, "confirmed")}><Check className="h-3.5 w-3.5" />Confirmar</Button>}
        {(x.status === "pending" || x.status === "confirmed") && <Button size="sm" variant="outline" className="h-8 rounded-lg" onClick={() => onStatus(x.id, "seated")}><Armchair className="h-3.5 w-3.5" />Sentar</Button>}
        {x.status === "seated" && <Button size="sm" variant="outline" className="h-8 rounded-lg" onClick={() => onStatus(x.id, "completed")}><CheckCheck className="h-3.5 w-3.5" />Concluir</Button>}
        {x.status === "confirmed" && Date.now() > s && <Button size="sm" variant="outline" className="h-8 rounded-lg" onClick={() => onStatus(x.id, "no_show")}>Não compareceu</Button>}
      </div>
      <Button variant="outline" className="h-11 rounded-xl" onClick={onEdit}><Pencil className="h-4 w-4" />Editar reserva</Button>
      <div className="grid grid-cols-3 gap-2">
        {!venue.booking_simple_mode && <button type="button" onClick={() => setReassign(!reassign)} aria-expanded={reassign} className="flex flex-col items-center gap-1 rounded-xl border py-2.5 text-xs"><Repeat2 className="h-4 w-4" />Reatribuir</button>}
        <button type="button" disabled={x.status === "cancelled"} onClick={() => { if (confirm(`Cancelar a reserva de ${x.name}?`)) onStatus(x.id, "cancelled"); }} className="flex flex-col items-center gap-1 rounded-xl border py-2.5 text-xs disabled:opacity-40"><Trash2 className="h-4 w-4" />Cancelar</button>
        {contact ? <a href={contact} className="flex flex-col items-center gap-1 rounded-xl border py-2.5 text-xs"><Phone className="h-4 w-4" />Contactar</a> : <span className="flex flex-col items-center gap-1 rounded-xl border py-2.5 text-xs opacity-40"><Phone className="h-4 w-4" />Sem contacto</span>}
      </div>
      {reassign && (
        <div className="space-y-1 rounded-xl border p-2" role="listbox" aria-label="Escolher mesa">
          {tables.map((t) => {
            const p = moveProblem(dayRes, tables, x.id, t.id, s, e, buffer);
            return (
              <button key={t.id} type="button" disabled={t.id === x.table_id} onClick={async () => { if (await onMove(x, t.id, s, e)) setReassign(false); }} className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm disabled:opacity-50">
                <span>Mesa {t.label} <span className="text-xs text-muted-foreground">· {t.max_seats} pax</span></span>
                <span className={`text-xs ${p ? "text-destructive" : "text-st-free"}`}>{t.id === x.table_id ? "Atual" : p === "capacity" ? "Pequena" : p ? "Ocupada" : "Livre"}</span>
              </button>
            );
          })}
        </div>
      )}
    </aside>
  );
}

function EditReservation({ x, tables, restaurantId, onClose, onSaved, onMove }: { x: Res; tables: Table[]; restaurantId: string; onClose: () => void; onSaved: () => void; onMove: (x: Res, t: string | null, s: number, e: number) => Promise<boolean> }) {
  const { restaurant: venue } = useRestaurant();
  const [f, setF] = useState({ date: dateOf(x.starts_at), time: hhmm(x.starts_at), duration: Math.round((Date.parse(x.ends_at) - Date.parse(x.starts_at)) / 60000), party: x.party, name: x.name, phone: x.phone ?? "", email: x.email ?? "", notes: x.notes ?? "", table: x.table_id ?? "", status: x.status });
  const [busy, setBusy] = useState(false);
  void restaurantId;
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (f.name.trim().length < 2) {
      toast.error("Indique o nome do cliente.");
      return;
    }
    if (!Number.isInteger(f.party) || f.party < 1 || (!venue.booking_simple_mode && f.duration < 15)) {
      toast.error("Dados inválidos.");
      return;
    }
    setBusy(true);
    const start = new Date(`${f.date}T${f.time}:00`).getTime(), end = start + f.duration * 60000;
    const { error } = await supabase.from("reservations").update({ name: f.name.trim(), phone: f.phone || null, email: f.email || null, notes: f.notes || null, party: f.party, status: f.status, updated_at: new Date().toISOString() }).eq("id", x.id);
    if (error) {
      setBusy(false);
      toast.error(error.message);
      return;
    }
    const changed = start !== Date.parse(x.starts_at) || end !== Date.parse(x.ends_at) || (f.table || null) !== x.table_id;
    const ok = changed ? await onMove({ ...x, party: f.party, status: f.status }, f.table || null, start, end) : true;
    setBusy(false); onSaved();
    if (ok) { if (!changed) toast.success("Reserva atualizada"); onClose(); }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Editar reserva</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <div><Label htmlFor="er-date">Data</Label><Input id="er-date" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} required /></div>
          <div><Label htmlFor="er-time">Hora</Label><Input id="er-time" type="time" step={900} value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} required /></div>
          {!venue.booking_simple_mode && <div><Label htmlFor="er-dur">Duração (min)</Label><Input id="er-dur" type="number" min={15} step={15} value={f.duration} onChange={(e) => setF({ ...f, duration: Number(e.target.value) })} /></div>}
          <div><Label htmlFor="er-party">Pessoas</Label><Input id="er-party" type="number" min={1} max={venue.booking_simple_mode ? undefined : 99} value={f.party} onChange={(e) => setF({ ...f, party: Number(e.target.value) })} /></div>
          {!venue.booking_simple_mode && <div><Label htmlFor="er-table">Mesa</Label><select id="er-table" className="h-9 w-full rounded-md border bg-card px-2 text-sm" value={f.table} onChange={(e) => setF({ ...f, table: e.target.value })}><option value="">Sem mesa</option>{tables.map((t) => <option key={t.id} value={t.id}>Mesa {t.label} ({t.max_seats} pax){f.party > t.max_seats ? " — pequena" : ""}</option>)}</select></div>}
          <div><Label htmlFor="er-status">Estado</Label><select id="er-status" className="h-9 w-full rounded-md border bg-card px-2 text-sm" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>{RES_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select></div>
          <div className="sm:col-span-2"><Label htmlFor="er-name">Nome</Label><Input id="er-name" value={f.name} maxLength={100} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div><Label htmlFor="er-phone">Telefone</Label><Input id="er-phone" value={f.phone} maxLength={30} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
          <div><Label htmlFor="er-email">Email</Label><Input id="er-email" type="email" value={f.email} maxLength={200} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label htmlFor="er-notes">Notas</Label><Textarea id="er-notes" rows={2} maxLength={500} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></div>
          <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="ghost" onClick={onClose}>Fechar</Button><Button type="submit" variant="outline" disabled={busy}>{busy ? "A guardar…" : "Guardar alterações"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
