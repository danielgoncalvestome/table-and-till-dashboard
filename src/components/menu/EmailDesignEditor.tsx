import { useEffect, useMemo, useState, type ReactNode } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CalendarCheck, Loader2, Monitor, PackageCheck, RotateCcw, Send, ShoppingBag, Smartphone, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Colour, ColourSuggestions, InspectorGroup } from "@/components/menu/EditorControls";
import { previewCustomerEmail, sendTestCustomerEmail } from "@/lib/customer-emails.functions";
import { defaultEmailText } from "@/lib/customer-email-view";
import { EMAIL_ACTIONS, EMAIL_FONTS, EMAIL_KINDS, EMAIL_LIMITS, EMAIL_TOKENS, type EmailDesign, type EmailKind, type EmailSettings } from "@/lib/email-design";
import { useEmailEditorCopy, useI18n, type Lang } from "@/lib/i18n";
import type { MenuDesign } from "@/lib/menu-design";

const ICONS: Record<EmailKind, LucideIcon> = { reservation: CalendarCheck, takeaway_received: ShoppingBag, takeaway_ready: PackageCheck };
type TextField = "subject" | "title" | "intro" | "message";
type Venue = { id: string; address?: string | null; phone?: string | null; email?: string | null };

/** Links open outside the frame and the preview scrolls without a bar; nothing here reaches the email that is sent. */
const framed = (html: string) => html.replace(/<head>/i, '<head><base target="_blank"><style>html{scrollbar-width:none}body::-webkit-scrollbar{display:none}</style>');

/**
 * The Emails surface of the Design page: the list of emails on the left, the email exactly as the
 * customer receives it in the middle, and its settings on the right. Layout is fixed; only texts, colours and buttons change.
 */
export function EmailDesignEditor({ venue, menu, value, onChange, editing }: { venue: Venue; menu: MenuDesign; value: EmailDesign; onChange: (next: EmailDesign) => void; editing: boolean }) {
  const c = useEmailEditorCopy();
  const { lang } = useI18n();
  const [kind, setKind] = useState<EmailKind>("reservation");
  const [device, setDevice] = useState<"phone" | "desktop">("phone");
  const [mailLang, setMailLang] = useState<Lang>(lang);
  const [field, setField] = useState<TextField>("message");
  const [testing, setTesting] = useState(false);
  // The preview follows the draft a moment after the last change, so typing stays fluid.
  const [settled, setSettled] = useState(value);
  useEffect(() => { const timer = window.setTimeout(() => setSettled(value), 280); return () => window.clearTimeout(timer); }, [value]);
  const draftKey = useMemo(() => JSON.stringify(settled), [settled]);
  const preview = useServerFn(previewCustomerEmail), sendTest = useServerFn(sendTestCustomerEmail);
  const mail = useQuery({
    queryKey: ["email-preview", venue.id, kind, mailLang, draftKey],
    queryFn: () => preview({ data: { venueId: venue.id, kind, lang: mailLang, design: settled } }),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    retry: 1,
  });
  const s = value.emails[kind], fallback = defaultEmailText(kind, mailLang);
  const setEmail = (patch: Partial<EmailSettings>) => onChange({ ...value, emails: { ...value.emails, [kind]: { ...s, ...patch } } });
  const set = (patch: Partial<EmailDesign>) => onChange({ ...value, ...patch });
  const insert = (token: string) => setEmail({ [field]: `${s[field]}${s[field] && !/\s$/.test(s[field]) ? " " : ""}{${token}}`.slice(0, EMAIL_LIMITS[field]) });
  /** A button that cannot work yet says what is missing instead of silently not appearing. */
  const missing = (action: string) => action === "directions" && !venue.address?.trim() ? c.needsAddress : action === "call" && !venue.phone?.trim() ? c.needsPhone : action === "manage" && !venue.email?.trim() ? c.needsEmail : "";
  async function test() {
    if (testing) return;
    setTesting(true);
    try {
      const result = await sendTest({ data: { venueId: venue.id, kind, lang: mailLang, design: value } });
      if (result.sent && result.to) toast.success(c.testSent(result.to));
      else toast.error(result.to ? c.testFailed : c.testNoAddress);
    } catch { toast.error(c.testFailed); }
    finally { setTesting(false); }
  }
  const textField = (id: TextField, label: string, placeholder: string, multiline = false): ReactNode => (
    <label className="editor-field" data-active={field === id}><span>{label}</span>
      {multiline
        ? <textarea aria-label={label} value={s[id]} maxLength={EMAIL_LIMITS[id]} placeholder={placeholder} rows={3} onFocus={() => setField(id)} onChange={(e) => setEmail({ [id]: e.target.value })} />
        : <Input aria-label={label} value={s[id]} maxLength={EMAIL_LIMITS[id]} placeholder={placeholder} onFocus={() => setField(id)} onChange={(e) => setEmail({ [id]: e.target.value })} />}
    </label>
  );
  return <ColourSuggestions design={menu}>
    <div data-surface="menu" data-mode="design" className={`visual-editor creative-editor email-editor ${editing ? "is-editing has-inspector has-section-elements" : "is-preview"}`}>
      <div className="creative-canvas-toolbar">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" aria-label={c.phone} title={c.phone} aria-pressed={device === "phone"} onClick={() => setDevice("phone")}><Smartphone /></Button>
          <Button variant="ghost" size="icon" aria-label={c.desktop} title={c.desktop} aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}><Monitor /></Button>
          <span className="mx-1 h-4 border-l" />
          <div role="group" aria-label={c.language} className="flex items-center gap-1">{(["pt", "en"] as const).map((l) => <Button key={l} variant="ghost" size="sm" className="editor-tool-button" aria-pressed={mailLang === l} onClick={() => setMailLang(l)}><span>{l.toUpperCase()}</span></Button>)}</div>
        </div>
        <Button variant="ghost" size="sm" className="editor-tool-button" disabled={testing} onClick={() => void test()}>{testing ? <Loader2 className="animate-spin" /> : <Send />}<span>{testing ? c.testing : c.test}</span></Button>
      </div>
      {editing && <aside className="editor-layers editor-section-elements" aria-label={c.list}><div className="editor-elements-body"><InspectorGroup title={c.list}>
        <div className="editor-area-list">{EMAIL_KINDS.map((k) => { const Icon = ICONS[k]; return <div key={k} className="editor-area-row email-kind-row" data-active={kind === k}>
          <Button variant="ghost" aria-pressed={kind === k} onClick={() => setKind(k)}><Icon /><span>{c.kinds[k]}</span></Button>
          <i data-on={value.emails[k].enabled} title={value.emails[k].enabled ? c.on : c.off} aria-label={value.emails[k].enabled ? c.on : c.off} role="img" />
        </div>; })}</div>
      </InspectorGroup></div></aside>}
      <div className="editor-stage email-stage">
        <div className={`email-frame is-${device}`} data-testid="email-preview">
          <header className="email-frame-head">
            <span className="email-frame-avatar" aria-hidden="true">{(mail.data?.from ?? "").trim().charAt(0).toUpperCase() || "·"}</span>
            <div className="min-w-0"><p><b>{mail.data?.from ?? ""}</b></p><p data-testid="email-subject">{mail.data?.subject ?? ""}</p></div>
            {mail.isFetching && <Loader2 className="animate-spin" aria-label={c.loading} />}
          </header>
          {mail.data ? <iframe title={c.previewTitle} sandbox="allow-popups allow-popups-to-escape-sandbox" srcDoc={framed(mail.data.html)} />
            : mail.isError ? <div className="email-frame-state"><p>{c.failed}</p><Button variant="ghost" size="sm" onClick={() => void mail.refetch()}>{c.retry}</Button></div>
            : <div className="email-frame-state" role="status"><Loader2 className="animate-spin" /><p>{c.loading}</p></div>}
        </div>
      </div>
      {editing && <aside className="editor-inspector" aria-label={c.kinds[kind]}>
        <header className="border-b px-4 py-3"><h2 className="text-sm font-medium">{c.kinds[kind]}</h2><p className="mt-0.5 text-[11px] text-muted-foreground">{c.kindHints[kind]}</p></header>
        <div className="editor-inspector-body" key={kind}>
          <InspectorGroup title={c.sending}>
            <label className="editor-switch-row"><span>{c.enabled}</span><Switch aria-label={c.enabled} checked={s.enabled} onCheckedChange={(enabled) => setEmail({ enabled })} /></label>
            {kind === "reservation" && <label className="editor-switch-row"><span>{c.staff}</span><Switch aria-label={c.staff} checked={value.staff_bookings} disabled={!s.enabled} onCheckedChange={(staff_bookings) => set({ staff_bookings })} /></label>}
          </InspectorGroup>
          <InspectorGroup title={c.text}>
            {textField("subject", c.subject, fallback.subject)}
            {textField("title", c.title, fallback.title)}
            {textField("intro", c.intro, fallback.intro, true)}
            {textField("message", c.message, c.messageHint, true)}
            <div className="email-tokens" role="group" aria-label={c.tokens}><span>{c.tokens}</span><div>{EMAIL_TOKENS[kind].map((token) => <Button key={token} variant="ghost" size="sm" title={c.tokenHint} onClick={() => insert(token)}>{c.tokenNames[token as keyof typeof c.tokenNames]}</Button>)}</div></div>
            <Button variant="ghost" size="sm" className="self-start" disabled={!s.subject && !s.title && !s.intro && !s.message} onClick={() => setEmail({ subject: "", title: "", intro: "", message: "" })}><RotateCcw />{c.reset}</Button>
          </InspectorGroup>
          <InspectorGroup title={c.buttons}>
            {EMAIL_ACTIONS[kind].map((action) => { const why = missing(action); return <label key={action} className="editor-switch-row"><span>{c.actions[action]}{why && <small className="email-missing">{why}</small>}</span><Switch aria-label={c.actions[action]} checked={s.actions[action] !== false} onCheckedChange={(on) => setEmail({ actions: { ...s.actions, [action]: on } })} /></label>; })}
          </InspectorGroup>
          <InspectorGroup title={c.look}>
            <p className="email-look-hint">{c.lookHint}</p>
            <label className="editor-field"><span>{c.font}</span><Select value={value.font} onValueChange={(font) => set({ font: font as EmailDesign["font"] })}><SelectTrigger aria-label={c.font}><SelectValue /></SelectTrigger><SelectContent>{EMAIL_FONTS.map((font) => <SelectItem key={font.id} value={font.id}><span style={{ fontFamily: font.css }}>{font[lang]}</span></SelectItem>)}</SelectContent></Select></label>
            <Colour label={c.accent} value={value.accent} onChange={(accent) => set({ accent })} />
            <Colour text label={c.ink} value={value.text} onChange={(text) => set({ text })} />
            <Colour label={c.card} value={value.card} onChange={(card) => set({ card })} />
            <label className="editor-switch-row"><span>{c.logo}</span><Switch aria-label={c.logo} checked={value.logo} onCheckedChange={(logo) => set({ logo })} /></label>
            <label className="editor-switch-row"><span>{c.cover}</span><Switch aria-label={c.cover} checked={value.cover} onCheckedChange={(cover) => set({ cover })} /></label>
            {kind !== "reservation" && <label className="editor-switch-row"><span>{c.photos}</span><Switch aria-label={c.photos} checked={value.photos} onCheckedChange={(photos) => set({ photos })} /></label>}
          </InspectorGroup>
        </div>
      </aside>}
    </div>
  </ColourSuggestions>;
}
