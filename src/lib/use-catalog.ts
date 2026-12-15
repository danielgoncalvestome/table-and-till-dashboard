import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Average stars and number of ratings per dish; shared by every dashboard widget that shows ratings. */
export function useDishRatings(restaurantId: string) {
  return useQuery({
    queryKey: ["dish-ratings", restaurantId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("dish_rating_summary", { _restaurant_id: restaurantId });
      if (error) throw error;
      return data;
    },
  });
}

/** All menus/categories/dishes for a restaurant (member view, incl. archived). */
export function useCatalog(restaurantId: string) {
  return useQuery({
    queryKey: ["catalog", restaurantId],
    queryFn: async () => {
      const [m, c, d] = await Promise.all([
        supabase.from("menus").select("*").eq("restaurant_id", restaurantId).order("position"),
        supabase.from("categories").select("*").eq("restaurant_id", restaurantId).order("position"),
        supabase.from("dishes").select("*").eq("restaurant_id", restaurantId).order("position"),
      ]);
      if (m.error || c.error || d.error) throw m.error ?? c.error ?? d.error;
      return { menus: m.data, cats: c.data, dishes: d.data };
    },
  });
}

/** Days on which each daily dish was activated, newest first (today's activations and the history). */
export function useDailyDays(restaurantId: string) {
  return useQuery({
    queryKey: ["daily-days", restaurantId],
    queryFn: async () => {
      const { data, error } = await supabase.from("daily_dish_days").select("dish_id,day").eq("restaurant_id", restaurantId).order("day", { ascending: false }).order("dish_id").limit(1000);
      if (error) throw error;
      return data;
    },
  });
}

/** Turns a daily dish on or off for one day. */
export async function setDailyDay(restaurantId: string, dishId: string, day: string, on: boolean) {
  const q = supabase.from("daily_dish_days");
  const { error } = on ? await q.upsert({ restaurant_id: restaurantId, dish_id: dishId, day }, { onConflict: "dish_id,day", ignoreDuplicates: true }) : await q.delete().eq("dish_id", dishId).eq("day", day);
  if (error) throw error;
}
