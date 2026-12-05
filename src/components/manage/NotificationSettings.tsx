import { useState } from "react";
import { Bell, CalendarDays, ChefHat, Brain, MessageCircle, CircleCheck } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { useNotificationCopy, useNotificationSettingsCopy } from "@/lib/i18n";
import { useRestaurant } from "@/lib/restaurant";
import { supabase } from "@/integrations/supabase/client";
import { useVenueNotificationPreferences } from "@/lib/notification-preferences";
import { NOTIFICATION_SECTIONS, optionEnabled, type NotificationOption } from "@/lib/notification-options";

const ICONS = { general: Bell, reservations: CalendarDays, orders: ChefHat, menus: Brain, messages: MessageCircle, system: CircleCheck };

export function NotificationSettings() {
  const { restaurant: r } = useRestaurant();
  const c = useNotificationCopy();
  const labels = useNotificationSettingsCopy();
  const qc = useQueryClient();
  const preferences = useVenueNotificationPreferences(r.id);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function save(key: NotificationOption, value: boolean) {
    if (!preferences.data || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const current = preferences.data.options;
      const options = current && typeof current === "object" && !Array.isArray(current) ? current : {};
      const update = key === "intelligence_enabled" || key === "statistics_enabled" ? { [key]: value } : { options: { ...options, [key]: value } };
      const next = { ...preferences.data, ...update };
      const { error } = await supabase.from("venue_notification_preferences").upsert(next);
      if (error) throw error;
      qc.setQueryData(["notification-preferences", r.id], next);
      await qc.invalidateQueries({ queryKey: ["notification-preferences", r.id] });
    } catch {
      setFailed(true);
      toast.error(labels.saveError);
    } finally { setBusy(false); }
  }
  return <div className="space-y-6">
    {Object.entries(NOTIFICATION_SECTIONS).map(([section, keys]) => {
      const group = section as keyof typeof NOTIFICATION_SECTIONS;
      const Icon = ICONS[group];
      return <section key={section} className="space-y-2">
        <h3 className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><Icon className="h-4 w-4" />{labels[group]}</h3>
        <div className="divide-y divide-border">
          {keys.map((key) => <label key={key} className="flex min-h-12 items-center justify-between gap-4 py-3">
            <span className="min-w-0 text-sm font-medium">{labels[key]}</span>
            <Switch aria-label={labels[key]} checked={optionEnabled(preferences.data, key)} disabled={busy || !preferences.data || (key !== "enabled" && !optionEnabled(preferences.data, "enabled"))} onCheckedChange={(value) => void save(key, value)} />
          </label>)}
        </div>
      </section>;
    })}
    <p role="status" className={`text-right text-xs ${failed || preferences.isError ? "text-destructive" : "text-muted-foreground"}`}>{busy ? c.saving : failed || preferences.isError ? labels.saveError : !preferences.data ? labels.loading : c.savedSettings}</p>
  </div>;
}