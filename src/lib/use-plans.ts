import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { PLANS, withPrices, type VenuePlan } from './billing-rules';
export function usePlans() {
  const { data } = useQuery({ queryKey: ['plan_prices'], queryFn: async () => (await supabase.from('plan_prices').select('price_id,cents')).data ?? [] });
  return data ? withPrices(data) : PLANS;
}

/** Member-scoped RPC; the browser never infers access from stored settings or test payments. */
export function useVenuePlan(restaurantId: string | undefined) {
  return useQuery({ queryKey: ["venue-plan", restaurantId], enabled: !!restaurantId, staleTime: 30_000, refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("venue_plans", { _ids: [restaurantId!] });
      if (error) throw error;
      const plan = data?.[0]?.plan;
      return plan === "menu" || plan === "takeaway" || plan === "restaurant" ? plan as VenuePlan : null;
    },
  });
}
