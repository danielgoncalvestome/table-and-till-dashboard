import { CalendarDays as CalendarDaysIcon } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Minus, Trash2, Users, Clock, AlertTriangle, ExternalLink, DoorOpen, UserRound, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Panel } from "@/components/dash/ui";
import { supabase } from "@/integrations/supabase/client";
import { useRestaurant } from "@/lib/restaurant";
import { canAccess } from "@/lib/team-rules";
import { FloorPlan } from "@/components/res/FloorPlan";
import { useData, NewReservation } from "@/components/res/RoomShared";
import { Maximize2, Armchair, ChevronLeft, ChevronRight, CalendarCheck, Gauge, Search, LayoutGrid, Rows3, Check, CheckCheck, Phone, Mail, Globe } from "lucide-react";
import { Customers, ResStats, Waitlist } from "@/components/res/Panels";
import { ReservationCalendar } from "@/components/res/ReservationCalendar";
import { BLOCKING, RES_STATUSES, STATUS_LABEL, dayRange, hhmm, isLate, resError, todayStr, type ResStatus } from "@/lib/reservations";
import { isResSection, type ResSection } from "@/lib/reservation-sections";

export const Route = createFileRoute("/_authenticated/dashboard/reservations")({
  head: () => ({ meta: [{ title: "Reservas e mesas — Crumb" }, { name: "description", content: "Gira reservas, mesas e zonas do espaço." }, { property: "og:title", content: "Reservas e mesas — Crumb" }, { property: "og:description", content: "Gira reservas, mesas e zonas do espaço." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  validateSearch: (s: Record<string, unknown>): { nova?: 1; tab?: ResSection } => ({ ...(s.nova ? { nova: 1 as const } : {}), ...(isResSection(s.tab) ? { tab: s.tab } : {}) }),
  component: Reservations,
});

const STATUS_CLS: Record<string, string> = { free: "border-st-free/50 bg-st-free/10", reserved: "border-st-reserved/70 bg-st-reserved/15", seated: "border-st-seated/60 bg-st-seated/10", late: "border-st-reserved bg-st-reserved/30 animate-pulse" };
const CHIP: Record<string, string> = { pending: "bg-st-reserved/15 text-foreground border-st-reserved/40", confirmed: "bg-primary/10 text-primary border-primary/30", seated: "bg-st-seated/10 text-st-seated border-st-seated/30", completed: "bg-muted text-muted-foreground border-border", cancelled: "bg-destructive/10 text-destructive border-destructive/30", no_show: "bg-destructive/10 text-destructive border-destructive/30" };
const DOT: Record<string, string> = { pending: "bg-st-reserved", confirmed: "bg-primary", seated: "bg-st-seated", completed: "bg-muted-foreground", cancelled: "bg-destructive", no_show: "bg-destructive" };

function shiftDate(d: string, n: number) { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return todayStr(x); }
function prettyDate(d: string) { return new Date(d + "T12:00:00").toLocaleDateString("pt-PT", { weekday: "long", day: "numeric", month: "long" }); }

function Reservations() {
  const search = Route.useSearch();
  const tab: ResSection = search.tab ?? "list";
  const [date, setDate] = useState(todayStr());
  const [open, setOpen] = useState<{ tableId?: string } | null>(search.nova ? {} : null);
  const { restaurant: r, refresh } = useRestaurant();
  const canEditRoom = canAccess(r.role, r.permissions, "room_edit");
  async function setMode(m: string) { if (!canEditRoom) return; const { error } = await supabase.rpc("set_room_mode", { _restaurant_id: r.id, _mode: m }); if (error) return toast.error(error.message); refresh(); }
  const calendar = tab === "list" || tab === "agenda";
  if (calendar) return (
    <ReservationCalendar key={tab} initialView={tab === "agenda" ? "agenda" : "day"} initialNew={!!search.nova} canEditRoom={canEditRoom} sidebarFooter={r.booking_enabled ? <Button asChild variant="outline" size="sm" className="justify-start rounded-xl"><a href={`https://crumb.pt/r/${r.slug}/reservar`} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" />Página pública</a></Button> : undefined} />
  );
  return (
    <div>

      {canEditRoom && (tab === "tables" || tab === "settings") && (
        <div className="mb-5 flex justify-end">
          <div className="inline-flex shrink-0 rounded-xl border bg-card p-1 text-xs shadow-sm" role="group" aria-label="Modo">
            {[["simple", "Simples"], ["advanced", "Avançado"]].map(([k, l]) => <button key={k} onClick={() => setMode(k)} className={`rounded-lg px-3 py-1.5 font-medium transition-all ${r.res_mode === k ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{l}</button>)}
          </div>
        </div>
      )}

      {tab === "wait" && <Waitlist />}
      {tab === "clients" && <Customers />}
      {tab === "stats" && <ResStats />}
      {tab === "tables" && canEditRoom && <TablesConfig />}
      {tab === "settings" && <Rules />}
      {open && <NewReservation date={date} tableId={open.tableId} onClose={() => setOpen(null)} />}
    </div>
  );
}

function TablesConfig() {
  const { r, zones, tables } = useData(todayStr());
  const qc = useQueryClient();
  const [zn, setZn] = useState("");
  const [t, setT] = useState({ label: "", seats: 4, zone: "" });
  const inv = () => { qc.invalidateQueries({ queryKey: ["zones", r.id] }); qc.invalidateQueries({ queryKey: ["tables", r.id] }); };
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Panel title="Zonas">
        <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (!zn.trim()) return; await supabase.from("zones").insert({ restaurant_id: r.id, name: zn.trim(), position: zones.length }); setZn(""); inv(); }}>
          <Input placeholder="Sala, Esplanada…" value={zn} onChange={(e) => setZn(e.target.value)} /><Button>Criar</Button>
        </form>
        <ul className="mt-3 divide-y text-sm">
          {zones.map((z) => (
            <li key={z.id} className="flex items-center gap-3 py-2">
              <span className="flex-1">{z.name}</span>
              <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={z.online} onChange={async (e) => { await supabase.from("zones").update({ online: e.target.checked }).eq("id", z.id); inv(); }} />Online</label>
              <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={z.active} onChange={async (e) => { await supabase.from("zones").update({ active: e.target.checked }).eq("id", z.id); inv(); }} />Ativa</label>
              <Button size="icon" variant="ghost" aria-label="Eliminar" onClick={async () => { await supabase.from("zones").delete().eq("id", z.id); inv(); }}><Trash2 className="h-4 w-4" /></Button>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Mesas">
        <form className="grid grid-cols-[1fr_70px_1fr_auto] gap-2" onSubmit={async (e) => { e.preventDefault(); if (!t.label.trim()) return; await supabase.from("dining_tables").insert({ restaurant_id: r.id, label: t.label.trim(), seats: t.seats, max_seats: t.seats, min_seats: 1, zone_id: t.zone || null, position: tables.length }); setT({ ...t, label: String(Number(t.label) + 1 || "") }); inv(); }}>
          <Input placeholder="Nº" value={t.label} onChange={(e) => setT({ ...t, label: e.target.value })} />
          <Input type="number" min={1} value={t.seats} onChange={(e) => setT({ ...t, seats: Number(e.target.value) })} aria-label="Lugares" />
          <select className="h-9 rounded-md border bg-card px-2 text-sm" value={t.zone} onChange={(e) => setT({ ...t, zone: e.target.value })}><option value="">Sem zona</option>{zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}</select>
          <Button>+</Button>
        </form>
        <ul className="mt-3 divide-y text-sm">
          {tables.map((x) => (
            <li key={x.id} className="flex items-center gap-2 py-2">
              <span className="w-10 font-semibold">{x.label}</span>
              <label className="text-xs text-muted-foreground">mín<Input type="number" min={1} className="h-7 w-14" defaultValue={x.min_seats} onBlur={async (e) => { await supabase.from("dining_tables").update({ min_seats: Number(e.target.value) }).eq("id", x.id); inv(); }} /></label>
              <label className="text-xs text-muted-foreground">ideal<Input type="number" min={1} className="h-7 w-14" defaultValue={x.seats} onBlur={async (e) => { await supabase.from("dining_tables").update({ seats: Number(e.target.value) }).eq("id", x.id); inv(); }} /></label>
              <label className="text-xs text-muted-foreground">máx<Input type="number" min={1} className="h-7 w-14" defaultValue={x.max_seats} onBlur={async (e) => { await supabase.from("dining_tables").update({ max_seats: Number(e.target.value) }).eq("id", x.id); inv(); }} /></label>
              <label className="ml-auto flex items-center gap-1 text-xs"><input type="checkbox" checked={x.online} onChange={async (e) => { await supabase.from("dining_tables").update({ online: e.target.checked }).eq("id", x.id); inv(); }} />Online</label>
              <Button size="icon" variant="ghost" aria-label="Eliminar" onClick={async () => { await supabase.from("dining_tables").delete().eq("id", x.id); inv(); }}><Trash2 className="h-4 w-4" /></Button>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
function Rules() {
  const { restaurant: r, refresh } = useRestaurant();
  const [f, setF] = useState({ booking_enabled: r.booking_enabled, booking_open: r.booking_open.slice(0, 5), booking_close: r.booking_close.slice(0, 5), meal_minutes: r.meal_minutes, buffer_minutes: r.buffer_minutes, min_notice_minutes: r.min_notice_minutes, max_days_ahead: r.max_days_ahead, late_tolerance_minutes: r.late_tolerance_minutes, closed_days: r.closed_days, timezone: r.timezone });
  const num = (k: keyof typeof f, label: string) => <div><Label>{label}</Label><Input type="number" min={0} value={f[k] as number} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} /></div>;
  return (
    <Panel>
      <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); const { error } = await supabase.from("restaurants").update(f).eq("id", r.id); if (error) return toast.error(error.message); toast.success("Guardado"); refresh(); }}>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={f.booking_enabled} onChange={(e) => setF({ ...f, booking_enabled: e.target.checked })} />Aceitar reservas online (botão no menu público)</label>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label>Primeira reserva</Label><Input type="time" value={f.booking_open} onChange={(e) => setF({ ...f, booking_open: e.target.value })} /></div>
          <div><Label>Última reserva</Label><Input type="time" value={f.booking_close} onChange={(e) => setF({ ...f, booking_close: e.target.value })} /></div>
          {num("meal_minutes", "Duração da refeição (min)")}{num("buffer_minutes", "Intervalo entre clientes (min)")}
          {num("min_notice_minutes", "Antecedência mínima (min)")}{num("max_days_ahead", "Antecedência máxima (dias)")}
          {num("late_tolerance_minutes", "Tolerância de atraso (min)")}
          <div><Label>Fuso horário</Label><Input value={f.timezone} onChange={(e) => setF({ ...f, timezone: e.target.value })} /></div>
        </div>
        <div><Label>Dias encerrados</Label><div className="mt-1 flex flex-wrap gap-1">{DAYS.map((d, i) => <Button variant="outline" size="sm" type="button" key={d} data-selection="filled" aria-pressed={f.closed_days.includes(i)} onClick={() => setF({ ...f, closed_days: f.closed_days.includes(i) ? f.closed_days.filter((x) => x !== i) : [...f.closed_days, i] })} className="rounded-full px-3 py-1 text-xs">{d}</Button>)}</div></div>
        <Button>Guardar</Button>
      </form>
    </Panel>
  );
}
