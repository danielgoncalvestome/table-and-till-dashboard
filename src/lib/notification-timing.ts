export const NOTIFICATION_DURATION = 4000;

export function scheduleNotificationDismiss(dismiss: () => void) {
  const timer = setTimeout(dismiss, NOTIFICATION_DURATION);
  return () => clearTimeout(timer);
}