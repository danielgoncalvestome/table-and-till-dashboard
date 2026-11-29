import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Armchair, CalendarCheck, CalendarDays, Check, ChevronDown, Clock, Loader2, Mail, Phone, Search, StickyNote, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useRestaurant } from '@/lib/restaurant';
import { useBookingCopy, useI18n } from '@/lib/i18n';
import { resError } from '@/lib/reservations';
import { supabase } from '@/integrations/supabase/client';

export function PendingReservations() {
  const { restaurant: r } = useRestaurant();
  const c = useBookingCopy(); const { lang } = useI18n();
  const qc = useQueryClient();
  const [q, setQ] = useState(''); const [busy, setBusy] = useState<string | null>(null);
  const pending = useQuery({ queryKey: ['pending-reservations', r.id], refetchInterval: 15000, queryFn: async () => {
    const { data, error } = await supabase.from('reservations').select('*, table:dining_tables(label)').eq('restaurant_id', r.id).eq('status', 'pending').order('starts_at');
    if (error) throw error; return data;
  } });
  useEffect(() => {
    const channel = supabase.channel(`pending-${r.id}`).on('postgres_changes', { event: '*', schema: 'public', table: 'reservations', filter: `restaurant_id=eq.${r.id}` }, () => { void qc.invalidateQueries({ queryKey: ['pending-reservations', r.id] }); }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [r.id, qc]);
  async function review(id: string, accept: boolean) {
    if (busy) return; setBusy(id);
    const { error } = await supabase.rpc('review_reservation', { _id: id, _accept: accept });
    setBusy(null);
    if (error) { toast.error(error.message.includes('already_reviewed') ? c.reviewed : error.message.includes('reservation_past') ? c.past : resError(error.message)); void pending.refetch(); return; }
    await Promise.all(['pending-reservations', 'reservations', 'reservations-range', 'booking-availability', 'res-search'].map(key => qc.invalidateQueries({ queryKey: [key, r.id] })));
    toast.success(accept ? c.confirmed : c.rejected);
  }
  const rows = (pending.data ?? []).filter(x => `${x.name} ${x.phone ?? ''} ${x.email ?? ''}`.toLocaleLowerCase().includes(q.toLocaleLowerCase()));
  return <div className="mx-auto max-w-4xl space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-muted"><CalendarCheck className="size-5 text-muted-foreground" /></span><div><h1 className="text-xl font-semibold">{c.pending}</h1><p className="mt-1 text-sm text-muted-foreground">{pending.data?.length ?? '—'} · {r.name}</p></div></div><div className="relative w-full sm:w-64"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label={c.search} placeholder={c.search} value={q} onChange={e => setQ(e.target.value)} className="pl-10" /></div></header>
    {pending.isPending ? <p role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />{c.loading}</p> : pending.isError ? <div role="alert" className="py-12 text-center"><p className="text-sm text-destructive">{c.error}</p><Button variant="ghost" onClick={() => void pending.refetch()}>{c.retry}</Button></div> : !rows.length ? <div className="grid justify-items-center gap-3 py-20 text-muted-foreground"><CalendarCheck className="size-9" /><p className="text-sm">{c.empty}</p></div> : <ul className="space-y-3">{rows.map(x => {
      const date = new Date(x.starts_at); const past = date.getTime() < Date.now();
      return <li key={x.id} className="rounded-lg border bg-card p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><h2 className="break-words text-base font-semibold">{x.name}</h2><div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><CalendarDays className="size-3.5" />{date.toLocaleDateString(lang === 'pt' ? 'pt-PT' : 'en-GB', { timeZone: r.timezone, day: 'numeric', month: 'short' })}</span><span className="flex items-center gap-1.5"><Clock className="size-3.5" />{date.toLocaleTimeString(lang === 'pt' ? 'pt-PT' : 'en-GB', { timeZone: r.timezone, hour: '2-digit', minute: '2-digit' })}</span><span className="flex items-center gap-1.5"><Users className="size-3.5" />{x.party} {c.people}</span>{!r.booking_simple_mode && <span className="flex items-center gap-1.5"><Armchair className="size-3.5" />{x.table ? `${c.table} ${x.table.label}` : c.noTable}</span>}</div></div><div className="flex gap-2"><Button variant="ghost" disabled={!!busy} onClick={() => void review(x.id, false)}><X className="size-4" />{c.reject}</Button><Button variant="outline" disabled={!!busy || past} onClick={() => void review(x.id, true)}>{busy === x.id ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}{c.confirm}</Button></div></div>{past && <p className="mt-3 text-xs text-destructive">{c.past}</p>}{(x.phone || x.email || x.notes) && <details className="group mt-3 border-t pt-3"><summary className="flex cursor-pointer list-none items-center gap-2 text-xs text-muted-foreground"><StickyNote className="size-3.5" />{c.details}<ChevronDown className="ml-auto size-3.5 group-open:rotate-180" /></summary><div className="mt-3 space-y-2 text-sm">{x.phone && <a href={`tel:${x.phone}`} className="flex items-center gap-2"><Phone className="size-4 text-muted-foreground" />{x.phone}</a>}{x.email && <a href={`mailto:${x.email}`} className="flex items-center gap-2 break-all"><Mail className="size-4 shrink-0 text-muted-foreground" />{x.email}</a>}{x.notes && <p className="whitespace-pre-wrap break-words text-muted-foreground">{x.notes}</p>}</div></details>}</li>;
    })}</ul>}
  </div>;
}