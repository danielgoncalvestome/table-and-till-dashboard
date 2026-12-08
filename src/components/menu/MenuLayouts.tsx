import { MenuCanvas } from "./MenuCanvas";
import { MenuElement } from "./MenuElement";
import { useState, type ReactNode } from "react";
import { Minus, Plus, Search, Star, X } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { REST_TAB, categoryTabs, formatPrice, tr, type MenuLayout } from "@/lib/menu";
import { mediaStyle, mediaUrl, menuText, textStyle } from "@/lib/text-styles";

import { MenuBrandMedia } from "./MenuBrandMedia";
import { MenuExtraElements } from "./MenuExtraElements";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Dish = any;
type Cat = any;
export type LayoutProps = {
  layout: Exclude<MenuLayout, "classic">;
  r: any; lang: Lang; cats: Cat[]; featured: Dish[];
  dishesOf: (cid: string) => Dish[];
  q: string; setQ: (v: string) => void;
  qtyOf: (id: string) => number; add: (d: Dish) => void; remove: (d: Dish) => void; open: (d: Dish) => void;
  ratingOf: (id: string) => { avg_stars: number } | undefined;
  langSwitch: ReactNode; contacts: ReactNode; menuTabs: ReactNode;
  u: { search: string; featured: string; sold: string; none: string };
};

const price = (v: number | string, lang: Lang) => formatPrice(v as number, lang).replace(/\s*€\s*/g, "").trim();
const name = (d: any, lang: Lang) => tr(d.name, d.name_i18n, lang);
const desc = (d: any, lang: Lang) => tr(d.description, d.description_i18n, lang);

export function MenuLayoutView(p: LayoutProps) {
  const body = p.layout === "poster" ? <Poster {...p} /> : p.layout === "app" ? <AppList {...p} /> : p.layout === "editorial" ? <Editorial {...p} /> : <Magazine {...p} />;
  return <MenuCanvas styles={p.r.text_styles}><div data-menu-edit="page" style={textStyle(p.r.text_styles, "page")}><MenuExtraElements r={p.r} lang={p.lang} placement="top" /><MenuBrandMedia r={p.r} />{body}<MenuExtraElements r={p.r} lang={p.lang} placement="bottom" /></div></MenuCanvas>;
}

function Img({ d, lang, className, r }: { d: Dish; lang: Lang; className: string; r: any }) {
  const url = mediaUrl(r.text_styles, `image:${d.id}`, d.image_url);
  return url
    ? <MenuElement key={`image:${d.id}`} id={`image:${d.id}`} styles={r.text_styles}><img data-menu-edit={`image:${d.id}`} style={mediaStyle(r.text_styles, `image:${d.id}`)} src={url} alt={name(d, lang)} loading="lazy" className={`${className} object-cover`} /></MenuElement>
    : <MenuElement key={`image:${d.id}`} id={`image:${d.id}`} styles={r.text_styles}><div data-menu-edit={`image:${d.id}`} className={`${className} grid place-items-center bg-[var(--m-primary)]/[0.07] text-3xl opacity-50`} style={{ fontFamily: "var(--m-font)", ...mediaStyle(r.text_styles, `image:${d.id}`) }}>{name(d, lang).charAt(0)}</div></MenuElement>;
}

function Stepper({ d, p, mono }: { d: Dish; p: LayoutProps; mono?: boolean }) {
  const n = p.qtyOf(d.id);
  if (!d.available) return <span className="text-[10px] font-semibold uppercase opacity-60">{p.u.sold}</span>;
  return (
    <div className={`flex items-center justify-center gap-3 text-sm ${mono ? "font-mono" : ""}`}>
      <button type="button" aria-label={`Remover ${d.name}`} disabled={!n} onClick={() => p.remove(d)} className="grid h-7 w-7 place-items-center opacity-60 disabled:opacity-25"><Minus className="h-3.5 w-3.5" /></button>
      <MenuElement key={`price:${d.id}`} id={`price:${d.id}`} styles={p.r.text_styles}><span data-menu-edit={`price:${d.id}`} style={textStyle(p.r.text_styles, `price:${d.id}`)}>{n > 0 ? `${n} × ` : ""}{price(d.promo_price ?? d.price, p.lang)}</span></MenuElement>
      <button type="button" aria-label={`Adicionar ${d.name}`} onClick={() => p.add(d)} data-product-add="line" className="grid h-7 w-7 place-items-center opacity-80"><Plus className="h-3.5 w-3.5" /></button>
    </div>
  );
}

/** A category shows its name only once the venue has given it one. */
const titleOf = (p: LayoutProps, c: any): string => menuText(p.r.text_styles, `category:${c.id}`, tr(c.name, c.name_i18n, p.lang)).trim();

function useTabs(p: LayoutProps) {
  const { tabs, unnamed } = categoryTabs(p.cats, (c) => tr(c.name, c.name_i18n, p.lang), { ...(p.featured.length ? { featured: p.u.featured } : {}), rest: p.lang === "pt" ? "Outros" : "Other" });
  const [sel, setSel] = useState<string | null>(null);
  const active = sel && tabs.some((t) => t.id === sel) ? sel : (tabs[0]?.id ?? (unnamed.length ? REST_TAB : undefined));
  const list = p.q.trim() ? p.cats.flatMap((c) => p.dishesOf(c.id)) : active === "__top" ? p.featured : active === REST_TAB ? unnamed.flatMap((c) => p.dishesOf(c.id)) : active ? p.dishesOf(active) : [];
  return { tabs, active, setSel, list };
}

/* ---------- Cartaz: huge wordmark, boxed tabs, 3-column tiles ---------- */
function Poster(p: LayoutProps) {
  const { tabs, active, setSel, list } = useTabs(p);
  const nm: string = p.r.name;
  return (
    <div className="mx-auto max-w-3xl px-3 pb-24 pt-6">
      <div className="flex justify-end">{p.langSwitch}</div>
      <MenuElement key={"name"} id={"name"} styles={p.r.text_styles}><h1 className="mt-2 text-center uppercase leading-[0.85] text-[var(--m-accent)]" data-menu-edit={"name"} style={{ fontFamily: "var(--m-font)", fontSize: `min(${Math.max(9, 90 / Math.max(nm.length, 4))}cqw, 7rem)`, ...textStyle(p.r.text_styles, "name") }}>{menuText(p.r.text_styles, "name", nm)}</h1></MenuElement>
      <div className="mt-2 flex justify-between text-[11px] font-bold uppercase tracking-wide text-[var(--m-accent)]">
        <span>{p.r.city ?? ""}</span><span>{p.r.postal_code ?? ""}</span>
      </div>
      {p.menuTabs}
      <div className="mt-5 grid grid-cols-3 gap-1 @xl:grid-cols-6">
        {tabs.map((t) => (
          <MenuElement key={`nav:${t.id ?? "all"}`} id={`nav:${t.id ?? "all"}`} styles={p.r.text_styles}><button key={t.id} onClick={() => setSel(t.id)} className={`truncate border px-1 py-2.5 text-[10px] font-bold uppercase ${active === t.id ? "border-[var(--m-accent)] bg-[var(--m-accent)]/10 text-[var(--m-accent)]" : "border-[var(--m-primary)]/10 bg-white/60"}`} data-menu-edit={`nav:${t.id ?? "all"}`} style={textStyle(p.r.text_styles, `nav:${t.id ?? "all"}`)}>{menuText(p.r.text_styles, `nav:${t.id ?? "all"}`, t.label)}</button></MenuElement>
        ))}
      </div>
      <SearchBar p={p} className="mt-2 border border-[var(--m-primary)]/10 bg-white/60 px-3 py-2" />
      <div data-menu-edit={active ? `section:${active}` : undefined} style={active ? textStyle(p.r.text_styles, `section:${active}`) : undefined}><div data-menu-products className="mt-2 grid grid-cols-3 gap-1">
        {list.map((d) => (
          <div key={d.id} data-menu-edit={`card:${d.id}`} style={textStyle(p.r.text_styles, `card:${d.id}`)} className={`flex flex-col bg-white/60 ${!d.available ? "opacity-50" : ""}`}>
            <button onClick={() => p.open(d)} className="bg-[var(--m-accent)]"><Img r={p.r} d={d} lang={p.lang} className="aspect-square w-full" /></button>
            <div className="flex flex-1 flex-col justify-between px-1 pb-1.5 pt-2 text-center">
              <p className="text-[13px] font-medium leading-tight" data-menu-edit={`dish:${d.id}`} style={{ fontFamily: "system-ui, sans-serif", ...textStyle(p.r.text_styles, `dish:${d.id}`) }}>{menuText(p.r.text_styles, `dish:${d.id}`, name(d, p.lang))}</p>
              <div className="mt-1.5"><Stepper d={d} p={p} mono /></div>
            </div>
          </div>
        ))}
      </div>
      </div>
      {!list.length && <p className="pt-10 text-center text-sm opacity-60">{p.u.none}</p>}
      <div className="mt-8 flex justify-center gap-2">{p.contacts}</div>
    </div>
  );
}

function SearchBar({ p, className }: { p: LayoutProps; className: string }) {
  return (
    <MenuElement id="search" styles={p.r.text_styles}><label data-menu-edit="search" style={textStyle(p.r.text_styles, "search")} className={`flex items-center gap-2 text-sm ${className}`}>
      <Search className="h-4 w-4 shrink-0 opacity-50" />
      <input value={p.q} onChange={(e) => p.setQ(e.target.value)} placeholder={p.u.search} className="min-w-0 flex-1 bg-transparent outline-none placeholder:opacity-50" />
      {p.q && <button type="button" onClick={() => p.setQ("")} aria-label="Clear"><X className="h-4 w-4" /></button>}
    </label></MenuElement>
  );
}

/* ---------- App: pills, search field, horizontal cards ---------- */
function AppList(p: LayoutProps) {
  const [cat, setCat] = useState<string | null>(null);
  const shown = p.cats.filter((c) => !cat || c.id === cat);
  return (
    <div className="mx-auto max-w-2xl px-5 pb-24 pt-6">
      <div className="flex items-center justify-between gap-3">
        <MenuElement key={"name"} id={"name"} styles={p.r.text_styles}><h1 className="min-w-0 truncate text-2xl font-semibold" data-menu-edit={"name"} style={{ fontFamily: "var(--m-font)", ...textStyle(p.r.text_styles, "name") }}>{menuText(p.r.text_styles, "name", p.r.name)}</h1></MenuElement>
        {p.langSwitch}
      </div>
      {p.menuTabs}
      <div className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {[{ id: null, label: p.lang === "pt" ? "Tudo" : "All" }, ...p.cats.filter((c) => titleOf(p, c)).map((c) => ({ id: c.id as string | null, label: tr(c.name, c.name_i18n, p.lang) }))].map((t) => (
          <MenuElement key={`nav:${t.id ?? "all"}`} id={`nav:${t.id ?? "all"}`} styles={p.r.text_styles}><button key={t.id ?? "all"} onClick={() => setCat(t.id)} className={`whitespace-nowrap rounded-full px-5 py-2.5 text-sm transition ${cat === t.id ? "bg-[var(--m-accent)] text-[var(--m-bg)]" : "bg-white shadow-[0_1px_3px_rgb(0_0_0/0.06)]"}`} data-menu-edit={`nav:${t.id ?? "all"}`} style={textStyle(p.r.text_styles, `nav:${t.id ?? "all"}`)}>{menuText(p.r.text_styles, `nav:${t.id ?? "all"}`, t.label)}</button></MenuElement>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-2">
        <SearchBar p={p} className="flex-1 rounded-xl bg-white px-4 py-3 shadow-[0_1px_3px_rgb(0_0_0/0.06)]" />
        <div className="flex gap-1.5">{p.contacts}</div>
      </div>
      {shown.map((c) => {
        const list = p.dishesOf(c.id);
        if (!list.length) return null;
        return (
          <section key={c.id} data-menu-edit={`section:${c.id}`} style={textStyle(p.r.text_styles, `section:${c.id}`)} className="pt-7">
            {titleOf(p, c) && <MenuElement key={`category:${c.id}`} id={`category:${c.id}`} styles={p.r.text_styles}><h2 className="text-xl font-semibold" data-menu-edit={`category:${c.id}`} style={{ fontFamily: "var(--m-font)", ...textStyle(p.r.text_styles, `category:${c.id}`) }}>{menuText(p.r.text_styles, `category:${c.id}`, tr(c.name, c.name_i18n, p.lang))}</h2></MenuElement>}
            <div data-menu-products className="mt-3 space-y-3">
              {list.map((d) => (
                <div key={d.id} data-menu-edit={`card:${d.id}`} style={textStyle(p.r.text_styles, `card:${d.id}`)} className={`relative flex gap-3 rounded-2xl bg-white p-2.5 shadow-[0_2px_10px_rgb(0_0_0/0.05)] ${!d.available ? "opacity-50" : ""}`}>
                  <button onClick={() => p.open(d)} className="shrink-0"><Img r={p.r} d={d} lang={p.lang} className="h-24 w-24 rounded-xl" /></button>
                  <button onClick={() => p.open(d)} className="min-w-0 flex-1 pr-8 text-left">
                    <p className="text-sm font-semibold leading-tight" data-menu-edit={`dish:${d.id}`} style={textStyle(p.r.text_styles, `dish:${d.id}`)}>{menuText(p.r.text_styles, `dish:${d.id}`, name(d, p.lang))}</p>
                    {desc(d, p.lang) && <MenuElement key={`description:${d.id}`} id={`description:${d.id}`} styles={p.r.text_styles}><p className="mt-1 line-clamp-2 text-xs opacity-55" data-menu-edit={`description:${d.id}`} style={textStyle(p.r.text_styles, `description:${d.id}`)}>{menuText(p.r.text_styles, `description:${d.id}`, desc(d, p.lang))}</p></MenuElement>}
                    <MenuElement key={`price:${d.id}`} id={`price:${d.id}`} styles={p.r.text_styles}><p className="mt-1.5 text-base font-semibold" data-menu-edit={`price:${d.id}`} style={textStyle(p.r.text_styles, `price:${d.id}`)}>{price(d.promo_price ?? d.price, p.lang)}<sup className="ml-0.5 text-[10px]">€</sup></p></MenuElement>
                  </button>
                  {d.available ? (
                    <button type="button" aria-label={`Adicionar ${d.name}`} onClick={() => p.add(d)} data-product-add="line" data-product-float className="absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-lg border border-[var(--m-primary)]/10">
                      {p.qtyOf(d.id) ? <span className="text-xs font-bold">{p.qtyOf(d.id)}</span> : <Plus className="h-4 w-4 opacity-60" />}
                    </button>
                  ) : <span className="absolute right-3 top-3 text-[10px] font-semibold uppercase">{p.u.sold}</span>}
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/* ---------- Carta clássica: text-only, dotted leaders ---------- */
function Editorial(p: LayoutProps) {
  return (
    <div className="mx-auto max-w-2xl px-6 pb-24 pt-10 text-center">
      <div className="flex justify-end">{p.langSwitch}</div>
      <p className="mt-4 text-[11px] uppercase tracking-[0.4em] opacity-60">{p.lang === "pt" ? "Carta" : "Menu"}</p>
      <MenuElement key={"name"} id={"name"} styles={p.r.text_styles}><h1 className="mt-2 text-5xl italic" data-menu-edit={"name"} style={{ fontFamily: "var(--m-font)", ...textStyle(p.r.text_styles, "name") }}>{menuText(p.r.text_styles, "name", p.r.name)}</h1></MenuElement>
      <div className="mx-auto mt-5 h-px w-16 bg-[var(--m-accent)]" />
      {p.menuTabs}
      <nav className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] uppercase tracking-[0.2em]">
        {p.cats.filter((c) => titleOf(p, c)).map((c) => <MenuElement key={`nav:${c.id}`} id={`nav:${c.id}`} styles={p.r.text_styles}><a key={c.id} href={`#c-${c.id}`} className="opacity-60 hover:opacity-100" data-menu-edit={`nav:${c.id}`} style={textStyle(p.r.text_styles, `nav:${c.id}`)}>{menuText(p.r.text_styles, `nav:${c.id}`, tr(c.name, c.name_i18n, p.lang))}</a></MenuElement>)}
      </nav>
      <SearchBar p={p} className="mx-auto mt-5 max-w-xs border-b border-[var(--m-primary)]/20 pb-1.5" />
      {p.cats.map((c) => {
        const list = p.dishesOf(c.id);
        if (!list.length) return null;
        return (
          <section key={c.id} id={`c-${c.id}`} data-menu-edit={`section:${c.id}`} style={textStyle(p.r.text_styles, `section:${c.id}`)} className="scroll-mt-6 pt-12">
            {titleOf(p, c) && <MenuElement key={`category:${c.id}`} id={`category:${c.id}`} styles={p.r.text_styles}><h2 className="text-2xl text-[var(--m-accent)]" data-menu-edit={`category:${c.id}`} style={{ fontFamily: "var(--m-font)", ...textStyle(p.r.text_styles, `category:${c.id}`) }}>~ {menuText(p.r.text_styles, `category:${c.id}`, tr(c.name, c.name_i18n, p.lang))} ~</h2></MenuElement>}
            <div data-menu-products className="mt-6 space-y-5 text-left">
              {list.map((d) => (
                <div key={d.id} data-menu-edit={`card:${d.id}`} style={textStyle(p.r.text_styles, `card:${d.id}`)} className={!d.available ? "opacity-45" : ""}>
                  <div className="flex items-baseline gap-2">
                    <button onClick={() => p.open(d)} className="text-left text-lg leading-tight" data-menu-edit={`dish:${d.id}`} style={{ fontFamily: "var(--m-font)", ...textStyle(p.r.text_styles, `dish:${d.id}`) }}>{menuText(p.r.text_styles, `dish:${d.id}`, name(d, p.lang))}</button>
                    <span className="min-w-4 flex-1 translate-y-[-3px] border-b border-dotted border-[var(--m-primary)]/40" />
                    <MenuElement key={`price:${d.id}`} id={`price:${d.id}`} styles={p.r.text_styles}><span className="text-lg" data-menu-edit={`price:${d.id}`} style={{ fontFamily: "var(--m-font)", ...textStyle(p.r.text_styles, `price:${d.id}`) }}>{d.available ? price(d.promo_price ?? d.price, p.lang) : p.u.sold}</span></MenuElement>
                    {d.available && <button type="button" aria-label={`Adicionar ${d.name}`} onClick={() => p.add(d)} data-product-add="line" className="relative grid h-6 w-6 shrink-0 place-items-center rounded-md border border-[var(--m-primary)]/25"><Plus className="h-3 w-3" />{p.qtyOf(d.id) > 0 && <span className="absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-[var(--m-accent)] px-1 text-[9px] text-[var(--m-bg)]">{p.qtyOf(d.id)}</span>}</button>}
                  </div>
                  {desc(d, p.lang) && <MenuElement key={`description:${d.id}`} id={`description:${d.id}`} styles={p.r.text_styles}><p className="mt-0.5 pr-10 text-sm italic opacity-65" data-menu-edit={`description:${d.id}`} style={textStyle(p.r.text_styles, `description:${d.id}`)}>{menuText(p.r.text_styles, `description:${d.id}`, desc(d, p.lang))}</p></MenuElement>}
                </div>
              ))}
            </div>
          </section>
        );
      })}
      <div className="mt-14 flex justify-center gap-2">{p.contacts}</div>
    </div>
  );
}

/* ---------- Revista: full-width photo cards ---------- */
function Magazine(p: LayoutProps) {
  const { tabs, active, setSel, list } = useTabs(p);
  return (
    <div className="mx-auto max-w-2xl pb-24">
      <div className="px-5 pt-8">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.3em] text-[var(--m-accent)]">{p.r.city ?? (p.lang === "pt" ? "Menu" : "Menu")}</p>
            <MenuElement key={"name"} id={"name"} styles={p.r.text_styles}><h1 className="mt-1 text-4xl leading-none" data-menu-edit={"name"} style={{ fontFamily: "var(--m-font)", ...textStyle(p.r.text_styles, "name") }}>{menuText(p.r.text_styles, "name", p.r.name)}</h1></MenuElement>
          </div>
          {p.langSwitch}
        </div>
        {p.menuTabs}
        <div className="-mx-5 mt-6 flex gap-5 overflow-x-auto border-b border-[var(--m-primary)]/15 px-5">
          {tabs.map((t) => <MenuElement key={`nav:${t.id ?? "all"}`} id={`nav:${t.id ?? "all"}`} styles={p.r.text_styles}><button key={t.id} onClick={() => setSel(t.id)} className={`-mb-px whitespace-nowrap border-b-2 pb-2.5 text-sm ${active === t.id ? "border-[var(--m-accent)]" : "border-transparent opacity-50"}`} data-menu-edit={`nav:${t.id ?? "all"}`} style={textStyle(p.r.text_styles, `nav:${t.id ?? "all"}`)}>{menuText(p.r.text_styles, `nav:${t.id ?? "all"}`, t.label)}</button></MenuElement>)}
        </div>
        <SearchBar p={p} className="mt-3 rounded-full border border-[var(--m-primary)]/15 px-4 py-2" />
      </div>
      <div data-menu-edit={active ? `section:${active}` : undefined} style={active ? textStyle(p.r.text_styles, `section:${active}`) : undefined}><div data-menu-products className="mt-4 space-y-4 px-3">
        {list.map((d) => {
          const rt = p.ratingOf(d.id);
          return (
            <article key={d.id} data-menu-edit={`card:${d.id}`} style={textStyle(p.r.text_styles, `card:${d.id}`)} className={`relative overflow-hidden rounded-3xl ${!d.available ? "opacity-50" : ""}`}>
              <button onClick={() => p.open(d)} className="block w-full"><Img r={p.r} d={d} lang={p.lang} className="aspect-[4/5] w-full @xl:aspect-[16/10]" /></button>
              <div data-product-shade className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/80 via-black/10 to-transparent" />
              <div data-product-caption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 text-white">
                <div className="min-w-0">
                  {rt && <p className="flex items-center gap-1 text-xs"><Star className="h-3 w-3 fill-star text-star" />{Number(rt.avg_stars).toFixed(1)}</p>}
                  <h3 className="text-2xl leading-tight" data-menu-edit={`dish:${d.id}`} style={{ fontFamily: "var(--m-font)", ...textStyle(p.r.text_styles, `dish:${d.id}`) }}>{menuText(p.r.text_styles, `dish:${d.id}`, name(d, p.lang))}</h3>
                  {desc(d, p.lang) && <MenuElement key={`description:${d.id}`} id={`description:${d.id}`} styles={p.r.text_styles}><p data-menu-edit={`description:${d.id}`} style={textStyle(p.r.text_styles, `description:${d.id}`)} className="mt-1 line-clamp-2 text-xs opacity-80">{menuText(p.r.text_styles, `description:${d.id}`, desc(d, p.lang))}</p></MenuElement>}
                </div>
                {d.available ? (
                  <button type="button" aria-label={`Adicionar ${d.name}`} onClick={() => p.add(d)} data-product-add="fill" className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--m-accent)] px-4 py-2 text-sm font-semibold text-black">
                    {p.qtyOf(d.id) > 0 ? `${p.qtyOf(d.id)} ·` : <Plus className="h-4 w-4" />}<MenuElement key={`price:${d.id}`} id={`price:${d.id}`} styles={p.r.text_styles}><span data-menu-edit={`price:${d.id}`} style={textStyle(p.r.text_styles, `price:${d.id}`)}>{price(d.promo_price ?? d.price, p.lang)}</span></MenuElement>
                  </button>
                ) : <span className="text-xs font-semibold uppercase">{p.u.sold}</span>}
              </div>
            </article>
          );
        })}
        </div>
        {!list.length && <p className="pt-10 text-center text-sm opacity-60">{p.u.none}</p>}
      </div>
      <div className="mt-10 flex justify-center gap-2">{p.contacts}</div>
    </div>
  );
}
