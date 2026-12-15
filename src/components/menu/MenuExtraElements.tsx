import { uiLang, type MenuLang } from "@/lib/menu-langs";
import { ArrowUpRight, CalendarDays, Clock, ImageIcon, Instagram, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMenuBlockCopy } from "@/lib/i18n";
import { mediaStyle, textStyle, type TextStyles, type TextStyle } from "@/lib/text-styles";
import { DAY_NAMES, formatHoursEntry, normalizeHoursEntries } from "@/lib/venue-hours";
import type { Lang } from "@/lib/i18n";
import { areaForItem } from "@/lib/menu-sections";
import { MenuElement } from "./MenuElement";

export function safeMenuHref(value?: string): string | undefined {
  if (!value) return undefined;
  const href = value.trim();
  if (/^https?:\/\/[^\s]+$/i.test(href) || /^tel:\+?[\d ()-]+$/i.test(href) || /^mailto:[^\s@]+@[^\s@]+$/i.test(href) || /^\/(?!\/)[^\s]*$/.test(href) || /^#[\w-]+$/.test(href)) return href;
  return undefined;
}
export function extraElements(styles: unknown) {
  return Object.entries((styles ?? {}) as TextStyles).filter((entry): entry is [string, TextStyle] => entry[0].startsWith("custom:") && !!entry[1]?.element).sort((a, b) => (a[1].order ?? 0) - (b[1].order ?? 0));
}
export function MenuExtraElements({ r, lang, placement, only }: { r: any; lang: MenuLang; placement?: "top" | "bottom"; only?: string }) {
  const c = useMenuBlockCopy();
  const blocks = extraElements(r.text_styles).filter(([id]) => only ? id === only : areaForItem(id, r.text_styles ?? {}) === (placement === "top" ? "header" : "footer"));
  if (!blocks.length) return null;
  return <div className="menu-extra-elements">{blocks.map(([id, s]) => {
    const Icon = s.icon === "phone" ? Phone : s.icon === "instagram" ? Instagram : s.icon === "calendar" ? CalendarDays : ArrowUpRight;
    const href = safeMenuHref(s.element === "booking" ? `/r/${r.slug}/reservar` : s.href);
    const hours = normalizeHoursEntries(r.hours);
    let body;
    if (s.element === "image") { const { transform: _transform, width: _width, padding: _padding, opacity: _opacity, ...imageStyle } = mediaStyle(r.text_styles, id); body = s.imageUrl ? <img src={s.imageUrl} alt={s.text || c.imageAlt} style={imageStyle} className="menu-extra-image" /> : <span className="menu-extra-placeholder"><ImageIcon />{c.imageRequired}</span>; }
    else if (s.element === "button" || s.element === "booking") body = href ? <Button asChild variant="ghost" className="menu-extra-button"><a href={href}><span>{s.text || (s.element === "booking" ? c.bookingLabel : c.buttonDefault)}</span><Icon size={16} /></a></Button> : <Button variant="ghost" disabled className="menu-extra-button"><span>{s.text || c.buttonDefault}</span><Icon size={16} /></Button>;
    else if (s.element === "divider") body = <hr className="menu-extra-divider" />;
    else if (s.element === "hours") body = <><h3><Clock size={16} />{s.text || c.hours}</h3>{hours.length ? hours.map((entry, index) => <p key={index}>{formatHoursEntry(entry, DAY_NAMES[lang])}</p>) : <p>{r.opening_hours || c.noHours}</p>}</>;
    else if (s.element === "contacts") body = <><h3>{s.text || c.contacts}</h3>{r.phone && <a href={safeMenuHref(`tel:${r.phone}`)}><Phone size={15} />{r.phone}</a>}{r.email && <a href={safeMenuHref(`mailto:${r.email}`)}>{r.email}</a>}{r.instagram && <a href={safeMenuHref(r.instagram)}><Instagram size={15} />Instagram</a>}{!r.phone && !r.email && !r.instagram && <p>{c.noContacts}</p>}</>;
    else body = <span className="menu-extra-text">{s.text || (s.element === "notice" ? c.noticeDefault : c.textDefault)}</span>;
    return <MenuElement key={id} id={id} styles={r.text_styles}><div data-menu-edit={id} className={`menu-extra-block menu-extra-${s.element}`} style={textStyle(r.text_styles, id)}>{body}</div></MenuElement>;
  })}</div>;
}