import { LANG_NAMES, MENU_LANGS, isMenuLang, type MenuLang } from "@/lib/menu-langs";
import { MenuElement } from "./MenuElement";
import { CalendarDays, Check, ChevronDown, Instagram, Phone } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { tr } from "@/lib/menu";
import { menuText, textStyle } from "@/lib/text-styles";
import { useRef, useState, type CSSProperties } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

type Row = any;
export function MenuContacts({ r, lang, onTrack = () => {} }: { r: Row; lang: MenuLang; onTrack?: (event: "call_click" | "reviews_click" | "instagram_click") => void }) {
  return <MenuElement id="contacts" styles={r.text_styles}><div data-menu-edit="contacts" style={textStyle(r.text_styles, "contacts")} className="flex items-center gap-2">
    {r.booking_enabled && <a href={`/r/${r.slug}/reservar`} aria-label={lang === "pt" ? "Reservar" : "Book"} className="grid h-8 w-8 place-items-center rounded-full border border-[var(--m-primary)]/30"><CalendarDays className="h-4 w-4" /></a>}
    {r.phone && <a href={`tel:${r.phone}`} aria-label={lang === "pt" ? "Ligar" : "Call"} onClick={() => onTrack("call_click")} className="grid h-8 w-8 place-items-center rounded-full border border-[var(--m-primary)]/30"><Phone className="h-4 w-4" /></a>}
    {r.google_reviews_url && <a href={r.google_reviews_url} target="_blank" rel="noreferrer" aria-label={lang === "pt" ? "Avaliações Google" : "Google reviews"} onClick={() => onTrack("reviews_click")} className="grid h-8 w-8 place-items-center rounded-full border border-[var(--m-primary)]/30"><span className="text-sm font-bold">G</span></a>}
    {r.instagram_url && <a href={r.instagram_url} target="_blank" rel="noreferrer" aria-label="Instagram" onClick={() => onTrack("instagram_click")} className="grid h-8 w-8 place-items-center rounded-full border border-[var(--m-primary)]/30"><Instagram className="h-4 w-4" /></a>}
  </div></MenuElement>;
}
export function MenuLanguageSwitch({ r, lang, onChange }: { r: Row; lang: MenuLang; onChange: (lang: MenuLang) => void }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [palette, setPalette] = useState<CSSProperties>({});
  // The list is portalled: copy the actual menu colours and font when it opens.
  const opening = (open: boolean) => {
    if (!open || !trigger.current) return;
    const style = getComputedStyle(trigger.current);
    setPalette({ "--language-ink": style.color, "--language-paper": style.getPropertyValue("--m-bg").trim() || r.background_color || "var(--background)", fontFamily: style.fontFamily } as CSSProperties);
  };
  return <MenuElement id="languages" styles={r.text_styles}><DropdownMenu onOpenChange={opening}>
    <DropdownMenuTrigger asChild><button ref={trigger} type="button" data-menu-edit="languages" style={textStyle(r.text_styles, "languages")} className="menu-lang-switch" aria-label={LANG_NAMES[lang]}>
      <span className="menu-lang-code">{lang.toUpperCase()}</span><ChevronDown className="menu-lang-chevron" aria-hidden="true" />
    </button></DropdownMenuTrigger>
    <DropdownMenuContent align="end" sideOffset={10} className="menu-language-picker" style={palette}>
      <DropdownMenuRadioGroup value={lang} onValueChange={value => { if (isMenuLang(value)) onChange(value); }}>
        {MENU_LANGS.map(l => <DropdownMenuRadioItem key={l} value={l} className="menu-language-option"><span lang={l}>{LANG_NAMES[l]}</span><Check className="menu-language-check" aria-hidden="true" /></DropdownMenuRadioItem>)}
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu></MenuElement>;
}
export function MenuTabs({ r, menus, lang, activeId, onChange }: { r: Row; menus: Row[]; lang: MenuLang; activeId?: string; onChange: (id: string) => void }) {
  if (menus.length < 2) return null;
  return <div className="mt-4 flex gap-2 overflow-x-auto">{menus.map((m) => <MenuElement key={`menus:${m.id}`} id={`menus:${m.id}`} styles={r.text_styles}><button key={m.id} data-menu-edit={`menus:${m.id}`} onClick={() => onChange(m.id)} className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs ${activeId === m.id ? "border-[var(--m-primary)] bg-[var(--m-primary)] text-[var(--m-bg)]" : "border-[var(--m-primary)]/30"}`} style={textStyle(r.text_styles, `menus:${m.id}`)}>{menuText(r.text_styles, `menus:${m.id}`, tr(m.name, m.name_i18n, lang))}</button></MenuElement>)}</div>;
}