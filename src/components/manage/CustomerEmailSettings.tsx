import { useVenuePlan } from "@/lib/use-plans";
import { planFeature } from "@/lib/billing-rules";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarCheck, PackageCheck, Palette, ShoppingBag, Users, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { emailDesign, validEmailAddress, type EmailDesign, type EmailKind } from "@/lib/email-design";
import { useEmailEditorCopy } from "@/lib/i18n";
import { useRestaurant } from "@/lib/restaurant";

const ICONS: Record<EmailKind, LucideIcon> = { reservation: CalendarCheck, takeaway_received: ShoppingBag, takeaway_ready: PackageCheck };

/** What is sent and where replies go; how the emails look is edited in Design. Both write the same stored design. */
export function CustomerEmailSettings() {
  const { restaurant: r, refresh } = useRestaurant();
  const { data: plan } = useVenuePlan(r.id);
  const c = useEmailEditorCopy();
  const design = emailDesign(r.email_design);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reply, setReply] = useState(design.reply_to);
  useEffect(() => setReply(design.reply_to), [design.reply_to]);
  async function save(next: EmailDesign) {
    setSaving(true); setFailed(false);
    const { error } = await supabase.from("restaurants").update({ email_design: next as never }).eq("id", r.id).select("id").single();
    if (error) { setFailed(true); toast.error(c.saveError); } else await refresh();
    setSaving(false);
  }
  const toggle = (kind: EmailKind, enabled: boolean) => save({ ...design, emails: { ...design.emails, [kind]: { ...design.emails[kind], enabled } } });
  function saveReply() {
    const value = reply.trim();
    if (value === design.reply_to) return;
    if (value && !validEmailAddress(value)) { toast.error(c.replyInvalid); setReply(design.reply_to); return; }
    void save({ ...design, reply_to: value });
  }
  const row = (kind: EmailKind) => { const Icon = ICONS[kind]; return <label key={kind} className="flex items-center justify-between gap-4 rounded-xl border bg-card p-4">
    <span className="flex min-w-0 items-center gap-3"><Icon className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="min-w-0"><span className="block text-sm font-medium">{c.kinds[kind]}</span><span className="block text-xs text-muted-foreground">{c.kindHints[kind]}</span></span></span>
    <Switch aria-label={c.kinds[kind]} checked={design.emails[kind].enabled} disabled={saving || !planFeature(plan ?? null, kind === "reservation" ? "booking" : "takeaway")} onCheckedChange={(on) => void toggle(kind, on)} />
  </label>; };
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
      <p className="min-w-0 text-sm text-muted-foreground">{c.sender(r.name)}</p>
      <Button variant="ghost" size="sm" asChild><Link to="/dashboard/design" search={{ t: "emails" }}><Palette />{c.edit}</Link></Button>
    </div>
    {planFeature(plan ?? null, "booking") && <section className="space-y-2">
      <h3 className="text-xs font-semibold text-muted-foreground">{c.reservationsGroup}</h3>
      {row("reservation")}
      <label className="flex items-center justify-between gap-4 rounded-xl border bg-card p-4">
        <span className="flex items-center gap-3 text-sm font-medium"><Users className="h-4 w-4 text-muted-foreground" />{c.staff}</span>
        <Switch aria-label={c.staff} checked={design.staff_bookings} disabled={saving || !design.emails.reservation.enabled} onCheckedChange={(on) => void save({ ...design, staff_bookings: on })} />
      </label>
    </section>}
    <section className="space-y-2">
      <h3 className="text-xs font-semibold text-muted-foreground">{c.takeawayGroup}</h3>
      {row("takeaway_received")}
      {row("takeaway_ready")}
      {!r.takeaway_enabled && <p className="text-xs text-muted-foreground">{c.takeawayOff}</p>}
    </section>
    <section className="space-y-2">
      <h3 className="text-xs font-semibold text-muted-foreground">{c.replyTo}</h3>
      <Input type="email" inputMode="email" aria-label={c.replyTo} value={reply} maxLength={254} placeholder={r.email ?? "ola@exemplo.pt"} disabled={saving} onChange={(e) => setReply(e.target.value)} onBlur={saveReply} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
      <p className="text-xs text-muted-foreground">{c.replyHint}</p>
    </section>
    <p role="status" className={`text-right text-xs ${failed ? "text-destructive" : "text-muted-foreground"}`}>{saving ? c.saving : failed ? c.saveError : c.saved}</p>
  </div>;
}
