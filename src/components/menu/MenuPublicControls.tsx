import { MenuElement } from "./MenuElement";
import { CalendarDays, Instagram, Phone } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { tr } from "@/lib/menu";
import { menuText, textStyle } from "@/lib/text-styles";

type Row = any;
export function MenuContacts({ r, lang, onTrack = () => {} }: { r: Row; lang: Lang; onTrack?: (event: "call_click" | "reviews_click" | "instagram_click") => void }) {
  return <MenuElement id="contacts" styles={r.text_styles}><div data-menu-edit="contacts" style={textStyle(r.text_styles, "contacts")} className="flex items-center gap-2">
    {r.booking_enabled && <a href={`/r/${r.slug}/reservar`} aria-label={lang === "pt" ? "Reservar" : "Book"} className="grid h-8 w-8 place-items-center rounded-full border border-[var(--m-primary)]/30"><CalendarDays className="h-4 w-4" /></a>}
    {r.phone && <a href={`tel:${r.phone}`} aria-label={lang === "pt" ? "Ligar" : "Call"} onClick={() => onTrack("call_click")} className="grid h-8 w-8 place-items-center rounded-full border border-[var(--m-primary)]/30"><Phone className="h-4 w-4" /></a>}
    {r.google_reviews_url && <a href={r.google_reviews_url} target="_blank" rel="noreferrer" aria-label={lang === "pt" ? "Avaliações Google" : "Google reviews"} onClick={() => onTrack("reviews_click")} className="grid h-8 w-8 place-items-center rounded-full border border-[var(--m-primary)]/30"><span className="text-sm font-bold">G</span></a>}
    {r.instagram_url && <a href={r.instagram_url} target="_blank" rel="noreferrer" aria-label="Instagram" onClick={() => onTrack("instagram_click")} className="grid h-8 w-8 place-items-center rounded-full border border-[var(--m-primary)]/30"><Instagram className="h-4 w-4" /></a>}
  </div></MenuElement>;
}
export function MenuLanguageSwitch({ r, lang, onChange }: { r: Row; lang: Lang; onChange: (lang: Lang) => void }) {
  return <MenuElement id="languages" styles={r.text_styles}><div data-menu-edit="languages" style={textStyle(r.text_styles, "languages")} className="flex shrink-0 items-center gap-1 text-xs font-semibold">{(r.languages ?? ["pt"]).filter((l: string) => l === "pt" || l === "en").map((l: Lang, i: number) => <span key={l}>{i > 0 && <span className="opacity-40"> | </span>}<button onClick={() => onChange(l)} className={lang === l ? "underline underline-offset-4" : "opacity-50"}>{l.toUpperCase()}</button></span>)}</div></MenuElement>;
}
export function MenuTabs({ r, menus, lang, activeId, onChange }: { r: Row; menus: Row[]; lang: Lang; activeId?: string; onChange: (id: string) => void }) {
  if (menus.length < 2) return null;
  return <div className="mt-4 flex gap-2 overflow-x-auto">{menus.map((m) => <MenuElement key={`menus:${m.id}`} id={`menus:${m.id}`} styles={r.text_styles}><button key={m.id} data-menu-edit={`menus:${m.id}`} onClick={() => onChange(m.id)} className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs ${activeId === m.id ? "border-[var(--m-primary)] bg-[var(--m-primary)] text-[var(--m-bg)]" : "border-[var(--m-primary)]/30"}`} style={textStyle(r.text_styles, `menus:${m.id}`)}>{menuText(r.text_styles, `menus:${m.id}`, tr(m.name, m.name_i18n, lang))}</button></MenuElement>)}</div>;
}