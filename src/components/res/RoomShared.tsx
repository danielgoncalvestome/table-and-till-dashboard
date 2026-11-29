import { CalendarDays as CalendarDaysIcon } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Minus, Trash2, Users, Clock, AlertTriangle, ExternalLink, DoorOpen, UserRound, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageTitle, Panel } from "@/components/dash/ui";
import { supabase } from "@/integrations/supabase/client";
import { useRestaurant } from "@/lib/restaurant";
import { canAccess } from "@/lib/team-rules";
import { FloorPlan } from "@/components/res/FloorPlan";
import { RoomControl } from "@/components/res/RoomControl";
import { TableOrderDialog } from "@/components/res/TableOrderDialog";
import { ChefHat } from "lucide-react";
import { Maximize2 } from "lucide-react";
import { Agenda, Customers, ResStats, Waitlist } from "@/components/res/Panels";
import { BLOCKING, RES_STATUSES, STATUS_LABEL, dayRange, hhmm, isLate, resError, todayStr, type ResStatus } from "@/lib/reservations";
const STATUS_CLS: Record<string, string> = { free: "border-st-free/50 bg-st-free/10", reserved: "border-st-reserved/70 bg-st-reserved/15", seated: "border-st-seated/60 bg-st-seated/10", late: "border-st-reserved bg-st-reserved/30 animate-pulse" };

export function useData(date: string) {
  const { restaurant: r } = useRestaurant();
  const [s, e] = dayRange(date);
  const zones = useQuery({ queryKey: ["zones", r.id], queryFn: async () => (await supabase.from("zones").select("*").eq("restaurant_id", r.id).order("position")).data ?? [] });
  const tables = useQuery({ queryKey: ["tables", r.id], queryFn: async () => (await supabase.from("dining_tables").select("*").eq("restaurant_id", r.id).order("position").order("label")).data ?? [] });
  const res = useQuery({ queryKey: ["reservations", r.id, date], refetchInterval: 30000, queryFn: async () => (await supabase.from("reservations").select("*").eq("restaurant_id", r.id).gte("starts_at", s).lt("starts_at", e).order("starts_at")).data ?? [] });
  return { r, zones: zones.data ?? [], tables: tables.data ?? [], res: res.data ?? [] };
}

export function Floor({ date, onBook }: { date: string; onBook: (id: string) => void }) {
  const { r, zones, tables, res } = useData(date);
  const [zone, setZone] = useState<string>("all");
  const qc = useQueryClient();
  if (!tables.length) return <Panel><p className="text-sm text-muted-foreground">Ainda não tem mesas. Crie-as no separador «Mesas e zonas».</p></Panel>;
  const shown = tables.filter((t) => t.active && (zone === "all" || t.zone_id === zone));
  const now = Date.now();
  async function setStatus(id: string, status: ResStatus) {
    await supabase.from("reservations").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["reservations", r.id] });
  }
  const [orderT, setOrderT] = useState<{ id: string; label: string } | null>(null);
  const counts = { free: 0, reserved: 0, seated: 0 };
  const cards = shown.map((t) => {
    const mine = res.filter((x) => x.table_id === t.id && BLOCKING.includes(x.status as ResStatus));
    const seated = mine.find((x) => x.status === "seated");
    const next = mine.find((x) => x.status !== "seated" && Date.parse(x.ends_at) > now);
    const late = next && isLate(next.status, next.starts_at, r.late_tolerance_minutes, now);
    const st = seated ? "seated" : late ? "late" : next ? "reserved" : "free";
    counts[st === "late" ? "reserved" : st]++;
    return { t, seated, next, st };
  });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap gap-1.5 text-xs">
        {([["free", counts.free, "Livres", "bg-st-free"], ["reserved", counts.reserved, "Reservadas", "bg-st-reserved"], ["seated", counts.seated, "Ocupadas", "bg-st-seated"]] as const).map(([k, n, l, dot]) => (
          <div key={k} className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 shadow-sm"><span className={`h-2 w-2 rounded-full ${dot}`} /><span className="font-semibold tabular-nums">{n}</span><span className="text-muted-foreground">{l}</span></div>
        ))}
      </div>
      {zones.length > 0 && <div className="flex gap-1 overflow-x-auto rounded-full border bg-card p-0.5">{[{ id: "all", name: "Todas" }, ...zones].map((z) => <button key={z.id} onClick={() => setZone(z.id)} className={`whitespace-nowrap rounded-full px-3 py-1 text-xs ${zone === z.id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>{z.name}</button>)}</div>}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {cards.map(({ t, seated, next, st }) => (
          <div key={t.id} className={`rounded-lg border-2 p-3 ${STATUS_CLS[st]}`}>
            <div className="flex items-center justify-between"><span className="font-display text-2xl">{t.label}</span><span className="flex items-center gap-1 text-xs text-muted-foreground"><Users className="h-3 w-3" />{t.seats}</span></div>
            {seated && <p className="mt-1 text-xs">{seated.name} · liberta {hhmm(seated.ends_at)}</p>}
            {next && <p className="mt-1 flex items-center gap-1 text-xs">{st === "late" && <AlertTriangle className="h-3 w-3 text-st-reserved" />}<Clock className="h-3 w-3" />{hhmm(next.starts_at)} · {next.name} ({next.party})</p>}
            {!seated && !next && <p className="mt-1 text-xs text-muted-foreground">Livre</p>}
            <div className="mt-2 flex flex-wrap gap-1">
              {seated ? <><Button size="sm" className="h-7 text-xs" onClick={() => setOrderT({ id: t.id, label: t.label })}><ChefHat className="mr-1 h-3 w-3" />Pedido</Button><Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setStatus(seated.id, "completed")}>Limpar</Button></>
                : next ? <><Button size="sm" className="h-7 text-xs" onClick={() => setStatus(next.id, "seated")}>Sentar</Button>{st === "late" && <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setStatus(next.id, "no_show")}>No-show</Button>}</>
                : <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => onBook(t.id)}>Reservar / sentar</Button>}
            </div>
          </div>
        ))}
      </div>
      <TableOrderDialog restaurantId={r.id} table={orderT} onClose={() => setOrderT(null)} />
    </div>
  );
}


import { NewReservationDialog } from "./NewReservationDialog";
import { reservationEnd } from "@/lib/booking-rules";
import { walkInArrival } from "@/lib/walk-in";
import { SimpleBookingDialog } from './SimpleBookingDialog';
import { isSimpleBooking } from '@/lib/booking-rules';

type BookingDialogProps = { date: string; tableId?: string; walkin?: boolean; onClose: () => void };
export function NewReservation(props: BookingDialogProps) {
  const { restaurant } = useRestaurant();
  if (isSimpleBooking(restaurant)) return <SimpleBookingDialog {...props} />;
  return props.walkin ? <SimpleWalkIn {...props} /> : <NewReservationDialog {...props} />;
}

type Res = { id: string; table_id: string | null; status: string; starts_at: string; ends_at: string };
function SimpleWalkIn({ date, tableId, onClose }: { date: string; tableId?: string; onClose: () => void }) {
  const { r, tables, res } = useData(date);
  const qc = useQueryClient();
  const [f, setF] = useState({ party: 2, name: "", phone: "", email: "", notes: "", table: tableId ?? "" });
  const [showContact, setShowContact] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(i); }, []);
  const stayEnd = reservationEnd(now, r.meal_minutes, r.timezone);
  const live = tables.filter((t) => t.active).map((t) => {
    const mine = (res as Res[]).filter((x) => x.table_id === t.id && BLOCKING.includes(x.status as ResStatus)).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
    const current = mine.find((x) => x.status === "seated" || (Date.parse(x.starts_at) <= now && Date.parse(x.ends_at) > now));
    const next = mine.find((x) => x !== current && x.status !== "seated" && Date.parse(x.starts_at) > now);
    const state: "free" | "soon" | "busy" = current ? "busy" : next && Date.parse(next.starts_at) < stayEnd ? "soon" : "free";
    return { t, state, until: current ? hhmm(current.ends_at) : null, nextAt: next ? hhmm(next.starts_at) : null };
  }).sort((a, b) => Number(a.t.seats < f.party) - Number(b.t.seats < f.party) || ["free", "soon", "busy"].indexOf(a.state) - ["free", "soon", "busy"].indexOf(b.state));
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    const arrival = walkInArrival();
    const { data, error } = await supabase.rpc("staff_book", { _restaurant_id: r.id, _start: arrival.start, _party: f.party, _name: f.name || "Cliente", _phone: f.phone, _email: f.email, _notes: f.notes, _table_id: f.table || undefined, _source: arrival.source });
    if (!error && data) await supabase.from("reservations").update({ status: arrival.status }).eq("id", data);
    setBusy(false);
    if (error) return toast.error(resError(error.message));
    toast.success("Cliente sentado");
    qc.invalidateQueries({ queryKey: ["reservations", r.id] }); onClose();
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Walk-in</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label>Pessoas</Label>
            <div className="mt-1 flex items-center justify-between rounded-xl border bg-card px-2 py-1.5">
              <button type="button" aria-label="Menos pessoas" disabled={f.party <= 1} onClick={() => setF({ ...f, party: Math.max(1, f.party - 1) })} className="flex h-9 w-9 items-center justify-center rounded-full border bg-background transition-colors hover:bg-muted disabled:opacity-40"><Minus className="h-4 w-4" /></button>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span className="min-w-8 text-center text-xl font-bold tabular-nums">{f.party}</span>
              </div>
              <button type="button" aria-label="Mais pessoas" disabled={f.party >= 50} onClick={() => setF({ ...f, party: Math.min(50, f.party + 1) })} className="flex h-9 w-9 items-center justify-center rounded-full border bg-background transition-colors hover:bg-muted disabled:opacity-40"><Plus className="h-4 w-4" /></button>
            </div>
          </div>
          <div>
            <Label>Mesa</Label>
            <div className="mt-1 grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto">
              <button type="button" data-selection="filled" aria-pressed={f.table === ""} onClick={() => setF({ ...f, table: "" })} className={`rounded-xl border px-3 py-2 text-left text-sm transition-colors ${f.table === "" ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`}>
                <span className="block font-semibold">Automática</span>
                <span className="block text-[11px] opacity-70">Melhor mesa livre</span>
              </button>
              {live.map(({ t, state, until, nextAt }) => {
                const sel = f.table === t.id;
                const off = state === "busy";
                const dot = state === "free" ? "bg-st-free" : state === "soon" ? "bg-st-reserved" : "bg-st-seated";
                const info = state === "busy" ? (until ? `Ocupada até ${until}` : "Ocupada") : nextAt ? `Reserva às ${nextAt}` : "Livre";
                return (
                  <button type="button" key={t.id} disabled={off} data-selection="filled" aria-pressed={sel} title={info} onClick={() => setF({ ...f, table: sel ? "" : t.id })} className={`min-w-0 rounded-xl border px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${sel ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted"} ${t.seats < f.party && !sel ? "border-dashed" : ""}`}>
                    <span className="flex items-center justify-between gap-2"><span className="flex items-center gap-1.5 font-semibold"><span className={`h-2 w-2 rounded-full ${dot}`} />{t.label}</span><span className="flex items-center gap-0.5 text-xs opacity-70"><Users className="h-3 w-3" />{t.seats}</span></span>
                    <span className="mt-0.5 block text-[11px] opacity-75">{info}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" aria-expanded={showContact} onClick={() => setShowContact(!showContact)} className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border text-sm transition-colors ${showContact || f.name || f.phone || f.email ? "border-primary bg-primary/10 text-primary" : "bg-card text-muted-foreground hover:bg-muted"}`}>
              <UserRound className="h-4 w-4" />Cliente{(f.name || f.phone || f.email) && !showContact ? " •" : ""}
            </button>
            <button type="button" aria-expanded={showNotes} onClick={() => setShowNotes(!showNotes)} className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border text-sm transition-colors ${showNotes || f.notes ? "border-primary bg-primary/10 text-primary" : "bg-card text-muted-foreground hover:bg-muted"}`}>
              <StickyNote className="h-4 w-4" />Notas{f.notes && !showNotes ? " •" : ""}
            </button>
          </div>
          {showContact && (
            <div className="space-y-2 rounded-xl border bg-muted/40 p-3">
              <Input placeholder="Nome" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
              <Input type="tel" placeholder="Telefone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
              <Input type="email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
            </div>
          )}
          {showNotes && (
            <div className="rounded-xl border bg-muted/40 p-3">
              <Textarea placeholder="Observações" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
            </div>
          )}
          <Button className="w-full" disabled={busy}>Guardar</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}


