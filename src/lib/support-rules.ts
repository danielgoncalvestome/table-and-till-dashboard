/** Pure rules for the support conversations between a venue and the platform team. */
export type SupportMessage = {
  id: string;
  restaurant_id: string;
  from_support: boolean;
  body: string;
  image_path: string | null;
  read_at: string | null;
  created_at: string;
};

export const SUPPORT_MAX_LENGTH = 2000;
export const SUPPORT_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
export const SUPPORT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

/** Why an image cannot be sent, or null when it can: only common photo formats, up to 5 MB. */
export function supportImageProblem(file: { type: string; size: number }): "type" | "size" | null {
  if (!(SUPPORT_IMAGE_TYPES as readonly string[]).includes(file.type)) return "type";
  if (file.size > SUPPORT_IMAGE_MAX_BYTES) return "size";
  return null;
}

/** Text as it is stored: trimmed and capped; null when there is nothing to send. */
export function cleanSupportBody(text: string): string | null {
  const body = text.trim().slice(0, SUPPORT_MAX_LENGTH);
  return body ? body : null;
}

/** Messages the other side wrote that this side has not opened yet. */
export function unreadSupport(messages: readonly SupportMessage[], asSupport: boolean): number {
  return messages.filter((m) => m.from_support !== asSupport && !m.read_at).length;
}

export type SupportThread<V> = { venue: V; last: SupportMessage; unread: number };

/** One conversation per venue that has messages, newest activity first, with what the team still has to read. */
export function supportThreads<V extends { id: string }>(messages: readonly SupportMessage[], venues: readonly V[]): SupportThread<V>[] {
  const byVenue = new Map<string, SupportMessage[]>();
  for (const m of messages) {
    const list = byVenue.get(m.restaurant_id);
    if (list) list.push(m);
    else byVenue.set(m.restaurant_id, [m]);
  }
  const threads: SupportThread<V>[] = [];
  for (const venue of venues) {
    const list = byVenue.get(venue.id);
    if (!list?.length) continue;
    const last = list.reduce((a, b) => (b.created_at > a.created_at ? b : a));
    threads.push({ venue, last, unread: unreadSupport(list, true) });
  }
  return threads.sort((a, b) => (a.last.created_at < b.last.created_at ? 1 : -1));
}
