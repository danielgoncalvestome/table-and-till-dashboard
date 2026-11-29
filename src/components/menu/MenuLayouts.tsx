import { useState, type ReactNode } from "react";
import { Minus, Plus, Search, Star, X } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { formatPrice, tr, type MenuLayout } from "@/lib/menu";
import { textStyle } from "@/lib/text-styles";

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
  if (p.layout === "poster") return <Poster {...p} />;
  if (p.layout === "app") return <AppList {...p} />;
  if (p.layout === "editorial") return <Editorial {...p} />;
  return <Magazine {...p} />;
}

function Img({ d, lang, className }: { d: Dish; lang: Lang; className: string }) {
  return d.image_url
    ? <img src={d.image_url} alt={name(d, lang)} loading="lazy" className={`${className} object-cover`} />
    : <div className={`${className} grid place-items-center bg-[var(--m-primary)]/[0.07] text-3xl opacity-50`} style={{ fontFamily: "var(--m-font)" }}>{name(d, lang).charAt(0)}</div>;
}

function Stepper({ d, p, mono }: { d: Dish; p: LayoutProps; mono?: boolean }) {
  const n = p.qtyOf(d.id);
  if (!d.available) return <span className="text-[10px] font-semibold uppercase opacity-60">{p.u.sold}</span>;
  return (
    <div className={`flex items-center justify-center gap-3 text-sm ${mono ? "font-mono" : ""}`}>
      <button type="button" aria-label={`Remover ${d.name}`} disabled={!n} onClick={() => p.remove(d)} className="grid h-7 w-7 place-items-center opacity-60 disabled:opacity-25"><Minus className="h-3.5 w-3.5" /></button>
      <span style={textStyle(p.r.text_styles, "price")}>{n > 0 ? `${n} × ` : ""}{price(d.promo_price ?? d.price, p.lang)}</span>
      <button type="button" aria-label={`Adicionar ${d.name}`} onClick={() => p.add(d)} className="grid h-7 w-7 place-items-center opacity-80"><Plus className="h-3.5 w-3.5" /></button>
    </div>
  );
}

function useTabs(p: LayoutProps) {
  const tabs = [...(p.featured.length ? [{ id: "__top", label: p.u.featured }] : []), ...p.cats.map((c) => ({ id: c.id, label: tr(c.name, c.name_i18n, p.lang) }))];
  const [sel, setSel] = useState<string | null>(null);
  const active = sel && tabs.some((t) => t.id === sel) ? sel : tabs[0]?.id;
  const list = p.q.trim() ? p.cats.flatMap((c) => p.dishesOf(c.id)) : active === "__top" ? p.featured : active ? p.dishesOf(active) : [];
  return { tabs, active, setSel, list };
}

/* ---------- Cartaz: huge wordmark, boxed tabs, 3-column tiles ---------- */
function Poster(p: LayoutProps) {
  const { tabs, active, setSel, list } = useTabs(p);
  const nm: string = p.r.name;
  return (
    <div className="mx-auto max-w-3xl px-3 pb-24 pt-6">
      <div className="flex justify-end">{p.langSwitch}</div>
      <h1 className="mt-2 text-center uppercase leading-[0.85] text-[var(--m-accent)]" style={{ fontFamily: "var(--m-font)", fontSize: `min(${Math.max(9, 90 / Math.max(nm.length, 4))}cqw, 7rem)`, ...textStyle(p.r.text_styles, "name") }}>{nm}</h1>
      <div className="mt-2 flex justify-between text-[11px] font-bold uppercase tracking-wide text-[var(--m-accent)]">
        <span>{p.r.city ?? ""}</span><span>{p.r.postal_code ?? ""}</span>
      </div>
      {p.menuTabs}
      <div className="mt-5 grid grid-cols-3 gap-1 sm:grid-cols-6">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setSel(t.id)} className={`truncate border px-1 py-2.5 text-[10px] font-bold uppercase ${active === t.id ? "border-[var(--m-accent)] bg-[var(--m-accent)]/10 text-[var(--m-accent)]" : "border-[var(--m-primary)]/10 bg-white/60"}`} style={textStyle(p.r.text_styles, "nav")}>{t.label}</button>
        ))}
      </div>
      <SearchBar p={p} className="mt-2 border border-[var(--m-primary)]/10 bg-white/60 px-3 py-2" />
      <div className="mt-2 grid grid-cols-3 gap-1">
        {list.map((d) => (
          <div key={d.id} className={`flex flex-col bg-white/60 ${!d.available ? "opacity-50" : ""}`}>
            <button onClick={() => p.open(d)} className="bg-[var(--m-accent)]"><Img d={d} lang={p.lang} className="aspect-square w-full" /></button>
            <div className="flex flex-1 flex-col justify-between px-1 pb-1.5 pt-2 text-center">
              <p className="text-[13px] font-medium leading-tight" style={{ fontFamily: "system-ui, sans-serif", ...textStyle(p.r.text_styles, "dish") }}>{name(d, p.lang)}</p>
              <div className="mt-1.5"><Stepper d={d} p={p} mono /></div>
            </div>
          </div>
        ))}
      </div>
      {!list.length && <p className="pt-10 text-center text-sm opacity-60">{p.u.none}</p>}
      <div className="mt-8 flex justify-center gap-2">{p.contacts}</div>
    </div>
  );
}

function SearchBar({ p, className }: { p: LayoutProps; className: string }) {
  return (
    <label className={`flex items-center gap-2 text-sm ${className}`}>
      <Search className="h-4 w-4 shrink-0 opacity-50" />
      <input value={p.q} onChange={(e) => p.setQ(e.target.value)} placeholder={p.u.search} className="min-w-0 flex-1 bg-transparent outline-none placeholder:opacity-50" />
      {p.q && <button type="button" onClick={() => p.setQ("")} aria-label="Clear"><X className="h-4 w-4" /></button>}
    </label>
  );
}

/* ---------- App: pills, search field, horizontal cards ---------- */
function AppList(p: LayoutProps) {
  const [cat, setCat] = useState<string | null>(null);
  const shown = p.cats.filter((c) => !cat || c.id === cat);
  return (
    <div className="mx-auto max-w-2xl px-5 pb-24 pt-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="min-w-0 truncate text-2xl font-semibold" style={{ fontFamily: "var(--m-font)", ...textStyle(p.r.text_styles, "name") }}>{p.r.name}</h1>
        {p.langSwitch}
      </div>
      {p.menuTabs}
      <div className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {[{ id: null, label: p.lang === "pt" ? "Tudo" : "All" }, ...p.cats.map((c) => ({ id: c.id as string | null, label: tr(c.name, c.name_i18n, p.lang) }))].map((t) => (
          <button key={t.id ?? "all"} onClick={() => setCat(t.id)} className={`whitespace-nowrap rounded-full px-5 py-2.5 text-sm transition ${cat === t.id ? "bg-[var(--m-accent)] text-[var(--m-bg)]" : "bg-white shadow-[0_1px_3px_rgb(0_0_0/0.06)]"}`} style={textStyle(p.r.text_styles, "nav")}>{t.label}</button>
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
          <section key={c.id} className="pt-7">
            <h2 className="text-xl font-semibold" style={{ fontFamily: "var(--m-font)", ...textStyle(p.r.text_styles, "category") }}>{tr(c.name, c.name_i18n, p.lang)}</h2>
            <div className="mt-3 space-y-3">
              {list.map((d) => (
                <div key={d.id} className={`relative flex gap-3 rounded-2xl bg-white p-2.5 shadow-[0_2px_10px_rgb(0_0_0/0.05)] ${!d.available ? "opacity-50" : ""}`}>
                  <button onClick={() => p.open(d)} className="shrink-0"><Img d={d} lang={p.lang} className="h-24 w-24 rounded-xl" /></button>
                  <button onClick={() => p.open(d)} className="min-w-0 flex-1 pr-8 text-left">
                    <p className="text-sm font-semibold leading-tight" style={textStyle(p.r.text_styles, "dish")}>{name(d, p.lang)}</p>
                    {desc(d, p.lang) && <p className="mt-1 line-clamp-2 text-xs opacity-55" style={textStyle(p.r.text_styles, "description")}>{desc(d, p.lang)}</p>}
                    <p className="mt-1.5 text-base font-semibold" style={textStyle(p.r.text_styles, "price")}>{price(d.promo_price ?? d.price, p.lang)}<sup className="ml-0.5 text-[10px]">€</sup></p>
                  </button>
                  {d.available ? (
                    <button type="button" aria-label={`Adicionar ${d.name}`} onClick={() => p.add(d)} className="absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-lg border border-[var(--m-primary)]/10">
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
      <h1 className="mt-2 text-5xl italic" style={{ fontFamily: "var(--m-font)", ...textStyle(p.r.text_styles, "name") }}>{p.r.name}</h1>
      <div className="mx-auto mt-5 h-px w-16 bg-[var(--m-accent)]" />
      {p.menuTabs}
      <nav className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] uppercase tracking-[0.2em]">
        {p.cats.map((c) => <a key={c.id} href={`#c-${c.id}`} className="opacity-60 hover:opacity-100" style={textStyle(p.r.text_styles, "nav")}>{tr(c.name, c.name_i18n, p.lang)}</a>)}
      </nav>
      <SearchBar p={p} className="mx-auto mt-5 max-w-xs border-b border-[var(--m-primary)]/20 pb-1.5" />
      {p.cats.map((c) => {
        const list = p.dishesOf(c.id);
        if (!list.length) return null;
        return (
          <section key={c.id} id={`c-${c.id}`} className="scroll-mt-6 pt-12">
            <h2 className="text-2xl text-[var(--m-accent)]" style={{ fontFamily: "var(--m-font)", ...textStyle(p.r.text_styles, "category") }}>~ {tr(c.name, c.name_i18n, p.lang)} ~</h2>
            <div className="mt-6 space-y-5 text-left">
              {list.map((d) => (
                <div key={d.id} className={!d.available ? "opacity-45" : ""}>
                  <div className="flex items-baseline gap-2">
                    <button onClick={() => p.open(d)} className="text-left text-lg leading-tight" style={{ fontFamily: "var(--m-font)", ...textStyle(p.r.text_styles, "dish") }}>{name(d, p.lang)}</button>
                    <span className="min-w-4 flex-1 translate-y-[-3px] border-b border-dotted border-[var(--m-primary)]/40" />
                    <span className="text-lg" style={{ fontFamily: "var(--m-font)", ...textStyle(p.r.text_styles, "price") }}>{d.available ? price(d.promo_price ?? d.price, p.lang) : p.u.sold}</span>
                    {d.available && <button type="button" aria-label={`Adicionar ${d.name}`} onClick={() => p.add(d)} className="relative grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[var(--m-primary)]/25"><Plus className="h-3 w-3" />{p.qtyOf(d.id) > 0 && <span className="absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-[var(--m-accent)] px-1 text-[9px] text-[var(--m-bg)]">{p.qtyOf(d.id)}</span>}</button>}
                  </div>
                  {desc(d, p.lang) && <p className="mt-0.5 pr-10 text-sm italic opacity-65" style={textStyle(p.r.text_styles, "description")}>{desc(d, p.lang)}</p>}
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
            <h1 className="mt-1 text-4xl leading-none" style={{ fontFamily: "var(--m-font)", ...textStyle(p.r.text_styles, "name") }}>{p.r.name}</h1>
          </div>
          {p.langSwitch}
        </div>
        {p.menuTabs}
        <div className="-mx-5 mt-6 flex gap-5 overflow-x-auto border-b border-[var(--m-primary)]/15 px-5">
          {tabs.map((t) => <button key={t.id} onClick={() => setSel(t.id)} className={`-mb-px whitespace-nowrap border-b-2 pb-2.5 text-sm ${active === t.id ? "border-[var(--m-accent)]" : "border-transparent opacity-50"}`} style={textStyle(p.r.text_styles, "nav")}>{t.label}</button>)}
        </div>
        <SearchBar p={p} className="mt-3 rounded-full border border-[var(--m-primary)]/15 px-4 py-2" />
      </div>
      <div className="mt-4 space-y-4 px-3">
        {list.map((d) => {
          const rt = p.ratingOf(d.id);
          return (
            <article key={d.id} className={`relative overflow-hidden rounded-3xl ${!d.available ? "opacity-50" : ""}`}>
              <button onClick={() => p.open(d)} className="block w-full"><Img d={d} lang={p.lang} className="aspect-[4/5] w-full sm:aspect-[16/10]" /></button>
              <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/80 via-black/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 text-white">
                <div className="min-w-0">
                  {rt && <p className="flex items-center gap-1 text-xs"><Star className="h-3 w-3 fill-star text-star" />{Number(rt.avg_stars).toFixed(1)}</p>}
                  <h3 className="text-2xl leading-tight" style={{ fontFamily: "var(--m-font)", ...textStyle(p.r.text_styles, "dish") }}>{name(d, p.lang)}</h3>
                  {desc(d, p.lang) && <p className="mt-1 line-clamp-2 text-xs opacity-80">{desc(d, p.lang)}</p>}
                </div>
                {d.available ? (
                  <button type="button" aria-label={`Adicionar ${d.name}`} onClick={() => p.add(d)} className="flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--m-accent)] px-4 py-2 text-sm font-semibold text-black">
                    {p.qtyOf(d.id) > 0 ? `${p.qtyOf(d.id)} ·` : <Plus className="h-4 w-4" />}{price(d.promo_price ?? d.price, p.lang)}
                  </button>
                ) : <span className="text-xs font-semibold uppercase">{p.u.sold}</span>}
              </div>
            </article>
          );
        })}
        {!list.length && <p className="pt-10 text-center text-sm opacity-60">{p.u.none}</p>}
      </div>
      <div className="mt-10 flex justify-center gap-2">{p.contacts}</div>
    </div>
  );
}
