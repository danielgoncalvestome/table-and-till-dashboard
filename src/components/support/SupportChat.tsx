import { emailVenueSupport } from "@/lib/venue-email-notify";
import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUp, ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n, useSupportCopy } from "@/lib/i18n";
import { markSupportRead, sendSupportMessage, useSupportImage, useSupportThread } from "@/lib/support-chat";
import { SUPPORT_IMAGE_TYPES, SUPPORT_MAX_LENGTH, cleanSupportBody, supportImageProblem, unreadSupport } from "@/lib/support-rules";

/** A new time header appears after this much silence, as in Messages. */
const STAMP_GAP_MS = 15 * 60 * 1000;

/** Private image in the conversation: a fixed frame so the conversation does not jump while it loads. */
function BubbleImage({ path, label }: { path: string; label: string }) {
  const url = useSupportImage(path);
  return url.data ? (
    <a href={url.data} target="_blank" rel="noreferrer" className="support-bubble-image" aria-label={label}>
      <img src={url.data} alt={label} loading="lazy" />
    </a>
  ) : (
    <span className="support-bubble-image" role="img" aria-label={label}>
      {url.isError ? <X className="h-4 w-4" /> : <Loader2 className="h-4 w-4 animate-spin" />}
    </span>
  );
}

/** Messages-style conversation (no delivery or read receipts) between a venue and the platform team; `asSupport` picks which side this screen writes as. */
export function SupportChat({ restaurantId, asSupport, autoFocus = true }: { restaurantId: string; asSupport: boolean; autoFocus?: boolean }) {
  const c = useSupportCopy();
  const { lang } = useI18n();
  const queryClient = useQueryClient();
  const thread = useSupportThread(restaurantId);
  const messages = thread.data ?? [];
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!image) { setPreview(null); return; }
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);
  const attach = (file: File | null | undefined) => {
    if (!file) return;
    const problem = supportImageProblem(file);
    if (problem) { toast.error(problem === "size" ? c.imageTooBig : c.imageType); return; }
    setImage(file);
    input.current?.focus();
  };
  const onPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const file = Array.from(e.clipboardData.files).find((f) => f.type.startsWith("image/"));
    if (file) { e.preventDefault(); attach(file); }
  };
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const marking = useRef(false);
  const locale = lang === "pt" ? "pt-PT" : "en-GB";

  const count = messages.length;
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [count, restaurantId]);
  useEffect(() => { if (autoFocus) input.current?.focus(); }, [autoFocus, restaurantId]);

  // Opening the conversation is what reads it.
  const unread = unreadSupport(messages, asSupport);
  useEffect(() => {
    if (!unread || marking.current) return;
    marking.current = true;
    markSupportRead(restaurantId, asSupport)
      .then(() => queryClient.invalidateQueries({ queryKey: ["support"] }))
      .catch(() => {})
      .finally(() => { marking.current = false; });
  }, [unread, restaurantId, asSupport, queryClient]);

  async function send(e?: FormEvent) {
    e?.preventDefault();
    if (sending || (!cleanSupportBody(text) && !image)) return;
    setSending(true);
    try {
      await sendSupportMessage(restaurantId, text, asSupport, image);
      if (asSupport) emailVenueSupport(restaurantId);
      setText("");
      setImage(null);
      await queryClient.invalidateQueries({ queryKey: ["support"] });
    } catch {
      toast.error(c.sendError);
    } finally {
      setSending(false);
      input.current?.focus();
    }
  }
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); }
  };

  const today = new Date().toDateString();
  return (
    <div className="support-chat">
      <div className="support-chat-scroll" aria-live="polite">
        {thread.isPending ? (
          <p className="support-chat-note" role="status"><Loader2 className="mr-1.5 inline h-3.5 w-3.5 animate-spin" />{c.loading}</p>
        ) : thread.isError ? (
          <p className="support-chat-note" role="alert">{c.loadError}</p>
        ) : !messages.length && asSupport ? (
          <p className="support-chat-note">{c.emptySupport}</p>
        ) : (<>
          {!asSupport && (
            <div className={`support-chat-intro${messages.length ? "" : " is-alone"}`}>
              <strong>{c.introTitle}</strong>
              <p>{c.emptyVenue}</p>
            </div>
          )}
          {messages.map((m, i) => {
            const date = new Date(m.created_at);
            const prev = messages[i - 1];
            const next = messages[i + 1];
            // Time sits between groups of messages, never on a bubble.
            const stamp = !prev || date.getTime() - new Date(prev.created_at).getTime() >= STAMP_GAP_MS;
            const starts = stamp || prev?.from_support !== m.from_support;
            const ends = !next || next.from_support !== m.from_support || new Date(next.created_at).getTime() - date.getTime() >= STAMP_GAP_MS;
            const mine = m.from_support === asSupport;
            const day = date.toDateString() === today ? c.today : date.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" });
            return (
              <div key={m.id} className="contents">
                {stamp && (
                  <div className="support-day">
                    <strong>{day}</strong> {date.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}
                  </div>
                )}
                <div className={`support-msg ${mine ? "is-mine" : "is-theirs"}${starts ? " is-start" : ""}${ends ? " is-tail" : ""}`}>
                  {m.image_path && <BubbleImage path={m.image_path} label={c.photo} />}
                  {m.body && <span className="support-bubble">{m.body}</span>}
                </div>
              </div>
            );
          })}
        </>)}
        <div ref={end} />
      </div>
      {preview && (
        <div className="support-attachment">
          <img src={preview} alt={c.photo} />
          <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{image?.name}</span>
          <button type="button" onClick={() => setImage(null)} title={c.removeImage} aria-label={c.removeImage}><X className="h-3.5 w-3.5" /></button>
        </div>
      )}
      <form className="support-composer" onSubmit={send}>
        <input
          ref={picker}
          type="file"
          accept={SUPPORT_IMAGE_TYPES.join(",")}
          className="hidden"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => { attach(e.target.files?.[0]); e.target.value = ""; }}
        />
        <button type="button" className="support-attach" onClick={() => picker.current?.click()} title={c.addImage} aria-label={c.addImage}>
          <ImagePlus className="h-[18px] w-[18px]" />
        </button>
        <div className="support-field">
          <textarea
            ref={input}
            rows={1}
            value={text}
            maxLength={SUPPORT_MAX_LENGTH}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKey}
            onPaste={onPaste}
            placeholder={c.placeholder}
            aria-label={c.placeholder}
          />
          <span className="support-send">
            <button type="submit" disabled={sending || (!cleanSupportBody(text) && !image)} title={c.send} aria-label={c.send}>
              {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.75} />}
            </button>
          </span>
        </div>
      </form>
    </div>
  );
}
