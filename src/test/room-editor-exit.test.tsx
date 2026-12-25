import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { useRoomEditor } from "@/components/res/useRoomEditor";

const guard = vi.hoisted(() => ({ blocks: (() => false) as () => boolean }));
vi.mock("@tanstack/react-router", () => ({
  useBlocker: (options: { shouldBlockFn: (paths: { current: { pathname: string }; next: { pathname: string } }) => boolean }) => {
    guard.blocks = () => options.shouldBlockFn({ current: { pathname: "/dashboard/room" }, next: { pathname: "/dashboard/manage" } });
    return { status: "idle", reset: vi.fn(), proceed: vi.fn() };
  },
}));

describe("Room editor exit confirmation", () => {
  it("blocks unsaved changes but does not block the approved discard, including before React rerenders", () => {
    const client = new QueryClient();
    const { result } = renderHook(() => useRoomEditor([], "venue", true), {
      wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
    });
    act(() => result.current.begin());
    act(() => result.current.add("table", "square", "1", 80, 80, null, 0, 0));
    expect(guard.blocks()).toBe(true);
    const leave = vi.fn(() => expect(guard.blocks()).toBe(false));
    act(() => result.current.requestExit(leave));
    expect(leave).not.toHaveBeenCalled();
    act(() => result.current.discardExit());
    expect(leave).toHaveBeenCalledOnce();
    act(() => result.current.begin());
    act(() => result.current.add("table", "square", "1", 80, 80, null, 0, 0));
    expect(guard.blocks()).toBe(true);
  });
});