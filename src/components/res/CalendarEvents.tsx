import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarPlus, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { blankEvent, eventRow, eventTime, eventsOn, formOf, type CalendarEvent, type EventForm } from "@/lib/calendar-events";

const PROBLEM = { title: "Dê um nome ao evento.", date: "Escolha o dia do evento.", time: "A hora de fim tem de ser depois da hora de início." };

/** The venue's custom events between two instants, read with the same team access as reservations. */
export function useCalendarEvents(restaurantId: string, from: string, to: string) {
  return useQuery({
    queryKey: ["calendar-events", restaurantId, from, to],
    queryFn: async () => {
      const { data, error } = await supabase.from("calendar_events").select("id,title,starts_at,ends_at,all_day,note").eq("restaurant_id", restaurantId).gte("starts_at", from).lt("starts_at", to).order("starts_at");
      if (error) throw error;
      return (data ?? []) as CalendarEvent[];
    },
  });
}

/** Sidebar shortcut that opens the event window for the day in view. */
export function AddEventButton({ onClick }: { onClick: () => void }) {
  return <Button type="button" variant="ghost" onClick={onClick} className="h-auto w-full justify-start gap-3 rounded-xl px-3 py-2 text-left font-normal"><CalendarPlus className="h-4 w-4" /><span className="flex-1">Adicionar evento</span></Button>;
}

/** A day's events as small chips; a click opens the event to change or remove it. */
export function EventChips({ events, date, onOpen, compact = false }: { events: readonly CalendarEvent[]; date: string; onOpen: (e: CalendarEvent) => void; compact?: boolean }) {
  const list = eventsOn(events, date);
  if (!list.length) return null;
  return <div className={`cal-events ${compact ? "cal-events-compact" : ""}`} aria-label="Eventos">
    {list.map((e) => <span key={e.id} role="button" tabIndex={0} title={e.note ?? e.title} className="cal-event" onClick={(ev) => { ev.stopPropagation(); onOpen(e); }} onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); ev.stopPropagation(); onOpen(e); } }}>
      {eventTime(e) && <span className="cal-event-time">{eventTime(e)}</span>}<span className="cal-event-title">{e.title}</span>
    </span>)}
  </div>;
}

export type EventTarget = { event?: CalendarEvent; date: string };

export function EventDialog({ restaurantId, target, onClose }: { restaurantId: string; target: EventTarget | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState<EventForm>(blankEvent(""));
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (target) setF(target.event ? formOf(target.event) : blankEvent(target.date)); }, [target]);
  const done = async () => { await qc.invalidateQueries({ queryKey: ["calendar-events", restaurantId] }); onClose(); };
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !target) return;
    const result = eventRow(f);
    if ("problem" in result) { toast.error(PROBLEM[result.problem]); return; }
    setBusy(true);
    const { error } = target.event
      ? await supabase.from("calendar_events").update(result.row).eq("id", target.event.id)
      : await supabase.from("calendar_events").insert({ ...result.row, restaurant_id: restaurantId });
    setBusy(false);
    if (error) { toast.error("Não foi possível guardar o evento."); return; }
    toast.success(target.event ? "Evento atualizado" : "Evento adicionado ao calendário");
    await done();
  }
  async function remove() {
    if (busy || !target?.event) return;
    setBusy(true);
    const { error } = await supabase.from("calendar_events").delete().eq("id", target.event.id);
    setBusy(false);
    if (error) { toast.error("Não foi possível remover o evento."); return; }
    toast.success("Evento removido");
    await done();
  }
  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="max-w-md" aria-describedby={undefined}>
        <DialogHeader><DialogTitle>{target?.event ? "Editar evento" : "Novo evento"}</DialogTitle></DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="space-y-2"><Label htmlFor="event-title">Nome</Label><Input id="event-title" autoFocus maxLength={120} placeholder="Ex.: Jantar de grupo, música ao vivo, fecho para férias" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
          <div className="space-y-2"><Label htmlFor="event-date">Dia</Label><Input id="event-date" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
          <label className="flex items-center justify-between gap-3 text-sm"><span>Dia inteiro</span><Switch checked={f.allDay} onCheckedChange={(v) => setF({ ...f, allDay: v })} aria-label="Dia inteiro" /></label>
          {!f.allDay && <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label htmlFor="event-start">Início</Label><Input id="event-start" type="time" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></div>
            <div className="space-y-2"><Label htmlFor="event-end">Fim</Label><Input id="event-end" type="time" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></div>
          </div>}
          <div className="space-y-2"><Label htmlFor="event-note">Nota</Label><Textarea id="event-note" maxLength={1000} rows={3} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></div>
          <footer className="flex items-center gap-2">
            {target?.event && <Button type="button" variant="ghost" onClick={remove} disabled={busy} className="text-destructive"><Trash2 />Remover</Button>}
            <span className="flex-1" />
            <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>Cancelar</Button>
            <Button type="submit" variant="ghost" disabled={busy}>{busy && <Loader2 className="size-4 animate-spin" />}Guardar</Button>
          </footer>
        </form>
      </DialogContent>
    </Dialog>
  );
}
