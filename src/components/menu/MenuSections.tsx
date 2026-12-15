import { uiLang, type MenuLang } from "@/lib/menu-langs";
import type { ReactNode } from "react";
import { Clock, MapPin } from "lucide-react";
import { areaItems, itemAlign, sectionItemStyle, type MenuArea } from "@/lib/menu-sections";
import { textStyle, type TextStyles } from "@/lib/text-styles";
import { useMenuAreaCopy, type Lang } from "@/lib/i18n";
import { DAY_NAMES, formatHoursEntry, normalizeHoursEntries, normalizeHolidayHours } from "@/lib/venue-hours";
import { MenuElement } from "./MenuElement";
import { MenuExtraElements } from "./MenuExtraElements";
import logoDark from "@/assets/crumb-mark.png.asset.json";
import logoLight from "@/assets/crumb-mark-light.png.asset.json";

export function MenuSection({ area, styles, children, className = "" }: { area: MenuArea; styles: TextStyles; children: ReactNode; className?: string }) {
  const c = useMenuAreaCopy();
  return <div data-menu-section={area} data-section-label={c[area]} data-menu-edit={area} className={`menu-section menu-section-${area} ${className}`} style={textStyle(styles, area)}>{children}</div>;
}

function SectionItems({ area, r, lang, items }: { area: "header" | "footer"; r: any; lang: MenuLang; items: Partial<Record<string, ReactNode>> }) {
  return <div className="menu-section-items">{areaItems(r.text_styles ?? {}, area).map((key) => <div key={key} data-menu-item={key} data-menu-item-area={area} data-align={itemAlign(key, r.text_styles?.[key])} style={sectionItemStyle(key, r.text_styles?.[key])} className="menu-section-item"><MenuElement id={key} styles={r.text_styles}>{key.startsWith("custom:") ? <MenuExtraElements r={r} lang={lang} placement={area === "header" ? "top" : "bottom"} only={key} /> : items[key]}</MenuElement></div>)}</div>;
}

export function MenuHeader({ r, lang, items }: { r: any; lang: MenuLang; items: Partial<Record<string, ReactNode>> }) {
  return <MenuSection area="header" styles={r.text_styles} className="mx-auto max-w-4xl px-5 pt-5"><div><h1 className="sr-only">{r.name}</h1><SectionItems area="header" r={r} lang={lang} items={items} /></div></MenuSection>;
}

export function MenuFooter({ r, lang }: { r: any; lang: MenuLang }) {
  const hours = normalizeHoursEntries(r.hours); const holiday = r.holiday_hours != null ? normalizeHolidayHours(r.holiday_hours) : null;
  const h = (r.background_color ?? "").replace("#", "");
  const dark = h.length === 6 && [0, 2, 4].reduce((total, at, i) => total + parseInt(h.slice(at, at + 2), 16) / 255 * ([.2126, .7152, .0722][i] ?? 0), 0) < .45;
  return <MenuSection area="footer" styles={r.text_styles} className="mx-auto mt-10 max-w-4xl border-t border-[var(--m-primary)]/15 px-5 py-6 text-sm">
    <SectionItems area="footer" r={r} lang={lang} items={{
      footer_info: r.address ? <p data-menu-edit="footer_info" style={textStyle(r.text_styles, "footer_info")} className="flex items-center gap-2"><MapPin size={16} />{r.address}</p> : null,
      footer_hours: <div data-menu-edit="footer_hours" style={textStyle(r.text_styles, "footer_hours")}>{hours.length ? hours.map((e, i) => <p key={i} className="flex items-center gap-2"><Clock size={16} />{formatHoursEntry(e, DAY_NAMES[lang])}</p>) : r.opening_hours && <p>{r.opening_hours}</p>}{holiday && holiday.mode !== "normal" && <p>{lang === "pt" ? "Feriados" : "Public holidays"}: {holiday.mode === "closed" ? (lang === "pt" ? "Fechado" : "Closed") : `${holiday.open}–${holiday.close}`}</p>}</div>,
      footer_contacts: <div data-menu-edit="footer_contacts" style={textStyle(r.text_styles, "footer_contacts")}>{r.phone && <p>{r.phone}</p>}{r.email && <p>{r.email}</p>}</div>,
      footer_brand: <img data-menu-edit="footer_brand" style={textStyle(r.text_styles, "footer_brand")} src={dark ? logoLight.url : logoDark.url} alt="Crumb" width={24} height={24} loading="lazy" className="mt-4 h-4 w-auto opacity-60" />,
    }} />
  </MenuSection>;
}
