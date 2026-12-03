import { MenuCanvas } from "./MenuCanvas";
import { MenuElement } from "./MenuElement";
import { CalendarDays, Clock, Instagram, MapPin, MoreHorizontal, Phone, Plus, Search, Star, X } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { formatPrice, tr } from "@/lib/menu";
import { DAY_NAMES, formatHoursEntry } from "@/lib/venue-hours";
import { mediaStyle, mediaUrl, menuText, textStyle } from "@/lib/text-styles";
import { MenuLanguageSwitch, MenuContacts } from "./MenuPublicControls";
import { MenuBrandMedia } from "./MenuBrandMedia";
import logoDark from "@/assets/crumb-mark.png.asset.json";
import logoLight from "@/assets/crumb-mark-light.png.asset.json";

type Row = any;

export const UI = {
  pt: { search: "Pesquisar no menu", featured: "Recomendados", allergens: "Alergénios", pairs: "Sugestões", sold: "Esgotado", hours: "Horário", rate: "A sua avaliação", ratings: "avaliações", thanks: "Obrigado!", none: "Sem resultados.", demo: "Espaço de demonstração — conteúdo fictício", note: "Informação fornecida pelo espaço. Em caso de alergia, confirme com a equipa.", unverified: "Alergénios por confirmar com o espaço", notFound: "Menu não encontrado ou não publicado.", prep: "min", call: "Ligar", reviews: "Avaliações Google" },
  en: { search: "Search the menu", featured: "Recommended", allergens: "Allergens", pairs: "Suggestions", sold: "Sold out", hours: "Opening hours", rate: "Your rating", ratings: "ratings", thanks: "Thank you!", none: "No results.", demo: "Demo venue — fictional content", note: "Information provided by the venue. If you have an allergy, please check with staff.", unverified: "Allergens to be confirmed with the venue", notFound: "Menu not found or not published.", prep: "min", call: "Call", reviews: "Google reviews" },
};

export const noEuro = (v: string) => v.replace(/\s*€\s*/g, "").trim();

export function isDarkColor(hex?: string | null) {
  const h = (hex ?? "").replace("#", "");
  if (h.length < 6) return false;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.45;
}

export function GoogleG() {
  return <span className="text-sm font-bold">G</span>;
}

/**
 * The classic public-menu layout, shared by the public route and the dashboard preview
 * so both always show the same thing.
 */
export function PublicMenuBody(p: {
  r: Row;
  lang: Lang;
  u: (typeof UI)["pt"];
  menus: Row[];
  activeMenu: Row | null;
  setMenuId: (id: string | null) => void;
  cats: Row[];
  dishesOf: (cid: string) => Row[];
  featured: Row[];
  q: string;
  setQ: (v: string) => void;
  ql: string;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  sel: string | null;
  setSel: (v: string | null) => void;
  qtyOf: (id: string) => number;
  addDish: (d: Row) => void;
  openDish: (d: Row) => void;
  ratingOf: (id: string) => Row | undefined;
  hoursEntries: Row[];
  holiday: Row | null;
  heroH: number;
  changeLang: (l: Lang) => void;
  onTrack: (event: any, props?: any) => void;
}) {
  const { r, lang, u } = p;
  return (
    <MenuCanvas styles={r.text_styles}><div data-menu-edit="page" style={textStyle(r.text_styles, "page")}>
      <MenuBrandMedia r={r} height={p.heroH} />
      <header>
        <div className="mx-auto max-w-4xl px-5 pt-5">
          <div className={`flex items-start gap-4 ${r.logo_url ? "justify-end" : "justify-between"}`}>
            {!r.logo_url && <MenuElement key={"name"} id={"name"} styles={r.text_styles}><h1 className="text-3xl @3xl:text-4xl" data-menu-edit={"name"} style={{ fontFamily: "var(--m-font)", ...textStyle(r.text_styles, "name") }}>{menuText(r.text_styles, "name", r.name)}</h1></MenuElement>}
            <MenuLanguageSwitch r={r} lang={lang} onChange={p.changeLang} />
          </div>
          {r.description && <MenuElement key={"intro"} id={"intro"} styles={r.text_styles}><p data-menu-edit="intro" className="mt-3 max-w-2xl text-sm opacity-80" style={textStyle(r.text_styles, "intro")}>{menuText(r.text_styles, "intro", tr(r.description, r.description_i18n, lang))}</p></MenuElement>}
          {p.searchOpen && (
            <div className="mt-3 flex items-center gap-2 border-b border-[var(--m-primary)]/30 pb-2">
              <input autoFocus value={p.q} onChange={(e) => p.setQ(e.target.value)} placeholder={u.search} className="flex-1 bg-transparent text-sm outline-none placeholder:opacity-50" />
              {p.q && <button onClick={() => p.setQ("")} aria-label="Clear"><X className="h-4 w-4" /></button>}
            </div>
          )}
        </div>
      </header>

      {p.menus.length > 1 && (
        <div className="mx-auto mt-5 flex max-w-4xl gap-2 overflow-x-auto px-5">
          {p.menus.map((m) => (
            <MenuElement key={`menus:${m.id}`} id={`menus:${m.id}`} styles={r.text_styles}><button key={m.id} onClick={() => p.setMenuId(m.id)} className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs ${p.activeMenu?.id === m.id ? "border-[var(--m-primary)] bg-[var(--m-primary)] text-[var(--m-bg)]" : "border-[var(--m-primary)]/30"}`} data-menu-edit={`menus:${m.id}`} style={textStyle(r.text_styles, `menus:${m.id}`)}>
              {menuText(r.text_styles, `menus:${m.id}`, tr(m.name, m.name_i18n, lang))}
            </button></MenuElement>
          ))}
        </div>
      )}

      <nav style={{ top: 0 }} className="sticky z-10 mt-4 border-y border-[var(--m-primary)]/15 bg-[var(--m-bg)]">
        <div className="mx-auto flex max-w-4xl items-center gap-2 px-3 py-2">
          <MenuElement id="search" styles={r.text_styles}><button data-menu-edit="search" style={textStyle(r.text_styles, "search")} aria-label={u.search} onClick={() => p.setSearchOpen(!p.searchOpen)} className="grid h-8 w-8 shrink-0 place-items-center rounded-full"><Search className="h-4 w-4" /></button></MenuElement>
          <div className="flex min-w-0 flex-1 gap-5 overflow-x-auto py-1 text-xs font-semibold uppercase tracking-wider">
            {p.cats.map((c) => (
              <MenuElement key={`nav:${c.id}`} id={`nav:${c.id}`} styles={r.text_styles}><a key={c.id} href={`#c-${c.id}`} onClick={() => p.onTrack("category_view", { category_id: c.id, lang })} className="whitespace-nowrap opacity-70 hover:opacity-100" data-menu-edit={`nav:${c.id}`} style={textStyle(r.text_styles, `nav:${c.id}`)}>{menuText(r.text_styles, `nav:${c.id}`, menuText(r.text_styles, `category:${c.id}`, tr(c.name, c.name_i18n, lang)))}</a></MenuElement>
            ))}
          </div>
          <MenuContacts r={r} lang={lang} onTrack={(event) => p.onTrack(event)} />
        </div>
      </nav>

      <main className="mx-auto max-w-4xl px-5 pb-16">
        {!p.ql && p.featured.length > 0 && (
          <section className="pt-6">
            <MenuElement key={"featured"} id={"featured"} styles={r.text_styles}><h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--m-accent)]" data-menu-edit={"featured"} style={textStyle(r.text_styles, "featured")}>{menuText(r.text_styles, "featured", u.featured)}</h2></MenuElement>
            <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
              {p.featured.map((d) => (
                <button key={d.id} onClick={() => p.openDish(d)} className="w-40 shrink-0 text-left">
                  {mediaUrl(r.text_styles, `image:${d.id}`, d.image_url) ? <MenuElement key={`image:${d.id}`} id={`image:${d.id}`} styles={r.text_styles}><img data-menu-edit={`image:${d.id}`} style={mediaStyle(r.text_styles, `image:${d.id}`)} src={mediaUrl(r.text_styles, `image:${d.id}`, d.image_url)} alt="" loading="lazy" className="aspect-[4/3] w-full rounded object-cover" /></MenuElement> : <MenuElement key={`image:${d.id}`} id={`image:${d.id}`} styles={r.text_styles}><div data-menu-edit={`image:${d.id}`} style={mediaStyle(r.text_styles, `image:${d.id}`)} className="aspect-[4/3] w-full rounded bg-[var(--m-primary)]/10" /></MenuElement>}
                  <p data-menu-edit={`dish:${d.id}`} style={textStyle(r.text_styles, `dish:${d.id}`)} className="mt-1 text-sm font-semibold leading-tight">{menuText(r.text_styles, `dish:${d.id}`, tr(d.name, d.name_i18n, lang))}</p>
                </button>
              ))}
            </div>
          </section>
        )}
        {p.cats.map((c) => {
          const list = p.dishesOf(c.id);
          if (p.ql && list.length === 0) return null;
          return (
            <section key={c.id} id={`c-${c.id}`} className="scroll-mt-14 pt-8">
              <MenuElement key={`category:${c.id}`} id={`category:${c.id}`} styles={r.text_styles}><h2 className="text-2xl" data-menu-edit={`category:${c.id}`} style={{ fontFamily: "var(--m-font)", ...textStyle(r.text_styles, `category:${c.id}`) }}>{menuText(r.text_styles, `category:${c.id}`, tr(c.name, c.name_i18n, lang))}</h2></MenuElement>
              <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-8">
                {list.map((d) => {
                  const rt = p.ratingOf(d.id);
                  return (
                    <div key={d.id} data-menu-edit={`card:${d.id}`} style={textStyle(r.text_styles, `card:${d.id}`)} className={`text-left ${!d.available ? "opacity-50" : ""}`}>
                      <div className="relative cursor-pointer" onClick={() => p.setSel(p.sel === d.id ? null : d.id)}>
                      <div className="relative">
                      {mediaUrl(r.text_styles, `image:${d.id}`, d.image_url) ? <MenuElement key={`image:${d.id}`} id={`image:${d.id}`} styles={r.text_styles}><img data-menu-edit={`image:${d.id}`} style={mediaStyle(r.text_styles, `image:${d.id}`)} src={mediaUrl(r.text_styles, `image:${d.id}`, d.image_url)} alt={tr(d.name, d.name_i18n, lang)} loading="lazy" className="aspect-square w-full rounded object-cover" /></MenuElement> : <MenuElement key={`image:${d.id}`} id={`image:${d.id}`} styles={r.text_styles}><div data-menu-edit={`image:${d.id}`} style={{ fontFamily: "var(--m-font)", ...mediaStyle(r.text_styles, `image:${d.id}`) }} className="grid aspect-square w-full place-items-center rounded bg-[var(--m-primary)]/[0.06] text-3xl opacity-40">{d.name.charAt(0)}</div></MenuElement>}
                      {p.qtyOf(d.id) > 0 && <span key={p.qtyOf(d.id)} className="absolute right-1.5 top-1.5 z-[2] grid h-6 min-w-6 animate-in zoom-in-50 place-items-center rounded-full bg-[var(--m-accent)] px-1.5 text-[11px] font-bold text-[var(--m-bg)] shadow duration-300">{p.qtyOf(d.id)}</span>}
                      </div>
                      <p className="mt-2 text-sm font-semibold leading-snug" data-menu-edit={`dish:${d.id}`} style={textStyle(r.text_styles, `dish:${d.id}`)}>{menuText(r.text_styles, `dish:${d.id}`, tr(d.name, d.name_i18n, lang))}</p>
                      <div aria-hidden={p.sel !== d.id} className={`absolute -inset-1 z-[1] flex items-center justify-center gap-3 rounded-md transition-all duration-300 ease-out ${p.sel === d.id ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"}`} style={{ backgroundColor: `color-mix(in srgb, var(--m-accent) 45%, transparent)` }}>
                        {d.available && <button type="button" aria-label={`Adicionar ${d.name}`} onClick={(e) => { e.stopPropagation(); p.addDish(d); }} className="grid h-11 w-11 place-items-center rounded-full bg-[var(--m-bg)] text-[var(--m-primary)] shadow-lg transition-transform active:scale-90"><Plus className="h-5 w-5" /></button>}
                        <button type="button" aria-label={`Detalhes ${d.name}`} onClick={(e) => { e.stopPropagation(); p.setSel(null); p.openDish(d); }} className="grid h-11 w-11 place-items-center rounded-full bg-[var(--m-bg)] text-[var(--m-primary)] shadow-lg transition-transform active:scale-90"><MoreHorizontal className="h-5 w-5" /></button>
                      </div>
                      </div>
                      {d.description && <MenuElement key={`description:${d.id}`} id={`description:${d.id}`} styles={r.text_styles}><p className="mt-0.5 line-clamp-2 text-xs opacity-70" data-menu-edit={`description:${d.id}`} style={textStyle(r.text_styles, `description:${d.id}`)}>{menuText(r.text_styles, `description:${d.id}`, tr(d.description, d.description_i18n, lang))}</p></MenuElement>}
                      <div className="mt-1 flex items-center justify-between gap-2 text-sm">
                        <MenuElement key={`price:${d.id}`} id={`price:${d.id}`} styles={r.text_styles}><span data-menu-edit={`price:${d.id}`} style={textStyle(r.text_styles, `price:${d.id}`)}>
                          {d.promo_price != null ? (<><span className="font-semibold text-[var(--m-accent)]">{noEuro(formatPrice(d.promo_price, lang))}</span> <s className="text-xs opacity-50">{noEuro(formatPrice(d.price, lang))}</s></>) : noEuro(formatPrice(d.price, lang))}
                        </span></MenuElement>
                        {!d.available ? <span className="text-[10px] font-semibold uppercase">{u.sold}</span> : rt ? <span className="flex items-center gap-0.5 text-xs opacity-80"><Star className="h-3 w-3 fill-star text-star" />{Number(rt.avg_stars).toFixed(1)}</span> : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
        {p.ql && p.cats.every((c) => p.dishesOf(c.id).length === 0) && <p className="pt-10 text-center text-sm opacity-60">{u.none}</p>}

        {(p.hoursEntries.length || p.holiday || r.opening_hours || r.phone || r.email || r.address) && (
          <MenuElement id="footer" styles={r.text_styles}><footer data-menu-edit="footer" style={textStyle(r.text_styles, "footer")} className="mt-16 border-t border-[var(--m-primary)]/15 pt-6 text-sm opacity-80">
            {r.address && <p className="mb-1 flex items-center gap-2"><MapPin className="h-4 w-4" />{r.address}</p>}
            {p.hoursEntries.length ? p.hoursEntries.map((e, i) => <p key={i} className="flex items-center gap-2"><Clock className="h-4 w-4" />{formatHoursEntry(e, DAY_NAMES[lang])}</p>) : r.opening_hours && <p className="flex items-center gap-2"><Clock className="h-4 w-4" />{r.opening_hours}</p>}
            {p.holiday && p.holiday.mode !== "normal" && <p className="flex items-center gap-2"><Clock className="h-4 w-4" />{lang === "en" ? "Public holidays" : "Feriados"}: {p.holiday.mode === "closed" ? (lang === "en" ? "Closed" : "Fechado") : `${p.holiday.open}–${p.holiday.close}`}</p>}
            {r.phone && <p className="mt-1">{r.phone}</p>}
            {r.email && <p className="mt-1">{r.email}</p>}
            <img
              src={isDarkColor(r.background_color) ? logoLight.url : logoDark.url}
              alt="Crumb"
              className="mt-6 h-4 w-auto opacity-60"
            />
          </footer></MenuElement>
        )}
      </main>
    </div></MenuCanvas>
  );
}
