import { useVenuePlan } from "@/lib/use-plans";
import { planFeature } from "@/lib/billing-rules";
import { useState } from "react";
import { ShoppingBag, Utensils } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useRestaurant } from "@/lib/restaurant";
import { useTakeawayCopy } from "@/lib/i18n";

export function OrderSettings() {
  const { restaurant: r, refresh } = useRestaurant();
  const { data: venuePlan } = useVenuePlan(r.id);
  const c = useTakeawayCopy();
  const [saving, setSaving] = useState(false);
  async function save(key: "takeaway_enabled" | "orders_enabled", value: boolean) {
    if (!planFeature(venuePlan ?? null, key === "takeaway_enabled" ? "takeaway" : "table")) return;
    setSaving(true);
    const patch = key === "takeaway_enabled" ? { takeaway_enabled: value } : { orders_enabled: value };
    const { error } = await supabase.from("restaurants").update(patch).eq("id", r.id);
    if (error) toast.error(error.message);
    else await refresh();
    setSaving(false);
  }
  return <div className="space-y-3">
    {([{ key: "takeaway_enabled", label: c.enable, icon: ShoppingBag }, { key: "orders_enabled", label: c.tableEnable, icon: Utensils }] as const).map(({ key, label, icon: Icon }) => (
      <label key={key} className="flex items-center justify-between gap-4 rounded-xl border bg-card p-4">
        <span className="flex items-center gap-3 text-sm font-medium"><Icon className="h-4 w-4 text-muted-foreground" />{label}</span>
        <Switch aria-label={label} checked={r[key]} disabled={saving || !planFeature(venuePlan ?? null, key === "takeaway_enabled" ? "takeaway" : "table")} onCheckedChange={(v) => save(key, v)} />
      </label>
    ))}
    <p className="text-xs text-muted-foreground">Take-away: plano Take Away ou Restaurante. Pedidos das mesas: plano Restaurante.</p>
    <p role="status" className="text-right text-xs text-muted-foreground">{saving ? c.saving : c.saved}</p>
  </div>;
}