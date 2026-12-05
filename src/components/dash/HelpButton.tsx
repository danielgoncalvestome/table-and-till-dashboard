import { useState } from "react";
import { LifeBuoy } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SupportChat } from "@/components/support/SupportChat";
import { useSupportCopy } from "@/lib/i18n";
import { supportTopic, useSupportRealtime, useSupportThread } from "@/lib/support-chat";
import { unreadSupport } from "@/lib/support-rules";
import { useVenueNotificationPreferences } from "@/lib/notification-preferences";
import { notificationEnabled } from "@/lib/notification-options";

/** Always-visible help pill in the top bar; opens the venue's conversation with the platform team. */
export function HelpButton({ restaurantId }: { restaurantId: string }) {
  const c = useSupportCopy();
  const [open, setOpen] = useState(false);
  const thread = useSupportThread(restaurantId);
  useSupportRealtime(supportTopic(restaurantId));
  const preferences = useVenueNotificationPreferences(restaurantId);
  const unread = notificationEnabled(preferences.data, "support") ? unreadSupport(thread.data ?? [], false) : 0;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <span className="help-pill">
        <PopoverTrigger asChild>
          <button type="button" aria-label={unread ? `${c.help} (${unread})` : c.help}>
            <LifeBuoy className="h-3 w-3" />
            <span>{c.help}</span>
            {unread > 0 && <span className="help-pill-count" data-testid="help-unread">{unread}</span>}
          </button>
        </PopoverTrigger>
      </span>
      <PopoverContent align="end" sideOffset={8} className="support-popover" aria-label={c.title}>
        <header className="support-popover-head">
          <span className="support-avatar"><LifeBuoy className="h-4 w-4" /></span>
          <strong className="max-w-full truncate text-xs font-medium">{c.title}</strong>
        </header>
        {open && <SupportChat restaurantId={restaurantId} asSupport={false} />}
      </PopoverContent>
    </Popover>
  );
}
