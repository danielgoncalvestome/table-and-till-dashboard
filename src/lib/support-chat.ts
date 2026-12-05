import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { cleanSupportBody, supportImageProblem, type SupportMessage } from "@/lib/support-rules";

export const SUPPORT_REALTIME_EVENT = "support_changed";
export const supportTopic = (restaurantId: string) => `support:${restaurantId}`;
export const SUPPORT_ADMIN_TOPIC = "support:admin";
const COLUMNS = "id, restaurant_id, from_support, body, image_path, read_at, created_at";
export const SUPPORT_IMAGE_BUCKET = "support-images";

/** One venue's conversation, oldest first. Reads go through RLS: members see their venue, admins see all. */
export function useSupportThread(restaurantId: string | null) {
  return useQuery({
    queryKey: ["support", "thread", restaurantId],
    enabled: !!restaurantId,
    queryFn: async (): Promise<SupportMessage[]> => {
      const { data, error } = await supabase
        .from("support_messages")
        .select(COLUMNS)
        .eq("restaurant_id", restaurantId!)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []).reverse();
    },
  });
}

/** Every venue's recent messages, for the admin inbox. */
export function useSupportInbox(enabled: boolean) {
  return useQuery({
    queryKey: ["support", "inbox"],
    enabled,
    queryFn: async (): Promise<SupportMessage[]> => {
      const { data, error } = await supabase
        .from("support_messages")
        .select(COLUMNS)
        .order("created_at", { ascending: false })
        .limit(2000);
      if (error) throw error;
      return data ?? [];
    },
  });
}

const IMAGE_EXTENSION: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };

/** Sends text, an image, or an image with a caption. Images live in the venue's own private folder. */
export async function sendSupportMessage(restaurantId: string, text: string, asSupport: boolean, image?: File | null) {
  const body = cleanSupportBody(text);
  if (!body && !image) return;
  if (image && supportImageProblem(image)) throw new Error("invalid image");
  const { data } = await supabase.auth.getSession();
  const sender = data.session?.user.id;
  if (!sender) throw new Error("not signed in");
  let imagePath: string | null = null;
  if (image) {
    imagePath = `${restaurantId}/${crypto.randomUUID()}.${IMAGE_EXTENSION[image.type] ?? "jpg"}`;
    const upload = await supabase.storage.from(SUPPORT_IMAGE_BUCKET).upload(imagePath, image, { contentType: image.type });
    if (upload.error) throw upload.error;
  }
  const { error } = await supabase
    .from("support_messages")
    .insert({ restaurant_id: restaurantId, sender_id: sender, from_support: asSupport, body: body ?? "", image_path: imagePath });
  if (error) throw error;
}

/** Short-lived link to a private chat image; kept outside the "support" keys so doorbells do not re-sign it. */
export function useSupportImage(path: string) {
  return useQuery({
    queryKey: ["support-image", path],
    staleTime: 50 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(SUPPORT_IMAGE_BUCKET).createSignedUrl(path, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}

export async function markSupportRead(restaurantId: string, asSupport: boolean) {
  const { error } = await supabase.rpc("mark_support_read", { _restaurant_id: restaurantId, _as_support: asSupport });
  if (error) throw error;
}

/**
 * Data-free doorbell for support conversations; rereads go through the RLS queries above.
 * Join each topic once per page: the help button owns the venue topic, the admin page owns the inbox topic.
 */
export function useSupportRealtime(topic: string | null) {
  const queryClient = useQueryClient();
  const wasSubscribed = useRef(false);
  useEffect(() => {
    if (!topic) return;
    let debounce: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      if (debounce) clearTimeout(debounce);
      debounce = setTimeout(() => void queryClient.invalidateQueries({ queryKey: ["support"] }), 120);
    };
    const channel = supabase
      .channel(topic, { config: { private: true } })
      .on("broadcast", { event: SUPPORT_REALTIME_EVENT }, refresh)
      .subscribe((status) => {
        if (status !== "SUBSCRIBED") return;
        if (wasSubscribed.current) refresh();
        wasSubscribed.current = true;
      });
    window.addEventListener("focus", refresh);
    return () => {
      wasSubscribed.current = false;
      if (debounce) clearTimeout(debounce);
      window.removeEventListener("focus", refresh);
      void supabase.removeChannel(channel);
    };
  }, [queryClient, topic]);
}
