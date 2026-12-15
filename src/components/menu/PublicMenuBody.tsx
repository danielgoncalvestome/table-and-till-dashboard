import { uiLang, type MenuLang } from "@/lib/menu-langs";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { navMode, openCategory } from "@/lib/menu-sections";
import { MenuCanvas } from "./MenuCanvas";
import { MenuElement } from "./MenuElement";
import { CalendarDays, Clock, Instagram, MapPin, Phone, Plus, Search, Star, X } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { formatPrice, tr } from "@/lib/menu";
import { DAY_NAMES, formatHoursEntry } from "@/lib/venue-hours";
import { FEATURED_NAME, featuredBlock, mediaStyle, mediaUrl, menuText, textStyle } from "@/lib/text-styles";
import { MenuLanguageSwitch, MenuContacts } from "./MenuPublicControls";
import { MenuBrandMedia } from "./MenuBrandMedia";
import { MenuHeader, MenuFooter } from "./MenuSections";
import logoDark from "@/assets/crumb-mark.png.asset.json";
import logoLight from "@/assets/crumb-mark-light.png.asset.json";

type Row = any;

export const UI: Record<MenuLang, Record<"search" | "featured" | "allergens" | "pairs" | "sold" | "hours" | "rate" | "ratings" | "thanks" | "none" | "demo" | "note" | "notFound" | "prep" | "call" | "reviews", string>> = {
  pt: { search: "Pesquisar no menu", featured: "Recomendados", allergens: "Alergénios", pairs: "Sugestões", sold: "Esgotado", hours: "Horário", rate: "A sua avaliação", ratings: "avaliações", thanks: "Obrigado!", none: "Sem resultados.", demo: "Espaço de demonstração — conteúdo fictício", note: "Informação fornecida pelo espaço. Em caso de alergia, confirme com a equipa.", notFound: "Menu não encontrado ou não publicado.", prep: "min", call: "Ligar", reviews: "Avaliações Google" },
  en: { search: "Search the menu", featured: "Recommended", allergens: "Allergens", pairs: "Suggestions", sold: "Sold out", hours: "Opening hours", rate: "Your rating", ratings: "ratings", thanks: "Thank you!", none: "No results.", demo: "Demo venue — fictional content", note: "Information provided by the venue. If you have an allergy, please check with staff.", notFound: "Menu not found or not published.", prep: "min", call: "Call", reviews: "Google reviews" },
  es: { search: "Buscar en el menú", featured: "Recomendados", allergens: "Alérgenos", pairs: "Sugerencias", sold: "Agotado", hours: "Horario", rate: "Su valoración", ratings: "valoraciones", thanks: "¡Gracias!", none: "Sin resultados.", demo: "Local de demostración — contenido ficticio", note: "Información facilitada por el local. En caso de alergia, consulte al personal.", notFound: "Menú no encontrado o no publicado.", prep: "min", call: "Llamar", reviews: "Reseñas de Google" },
  fr: { search: "Rechercher dans le menu", featured: "Recommandés", allergens: "Allergènes", pairs: "Suggestions", sold: "Épuisé", hours: "Horaires", rate: "Votre avis", ratings: "avis", thanks: "Merci !", none: "Aucun résultat.", demo: "Établissement de démonstration — contenu fictif", note: "Informations fournies par l’établissement. En cas d’allergie, renseignez-vous auprès du personnel.", notFound: "Menu introuvable ou non publié.", prep: "min", call: "Appeler", reviews: "Avis Google" },
  de: { search: "Speisekarte durchsuchen", featured: "Empfohlen", allergens: "Allergene", pairs: "Empfehlungen", sold: "Ausverkauft", hours: "Öffnungszeiten", rate: "Ihre Bewertung", ratings: "Bewertungen", thanks: "Danke!", none: "Keine Ergebnisse.", demo: "Demo-Lokal — fiktive Inhalte", note: "Angaben des Lokals. Bei Allergien bitte das Personal fragen.", notFound: "Speisekarte nicht gefunden oder nicht veröffentlicht.", prep: "Min.", call: "Anrufen", reviews: "Google-Bewertungen" },
  it: { search: "Cerca nel menu", featured: "Consigliati", allergens: "Allergeni", pairs: "Suggerimenti", sold: "Esaurito", hours: "Orari", rate: "La tua valutazione", ratings: "valutazioni", thanks: "Grazie!", none: "Nessun risultato.", demo: "Locale dimostrativo — contenuti fittizi", note: "Informazioni fornite dal locale. In caso di allergia, chiedere al personale.", notFound: "Menu non trovato o non pubblicato.", prep: "min", call: "Chiama", reviews: "Recensioni Google" },
};

export const noEuro = (v: string) => v.replace(/\s*€\s*/g, "").trim();

export function isDarkColor(hex?: string | null) {
  const h = (hex ?? "").replace("#", "");
  if (h.length < 6) return false;
  const [r = 0, g = 0, b = 0] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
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
  lang: MenuLang;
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
  changeLang: (l: MenuLang) => void;
  onTrack: (event: any, props?: any) => void;
}) {
  const { r, lang, u } = p;
  // One category at a time: its name in the bar chooses it; a search still looks through all of them.
  const single = navMode(r.text_styles) === "single";
  const fb = featuredBlock(r.text_styles);
  const [chosen, setChosen] = useState<string | null>(null);
  const open = single ? openCategory(p.cats.map((c) => c.id as string), chosen) : null;
  return (
    <MenuCanvas styles={r.text_styles}><div data-menu-edit="page" style={textStyle(r.text_styles, "page")}>
      <MenuBrandMedia r={r} height={p.heroH} />
      <MenuHeader r={r} lang={lang} items={{
        languages: <MenuLanguageSwitch r={r} lang={lang} onChange={p.changeLang} />,
        menus: <>{p.menus.length > 1 && (
        <div className="mx-auto mt-5 flex max-w-4xl gap-2 overflow-x-auto px-5">
          {p.menus.map((m) => (
            <MenuElement key={`menus:${m.id}`} id={`menus:${m.id}`} styles={r.text_styles}><button key={m.id} onClick={() => p.setMenuId(m.id)} className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs ${p.activeMenu?.id === m.id ? "border-[var(--m-primary)] bg-[var(--m-primary)] text-[var(--m-bg)]" : "border-[var(--m-primary)]/30"}`} data-menu-edit={`menus:${m.id}`} style={textStyle(r.text_styles, `menus:${m.id}`)}>
              {menuText(r.text_styles, `menus:${m.id}`, tr(m.name, m.name_i18n, lang))}
            </button></MenuElement>
          ))}
        </div>
      )}</>,
        nav: <div className="flex min-w-0 flex-1 gap-5 overflow-x-auto py-1 text-xs font-semibold uppercase tracking-wider">
            {p.cats.filter((c) => menuText(r.text_styles, `category:${c.id}`, tr(c.name, c.name_i18n, lang)).trim()).map((c) => (
              <MenuElement key={`nav:${c.id}`} id={`nav:${c.id}`} styles={r.text_styles}><a key={c.id} href={`#c-${c.id}`} onClick={(e) => { if (single) { e.preventDefault(); setChosen(c.id); } p.onTrack("category_view", { category_id: c.id, lang }); }} {...(single && open === c.id ? { "aria-current": "true" as const } : {})} className={`whitespace-nowrap hover:opacity-100 ${single && open === c.id ? "underline underline-offset-4" : "opacity-70"}`} data-menu-edit={`nav:${c.id}`} style={textStyle(r.text_styles, `nav:${c.id}`)}>{menuText(r.text_styles, `nav:${c.id}`, menuText(r.text_styles, `category:${c.id}`, tr(c.name, c.name_i18n, lang)))}</a></MenuElement>
            ))}
          </div>,
        search: <div className="flex items-center gap-2"><MenuElement id="search" styles={r.text_styles}><button data-menu-edit="search" style={textStyle(r.text_styles, "search")} aria-label={u.search} onClick={() => p.setSearchOpen(!p.searchOpen)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"><Search className="h-4 w-4" /></button></MenuElement>{p.searchOpen && <input autoFocus value={p.q} onChange={(e) => p.setQ(e.target.value)} placeholder={u.search} className="min-w-0 flex-1 border-b bg-transparent text-sm outline-none" />}{p.q && <button onClick={() => p.setQ("")} aria-label="Clear"><X size={16} /></button>}</div>,
        contacts: <MenuContacts r={r} lang={lang} onTrack={(event) => p.onTrack(event)} />,
      }} />

      <main className="mx-auto max-w-4xl px-5 pb-16">
        {!p.ql && p.featured.length > 0 && !fb.hidden && (
          <section className="pt-6" data-menu-featured data-layout={fb.layout} style={fb.vars as React.CSSProperties}>
            <MenuElement key={"featured"} id={"featured"} styles={r.text_styles}><h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--m-accent)]" data-featured-part="title" data-menu-edit={"featured"} style={textStyle(r.text_styles, "featured")}>{menuText(r.text_styles, "featured", u.featured)}</h2></MenuElement>
            <div className="menu-featured-items">
              {p.featured.map((d) => (
                <button key={d.id} onClick={() => p.openDish(d)} className="menu-featured-card text-left">
                  {mediaUrl(r.text_styles, `image:${d.id}`, d.image_url) ? <img src={mediaUrl(r.text_styles, `image:${d.id}`, d.image_url)} alt="" loading="lazy" className="menu-featured-photo" /> : <div className="menu-featured-photo bg-[var(--m-primary)]/10" />}
                  {fb.names && <p data-featured-part="name" style={textStyle(r.text_styles, FEATURED_NAME)} className="mt-1 text-sm font-semibold leading-tight">{menuText(r.text_styles, `dish:${d.id}`, tr(d.name, d.name_i18n, lang))}</p>}
                </button>
              ))}
            </div>
          </section>
        )}
        {p.cats.map((c) => {
          const list = p.dishesOf(c.id);
          if (p.ql && list.length === 0) return null;
          if (single && !p.ql && c.id !== open) return null;
          return (
            <section key={c.id} id={`c-${c.id}`} data-menu-edit={`section:${c.id}`} style={textStyle(r.text_styles, `section:${c.id}`)} className="scroll-mt-14 pt-8">
              {menuText(r.text_styles, `category:${c.id}`, tr(c.name, c.name_i18n, lang)).trim() && <MenuElement key={`category:${c.id}`} id={`category:${c.id}`} styles={r.text_styles}><h2 className="text-2xl" data-menu-edit={`category:${c.id}`} style={{ fontFamily: "var(--m-font)", ...textStyle(r.text_styles, `category:${c.id}`) }}>{menuText(r.text_styles, `category:${c.id}`, tr(c.name, c.name_i18n, lang))}</h2></MenuElement>}
              <div data-menu-products data-menu-section="products" data-section-label={p.lang === "pt" ? "Produtos" : "Items"} className="mt-4 grid grid-cols-2 gap-x-5 gap-y-8">
                {list.map((d) => {
                  const rt = p.ratingOf(d.id);
                  return (
                    <div key={d.id} data-menu-edit={`card:${d.id}`} style={textStyle(r.text_styles, `card:${d.id}`)} className={`text-left ${!d.available ? "opacity-50" : ""}`}>
                      <div className="relative">
                      <Button variant="ghost" className="public-product-photo" onClick={() => p.openDish(d)} aria-label={`${lang === "pt" ? "Detalhes" : "Details"} ${d.name}`}>
                      <span className="relative block w-full">
                      {mediaUrl(r.text_styles, `image:${d.id}`, d.image_url) ? <MenuElement key={`image:${d.id}`} id={`image:${d.id}`} styles={r.text_styles}><img data-menu-edit={`image:${d.id}`} style={mediaStyle(r.text_styles, `image:${d.id}`)} src={mediaUrl(r.text_styles, `image:${d.id}`, d.image_url)} alt={tr(d.name, d.name_i18n, lang)} loading="lazy" className="aspect-square w-full rounded object-cover" /></MenuElement> : <MenuElement key={`image:${d.id}`} id={`image:${d.id}`} styles={r.text_styles}><div data-menu-edit={`image:${d.id}`} style={{ fontFamily: "var(--m-font)", ...mediaStyle(r.text_styles, `image:${d.id}`) }} className="grid aspect-square w-full place-items-center rounded bg-[var(--m-primary)]/[0.06] text-3xl opacity-40">{d.name.charAt(0)}</div></MenuElement>}
                      {p.qtyOf(d.id) > 0 && <span key={p.qtyOf(d.id)} className="absolute right-1.5 top-1.5 z-[2] grid h-6 min-w-6 animate-in zoom-in-50 place-items-center rounded-full bg-[var(--m-accent)] px-1.5 text-[11px] font-bold text-[var(--m-bg)] shadow duration-300">{p.qtyOf(d.id)}</span>}
                      </span>
                      </Button>
                      <p className="mt-2 text-sm font-semibold leading-snug" data-menu-edit={`dish:${d.id}`} style={textStyle(r.text_styles, `dish:${d.id}`)}>{menuText(r.text_styles, `dish:${d.id}`, tr(d.name, d.name_i18n, lang))}</p>

                      </div>
                      {d.description && <MenuElement key={`description:${d.id}`} id={`description:${d.id}`} styles={r.text_styles}><p className="mt-0.5 line-clamp-2 text-xs opacity-70" data-menu-edit={`description:${d.id}`} style={textStyle(r.text_styles, `description:${d.id}`)}>{menuText(r.text_styles, `description:${d.id}`, tr(d.description, d.description_i18n, lang))}</p></MenuElement>}
                      <div className="mt-1 flex items-center justify-between gap-2 text-sm">
                        <MenuElement key={`price:${d.id}`} id={`price:${d.id}`} styles={r.text_styles}><span data-menu-edit={`price:${d.id}`} style={textStyle(r.text_styles, `price:${d.id}`)}>
                          {d.promo_price != null ? (<><span className="font-semibold text-[var(--m-accent)]">{noEuro(formatPrice(d.promo_price, lang))}</span> <s className="text-xs opacity-50">{noEuro(formatPrice(d.price, lang))}</s></>) : noEuro(formatPrice(d.price, lang))}
                        </span></MenuElement>
                        <span className="public-product-actions">{d.available && <Button variant="ghost" size="icon" className="public-product-add" data-product-add="line" aria-label={`${lang === "pt" ? "Adicionar" : "Add"} ${d.name}`} onClick={() => p.addDish(d)}><Plus size={16} /></Button>}
                        {!d.available ? <span className="text-[10px] font-semibold uppercase">{u.sold}</span> : rt ? <span className="flex items-center gap-0.5 text-xs opacity-80"><Star className="h-3 w-3 fill-star text-star" />{Number(rt.avg_stars).toFixed(1)}</span> : null}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
        {p.ql && p.cats.every((c) => p.dishesOf(c.id).length === 0) && <p className="pt-10 text-center text-sm opacity-60">{u.none}</p>}

      </main>
      <MenuFooter r={r} lang={lang} />
    </div></MenuCanvas>
  );
}
