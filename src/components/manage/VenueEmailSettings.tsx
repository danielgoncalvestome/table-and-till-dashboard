import { useEffect, useState } from "react";
import { CalendarDays, ChefHat, Mail, MessageCircle, Send } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { validEmailAddress } from "@/lib/email-design";
import { useI18n } from "@/lib/i18n";
import { useVenueNotificationPreferences } from "@/lib/notification-preferences";
import { useRestaurant } from "@/lib/restaurant";
import { VENUE_EMAIL_ADDRESS_KEY, VENUE_EMAIL_COPY, VENUE_EMAIL_SECTIONS, venueEmailAddress, venueEmailChoice, venueEmailEnabled, type VenueEmailSection } from "@/lib/venue-email-options";
import { sendVenueTestEmail } from "@/lib/venue-emails.functions";

const ICONS: Record<VenueEmailSection, typeof Mail> = { reservations: CalendarDays, orders: ChefHat, messages: MessageCircle };

/** Which notifications the venue receives by email and where; stored beside the in-app notification choices. */
export function VenueEmailSettings() {
  const { restaurant: r } = useRestaurant();
  const c = VENUE_EMAIL_COPY[useI18n().lang];
  const qc = useQueryClient();
  const preferences = useVenueNotificationPreferences(r.id);
  const sendTest = useServerFn(sendVenueTestEmail);
  const options = preferences.data?.options;
  const chosen = venueEmailChoice(options);
  const target = venueEmailAddress(options, r.email);
  const [address, setAddress] = useState(chosen);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [testing, setTesting] = useState(false);
  useEffect(() => setAddress(chosen), [chosen]);

  async function save(key: string, value: boolean | string) {
    if (!preferences.data || busy) return;
    setBusy(true); setFailed(false);
    try {
      const current = preferences.data.options;
      const base = current && typeof current === "object" && !Array.isArray(current) ? current : {};
      const next = { ...preferences.data, options: { ...base, [key]: value } };
      const { error } = await supabase.from("venue_notification_preferences").upsert(next);
      if (error) throw error;
      qc.setQueryData(["notification-preferences", r.id], next);
      await qc.invalidateQueries({ queryKey: ["notification-preferences", r.id] });
    } catch {
      setFailed(true);
      toast.error(c.saveError);
    } finally { setBusy(false); }
  }
  function saveAddress() {
    const value = address.trim();
    if (value === chosen) return;
    if (value && !validEmailAddress(value)) { toast.error(c.invalid); setAddress(chosen); return; }
    void save(VENUE_EMAIL_ADDRESS_KEY, value);
  }
  async function test() {
    if (testing) return;
    setTesting(true);
    try {
      const result = await sendTest({ data: { venueId: r.id } });
      if (result.sent && result.to) toast.success(c.testSent(result.to));
      else toast.error(result.reason === "no_email" ? c.noAddress : c.testFailed);
    } catch { toast.error(c.testFailed); }
    finally { setTesting(false); }
  }

  return <div className="space-y-6">
    <section className="space-y-2">
      <h3 className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><Mail className="h-4 w-4" />{c.address}</h3>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <Input type="email" inputMode="email" aria-label={c.address} value={address} maxLength={254} placeholder={r.email ?? "ola@exemplo.pt"} disabled={busy || !preferences.data} onChange={(e) => setAddress(e.target.value)} onBlur={saveAddress} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
        <Button variant="ghost" size="sm" disabled={testing || busy || !target} onClick={() => void test()}><Send />{testing ? c.testing : c.test}</Button>
      </div>
      <p className={`text-xs ${target ? "text-muted-foreground" : "text-destructive"}`}>{chosen ? "" : target ? c.addressHint(r.email ?? "") : `${c.noAddress} ${c.addressHint("")}`}</p>
    </section>
    {Object.entries(VENUE_EMAIL_SECTIONS).map(([section, keys]) => {
      const group = section as VenueEmailSection;
      const Icon = ICONS[group];
      return <section key={section} className="space-y-2">
        <h3 className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><Icon className="h-4 w-4" />{c[group]}</h3>
        <div className="divide-y divide-border">
          {keys.map((key) => <label key={key} className="flex min-h-12 items-center justify-between gap-4 py-3">
            <span className="min-w-0"><span className="block text-sm font-medium">{c[key]}</span><span className="block text-xs text-muted-foreground">{c.hints[key]}</span></span>
            <Switch aria-label={c[key]} checked={venueEmailEnabled(options, key)} disabled={busy || !preferences.data} onCheckedChange={(value) => void save(key, value)} />
          </label>)}
        </div>
      </section>;
    })}
    <p role="status" className={`text-right text-xs ${failed || preferences.isError ? "text-destructive" : "text-muted-foreground"}`}>{busy ? c.saving : failed || preferences.isError ? c.saveError : !preferences.data ? c.loading : c.saved}</p>
  </div>;
}
