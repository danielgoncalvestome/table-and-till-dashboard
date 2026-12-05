import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const BOOKING_REALTIME_EVENT = "booking_changed";
export const bookingTopic = (slug: string) => `booking:${slug}`;

const DASHBOARD_BOOKING_KEYS = [
  "reservations",
  "reservations-range",
  "res-search",
  "booking-availability",
  "pending-reservations",
  "pending-reservations-count",
  "res-intel",
  "an-res",
  "waitlist",
  "zones",
  "tables",
] as const;

/** Every cache that can render reservation information or availability. */
export function bookingQueryKeys(slug: string, restaurantId?: string): unknown[][] {
  const keys: unknown[][] = [["book-info", slug], ["slots", slug]];
  if (!restaurantId) return keys;
  for (const key of DASHBOARD_BOOKING_KEYS) keys.push([key, restaurantId]);
  keys.push(["my-restaurants"], ["admin-restaurants"], ["admin-managed"], ["admin-r", restaurantId]);
  return keys;
}

/**
 * Listens for a data-free doorbell and rereads through the existing RLS/RPC paths.
 * One instance per page; broadcast topics are shared across open tabs.
 */
export function useBookingRealtime(slug: string, restaurantId?: string) {
  const queryClient = useQueryClient();
  const wasSubscribed = useRef(false);

  useEffect(() => {
    if (!slug) return;
    let debounce: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      if (debounce) clearTimeout(debounce);
      debounce = setTimeout(() => {
        for (const queryKey of bookingQueryKeys(slug, restaurantId)) {
          void queryClient.invalidateQueries({ queryKey });
        }
      }, 150);
    };

    const channel = supabase
      .channel(bookingTopic(slug), { config: { private: true } })
      .on("broadcast", { event: BOOKING_REALTIME_EVENT }, refresh)
      .subscribe((status) => {
        if (status !== "SUBSCRIBED") return;
        // Initial queries are already loading. A later subscription means a reconnect,
        // whose missed broadcasts are not replayed, so all visible booking data is stale.
        if (wasSubscribed.current) refresh();
        wasSubscribed.current = true;
      });

    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      wasSubscribed.current = false;
      if (debounce) clearTimeout(debounce);
      window.removeEventListener("focus", onFocus);
      void supabase.removeChannel(channel);
    };
  }, [queryClient, restaurantId, slug]);
}
