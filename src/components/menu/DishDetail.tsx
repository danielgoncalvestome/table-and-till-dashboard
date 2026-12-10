import { MenuCanvas } from "./MenuCanvas";
import { MenuElement } from "./MenuElement";
import { Button } from "@/components/ui/button";
import { MenuExtraElements } from "./MenuExtraElements";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ImageIcon, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { DETAIL_COPY, type Lang } from "@/lib/i18n";
import { areaItems, detailBackdrop, detailGallery, detailHeader, detailItemStyle } from "@/lib/menu-sections";
import { ALLERGENS, DIETARY, formatPrice, getRaterId, labelOf, tr } from "@/lib/menu";
import { sanitizeGroups } from "@/lib/modifiers";
import { mediaUrl, menuText, resolvedStyle, textStyle, type TextStyles } from "@/lib/text-styles";
import { UI, noEuro } from "./PublicMenuBody";
type Dish = any;
type Data = { r: any; ratings: any[]; recs: any[]; dishes: Dish[] };
export function DishDetail({ dish: d, data, lang, onOpen, onRated, onClose, preview = false }: { preview?: boolean; dish: Dish; data: Data; lang: Lang; onOpen: (d: Dish) => void; onRated: () => void; onClose: () => void }) {
  const u = UI[lang];
  const rt = data.ratings.find((x) => x.dish_id === d.id);
  const [mine, setMine] = useState<number | null>(null);
  const [hover, setHover] = useState(0);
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
    // The average only shows real ratings; the editor shows an empty state so the element can be styled.
    detail_rating: rt || preview ? <div data-menu-edit="detail_rating" style={{ ...textStyle(styles, "detail_rating"), ...(styles["detail_rating"]?.align === "center" ? { justifyContent: "center" } : styles["detail_rating"]?.align === "right" ? { justifyContent: "flex-end" } : {}) }} className="flex flex-wrap items-center gap-[.5em] text-[.8em]">
      <span className="flex gap-[.15em]" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`h-[1.15em] w-[1.15em] ${rt && Number(rt.avg_stars) >= n - .5 ? "fill-star text-star" : "opacity-50"}`} />)}</span>
      <span className="opacity-90">{rt ? `${Number(rt.avg_stars).toFixed(1)} · ${rt.total} ${u.ratings}` : dc.noRatings}</span>
    </div> : null,
    detail_rate: <div data-menu-edit="detail_rate" style={textStyle(styles, "detail_rate")}>
      <div className="inline-flex gap-[.25em]" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} disabled={preview} aria-label={`${n}`} onMouseEnter={() => setHover(n)} onClick={() => rate(n)}>
            <Star className={`h-[1.75em] w-[1.75em] ${(hover || mine || 0) >= n ? "fill-star text-star" : "opacity-60"}`} />
          </button>
        ))}
      </div>
      {done && <p className="mt-1 text-[.75em] opacity-90">{u.thanks}</p>}
    </div>,
  };
  const header = head.hidden ? null : <section data-menu-section="detail_header" data-menu-edit="detail_header" data-below={head.below} className="product-detail-header" {...(backdrop.image ? { "data-backdrop": "" } : {})} style={{ ...textStyle(styles, "detail_header"), ...(backdrop.image ? { backgroundImage: `linear-gradient(${tint}, ${tint}), url("${backdrop.image.replace(/["\\\n]/g, encodeURIComponent)}")`, minHeight: head.height } : {}) }}>
    <div className={`menu-section-items mx-auto max-w-3xl px-6 pb-5 ${head.below ? "pt-5" : "pt-16"}`}>
      {areaItems(styles, "detail_header").map((key) => <div key={key} data-menu-item={key} data-menu-item-area="detail_header" style={detailItemStyle(styles[key])} className="menu-section-item"><MenuElement id={key} styles={styles}>{key.startsWith("custom:") ? <MenuExtraElements r={data.r} lang={lang} only={key} /> : items[key]}</MenuElement></div>)}
    </div>
  </section>;
  const photosBlock = gal.hidden ? null : photos.length ? <DetailGallery photos={photos} alt={tr(d.name, d.name_i18n, lang)} label={dc.photo} g={gal} /> : preview ? <section data-menu-section="detail_gallery" data-menu-edit="detail_gallery" className="product-detail-gallery"><div className="product-gallery-empty"><ImageIcon size={22} /><span>{dc.noPhotos}</span></div></section> : null;

  return (
    <MenuCanvas styles={data.r.text_styles}><div ref={top} data-menu-edit="detail_page" className="product-detail" style={textStyle(data.r.text_styles, "detail_page")} >
      <Button variant="ghost" size="icon" onClick={onClose} aria-label={lang === "pt" ? "Voltar" : "Back"} className="product-detail-back"><ChevronLeft /></Button>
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
