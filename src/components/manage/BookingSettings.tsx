import { useEffect, useRef, useState } from 'react';
import { CalendarDays, CalendarRange, Clock, Globe, Hourglass, Loader2, Plus, ShieldCheck, X, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useRestaurant } from '@/lib/restaurant';
import { bookingRules } from '@/lib/booking-rules';
import { bookingAppearance } from '@/lib/booking-design';
import { configuredSuggestedTimes } from '@/lib/booking-picker';
import { useBookingCopy, useBookingVisualCopy } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

export function BookingSettings() {
  const { restaurant: r, refresh } = useRestaurant();
  const c = useBookingCopy();
  const visual = useBookingVisualCopy();
  const [showSlots, setShowSlots] = useState(bookingAppearance(r.booking_design).booking_time_style === 'slots');
  const [suggestedTimes, setSuggestedTimes] = useState(() => bookingAppearance(r.booking_design).booking_suggested_times ?? []);
  const [newTime, setNewTime] = useState('');
  const [f, setF] = useState(() => {
    const b = bookingRules(r.booking_rules);
    return { open: b.open ?? '', close: b.close ?? '', duration: b.duration?.toString() ?? '', buffer: b.buffer?.toString() ?? '', notice: b.notice?.toString() ?? '', advance: b.advance?.toString() ?? '', tolerance: b.tolerance?.toString() ?? '', timezone: b.timezone ?? '' };
  });
  const [online, setOnline] = useState(r.booking_enabled);
  const [manual, setManual] = useState(r.booking_require_confirmation);
  const [busy, setBusy] = useState(false);
  const [simple, setSimple] = useState(r.booking_simple_mode);
  const [simpleWarning, setSimpleWarning] = useState(false);
  const field = (key: keyof typeof f, label: string, icon: LucideIcon, type = 'number') => {
    const Icon = icon;
    return <div className="min-w-0"><label htmlFor={`rule-${key}`} className="mb-2 block text-xs font-medium text-muted-foreground">{label}</label><div className="relative"><Icon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input id={`rule-${key}`} type={type} min={key === 'duration' ? 1 : 0} step={type === 'number' ? 1 : undefined} value={f[key]} placeholder={c.optional} onChange={e => setF(v => ({ ...v, [key]: e.target.value }))} className="h-11 pl-10 pr-9" />{f[key] && <Button type="button" variant="ghost" size="icon" aria-label={`${c.remove}: ${label}`} className="absolute right-1 top-1/2 size-7 -translate-y-1/2" onClick={() => setF(v => ({ ...v, [key]: '' }))}><X className="size-3" /></Button>}</div></div>;
  };
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const id = setTimeout(() => { void save(); }, 700);
    return () => clearTimeout(id);
  }, [f, online, manual, simple, showSlots, suggestedTimes]); // eslint-disable-line react-hooks/exhaustive-deps
  async function save() {
    if (f.open && f.close && f.open > f.close) {
      toast.error(c.hoursInvalid);
      return;
    }
    if (f.timezone.trim()) {
      try { new Intl.DateTimeFormat('pt-PT', { timeZone: f.timezone.trim() }); }
      catch {
        toast.error(c.timezoneInvalid);
        return;
      }
    }
    const rules: Record<string, Json> = {};
    for (const key of ['open', 'close', 'timezone'] as const) if (f[key].trim()) rules[key] = f[key].trim();
    for (const key of ['duration', 'buffer', 'notice', 'advance', 'tolerance'] as const) {
      if (!f[key].trim()) continue;
      const n = Number(f[key]);
      if (!Number.isInteger(n) || n < 0 || n > 2147483647 || (key === 'duration' && n === 0)) {
        toast.error(c.invalid);
        return;
      }
      rules[key] = n;
    }
    setBusy(true);
    const { error } = await supabase.from('restaurants').update({ booking_rules: rules, booking_enabled: online, booking_require_confirmation: manual, booking_simple_mode: simple, booking_design: { ...((r.booking_design ?? {}) as Record<string, Json>), booking_time_style: showSlots ? 'slots' : 'picker', booking_suggested_times: suggestedTimes } }).eq('id', r.id);
    setBusy(false);
    if (error) {
      toast.error(error.message.includes('invalid_timezone') ? c.timezoneInvalid : c.invalid);
      return;
    }
    refresh();
  }
  return <form onSubmit={e => e.preventDefault()} className="space-y-6">
    <div className="divide-y rounded-xl border bg-card px-4">
      {[{ id: 'booking-simple', icon: CalendarDays, label: c.simple, value: simple, change: (value: boolean) => value ? setSimpleWarning(true) : setSimple(false) }, { id: 'booking-online', icon: Globe, label: c.online, value: online, change: setOnline }, { id: 'booking-manual', icon: ShieldCheck, label: c.manual, value: manual, change: setManual }].map(x => <div key={x.id} className="flex items-center gap-3 py-4"><x.icon className="size-5 shrink-0 text-muted-foreground" /><label htmlFor={x.id} className="flex-1 text-sm font-medium">{x.label}</label><Switch id={x.id} checked={x.value} onCheckedChange={x.change} /></div>)}
    </div>
    <div className="flex items-center gap-3 border-b pb-6"><Clock className="size-5 shrink-0 text-muted-foreground" /><label htmlFor="booking-slots" className="flex-1 text-sm font-medium">{visual.availableSlots}</label><Switch id="booking-slots" checked={showSlots} onCheckedChange={setShowSlots} /></div>
    <section className="space-y-3 border-b pb-6"><h3 className="flex items-center gap-2 text-sm font-semibold"><Clock className="size-4 text-muted-foreground" />{visual.suggestedTimes}</h3><div className="flex items-center gap-2"><Input type="time" aria-label={visual.suggestedTimes} value={newTime} onChange={e => setNewTime(e.target.value)} className="w-36" /><Button type="button" variant="ghost" size="icon" aria-label={visual.addTime} disabled={!configuredSuggestedTimes([newTime]).length || suggestedTimes.includes(newTime)} onClick={() => { setSuggestedTimes(configuredSuggestedTimes([...suggestedTimes, newTime])); setNewTime(''); }}><Plus /></Button></div><div className="flex flex-wrap gap-2">{suggestedTimes.map(time => <Button key={time} type="button" variant="outline" size="sm" aria-label={`${visual.removeTime}: ${time}`} onClick={() => setSuggestedTimes(times => times.filter(t => t !== time))}>{time}<X className="size-3" /></Button>)}</div></section>
    <section className="space-y-4 border-b pb-6"><h3 className="flex items-center gap-2 text-sm font-semibold"><Clock className="size-4 text-muted-foreground" />{c.hours}</h3><div className="grid gap-4 sm:grid-cols-2">{field('open', c.open, Clock, 'time')}{field('close', c.close, Clock, 'time')}{field('timezone', c.timezone, Globe, 'text')}</div></section>
    {!simple && <section className="space-y-4 border-b pb-6"><h3 className="flex items-center gap-2 text-sm font-semibold"><Hourglass className="size-4 text-muted-foreground" />{c.timing}</h3><div className="grid gap-4 sm:grid-cols-2">{field('duration', c.duration, Hourglass)}{field('buffer', c.buffer, Clock)}{field('tolerance', c.tolerance, Clock)}</div>{!f.duration && <p className="text-xs text-muted-foreground">{c.untilEnd}</p>}</section>}
    <section className="space-y-4 border-b pb-6"><h3 className="flex items-center gap-2 text-sm font-semibold"><CalendarRange className="size-4 text-muted-foreground" />{c.advance}</h3><div className="grid gap-4 sm:grid-cols-2">{field('notice', c.notice, Clock)}{field('advance', c.limit, CalendarRange)}</div></section>
    <Dialog open={simpleWarning} onOpenChange={setSimpleWarning}><DialogContent className="max-w-md"><DialogHeader><DialogTitle className="flex items-center gap-2"><CalendarDays className="size-5 text-muted-foreground" />{c.simple}</DialogTitle></DialogHeader><p className="text-sm leading-relaxed text-muted-foreground">{c.simpleWarning}</p><div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setSimpleWarning(false)}>{c.cancelSimple}</Button><Button type="button" onClick={() => { setSimple(true); setSimpleWarning(false); }}>{c.enableSimple}</Button></div></DialogContent></Dialog>
    {busy && <p className="flex items-center justify-end gap-2 text-xs text-muted-foreground"><Loader2 className="size-3 animate-spin" />{c.saving}</p>}
  </form>;
}