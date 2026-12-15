import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Toaster as Sonner, toast, useSonner } from "sonner";
import { NOTIFICATION_DURATION, scheduleNotificationDismiss } from "@/lib/notification-timing";
import { retiredNotification } from "@/lib/notification-rules";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const { toasts } = useSonner();
  const timers = useRef(new Map<string | number, () => void>());
  useEffect(() => {
    const active = new Set(toasts.filter((item) => {
      if (retiredNotification(item.id, item.title, item.type)) { toast.dismiss(item.id); return false; }
      return !item.delete && item.type !== "loading";
    }).map((item) => item.id));
    for (const [id, cancel] of timers.current) {
      if (!active.has(id)) { cancel(); timers.current.delete(id); }
    }
    for (const id of active) {
      if (!timers.current.has(id)) {
        timers.current.set(id, scheduleNotificationDismiss(() => toast.dismiss(id)));
      }
    }
  }, [toasts]);
  useEffect(() => {
    const pending = timers.current;
    return () => { for (const cancel of pending.values()) cancel(); pending.clear(); };
  }, []);
  if (!mounted) return null;
  return createPortal(
    <Sonner
      className="toaster group apple-notifications"
      position="top-right"
      duration={NOTIFICATION_DURATION}
      expand
      visibleToasts={3}
      gap={10}
      offset={{ top: 38, right: 24 }}
      mobileOffset={{ top: 40, right: 12, left: 12 }}
      swipeDirections={["top"]}
      toastOptions={{
        classNames: {
          toast: "group toast apple-notification",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />,
    document.body,
  );
};

export { Toaster };
