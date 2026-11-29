import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Armchair, ArrowRight, CalendarDays, Check, ChevronDown, Clock, Loader2, Minus, Plus, RefreshCw, StickyNote, UserRound, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useRestaurant } from '@/lib/restaurant';
import { useReservationFormCopy } from '@/lib/i18n';
import { dayRange, hhmm, resError, todayStr } from '@/lib/reservations';
import { isSimpleBooking, reservationEnd } from "@/lib/booking-rules";
import { SimpleBookingDialog } from "./SimpleBookingDialog";
import { useBookingCopy } from "@/lib/i18n";
import { bookingTimes, recommendedTable, tableAvailability } from '@/lib/reservation-availability';
import type { Tables } from '@/integrations/supabase/types';

type Props = { date: string; tableId?: string; walkin?: boolean; onClose: () => void };
const shiftDay = (date: string, days: number) => { const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() + days); return todayStr(d); };
const roundedTime = () => { const d = new Date(Math.ceil(Date.now() / 1800000) * 1800000); return hhmm(d.toISOString()); };

export function NewReservationDialog(props: Props) {
  const { restaurant } = useRestaurant();
  if (isSimpleBooking(restaurant)) return <SimpleBookingDialog date={props.date} walkin={props.walkin} onClose={props.onClose} />;
  return <TableReservationDialog {...props} />;
}

function TableReservationDialog({ date, tableId, walkin = false, onClose }: Props) {
  const c = useReservationFormCopy();
  const bookingCopy = useBookingCopy();
  const { restaurant: r } = useRestaurant();
  const qc = useQueryClient();
  const [f, setF] = useState({ date, time: roundedTime(), party: 2, name: '', phone: '', email: '', notes: '', table: tableId ?? '', walkin });
  const [room, setRoom] = useState('all');
  const [showContact, setShowContact] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const hoursRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 10000); return () => clearInterval(timer); }, []);
  useEffect(() => {
    const grid = hoursRef.current;
    const selected = grid?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (grid && selected) grid.scrollTop = Math.max(0, selected.offsetTop - grid.clientHeight / 2 + selected.clientHeight / 2);
  }, [f.time, f.walkin]);
  const actualDate = f.walkin ? todayStr(new Date(now)) : f.date;
  const [from, to] = dayRange(actualDate);
  const availability = useQuery({
    queryKey: ['booking-availability', r.id, actualDate],
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const bufferStart = new Date(Date.parse(from) - r.buffer_minutes * 60000).toISOString();
      const windowEnd = new Date(Date.parse(to) + (r.meal_minutes + r.buffer_minutes) * 60000).toISOString();
      const [zones, tables, reservations] = await Promise.all([
        supabase.from('zones').select('*').eq('restaurant_id', r.id).order('position'),
        supabase.from('dining_tables').select('*').eq('restaurant_id', r.id).order('position').order('label'),
        supabase.from('reservations').select('*').eq('restaurant_id', r.id).lt('starts_at', windowEnd).gt('ends_at', bufferStart).in('status', ['pending', 'confirmed', 'seated']).order('starts_at'),
      ]);
      if (zones.error) throw zones.error;
      if (tables.error) throw tables.error;
      if (reservations.error) throw reservations.error;
      return { zones: zones.data, tables: tables.data, reservations: reservations.data };
    },
  });
  useEffect(() => {
    const channel = supabase.channel(`booking-form-${r.id}`).on('postgres_changes', { event: '*', schema: 'public', table: 'reservations', filter: `restaurant_id=eq.${r.id}` }, () => { void qc.invalidateQueries({ queryKey: ['booking-availability', r.id] }); }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [qc, r.id]);

  const zones = availability.data?.zones ?? [];
  const tables = availability.data?.tables ?? [];
  const reservations = availability.data?.reservations ?? [];
  const start = f.walkin ? now : Date.parse(`${f.date}T${f.time}:00`);
  const safeStart = Number.isFinite(start) ? start : now;
  const end = reservationEnd(safeStart, r.meal_minutes, r.timezone);
  const states = useMemo(() => tableAvailability(tables, zones, reservations, safeStart, r.meal_minutes, r.buffer_minutes, f.party, r.timezone), [tables, zones, reservations, safeStart, r.meal_minutes, r.buffer_minutes, f.party, r.timezone]);
  const scoped = states.filter(x => room === 'all' || (x.table.zone_id ?? 'none') === room);
  const best = recommendedTable(scoped, f.party);
  const chosen = states.find(x => x.table.id === f.table);
  const occupied = scoped.filter(x => x.occupied).length;
  const free = scoped.filter(x => x.available).length;
  const selectedProblem = f.table && (!chosen || !chosen.available);
  const times = useMemo(() => bookingTimes(r.booking_open, r.booking_close).map(time => {
    const t = Date.parse(`${actualDate}T${time}:00`);
    const matches = tableAvailability(tables, zones, reservations, t, r.meal_minutes, r.buffer_minutes, f.party, r.timezone).filter(x => (room === 'all' || (x.table.zone_id ?? 'none') === room) && (!f.table || x.table.id === f.table));
    return { time, t, count: matches.filter(x => x.available).length, past: t < now && actualDate === todayStr(new Date(now)) };
  }), [r.booking_open, r.booking_close, actualDate, tables, zones, reservations, r.meal_minutes, r.buffer_minutes, f.party, f.table, room, now, r.timezone]);
  const suggestions = times.filter(x => x.count && !x.past && x.time !== f.time).sort((a, b) => Math.abs(a.t - safeStart) - Math.abs(b.t - safeStart)).slice(0, 3).sort((a, b) => a.t - b.t);
  const rooms = [{ id: 'all', name: c.allRooms }, ...zones.filter(z => z.active), ...(states.some(x => !x.table.zone_id) ? [{ id: 'none', name: c.noRoom }] : [])];
  function pickRoom(id: string) { setRoom(id); setF(v => ({ ...v, table: '' })); }
  function nextFree(table: Tables<'dining_tables'>) {
    return times.find(x => x.t > safeStart && !x.past && tableAvailability([table], zones, reservations, x.t, r.meal_minutes, r.buffer_minutes, f.party, r.timezone).some(s => s.available));
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !Number.isFinite(start) || selectedProblem) return;
    setBusy(true);
    try {
      // Room-filtered automatic selection stays within the chosen room; RPC rechecks conflicts.
      const assigned = f.table || (room !== 'all' ? best?.table.id : undefined);
      const { data, error } = await supabase.rpc('staff_book', {
        _restaurant_id: r.id, _start: (f.walkin ? new Date() : new Date(start)).toISOString(), _party: f.party,
        _name: f.name.trim() || 'Cliente', _phone: f.phone, _email: f.email, _notes: f.notes,
        ...(assigned ? { _table_id: assigned } : {}), _source: f.walkin ? 'walk_in' : 'staff',
      });
      if (error) throw error;
      let seatFailed = false;
      if (f.walkin && data) {
        const seated = await supabase.from('reservations').update({ status: 'seated' }).eq('id', data);
        if (seated.error) { seatFailed = true; toast.error(resError(seated.error.message)); }
      }
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['reservations', r.id] }),
        qc.invalidateQueries({ queryKey: ['reservations-range', r.id] }),
        qc.invalidateQueries({ queryKey: ['booking-availability', r.id] }),
      ]);
      toast.success(f.walkin && !seatFailed ? c.seated : c.saved); onClose();
    } catch (error) {
      toast.error(resError(error instanceof Error ? error.message : (error as { message?: string }).message ?? c.error));
      void availability.refetch();
    } finally { setBusy(false); }
  }

  return <Dialog open onOpenChange={o => !o && !busy && onClose()}>
    <DialogContent className="reservation-composer max-w-[960px] gap-0 overflow-hidden p-0" aria-describedby={undefined}>
      <DialogHeader className="shrink-0 border-b px-6 py-5 text-left">
        <div className="flex items-center gap-3 pr-8"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><CalendarDays className="size-5" /></span><div><DialogTitle className="text-xl">{f.walkin ? c.walkinTitle : c.title}</DialogTitle><p className="mt-1 text-xs text-muted-foreground">{r.name}</p></div></div>
      </DialogHeader>
      <form onSubmit={submit} className="flex min-h-0 flex-col">
        <div className="grid min-h-0 overflow-y-auto md:grid-cols-[1.1fr_1fr]">
          <section className="space-y-5 px-6 py-5 md:border-r">
            <div className="flex items-center gap-5 border-b pb-3">
              {[false, true].map(w => <Button key={String(w)} type="button" variant="ghost" aria-pressed={f.walkin === w} className={`h-9 px-0 ${f.walkin === w ? 'font-bold text-foreground' : 'text-muted-foreground'}`} onClick={() => setF(v => ({ ...v, walkin: w }))}>{w ? <Armchair /> : <CalendarDays />}{w ? c.walkin : c.booking}{f.walkin === w && <Check className="text-st-free" />}</Button>)}
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between"><Label htmlFor="booking-party">{c.party}</Label><span className="text-xs text-muted-foreground"><Clock className="mr-1 inline size-3" />{r.meal_minutes > 0 ? `${r.meal_minutes} min` : bookingCopy.noDuration}</span></div>
              <div className="flex items-center gap-2">
                <div className="flex shrink-0 items-center gap-1 rounded-lg border p-1"><Button type="button" variant="ghost" size="icon" aria-label={c.fewer} disabled={f.party <= 1} onClick={() => setF(v => ({ ...v, party: v.party - 1 }))}><Minus /></Button><Input id="booking-party" type="number" min={1} max={50} value={f.party} onChange={e => setF(v => ({ ...v, party: Math.max(1, Math.min(50, Number(e.target.value) || 1)) }))} className="h-9 w-14 border-0 bg-transparent p-0 text-center text-xl font-semibold shadow-none" /><Button type="button" variant="ghost" size="icon" aria-label={c.more} disabled={f.party >= 50} onClick={() => setF(v => ({ ...v, party: v.party + 1 }))}><Plus /></Button></div>
                <div className="flex min-w-0 flex-1 justify-between">{[2, 4, 6, 8].map(n => <Button key={n} type="button" variant="ghost" className={`h-9 min-w-0 flex-1 px-0 ${f.party === n ? 'font-bold' : 'text-muted-foreground'}`} aria-pressed={f.party === n} onClick={() => setF(v => ({ ...v, party: n }))}>{n}</Button>)}</div>
              </div>
            </div>
            {!f.walkin ? <>
              <div className="grid grid-cols-[minmax(0,1fr)_120px] gap-3"><div><Label htmlFor="booking-date">{c.date}</Label><Input id="booking-date" type="date" required value={f.date} onChange={e => e.target.value && setF(v => ({ ...v, date: e.target.value }))} className="mt-2" /></div><div><Label htmlFor="booking-time">{c.time}</Label><Input id="booking-time" type="time" required step={900} value={f.time} onChange={e => setF(v => ({ ...v, time: e.target.value }))} className="mt-2" /></div></div>
              <div className="-mt-3 flex gap-3">{[[todayStr(), c.today], [shiftDay(todayStr(), 1), c.tomorrow]].map(([d, text]) => <Button key={d} variant="ghost" type="button" size="sm" className="px-0" onClick={() => d && setF(v => ({ ...v, date: d }))}>{text}{f.date === d && <Check className="text-st-free" />}</Button>)}</div>
              <div><div className="mb-2 flex justify-between"><Label>{c.hours}</Label><span className="text-xs text-muted-foreground">{r.booking_open.slice(0, 5)}–{r.booking_close.slice(0, 5)}</span></div>
                <div ref={hoursRef} className="relative grid max-h-40 grid-cols-4 gap-1.5 overflow-y-auto pr-1">{times.map(slot => <Button key={slot.time} type="button" variant="outline" disabled={slot.past || availability.isPending || availability.isError} aria-pressed={f.time === slot.time} onClick={() => setF(v => ({ ...v, time: slot.time }))} className={`h-auto min-h-12 flex-col gap-0.5 px-1 py-2 ${f.time === slot.time ? 'border-foreground font-bold' : 'border-border'}`}><span className="inline-flex items-center gap-1">{slot.time}{f.time === slot.time && <Check className="size-3! text-st-free" />}</span><span className={`text-[10px] ${slot.count ? 'text-st-free' : 'text-muted-foreground'}`}>{availability.isPending ? '—' : `${slot.count} ${c.available}`}</span></Button>)}</div>
              </div>
            </> : <div className="flex items-center justify-between border-b pb-4"><span className="flex items-center gap-2 text-sm"><Clock className="size-4 text-muted-foreground" />{c.now}</span><span className="text-lg font-semibold tabular-nums">{hhmm(new Date(now).toISOString())}</span></div>}
            <div><Label htmlFor="booking-name" className="flex items-center gap-2"><UserRound className="size-4 text-muted-foreground" />{c.customer}<span className="ml-auto text-xs font-normal text-muted-foreground">{c.optional}</span></Label><Input id="booking-name" placeholder={c.name} autoComplete="name" value={f.name} onChange={e => setF(v => ({ ...v, name: e.target.value }))} className="mt-2" />
              <div className="mt-2 flex gap-4"><Button type="button" variant="ghost" size="sm" className="px-0 text-muted-foreground" aria-expanded={showContact} onClick={() => setShowContact(!showContact)}>{c.contact}<ChevronDown className={showContact ? 'rotate-180' : ''} /></Button><Button type="button" variant="ghost" size="sm" className="px-0 text-muted-foreground" aria-expanded={showNotes} onClick={() => setShowNotes(!showNotes)}><StickyNote />{c.notes}<ChevronDown className={showNotes ? 'rotate-180' : ''} /></Button></div>
              {showContact && <div className="mt-2 grid gap-2 sm:grid-cols-2"><Input aria-label={c.phone} placeholder={c.phone} type="tel" autoComplete="tel" value={f.phone} onChange={e => setF(v => ({ ...v, phone: e.target.value }))} /><Input aria-label={c.email} placeholder={c.email} type="email" autoComplete="email" value={f.email} onChange={e => setF(v => ({ ...v, email: e.target.value }))} /></div>}
              {showNotes && <Textarea aria-label={c.notes} placeholder={c.observations} value={f.notes} onChange={e => setF(v => ({ ...v, notes: e.target.value }))} className="mt-2 min-h-20" />}
            </div>
          </section>
          <section className="space-y-5 bg-muted/30 px-6 py-5" aria-label={c.live}>
            <div className="flex items-center justify-between"><div><p className="flex items-center gap-2 text-sm font-semibold"><span className={`size-1.5 rounded-full ${availability.isError ? 'bg-destructive' : 'bg-st-free'}`} />{c.live}</p><p className="mt-1 text-xs text-muted-foreground">{availability.isFetching ? c.refreshing : availability.dataUpdatedAt ? `${c.updated} ${hhmm(new Date(availability.dataUpdatedAt).toISOString())}` : c.refreshing}</p></div><Button type="button" variant="ghost" size="icon" aria-label={c.refresh} disabled={availability.isFetching} onClick={() => void availability.refetch()}><RefreshCw className={availability.isFetching ? 'animate-spin' : ''} /></Button></div>
            {availability.isError ? <div role="alert" className="space-y-2 text-sm text-destructive"><p>{c.error}</p><Button type="button" variant="outline" onClick={() => void availability.refetch()}>{c.retry}</Button></div> : availability.isPending ? <div className="grid min-h-60 place-items-center"><Loader2 className="animate-spin text-muted-foreground" /></div> : <>
              <div><Label>{c.rooms}</Label><div className="mt-2 flex flex-wrap gap-2">{rooms.map(z => { const group = states.filter(x => z.id === 'all' || (x.table.zone_id ?? 'none') === z.id); const count = group.filter(x => x.available).length; return <Button type="button" key={z.id} variant="outline" aria-pressed={room === z.id} onClick={() => pickRoom(z.id)} className={`h-auto min-h-10 gap-2 whitespace-normal px-3 py-2 ${room === z.id ? 'border-foreground font-bold' : 'text-muted-foreground'}`}>{z.name}<span className="text-xs tabular-nums text-st-free">{count}</span>{room === z.id && <Check className="size-3! text-st-free" />}</Button>; })}</div></div>
              <div><div className="mb-2 flex items-end justify-between"><p className="text-sm"><span className="text-2xl font-semibold tabular-nums">{free}</span> <span className="text-muted-foreground">{c.freeCount}</span></p><span className="text-xs text-muted-foreground">{occupied}/{scoped.length} {c.occupiedTables}</span></div><div className="flex h-1.5 gap-1" aria-label={`${occupied}/${scoped.length} ${c.occupiedTables}`}>{scoped.map(x => <span key={x.table.id} className={`min-w-0 flex-1 rounded-full ${x.occupied ? 'bg-st-reserved' : 'bg-st-free/60'}`} />)}</div><p className="mt-2 text-xs text-muted-foreground">{hhmm(new Date(safeStart).toISOString())}–{hhmm(new Date(end).toISOString())} · {f.party} {c.party.toLowerCase()}</p></div>
              <div><div className="mb-2 flex items-center justify-between"><Label>{c.tables}</Label><span className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><span className="size-1.5 rounded-full bg-st-free" />{c.free}<span className="ml-2 size-1.5 rounded-full bg-st-reserved" />{c.occupied}</span></div>
                <Button type="button" variant="outline" data-selection="filled" aria-pressed={!f.table} className="mb-2 h-auto min-h-14 w-full justify-between whitespace-normal px-3 py-2 text-left" onClick={() => setF(v => ({ ...v, table: '' }))}><span><span className="block text-sm">{c.automatic}</span><span className="block text-xs opacity-70">{best ? `${c.tables} ${best.table.label} · ${best.table.seats} ${c.seats}` : c.noMatch}</span></span>{!f.table && <Check className="size-4!" />}</Button>
                <div className="grid max-h-56 grid-cols-3 gap-2 overflow-y-auto pr-1">{scoped.map(x => { const selected = f.table === x.table.id; const next = !x.available && x.fits ? nextFree(x.table) : undefined; return <Button type="button" key={x.table.id} variant="outline" data-selection="filled" aria-pressed={selected} disabled={!x.available} onClick={() => setF(v => ({ ...v, table: selected ? '' : x.table.id }))} className="h-auto min-h-24 flex-col items-start justify-start gap-1 whitespace-normal px-3 py-2 text-left"><span className="flex w-full items-center justify-between"><Armchair className="size-4!" />{selected ? <Check className="size-3!" /> : <span className={`size-1.5 rounded-full ${x.occupied ? 'bg-st-reserved' : x.fits ? 'bg-st-free' : 'bg-muted-foreground'}`} />}</span><span className="text-base font-semibold">{x.table.label}</span><span className="text-[11px] opacity-70">{x.table.min_seats}–{x.table.max_seats} {c.seats}</span><span className="text-[10px] opacity-80">{!x.fits ? c.capacity : x.occupied ? next ? `${c.nextFree} ${next.time}` : c.occupied : c.free}</span></Button>; })}</div>
                {!scoped.length && <p className="py-4 text-sm text-muted-foreground">{c.noTables}</p>}
                {selectedProblem && <p role="alert" className="mt-2 text-xs text-destructive">{chosen?.fits === false ? c.smallTable : c.busyTable}</p>}
              </div>
              <div><Label>{c.suggested}</Label><div className="mt-2 flex flex-wrap gap-2">{suggestions.map(s => <Button key={s.time} type="button" variant="outline" className="h-auto flex-col items-start gap-0.5 px-3 py-2" onClick={() => setF(v => ({ ...v, walkin: false, date: actualDate, time: s.time }))}><span className="font-semibold">{s.time}</span><span className="text-[10px] text-st-free">{s.count} {c.available}</span></Button>)}</div>{!suggestions.length && <p className="mt-2 text-xs text-muted-foreground">{c.noSuggestions}</p>}</div>
            </>}
          </section>
        </div>
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t bg-background px-6 py-4"><div className="min-w-0"><p className="flex items-center gap-2 text-sm font-semibold"><Users className="size-4 text-muted-foreground" />{f.party} · {f.walkin ? c.now : f.time}<span className="font-normal text-muted-foreground">· {chosen ? `${c.tables} ${chosen.table.label}` : c.automaticNote}</span></p><p className="mt-1 text-[11px] text-muted-foreground">{!free && !f.table && availability.data ? c.unassigned : c.check}</p></div><div className="flex gap-2"><Button type="button" variant="ghost" onClick={onClose} disabled={busy}>{c.cancel}</Button><Button type="submit" variant="outline" className="h-11 gap-2 font-semibold" disabled={busy || availability.isPending || availability.isError || !!selectedProblem || !Number.isFinite(start) || (room !== 'all' && !f.table && !best)}>{busy ? <Loader2 className="animate-spin" /> : <Check />}{busy ? c.saving : f.walkin ? c.seat : c.save}<ArrowRight /></Button></div></footer>
      </form>
    </DialogContent>
  </Dialog>;
}