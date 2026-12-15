import { DAILY } from "@/lib/daily-dishes";
import { WidgetList } from "./WidgetList";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, ShoppingBag, Star, Utensils } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { canAccess } from "@/lib/team-rules";
import { formatPrice } from "@/lib/menu";
import { dishOrderCounts } from "@/lib/orders";
import { useDishRatings } from "@/lib/use-catalog";
import { DishDialog } from "./DishDialog";
import type { useOverviewData } from "./OverviewWidgets";

const COPY = {
  pt: { orders: "Pedidos nos últimos 30 dias", rating: "Avaliação", noRating: "Sem avaliações", feature: "Destacar", edit: "Editar", available: "Disponível", empty: "Ainda não há pratos" },
  en: { orders: "Orders in the last 30 days", rating: "Rating", noRating: "No ratings yet", feature: "Feature", edit: "Edit", available: "Available", empty: "No dishes yet" },
} as const;
const ORDER_DAYS = 30;

/** Dishes as a grid of cards: orders, rating and the quick actions a venue uses most (availability, featured, edit). */
export function DishGridWidget({ data: d }: { data: ReturnType<typeof useOverviewData> }) {
  const t = COPY[d.lang];
  const qc = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);
  const canEdit = canAccess(d.r.role, d.r.permissions, "menus");
  const { data: ratings = [] } = useDishRatings(d.r.id);
  const { data: counts } = useQuery({
    queryKey: ["dish-order-counts", d.r.id],
    refetchInterval: 60000,
    queryFn: async () => {
      const { data, error } = await supabase.from("table_orders").select("status, items").eq("restaurant_id", d.r.id)
        .gte("created_at", new Date(Date.now() - ORDER_DAYS * 86400000).toISOString());
      if (error) throw error;
      return dishOrderCounts(data);
    },
  });
  async function feature(id: string, featured: boolean) {
    const { error } = await supabase.from("dishes").update({ featured }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    void qc.invalidateQueries({ queryKey: ["catalog", d.r.id] });
  }
  const open = editing ? d.dishes.find((x) => x.id === editing) : undefined;
  return (
    <>
      <WidgetList className="dish-grid" rowHeight={210} columns={2}>
        {d.dishes.map((dish) => {
          const rating = ratings.find((x) => x.dish_id === dish.id);
          return (
            <article key={dish.id} className="dish-grid-card" data-off={!dish.available}>
              <div className="dish-grid-photo">
                {dish.image_url ? <img src={dish.image_url} alt="" loading="lazy" /> : <Utensils className="h-5 w-5 opacity-40" aria-hidden="true" />}
              </div>
              <div className="min-w-0 px-2.5 pt-2">
                <p className="truncate text-xs font-medium" title={dish.name}>{dish.name}</p>
                <p className="text-[11px] text-muted-foreground tabular-nums">{formatPrice(Number(dish.promo_price ?? dish.price))}</p>
              </div>
              <div className="flex items-center gap-3 px-2.5 pt-1.5 text-[11px] tabular-nums">
                <span className="inline-flex items-center gap-1" title={t.orders} aria-label={`${t.orders}: ${counts?.get(dish.id) ?? 0}`}><ShoppingBag className="h-3 w-3 text-muted-foreground" aria-hidden="true" />{counts?.get(dish.id) ?? 0}</span>
                <span className="inline-flex items-center gap-1" title={rating ? t.rating : t.noRating} aria-label={rating ? `${t.rating}: ${Number(rating.avg_stars).toFixed(1)} (${rating.total})` : t.noRating}>
                  <Star className={`h-3 w-3 ${rating ? "fill-current text-st-reserved" : "text-muted-foreground"}`} aria-hidden="true" />
                  {rating ? <>{Number(rating.avg_stars).toFixed(1)}<span className="text-muted-foreground">({rating.total})</span></> : <span className="text-muted-foreground">—</span>}
                </span>
              </div>
              <div className="dish-grid-actions">
                <Switch disabled={!canEdit} checked={dish.available} title={t.available} aria-label={`${dish.name} ${t.available}`} onCheckedChange={(v) => void d.availability(dish.id, v)} />
                <span className="flex items-center">
                  <Button variant="ghost" size="icon" disabled={!canEdit} title={t.feature} aria-label={`${t.feature} ${dish.name}`} aria-pressed={dish.featured} onClick={() => void feature(dish.id, !dish.featured)}><Star className={dish.featured ? "fill-current" : ""} /></Button>
                  <Button variant="ghost" size="icon" disabled={!canEdit} title={t.edit} aria-label={`${t.edit} ${dish.name}`} onClick={() => setEditing(dish.id)}><Pencil /></Button>
                </span>
              </div>
            </article>
          );
        })}
        {!d.dishes.length && <div className="widget-empty col-span-full"><Utensils className="h-7 w-7 opacity-40" /><p>{t.empty}</p></div>}
      </WidgetList>
      {open && d.cat && <DishDialog open dish={open} cats={d.cat.cats} restaurantId={d.r.id} defaultCategoryId={open.category_id ?? DAILY} onClose={() => setEditing(null)} onSaved={() => void qc.invalidateQueries({ queryKey: ["catalog", d.r.id] })} />}
    </>
  );
}
