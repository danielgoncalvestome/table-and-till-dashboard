import { supabase } from "@/integrations/supabase/client";
import { manualOrderRows, type ManualUnitEntry } from "./manual-units";

const COLUMNS = "id,dish_id,qty,sold_at,dish:dishes(name)";

/** Five latest entries for correction; totals are aggregated separately over the full period. */
export async function fetchManualUnits(restaurantId: string, days: number): Promise<ManualUnitEntry[]> {
  const since = new Date(Date.now() - days * 864e5).toISOString();
  const { data, error } = await supabase.from("manual_unit_entries").select(COLUMNS).eq("restaurant_id", restaurantId).gte("sold_at", since)
    .order("sold_at", { ascending: false }).order("id", { ascending: false }).limit(5);
  if (error) throw error;
  return data ?? [];
}
export async function fetchManualOrderRows(restaurantId: string, days: number) {
  const since = new Date(Date.now() - days * 864e5).toISOString();
  const { data, error } = await supabase.rpc("manual_unit_totals", { _restaurant_id: restaurantId, _since: since });
  if (error) throw error;
  return manualOrderRows((data ?? []).map((e) => ({ id: e.dish_id, dish_id: e.dish_id, qty: Number(e.qty), sold_at: new Date().toISOString(), dish: { name: e.name } })));
}

export async function addManualUnits(restaurantId: string, lines: { dish_id: string; qty: number }[], soldAt: string) {
  const { data: u } = await supabase.auth.getUser();
  const { error } = await supabase.from("manual_unit_entries").insert(lines.map((l) => ({ restaurant_id: restaurantId, dish_id: l.dish_id, qty: l.qty, sold_at: soldAt, created_by: u.user?.id ?? null })));
  if (error) throw error;
}
export async function removeManualUnits(id: string) {
  const { error } = await supabase.from("manual_unit_entries").delete().eq("id", id);
  if (error) throw error;
}
