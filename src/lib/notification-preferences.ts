import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useVenueNotificationPreferences(restaurantId: string) {
  return useQuery({
    queryKey: ["notification-preferences", restaurantId],
    queryFn: async () => {
      const { data, error } = await supabase.from("venue_notification_preferences").select("*").eq("restaurant_id", restaurantId).maybeSingle();
      if (error) throw error;
      return data ?? { restaurant_id: restaurantId, intelligence_enabled: true, statistics_enabled: true, options: {} };
    },
    staleTime: 60000,
    refetchInterval: 60000,
  });
}