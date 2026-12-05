import { describe, expect, it } from "vitest";
import { SUPPORT_IMAGE_MAX_BYTES, SUPPORT_MAX_LENGTH, cleanSupportBody, supportImageProblem, supportThreads, unreadSupport, type SupportMessage } from "@/lib/support-rules";

const msg = (id: string, restaurant_id: string, from_support: boolean, created_at: string, read_at: string | null = null): SupportMessage =>
  ({ id, restaurant_id, from_support, body: id, image_path: null, read_at, created_at });

describe("support conversations", () => {
  it("does not send empty messages and caps long ones", () => {
    expect(cleanSupportBody("   \n ")).toBeNull();
    expect(cleanSupportBody("  olá  ")).toBe("olá");
    expect(cleanSupportBody("a".repeat(SUPPORT_MAX_LENGTH + 50))).toHaveLength(SUPPORT_MAX_LENGTH);
  });

  it("counts as unread only what the other side wrote and nobody opened", () => {
    const list = [
      msg("1", "a", false, "2026-12-04T10:00:00Z"),
      msg("2", "a", true, "2026-12-04T10:01:00Z"),
      msg("3", "a", false, "2026-12-04T10:02:00Z", "2026-12-04T10:03:00Z"),
    ];
    expect(unreadSupport(list, true)).toBe(1); // the team still has message 1 to read
    expect(unreadSupport(list, false)).toBe(1); // the venue still has message 2 to read
  });

  it("lists one conversation per venue with messages, newest first", () => {
    const venues = [{ id: "a" }, { id: "b" }, { id: "c" }];
    const threads = supportThreads([
      msg("1", "a", false, "2026-12-04T10:00:00Z"),
      msg("2", "b", false, "2026-12-04T11:00:00Z"),
      msg("3", "a", true, "2026-12-04T09:00:00Z"),
    ], venues);
    expect(threads.map((t) => t.venue.id)).toEqual(["b", "a"]);
    expect(threads[1]?.last.id).toBe("1");
    expect(threads[1]?.unread).toBe(1);
  });

  it("accepts only PNG, JPG, WebP or GIF images up to 5 MB", () => {
    expect(supportImageProblem({ type: "image/jpeg", size: 1024 })).toBeNull();
    expect(supportImageProblem({ type: "image/png", size: SUPPORT_IMAGE_MAX_BYTES })).toBeNull();
    expect(supportImageProblem({ type: "image/png", size: SUPPORT_IMAGE_MAX_BYTES + 1 })).toBe("size");
    expect(supportImageProblem({ type: "image/svg+xml", size: 1024 })).toBe("type");
    expect(supportImageProblem({ type: "application/pdf", size: 1024 })).toBe("type");
  });
});
