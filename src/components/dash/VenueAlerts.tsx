import { useState } from "react";
import { Bell, CalendarClock, Clock, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useNotificationCopy } from "@/lib/i18n";
import { alertInstant, validAlert } from "@/lib/notification-rules";
import { useNotifications } from "./NotificationProvider";

export function VenueAlertDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { overview: { r }, alerts, canCreate } = useNotifications();
  const c = useNotificationCopy();
  const qc = useQueryClient();
  const [message, setMessage] = useState("");
  const [date, setDate] = useState(() => new Intl.DateTimeFormat("sv-SE", { timeZone: r.timezone }).format(new Date()));
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !canCreate) return;
    const scheduledAt = alertInstant(date, time, r.timezone);
    if (!scheduledAt || !validAlert(message, scheduledAt)) { setError(c.invalid); return; }
    setBusy(true);
    const { error } = await supabase.from("venue_alerts").insert({ restaurant_id: r.id, message: message.trim(), scheduled_at: scheduledAt });
    setBusy(false);
    if (error) { setError(error.message); return; }
    await qc.invalidateQueries({ queryKey: ["venue-alerts", r.id] });
    setMessage(""); setTime(""); setError("");
    toast.success(c.saved);
    onOpenChange(false);
  }
  async function cancel(id: string) {
    setBusy(true);
    const { error } = await supabase.from("venue_alerts").update({ cancelled: true }).eq("id", id);
    if (error) toast.error(error.message);
    else await qc.invalidateQueries({ queryKey: ["venue-alerts", r.id] });
    setBusy(false);
  }
  const future = (alerts.data ?? []).filter((a) => Date.parse(a.scheduled_at) > Date.now());
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-md max-h-[85dvh] overflow-y-auto">
      <DialogTitle className="flex items-center gap-2 pr-8"><CalendarClock className="h-5 w-5" />{c.create}</DialogTitle>
      <DialogDescription>{r.name} · {c.venueTime}: {r.timezone}</DialogDescription>
      <form className="space-y-4" onSubmit={save}>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2"><Label htmlFor="alert-date">{c.date}</Label><Input id="alert-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></div>
          <div className="space-y-2"><Label htmlFor="alert-time">{c.time}</Label><Input id="alert-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} required /></div>
        </div>
        <div className="space-y-2"><Label htmlFor="alert-text">{c.text}</Label><Textarea id="alert-text" value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={500} required /></div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>{c.cancelAction}</Button><Button disabled={busy || !canCreate}><CalendarClock />{busy ? c.saving : c.schedule}</Button></div>
      </form>
      <div className="border-t pt-4 space-y-2">
        <h3 className="text-xs font-semibold text-muted-foreground">{c.scheduled}</h3>
        {future.length ? future.map((a) => <div key={a.id} className="flex items-center gap-3 border-b py-2 last:border-b-0">
          <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1"><p className="text-sm break-words">{a.message}</p><p className="text-xs text-muted-foreground">{new Date(a.scheduled_at).toLocaleString(undefined, { timeZone: r.timezone, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p></div>
          <Button type="button" variant="ghost" size="icon" title={c.cancel} aria-label={c.cancel} disabled={busy || !canCreate} onClick={() => cancel(a.id)}><Trash2 /></Button>
        </div>) : <p className="py-2 text-xs text-muted-foreground">{c.empty}</p>}
      </div>
    </DialogContent>
  </Dialog>;
}

export function NotificationCenter({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { history, overview: { alerts, r }, alerts: scheduled } = useNotifications();
  const c = useNotificationCopy();
  const upcoming = (scheduled.data ?? []).filter((a) => Date.parse(a.scheduled_at) > Date.now());
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-md max-h-[85dvh] overflow-y-auto">
      <DialogTitle className="flex items-center gap-2"><Bell className="h-5 w-5" />{c.title}</DialogTitle>
      <DialogDescription>{r.name}</DialogDescription>
      <div className="space-y-3">
        {history.length ? history.map((item) => <div key={item.id} className="border-b pb-3 last:border-b-0"><div className="flex items-start justify-between gap-3"><p className="text-sm font-medium break-words">{item.title}</p><span className="shrink-0 text-xs text-muted-foreground">{new Date(item.at).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</span></div><div className="text-xs text-muted-foreground break-words">{item.detail}</div></div>) : alerts.length ? alerts.map((a) => <div key={a.id}><p className="text-sm font-medium">{a.title}</p><p className="text-xs text-muted-foreground">{a.detail}</p></div>) : <p className="text-sm text-muted-foreground">{c.noNotifications}</p>}
        {upcoming.length > 0 && <><h3 className="border-t pt-3 text-xs font-semibold text-muted-foreground">{c.scheduled}</h3>{upcoming.map((a) => <div key={a.id}><p className="text-sm break-words">{a.message}</p><p className="text-xs text-muted-foreground">{new Date(a.scheduled_at).toLocaleString(undefined, { timeZone: r.timezone })}</p></div>)}</>}
      </div>
    </DialogContent>
  </Dialog>;
}