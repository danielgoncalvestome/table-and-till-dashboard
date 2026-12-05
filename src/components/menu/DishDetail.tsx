import { MenuCanvas } from "./MenuCanvas";
import { MenuElement } from "./MenuElement";
import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Lang } from "@/lib/i18n";
import { ALLERGENS, DIETARY, formatPrice, getRaterId, labelOf, tr } from "@/lib/menu";
import { sanitizeGroups } from "@/lib/modifiers";
import { mediaStyle, mediaUrl, menuText, resolvedStyle, textStyle } from "@/lib/text-styles";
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

  return (
    <MenuCanvas styles={data.r.text_styles}><div ref={top} data-menu-edit="detail_page" className="product-detail" style={textStyle(data.r.text_styles, "detail_page")} >
      <Button variant="ghost" size="icon" onClick={onClose} aria-label={lang === "pt" ? "Voltar" : "Back"} className="product-detail-back"><ChevronLeft /></Button>
      <section data-menu-edit="detail_header" className="product-detail-header" style={textStyle(data.r.text_styles, "detail_header")}>
        <div className="mx-auto max-w-3xl px-6 pb-5 pt-16">
          <h2 data-menu-edit="detail_title" className="text-3xl font-bold leading-tight" style={{ fontFamily: resolvedStyle(data.r.text_styles, "detail_page").font ? "inherit" : "var(--m-font)", ...textStyle(data.r.text_styles, "detail_title") }}>{menuText(data.r.text_styles, "detail_title", menuText(data.r.text_styles, `dish:${d.id}`, tr(d.name, d.name_i18n, lang)))}</h2>
          <MenuElement id="detail_price" styles={data.r.text_styles}><p data-menu-edit="detail_price" className="mt-1 text-lg leading-tight" style={textStyle(data.r.text_styles, "detail_price")}>
            {d.promo_price != null ? (<><span className="font-semibold">{noEuro(formatPrice(d.promo_price, lang))}</span> <s className="text-sm opacity-70">{noEuro(formatPrice(d.price, lang))}</s></>) : noEuro(formatPrice(d.price, lang))}
            {!d.available && <span className="ml-2 text-xs font-semibold uppercase">{u.sold}</span>}
          </p></MenuElement>
          {desc && <MenuElement id="detail_description" styles={data.r.text_styles}><p data-menu-edit="detail_description" style={textStyle(data.r.text_styles, "detail_description")} className="mt-1.5 max-w-xl whitespace-pre-line text-sm leading-snug opacity-90">{menuText(data.r.text_styles, "detail_description", desc)}</p></MenuElement>}
          <MenuElement id="detail_rating" styles={data.r.text_styles}><div data-menu-edit="detail_rating" style={textStyle(data.r.text_styles, "detail_rating")} className="mt-2.5 flex items-center gap-3">
            <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} disabled={preview} aria-label={`${n}`} onMouseEnter={() => setHover(n)} onClick={() => rate(n)}>
                  <Star className={`h-7 w-7 ${(hover || mine || 0) >= n ? "fill-star text-star" : "opacity-60"}`} />
                </button>
              ))}
            </div>
            {rt && <span className="text-xs opacity-90">{Number(rt.avg_stars).toFixed(1)} · {rt.total} {u.ratings}</span>}
          </div>
          </MenuElement>
          {done && <p className="mt-1 text-xs opacity-90">{u.thanks}</p>}
        </div>
      </section>
      {mediaUrl(data.r.text_styles, `image:${d.id}`, d.image_url) && <MenuElement id="detail_image" styles={data.r.text_styles}><img data-menu-edit="detail_image" src={mediaUrl(data.r.text_styles, "detail_image", mediaUrl(data.r.text_styles, `image:${d.id}`, d.image_url))} style={mediaStyle(data.r.text_styles, "detail_image")} alt={tr(d.name, d.name_i18n, lang)} className="block h-auto w-full" /></MenuElement>}
      {gallery.map((g: string) => <img key={g} src={g} alt="" loading="lazy" className="block h-auto w-full" />)}

      <div data-menu-edit="detail_info" style={textStyle(data.r.text_styles, "detail_info")} className="mx-auto max-w-3xl px-6 py-10">
        {(d.dietary.length > 0 || d.prep_minutes || d.calories) && (
          <div className="flex flex-wrap gap-1.5">
            {d.dietary.map((x: string) => <span key={x} className="rounded-full border border-[var(--m-primary)]/25 px-2 py-0.5 text-[11px]">{labelOf(DIETARY, x, lang)}</span>)}
            {d.prep_minutes && <span className="rounded-full border border-[var(--m-primary)]/25 px-2 py-0.5 text-[11px]">{d.prep_minutes} {u.prep}</span>}
            {d.calories && <span className="rounded-full border border-[var(--m-primary)]/25 px-2 py-0.5 text-[11px]">{d.calories} kcal</span>}
          </div>
        )}
        {sanitizeGroups(d.modifiers).map((g) => (
          <div key={g.id} className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-wider opacity-70">{g.name}{g.required ? " *" : ""}{g.multi ? ` · ${lang === "pt" ? "até" : "up to"} ${g.max}` : ""}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">{g.options.map((o) => <span key={o.id} className="rounded-md border border-[var(--m-primary)]/25 px-2 py-0.5 text-xs">{o.name}{o.price > 0 ? ` +${noEuro(formatPrice(o.price, lang))}` : ""}</span>)}</div>
          </div>
        ))}
        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-wider opacity-70">{u.allergens}</p>
          {d.allergens_verified ? (
            <p className="mt-1 text-sm">{d.allergens.length ? d.allergens.map((a: string) => labelOf(ALLERGENS, a, lang)).join(" · ") : "—"}</p>
          ) : (
            <p className="mt-1 text-sm italic opacity-70">{u.unverified}</p>
          )}
          <p className="mt-1 text-[11px] opacity-60">{u.note}</p>
        </div>
        {recs.length > 0 && (
          <div className="mt-6 border-t border-[var(--m-primary)]/15 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider opacity-70">{tr(recs[0]?.rec.label ?? "", recs[0]?.rec.label_i18n ?? {}, lang) || u.pairs}</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {recs.map(({ dish }) => dish ? (
                <button key={dish.id} onClick={() => onOpen(dish)} className="flex items-center gap-2 text-left">
                  {dish.image_url ? <img src={dish.image_url} alt="" className="h-12 w-12 rounded object-cover" /> : <div className="h-12 w-12 rounded bg-[var(--m-primary)]/10" />}
                  <span className="text-sm leading-tight">{tr(dish.name, dish.name_i18n, lang)}<br /><span className="text-xs opacity-70">{noEuro(formatPrice(dish.promo_price ?? dish.price, lang))}</span></span>
                </button>
              ) : null)}
            </div>
          </div>
        )}
        {ingredients && (
          <p className="mt-10 text-xs leading-relaxed opacity-50">
            <span className="uppercase tracking-wider">{lang === "pt" ? "Ingredientes" : "Ingredients"}:</span> {ingredients}
          </p>
        )}
      </div>
    </div></MenuCanvas>
  );
}

