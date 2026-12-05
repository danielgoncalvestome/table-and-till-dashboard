import { useMemo, useState } from "react";
import { ArrowLeft, MessagesSquare, Search } from "lucide-react";
import { SupportChat } from "@/components/support/SupportChat";
import { useI18n, useSupportCopy } from "@/lib/i18n";
import { useSupportInbox } from "@/lib/support-chat";
import { supportThreads } from "@/lib/support-rules";

type Venue = { id: string; name: string; logo_url: string | null };

/** Admin inbox: venues with conversations on the left, the selected conversation on the right. */
export function SupportInbox({ venues }: { venues: Venue[] }) {
  const c = useSupportCopy();
  const { lang } = useI18n();
  const inbox = useSupportInbox(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const threads = useMemo(() => supportThreads(inbox.data ?? [], venues), [inbox.data, venues]);
  const needle = q.trim().toLocaleLowerCase();
  const rows = useMemo(() => {
    const withThread = threads.map((t) => ({ venue: t.venue, last: t.last as typeof t.last | null, unread: t.unread }));
    if (!needle) return withThread;
    const seen = new Set(threads.map((t) => t.venue.id));
    // Searching also offers venues that never wrote, so the team can start a conversation.
    const others = venues.filter((v) => !seen.has(v.id)).map((venue) => ({ venue, last: null, unread: 0 }));
    return [...withThread, ...others].filter((r) => r.venue.name.toLocaleLowerCase().includes(needle));
  }, [threads, venues, needle]);
  const current = venues.find((v) => v.id === selected) ?? null;
  const locale = lang === "pt" ? "pt-PT" : "en-GB";
  const when = (iso: string) => {
    const d = new Date(iso);
    return d.toDateString() === new Date().toDateString()
      ? d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString(locale, { day: "2-digit", month: "2-digit" });
  };
  const avatar = (v: Venue) => (
    <span className="support-avatar">
      {v.logo_url ? <img src={v.logo_url} alt="" className="h-full w-full rounded-full object-cover" /> : v.name.slice(0, 1).toLocaleUpperCase()}
    </span>
  );
  return (
    <div className={`support-inbox ${current ? "has-thread" : ""}`}>
      <aside className="support-inbox-list">
        <label className="support-inbox-search">
          <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={c.searchVenue} aria-label={c.searchVenue} />
        </label>
        <ul>
          {rows.map(({ venue, last, unread }) => (
            <li key={venue.id} className={`support-inbox-row ${venue.id === selected ? "is-active" : ""}`}>
              <button type="button" onClick={() => setSelected(venue.id)} aria-current={venue.id === selected ? "true" : undefined}>
                {avatar(venue)}
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <strong className={`truncate text-sm ${unread ? "font-semibold" : "font-medium"}`}>{venue.name}</strong>
                    {last && <span className={`shrink-0 text-[11px] ${unread ? "support-accent" : "text-muted-foreground"}`}>{when(last.created_at)}</span>}
                  </span>
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs text-muted-foreground">{last ? `${last.from_support ? `${c.you}: ` : ""}${last.body || c.photo}` : c.startConversation}</span>
                    {unread > 0 && <span className="support-unread">{unread}</span>}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        {!rows.length && <p className="support-chat-note">{inbox.isPending ? c.loading : needle ? c.noVenue : c.noThreads}</p>}
      </aside>
      <section className="support-inbox-thread">
        {current ? (
          <>
            <header className="support-popover-head">
              <button type="button" className="support-back" onClick={() => setSelected(null)} aria-label={c.back}><ArrowLeft className="h-4 w-4" /></button>
              {avatar(current)}
              <strong className="max-w-full truncate text-xs font-medium">{current.name}</strong>
            </header>
            <SupportChat key={current.id} restaurantId={current.id} asSupport />
          </>
        ) : (
          <div className="support-inbox-empty"><MessagesSquare className="h-8 w-8" /><p>{c.pick}</p></div>
        )}
      </section>
    </div>
  );
}
