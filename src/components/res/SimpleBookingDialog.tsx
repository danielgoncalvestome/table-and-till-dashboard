import { emailReservationConfirmed } from "@/lib/customer-email-notify";
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Check, Clock, Loader2, StickyNote, UserRound, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useRestaurant } from '@/lib/restaurant';
import { useReservationFormCopy } from '@/lib/i18n';
import { hhmm, resError } from '@/lib/reservations';
import { PartySelector } from './PartySelector';

export function SimpleBookingDialog({ date, walkin = false, onClose }: { date: string; walkin?: boolean | undefined; onClose: () => void }) {
  const { restaurant: r } = useRestaurant();
  const c = useReservationFormCopy();
  const qc = useQueryClient();
  const [f, setF] = useState({ date, time: hhmm(new Date().toISOString()), party: 2, name: '', phone: '', email: '', notes: '' });
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('staff_book', { _restaurant_id: r.id, _start: walkin ? new Date().toISOString() : new Date(`${f.date}T${f.time}:00`).toISOString(), _party: f.party, _name: f.name.trim() || 'Cliente', _phone: f.phone, _email: f.email, _notes: f.notes, _source: walkin ? 'walk_in' : 'staff' });
    if (error) {
      setBusy(false);
      toast.error(resError(error.message));
      return;
    }
    if (!walkin) emailReservationConfirmed(data);
    if (walkin && data) {
      const seated = await supabase.from('reservations').update({ status: 'seated' }).eq('id', data);
      if (seated.error) {
        setBusy(false);
        toast.error(resError(seated.error.message));
        return;
      }
    }
    await Promise.all(['reservations', 'reservations-range', 'pending-reservations', 'res-search'].map(key => qc.invalidateQueries({ queryKey: [key, r.id] })));
    toast.success(walkin ? c.seated : c.saved); onClose();
  }
  return <Dialog open onOpenChange={open => !open && !busy && onClose()}><DialogContent className="max-w-md"><DialogHeader><DialogTitle className="flex items-center gap-2"><CalendarDays className="size-5 text-muted-foreground" />{walkin ? c.walkinTitle : c.title}</DialogTitle></DialogHeader><form onSubmit={submit} className="space-y-4">
    {!walkin && <div className="grid grid-cols-2 gap-3"><div><Label htmlFor="simple-date" className="flex items-center gap-2"><CalendarDays className="size-4" />{c.date}</Label><Input id="simple-date" type="date" required value={f.date} onChange={e => setF({ ...f, date: e.target.value })} className="mt-2" /></div><div><Label htmlFor="simple-time" className="flex items-center gap-2"><Clock className="size-4" />{c.time}</Label><Input id="simple-time" type="time" required value={f.time} onChange={e => setF({ ...f, time: e.target.value })} className="mt-2" /></div></div>}
    <div><Label className="flex items-center gap-2"><Users className="size-4" />{c.party}</Label><PartySelector value={f.party} onChange={party => setF(v => ({ ...v, party }))} /></div>
    <div><Label htmlFor="simple-name" className="flex items-center gap-2"><UserRound className="size-4" />{'Cliente '}</Label><Input id="simple-name" value={f.name} maxLength={100} placeholder={c.name} onChange={e => setF({ ...f, name: e.target.value })} className="mt-2" /></div>
    <details className="group border-t pt-3"><summary className="cursor-pointer text-sm text-muted-foreground">{c.contact} · {c.optional}</summary><div className="mt-3 grid gap-3"><Input aria-label={c.phone} placeholder={c.phone} type="tel" maxLength={30} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /><Input aria-label={c.email} placeholder={c.email} type="email" maxLength={200} value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></div></details>
    <details className="group border-t pt-3"><summary className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground"><StickyNote className="size-4" />{c.notes} · {c.optional}</summary><Textarea aria-label={c.notes} maxLength={500} value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} className="mt-3" /></details>
    <footer className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="ghost" disabled={busy} onClick={onClose}>{c.cancel}</Button><Button type="submit" disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}{busy ? c.saving : walkin ? c.seat : c.save}</Button></footer>
  </form></DialogContent></Dialog>;
}