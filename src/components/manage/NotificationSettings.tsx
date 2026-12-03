import { useState } from "react";
import { BarChart3, Brain } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { useNotificationCopy } from "@/lib/i18n";
import { useRestaurant } from "@/lib/restaurant";
import { supabase } from "@/integrations/supabase/client";
import { useVenueNotificationPreferences } from "@/components/dash/NotificationProvider";

export function NotificationSettings() {
  const { restaurant: r } = useRestaurant();
  const c = useNotificationCopy();
  const qc = useQueryClient();
  const preferences = useVenueNotificationPreferences(r.id);
  const [busy, setBusy] = useState(false);
  async function save(key: "intelligence_enabled" | "statistics_enabled", value: boolean) {
    if (!preferences.data || busy) return;
    setBusy(true);
    const { error } = await supabase.from("venue_notification_preferences").upsert({ ...preferences.data, [key]: value });
    if (error) toast.error(error.message);
    else await qc.invalidateQueries({ queryKey: ["notification-preferences", r.id] });
    setBusy(false);
  }
  return <div className="space-y-3">
    {([{ key: "intelligence_enabled", label: c.intelligence, icon: Brain }, { key: "statistics_enabled", label: c.statistics, icon: BarChart3 }] as const).map(({ key, label, icon: Icon }) => <label key={key} className="flex items-center justify-between gap-4 rounded-xl border bg-card p-4"><span className="flex items-center gap-3 text-sm font-medium"><Icon className="h-4 w-4 shrink-0 text-muted-foreground" />{label}</span><Switch aria-label={label} checked={preferences.data?.[key] ?? true} disabled={busy || !preferences.data} onCheckedChange={(v) => save(key, v)} /></label>)}
    <p role="status" className="text-right text-xs text-muted-foreground">{busy ? c.saving : preferences.isError ? c.invalid : c.savedSettings}</p>
  </div>;
}