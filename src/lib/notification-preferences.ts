import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationMuteUntil, notificationsMuted, type MuteUntil } from "./notification-mute";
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

/** Shares the venue's RLS-protected preference; never rewrites event or email choices. */
export function useNotificationMute(restaurantId: string) {
  const preferences = useVenueNotificationPreferences(restaurantId);
  const qc = useQueryClient();
  const until = notificationMuteUntil(preferences.data?.options);
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    if (!until || until === "forever" || !notificationsMuted(until)) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(Date.parse(until) - Date.now(), 2147483647));
    return () => clearTimeout(timer);
  }, [until, now]);
  const save = useMutation({
    mutationFn: async (value: MuteUntil) => {
      // Re-read before merging so other controls' changes are preserved.
      const { data, error: readError } = await supabase.from("venue_notification_preferences").select("*").eq("restaurant_id", restaurantId).maybeSingle();
      if (readError) throw readError;
      const options = data?.options;
      const record = options && typeof options === "object" && !Array.isArray(options) ? options : {};
      const next = { ...(data ?? { restaurant_id: restaurantId, intelligence_enabled: true, statistics_enabled: true }), options: { ...record, mute_until: value } };
      const { error } = await supabase.from("venue_notification_preferences").upsert(next);
      if (error) throw error;
      qc.setQueryData(["notification-preferences", restaurantId], next);
      await qc.invalidateQueries({ queryKey: ["notification-preferences", restaurantId] });
    },
  });
  return { muted: now > 0 && notificationsMuted(until, now), until, save, ready: !!preferences.data };
}
