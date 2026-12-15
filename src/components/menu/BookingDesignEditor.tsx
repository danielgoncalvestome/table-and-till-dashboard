import { useEffect, useRef, useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FONTS } from "@/lib/menu";
import { useBookingVisualCopy, useI18n, useVisualDesignCopy } from "@/lib/i18n";
import type { MenuDesign } from "@/lib/menu-design";
import type { TextStyle } from "@/lib/text-styles";
import { BOOKING_CARD_STYLES, BOOKING_PALETTES, BOOKING_TEXTS, applyBookingPalette, bookingAppearance, bookingTextLimit, usesBookingPalette, type BookingTextId } from "@/lib/booking-design";
import { Colour, ColourSuggestions, FontPicker, InspectorGroup, TextControls } from "./EditorControls";

const COPY = {
  pt: { texts: "Texto a editar", bk_title: "Título", bk_message: "Mensagem", bk_date: "Data", bk_party: "Pessoas", bk_time: "Hora", bk_contact: "Contacto", wording: "Texto", messageHint: "Aparece por baixo do título, no primeiro cartão.", messagePlaceholder: "Ex.: Para grupos com mais de 8 pessoas, ligue-nos.", page: "Página" },
  en: { texts: "Text to edit", bk_title: "Title", bk_message: "Message", bk_date: "Date", bk_party: "Guests", bk_time: "Time", bk_contact: "Contact", wording: "Text", messageHint: "Shown under the title, in the first card.", messagePlaceholder: "E.g. For groups of more than 8, call us.", page: "Page" },
} as const;
const isText = (value: string | undefined): value is BookingTextId => BOOKING_TEXTS.some(id => id === value);

export function BookingDesignEditor({ f, onChange, onUpload, uploading, editing, children }: { f: MenuDesign; onChange: (f: MenuDesign) => void; onUpload: (f: File) => Promise<string>; uploading: boolean; editing: boolean; children: React.ReactNode }) {
  const c = useBookingVisualCopy(); const copy = useVisualDesignCopy(); const ref = useRef<HTMLInputElement>(null);
  const { lang } = useI18n(); const t = COPY[lang === "pt" ? "pt" : "en"]; const card = bookingAppearance(f).booking_card_style;
  const stage = useRef<HTMLDivElement>(null);
  const [text, setText] = useState<BookingTextId>("bk_title");
  const inspector = useRef<HTMLDivElement>(null);
  const textEditor = useRef<HTMLDivElement>(null);
  const lastText = useRef(text);
  const value: TextStyle = f.text_styles[text] ?? {};
  const patch = (part: Partial<TextStyle>) => onChange({ ...f, text_styles: { ...f.text_styles, [text]: { ...value, ...part } } });
  // The text being edited is outlined in the preview; a click on a title or a card chooses it.
  useEffect(() => {
    const root = stage.current; if (!root) return;
    root.querySelectorAll("[data-booking-selected]").forEach(el => el.removeAttribute("data-booking-selected"));
    if (editing) root.querySelector(`[data-booking-edit="${text}"]`)?.setAttribute("data-booking-selected", "");
  });
  // Choosing a field brings its typography section to the top of the inspector, whichever panel is scrolling.
  useEffect(() => {
    if (lastText.current === text) return;
    lastText.current = text;
    const target = textEditor.current; if (!target) return;
    let el: HTMLElement | null = target.parentElement;
    while (el && el !== document.body) {
      const overflow = getComputedStyle(el).overflowY;
      if ((overflow === "auto" || overflow === "scroll") && el.scrollHeight > el.clientHeight + 1) {
        el.scrollTo({ top: Math.max(0, target.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop), behavior: "smooth" });
        return;
      }
      el = el.parentElement;
    }
  }, [text]);
  const pick = (e: React.MouseEvent) => { const id = (e.target as HTMLElement).closest<HTMLElement>("[data-booking-edit]")?.dataset["bookingEdit"]; if (editing && isText(id)) setText(id); };
  return <ColourSuggestions design={f}><div className="booking-design-shell">
    {editing && <div className="creative-canvas-toolbar booking-canvas-toolbar"><span className="editor-toolbar-colours" role="group" aria-label={copy.colours}>
      <Colour text label={copy.primary} value={f.primary_color} onChange={primary_color => onChange({ ...f, primary_color })} />
      <Colour label={copy.background} value={f.background_color} onChange={background_color => onChange({ ...f, background_color })} />
    </span></div>}
    <div className={`booking-design-editor ${editing ? '' : 'preview-only'}`}>
    <div className="booking-design-stage" ref={stage} onClickCapture={pick}><div className="booking-design-document">{children}</div></div>
    {editing && <aside className="editor-inspector"><header className="border-b px-4 py-4"><h2 className="text-sm font-medium">{copy.booking}</h2></header><div className="editor-inspector-body" ref={inspector}>
      <div className="booking-presets">
        <InspectorGroup title={copy.models}><div className="booking-model-grid">{BOOKING_CARD_STYLES.map(style => <Button key={style} variant="ghost" className="booking-style-option" aria-label={`${copy.models}: ${c[style]}`} aria-pressed={card === style} onClick={() => onChange({ ...f, booking_card_style: style })}><span className="booking-style-art" data-card-style={style} style={{ "--art-bg": f.background_color, "--art-ink": f.primary_color } as React.CSSProperties}><i /><i /><i /></span><span className="editor-palette-name">{c[style]}</span></Button>)}</div></InspectorGroup>
        <InspectorGroup title={copy.palette}><div className="editor-palette-grid">{BOOKING_PALETTES.map(tp => <Button key={tp.id} variant="ghost" className="editor-palette-option" aria-label={`${copy.palette}: ${tp[lang === "pt" ? "pt" : "en"]}`} aria-pressed={usesBookingPalette(f, tp)} onClick={() => onChange(applyBookingPalette(f, tp))}><span className="editor-palette-art" style={{ background: tp.bg, color: tp.primary, fontFamily: FONTS.find(font => font.id === tp.font)?.css }}><span>Aa</span><i style={{ background: tp.primary }} /></span><span className="editor-palette-name">{tp[lang === "pt" ? "pt" : "en"]}</span></Button>)}</div></InspectorGroup>
      </div>
      <div className="booking-text-editor" ref={textEditor}><TextControls key={text} value={value} font={f.font} color={f.primary_color} size={text === "bk_title" ? 14 : text === "bk_message" ? 12 : 13} onChange={patch}>
        <div className="booking-text-tabs" role="group" aria-label={t.texts}>{BOOKING_TEXTS.map(id => <Button key={id} variant="ghost" size="sm" aria-pressed={text === id} onClick={() => setText(id)}>{t[id]}</Button>)}</div>
        <label className="editor-field"><span>{t.wording}</span>{text === "bk_message"
          ? <textarea aria-label={t.bk_message} placeholder={t.messagePlaceholder} maxLength={bookingTextLimit(text)} value={value.text ?? ""} onChange={e => patch({ text: e.target.value })} />
          : <input aria-label={`${t.wording}: ${t[text]}`} placeholder={text === "bk_title" ? c.title : t[text]} maxLength={bookingTextLimit(text)} value={value.text ?? ""} onChange={e => patch({ text: e.target.value })} />}</label>
        {text === "bk_message" && <p className="editor-products-hint">{t.messageHint}</p>}
      </TextControls></div>
      <InspectorGroup title={t.page}>
        <FontPicker value={f.font} onChange={font => onChange({ ...f, font })} />
        <div className="editor-field"><span>{c.backgroundImage}</span><div className="flex items-center gap-2"><Button variant="ghost" size="sm" disabled={uploading} onClick={() => ref.current?.click()}>{uploading ? <Loader2 className="animate-spin" /> : <Upload />}{c.replace}</Button>{f.booking_background_url && <Button variant="ghost" size="icon" aria-label={c.remove} onClick={() => onChange({ ...f, booking_background_url: '' })}><X /></Button>}</div><input ref={ref} type="file" accept="image/*" className="hidden" onChange={async e => { const file = e.target.files?.[0]; e.target.value = ''; if (!file) return; const url = await onUpload(file); if (url) onChange({ ...f, booking_background_url: url }); }} /></div>
      </InspectorGroup>
    </div></aside>}
    </div>
  </div></ColourSuggestions>;
}
