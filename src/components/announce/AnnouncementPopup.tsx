import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { Megaphone } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useRestaurant } from "@/lib/restaurant";
import { useVenueNotificationPreferences } from "@/lib/notification-preferences";
import { notificationEnabled } from "@/lib/notification-options";

/** Shows each targeted announcement once per user, then records it as read. */
export function AnnouncementPopup() {
  const { restaurant } = useRestaurant();
  const preferences = useVenueNotificationPreferences(restaurant.id);
  const qc = useQueryClient();
  const shown = useRef(new Set<string>());
  const { data } = useQuery({
    queryKey: ["announcement-unread"],
    refetchInterval: 60000,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id;
      if (!uid) return null;
      const [{ data: list }, { data: reads }] = await Promise.all([
        supabase.from("announcements").select("*").order("created_at", { ascending: true }),
        supabase.from("announcement_reads").select("announcement_id").eq("user_id", uid),
      ]);
      const seen = new Set((reads ?? []).map((r) => r.announcement_id));
      const next = (list ?? []).find((a) => !seen.has(a.id));
      return next ? { a: next, uid } : null;
    },
  });
  useEffect(() => {
    if (!data || !preferences.data || !notificationEnabled(preferences.data, "announcements") || shown.current.has(data.a.id)) return;
    shown.current.add(data.a.id);
    const { a, uid } = data;
    toast(a.title, { id: `announcement:${a.id}`, description: [a.subtitle, a.body].filter(Boolean).join("\n"), icon: <Megaphone className="h-4 w-4" />, className: "notification-event" });
    const timer = setTimeout(async () => {
      const { error } = await supabase.from("announcement_reads").upsert({ announcement_id: a.id, user_id: uid });
      if (!error) void qc.invalidateQueries({ queryKey: ["announcement-unread"] });
    }, 4350);
    return () => clearTimeout(timer);
  }, [data, qc, preferences.data]);
  return null;
}
