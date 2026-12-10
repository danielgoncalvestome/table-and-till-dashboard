import { MenuCanvas } from "./MenuCanvas";
import { MenuElement } from "./MenuElement";
import { Button } from "@/components/ui/button";
import { MenuExtraElements } from "./MenuExtraElements";
import { FAB_COPY, FabDock, FabPill } from "./MenuFabs";
import { ADD_FAB, addFab } from "@/lib/menu-design";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ImageIcon, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { DETAIL_COPY, type Lang } from "@/lib/i18n";
import { areaItems, detailBackdrop, detailGallery, detailHeader, detailItemStyle, detailRating, withDetailDefaults } from "@/lib/menu-sections";
import { ALLERGENS, DIETARY, formatPrice, getRaterId, labelOf, tr } from "@/lib/menu";
import { sanitizeGroups } from "@/lib/modifiers";
import { mediaUrl, menuText, resolvedStyle, textStyle, type TextStyles } from "@/lib/text-styles";
import { UI, noEuro } from "./PublicMenuBody";
type Dish = any;
type Data = { r: any; ratings: any[]; recs: any[]; dishes: Dish[] };
export function DishDetail({ dish: d, data: raw, lang, onOpen, onRated, onClose, onAdd, qty = 0, preview = false }: { preview?: boolean; onAdd?: (d: Dish) => void; qty?: number; dish: Dish; data: Data; lang: Lang; onOpen: (d: Dish) => void; onRated: () => void; onClose: () => void }) {
  const data = { ...raw, r: { ...raw.r, text_styles: withDetailDefaults(raw.r.text_styles) as typeof raw.r.text_styles } };
  const u = UI[lang];
  const rt = data.ratings.find((x) => x.dish_id === d.id);
  const [mine, setMine] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const v = localStorage.getItem(`mt-rate-${d.id}`);
    setMine(v ? Number(v) : null);
    setDone(false);
    top.current?.parentElement?.scrollTo({ top: 0 });
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [d.id]);
  const recs = data.recs.filter((x) => x.dish_id === d.id).map((x) => ({ rec: x, dish: data.dishes.find((y) => y.id === x.recommended_dish_id) })).filter((x) => x.dish);
  const desc = menuText(data.r.text_styles, `description:${d.id}`, tr(d.long_description, d.long_description_i18n, lang) || tr(d.description, d.description_i18n, lang));
  const ingredients = tr(d.ingredients, d.ingredients_i18n, lang);
  const gallery = (d.gallery ?? []).filter(Boolean);

  async function rate(n: number) {
    if (preview) return;
    setMine(n);
    localStorage.setItem(`mt-rate-${d.id}`, String(n));
    const { error } = await supabase.rpc("rate_dish", { _dish_id: d.id, _session_id: getRaterId(), _stars: n });
    if (!error) { setDone(true); onRated(); }
  }

  const styles = (data.r.text_styles ?? {}) as TextStyles;
  const head = detailHeader(styles), gal = detailGallery(styles), dc = DETAIL_COPY[lang];
  const backdrop = detailBackdrop(styles, [...new Set([mediaUrl(styles, `image:${d.id}`, d.image_url), ...gallery].filter(Boolean))] as string[]);
  const photos = backdrop.photos;
  const tint = `color-mix(in srgb, ${resolvedStyle(styles, "detail_header").background || "var(--m-primary)"} ${head.overlay}%, transparent)`;
  const shown = (key: string) => !styles[key]?.hidden;
  const inheritFont = resolvedStyle(styles, "detail_page").font || resolvedStyle(styles, "detail_header").font;
  const items: Partial<Record<string, ReactNode>> = {
    detail_title: <h2 data-menu-edit="detail_title" className="text-[1.875em] font-bold leading-tight" style={{ fontFamily: inheritFont ? "inherit" : "var(--m-font)", ...textStyle(styles, "detail_title") }}>{menuText(styles, "detail_title", menuText(styles, `dish:${d.id}`, tr(d.name, d.name_i18n, lang)))}</h2>,
    detail_price: <p data-menu-edit="detail_price" className="text-[1.125em] leading-tight" style={textStyle(styles, "detail_price")}>
      {d.promo_price != null ? (<><span className="font-semibold">{noEuro(formatPrice(d.promo_price, lang))}</span> <s className="text-[.8em] opacity-70">{noEuro(formatPrice(d.price, lang))}</s></>) : noEuro(formatPrice(d.price, lang))}
      {!d.available && <span className="ml-2 text-[.7em] font-semibold uppercase">{u.sold}</span>}
    </p>,
    detail_description: desc ? <p data-menu-edit="detail_description" style={textStyle(styles, "detail_description")} className="whitespace-pre-line text-[.875em] leading-snug opacity-90">{menuText(styles, "detail_description", desc)}</p> : null,
    detail_rating: <DetailRating styles={styles} rt={rt} preview={preview} mine={mine} done={done} onRate={rate} ratings={u.ratings} thanks={u.thanks} empty={dc.noRatings} />,
  };
  const header = head.hidden ? null : <section data-menu-section="detail_header" data-menu-edit="detail_header" data-below={head.below} className="product-detail-header" {...(backdrop.image ? { "data-backdrop": "" } : {})} style={{ ...textStyle(styles, "detail_header"), ...(backdrop.image ? { backgroundImage: `linear-gradient(${tint}, ${tint}), url("${backdrop.image.replace(/["\\\n]/g, encodeURIComponent)}")`, minHeight: head.height } : {}) }}>
    <div className={`menu-section-items mx-auto max-w-3xl px-6 pb-5 ${head.below ? "pt-5" : "pt-16"}`}>
      {areaItems(styles, "detail_header").map((key) => <div key={key} data-menu-item={key} data-menu-item-area="detail_header" style={detailItemStyle(styles[key])} className="menu-section-item"><MenuElement id={key} styles={styles}>{key.startsWith("custom:") ? <MenuExtraElements r={data.r} lang={lang} only={key} /> : items[key]}</MenuElement></div>)}
    </div>
  </section>;
  const photosBlock = gal.hidden ? null : photos.length ? <DetailGallery photos={photos} alt={tr(d.name, d.name_i18n, lang)} label={dc.photo} g={gal} /> : preview ? <section data-menu-section="detail_gallery" data-menu-edit="detail_gallery" className="product-detail-gallery"><div className="product-gallery-empty"><ImageIcon size={22} /><span>{dc.noPhotos}</span></div></section> : null;

  const adding = addFab(styles);
  const price = noEuro(formatPrice(d.promo_price ?? d.price, lang));
  const fab = (edge: "top" | "bottom") => <FabDock preview={preview} edge={edge} styles={styles} items={{
    add_fab: adding.on && d.available && (onAdd || preview) ? <FabPill id={ADD_FAB} styles={styles} label={FAB_COPY[lang].addLabel} {...(onAdd ? { onClick: () => onAdd(d) } : {})} extra={adding.price ? <span className="menu-fab-price tabular-nums">{price}</span> : null} badge={qty > 0 ? <span key={qty} className="menu-fab-qty tabular-nums">{qty}</span> : null} /> : null,
  }} />;

  return (
    <MenuCanvas styles={data.r.text_styles}><div ref={top} data-menu-edit="detail_page" className="product-detail" style={textStyle(data.r.text_styles, "detail_page")} >
      <Button variant="ghost" size="icon" onClick={onClose} aria-label={lang === "pt" ? "Voltar" : "Back"} className="product-detail-back"><ChevronLeft /></Button>
      {fab("top")}
      {head.below ? <>{photosBlock}{header}</> : <>{header}{photosBlock}</>}

      <div data-menu-section="detail_info" data-menu-edit="detail_info" style={textStyle(data.r.text_styles, "detail_info")} className="mx-auto max-w-3xl px-6 py-10 text-sm">
        {shown("detail_tags") && (d.dietary.length > 0 || d.prep_minutes || d.calories) && (
          <div className="flex flex-wrap gap-1.5">
            {d.dietary.map((x: string) => <span key={x} className="rounded-full border border-[var(--m-primary)]/25 px-2 py-0.5 text-[.8em]">{labelOf(DIETARY, x, lang)}</span>)}
            {d.prep_minutes && <span className="rounded-full border border-[var(--m-primary)]/25 px-2 py-0.5 text-[.8em]">{d.prep_minutes} {u.prep}</span>}
            {d.calories && <span className="rounded-full border border-[var(--m-primary)]/25 px-2 py-0.5 text-[.8em]">{d.calories} kcal</span>}
          </div>
        )}
        {shown("detail_options") && sanitizeGroups(d.modifiers).map((g) => (
          <div key={g.id} className="mt-6">
            <p className="text-[.85em] font-semibold uppercase tracking-wider opacity-70">{g.name}{g.required ? " *" : ""}{g.multi ? ` · ${lang === "pt" ? "até" : "up to"} ${g.max}` : ""}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">{g.options.map((o) => <span key={o.id} className="rounded-md border border-[var(--m-primary)]/25 px-2 py-0.5 text-[.85em]">{o.name}{o.price > 0 ? ` +${noEuro(formatPrice(o.price, lang))}` : ""}</span>)}</div>
          </div>
        ))}
        <div className="mt-6">
          <p className="text-[.85em] font-semibold uppercase tracking-wider opacity-70">{u.allergens}</p>
          {d.allergens_verified ? (
            <p className="mt-1 text-[1em]">{d.allergens.length ? d.allergens.map((a: string) => labelOf(ALLERGENS, a, lang)).join(" · ") : "—"}</p>
          ) : (
            <p className="mt-1 text-[1em] italic opacity-70">{u.unverified}</p>
          )}
          <p className="mt-1 text-[.8em] opacity-60">{u.note}</p>
        </div>
        {shown("detail_pairs") && recs.length > 0 && (
          <div className="mt-6 border-t border-[var(--m-primary)]/15 pt-4">
            <p className="text-[.85em] font-semibold uppercase tracking-wider opacity-70">{tr(recs[0]?.rec.label ?? "", recs[0]?.rec.label_i18n ?? {}, lang) || u.pairs}</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {recs.map(({ dish }) => dish ? (
                <button key={dish.id} onClick={() => onOpen(dish)} className="flex items-center gap-2 text-left">
                  {dish.image_url ? <img src={dish.image_url} alt="" className="h-12 w-12 rounded object-cover" /> : <div className="h-12 w-12 rounded bg-[var(--m-primary)]/10" />}
                  <span className="text-[1em] leading-tight">{tr(dish.name, dish.name_i18n, lang)}<br /><span className="text-[.85em] opacity-70">{noEuro(formatPrice(dish.promo_price ?? dish.price, lang))}</span></span>
                </button>
              ) : null)}
            </div>
          </div>
        )}
        {shown("detail_ingredients") && ingredients && (
          <p className="mt-10 text-[.85em] leading-relaxed opacity-50">
            <span className="uppercase tracking-wider">{lang === "pt" ? "Ingredientes" : "Ingredients"}:</span> {ingredients}
          </p>
        )}
      </div>
      {fab("bottom")}
    </div></MenuCanvas>
  );
}


/** Photos follow one of four fixed layouts; the first one is the page's main image and loads first. */
function DetailGallery({ photos, alt, label, g }: { photos: string[]; alt: string; label: string; g: ReturnType<typeof detailGallery> }) {
  const [at, setAt] = useState(0);
  const current = Math.min(at, photos.length - 1);
  const img = (src: string, i: number, first = i === 0) => <img key={src} src={src} alt={i === 0 ? alt : ""} loading={first ? "eager" : "lazy"} {...(first ? { fetchPriority: "high" as const } : {})} className="product-gallery-photo" />;
  const vars = { "--gallery-ratio": g.ratio || "auto", "--gallery-radius": `${g.radius}px`, "--gallery-gap": `${g.gap}px`, "--gallery-margin": `${g.margin}px`, "--gallery-fit": g.fit } as React.CSSProperties;
  return <section data-menu-section="detail_gallery" data-menu-edit="detail_gallery" className="product-detail-gallery" data-layout={g.layout} data-ratio={g.ratio ? "fixed" : "auto"} data-count={photos.length} style={vars}>
    {g.layout === "featured" ? <>
      {img(photos[current] ?? "", current, true)}
      {photos.length > 1 && <div className="product-gallery-thumbs">{photos.map((src, i) => <button key={src} type="button" aria-label={`${label} ${i + 1}`} aria-pressed={i === current} onClick={() => setAt(i)}><img src={src} alt="" loading="lazy" /></button>)}</div>}
    </> : g.layout === "carousel" ? <>
      <div className="product-gallery-track" onScroll={(e) => { const el = e.currentTarget; if (el.clientWidth) setAt(Math.round(el.scrollLeft / el.clientWidth)); }}>{photos.map((src, i) => img(src, i))}</div>
      {photos.length > 1 && <div className="product-gallery-dots" aria-hidden="true">{photos.map((src, i) => <i key={src} data-active={i === current} />)}</div>}
    </> : photos.map((src, i) => img(src, i))}
  </section>;
}

/** The average only ever shows real ratings; the editor shows an empty state so the element can still be styled. */
function DetailRating({ styles, rt, preview, mine, done, onRate, ratings, thanks, empty }: { styles: TextStyles; rt: { avg_stars: number; total?: number } | undefined; preview: boolean; mine: number | null; done: boolean; onRate: (n: number) => void; ratings: string; thanks: string; empty: string }) {
  const [hover, setHover] = useState(0);
  const { model, buttons, starColor } = detailRating(styles);
  if (!rt && !buttons && !preview) return null;
  const avg = rt ? Number(rt.avg_stars) : null, total = rt?.total;
  const on = starColor ? { color: starColor, fill: starColor } : undefined;
  const lit = (yes: boolean) => yes ? { className: starColor ? "" : "fill-star text-star", style: on } : { className: "opacity-50", style: undefined };
  const star = (yes: boolean, size: string, key?: number) => { const l = lit(yes); return <Star key={key} className={`shrink-0 ${l.className}`} style={{ width: size, height: size, ...l.style }} />; };
  const fixed = <span className="flex gap-[.15em]" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => star(avg !== null && avg >= n - .5, "1.15em", n))}</span>;
  const rateStars = buttons ? <span className="inline-flex gap-[.2em]" onMouseLeave={() => setHover(0)}>
    {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" disabled={preview} aria-label={`${n}`} onMouseEnter={() => setHover(n)} onClick={() => onRate(n)}>{star((hover || mine || 0) >= n, "1.75em")}</button>)}
  </span> : null;
  const score = avg !== null ? avg.toFixed(1) : "–";
  const count = avg !== null ? `${total ?? ""} ${ratings}`.trim() : empty;
  const text = avg !== null ? `${score} · ${count}` : empty;
  const align = styles["detail_rating"]?.align;
  const justify = align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start";
  const row = "flex flex-wrap items-center gap-x-[.75em] gap-y-[.4em]";
  let body: ReactNode;
  if (model === "stacked") body = <div className="flex flex-col gap-[.45em]" style={{ alignItems: justify }}><div className="flex items-center gap-[.5em] text-[.8em]">{fixed}<span className="opacity-90">{text}</span></div>{rateStars}</div>;
  else if (model === "big") body = <div className="flex flex-col gap-[.5em]" style={{ alignItems: justify }}><div className="flex items-center gap-[.6em]"><span className="text-[2.4em] font-bold leading-none">{score}</span><span className="flex flex-col gap-[.2em] text-[.8em]">{fixed}<span className="opacity-80">{count}</span></span></div>{rateStars}</div>;
  else if (model === "badge") body = <div className={row} style={{ justifyContent: justify }}><span className="inline-flex items-center gap-[.35em] rounded-full border border-current/30 px-[.7em] py-[.25em] text-[.8em] font-semibold">{star(avg !== null, "1em")}{score}{avg !== null && <span className="font-normal opacity-75">· {count}</span>}</span>{rateStars}</div>;
  else if (model === "compact") body = <div className={row} style={{ justifyContent: justify }}><span className="inline-flex items-center gap-[.3em] text-[.9em] font-semibold">{star(avg !== null, "1em")}{score}{total != null && <span className="font-normal opacity-70">({total})</span>}</span>{rateStars}</div>;
  else body = <div className={row} style={{ justifyContent: justify }}>{rateStars ?? fixed}<span className="text-[.75em] opacity-90">{text}</span></div>;
  return <div data-menu-edit="detail_rating" data-rating-model={model} style={textStyle(styles, "detail_rating")}>{body}{done && <p className="mt-1 text-[.75em] opacity-90">{thanks}</p>}</div>;
}
