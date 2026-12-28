import { supabase } from "@/integrations/supabase/client";
import { manualOrderRows, type ManualUnitEntry } from "./manual-units";

const COLUMNS = "id,dish_id,qty,sold_at,dish:dishes(name)";

/** Hand-recorded units of the period, newest first, in bounded pages. */
export async function fetchManualUnits(restaurantId: string, days: number): Promise<ManualUnitEntry[]> {
  const since = new Date(Date.now() - days * 864e5).toISOString();
  const out: ManualUnitEntry[] = [];
  while (out.length < 5000) {
    const { data, error } = await supabase.from("manual_unit_entries").select(COLUMNS).eq("restaurant_id", restaurantId).gte("sold_at", since)
      .order("sold_at", { ascending: false }).order("id", { ascending: false }).range(out.length, out.length + 999);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}
export const fetchManualOrderRows = async (restaurantId: string, days: number) => manualOrderRows(await fetchManualUnits(restaurantId, days));

export async function addManualUnits(restaurantId: string, lines: { dish_id: string; qty: number }[], soldAt: string) {
  const { data: u } = await supabase.auth.getUser();
  const { error } = await supabase.from("manual_unit_entries").insert(lines.map((l) => ({ restaurant_id: restaurantId, dish_id: l.dish_id, qty: l.qty, sold_at: soldAt, created_by: u.user?.id ?? null })));
  if (error) throw error;
}
export async function removeManualUnits(id: string) {
  const { error } = await supabase.from("manual_unit_entries").delete().eq("id", id);
  if (error) throw error;
}
