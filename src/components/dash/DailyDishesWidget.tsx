import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Sun, Utensils } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { canAccess } from "@/lib/team-rules";
import { formatPrice } from "@/lib/menu";
import { activeDailyIds, dailyCopy, isDaily, venueToday } from "@/lib/daily-dishes";
import { setDailyDay, useDailyDays } from "@/lib/use-catalog";
import { WidgetList } from "./WidgetList";
import type { useOverviewData } from "./OverviewWidgets";

/** The venue's daily dishes with today's switch; the ones on the menu today come first. */
export function DailyDishesWidget({ data: d }: { data: ReturnType<typeof useOverviewData> }) {
  const c = dailyCopy(d.lang);
  const qc = useQueryClient();
  const [pending, setPending] = useState<string | null>(null);
  const { data: days = [] } = useDailyDays(d.r.id);
  const today = venueToday(d.r.timezone);
  const active = activeDailyIds(days, today);
  const canEdit = canAccess(d.r.role, d.r.permissions, "menus");
  const dishes = d.dishes.filter(isDaily).sort((a, b) => Number(active.has(b.id)) - Number(active.has(a.id)));
  async function toggle(id: string, on: boolean) {
    setPending(id);
    try {
      await setDailyDay(d.r.id, id, today, on);
      await qc.invalidateQueries({ queryKey: ["daily-days", d.r.id] });
    } catch { toast.error(d.lang === "pt" ? "Não foi possível guardar" : "Could not save"); }
    finally { setPending(null); }
  }
  return (
    <WidgetList rowHeight={49}>
      {dishes.map((dish) => (
        <div key={dish.id} className="flex items-center gap-2 border-b py-2 text-xs" data-daily-active={active.has(dish.id)}>
          {dish.image_url
            ? <img src={dish.image_url} alt="" loading="lazy" className="h-8 w-8 shrink-0 rounded-md object-cover" />
            : <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-muted"><Utensils className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" /></span>}
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{dish.name}</span>
            <span className="block truncate text-[11px] tabular-nums text-muted-foreground">{formatPrice(Number(dish.promo_price ?? dish.price), d.lang)}{active.has(dish.id) && <> · {c.active}</>}</span>
          </span>
          <Switch disabled={!canEdit || pending === dish.id} checked={active.has(dish.id)} title={c.activate} aria-label={`${c.active}: ${dish.name}`} onCheckedChange={(on) => void toggle(dish.id, on)} />
        </div>
      ))}
      {!dishes.length && <div className="widget-empty"><Sun className="h-7 w-7 opacity-40" /><p>{c.emptyHistory}</p></div>}
    </WidgetList>
  );
}
