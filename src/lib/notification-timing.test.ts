import { afterEach, expect, it, vi } from "vitest";
import { scheduleNotificationDismiss } from "./notification-timing";

afterEach(() => vi.useRealTimers());

it("dismisses after four seconds, not before", () => {
  vi.useFakeTimers();
  const dismiss = vi.fn();
  scheduleNotificationDismiss(dismiss);
  vi.advanceTimersByTime(3999);
  expect(dismiss).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(dismiss).toHaveBeenCalledTimes(1);
});

it("cancels dismissal when removed", () => {
  vi.useFakeTimers();
  const dismiss = vi.fn();
  scheduleNotificationDismiss(dismiss)();
  vi.advanceTimersByTime(4000);
  expect(dismiss).not.toHaveBeenCalled();
});