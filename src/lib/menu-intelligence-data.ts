import { supabase } from "@/integrations/supabase/client";
import type { OrderRow } from "./insights";
import { fetchManualOrderRows } from "./manual-units-data";

/** Bounded, ordered pages; partial coverage is explicitly shown in the UI. */
export async function fetchIntelligenceOrders(restaurantId: string, days: number) {
  const since = new Date(Date.now() - days * 864e5).toISOString();
  const manual = await fetchManualOrderRows(restaurantId, days);
  const rows: OrderRow[] = [];
  const limit = 20000;
  while (rows.length < limit) {
    const { data, error } = await supabase.from("table_orders").select("created_at,status,total,items")
      .eq("restaurant_id", restaurantId).gte("created_at", since)
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .range(rows.length, rows.length + 999);
    if (error) throw error;
    if (!data?.length) return { rows: [...rows, ...manual], limited: false };
    rows.push(...data);
  }
  return { rows: [...rows, ...manual], limited: true };
}