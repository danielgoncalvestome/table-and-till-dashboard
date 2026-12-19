import { useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, Plus, Search, Star } from "lucide-react";
import { DIETARY, labelOf, formatPrice, tr } from "@/lib/menu";
import { mediaStyle, mediaUrl, menuText, textStyle } from "@/lib/text-styles";
import { MenuElement } from "./MenuElement";
import { MenuHeader } from "./MenuSections";
import type { LayoutProps } from "./MenuLayouts";

export const isExperience = (layout: string) => ["stories", "newspaper", "deck", "bento"].includes(layout);

/** Uses the same product rows, edit targets and order callbacks as every public menu. */
export function MenuExperiences(p: LayoutProps) {
  const [category, setCategory] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const cats = p.cats.filter((c) => !category || c.id === category);
  const list = cats.flatMap((c) => p.dishesOf(c.id));
  const active = Math.min(index, Math.max(0, list.length - 1));
  const product = list[active];
  const pt = p.lang === "pt";
  const previous = pt ? "Produto anterior" : "Previous item";
  const next = pt ? "Produto seguinte" : "Next item";
  const block = p.r.text_styles?.products ?? {};
  const vars = { ...(block.panelColor ? { "--experience-panel": block.panelColor } : {}), ...(block.panelInk ? { "--experience-ink": block.panelInk } : {}), ...(block.tileColor ? { "--experience-tile": block.tileColor } : {}), ...(block.radius !== undefined ? { "--experience-radius": `${Math.max(0, Math.min(40, block.radius))}px` } : {}) } as CSSProperties;
  const move = (delta: number) => setIndex(Math.max(0, Math.min(list.length - 1, active + delta)));
  const title = (d: LayoutProps["featured"][number]) => menuText(p.r.text_styles, `dish:${d.id}`, tr(d.name, d.name_i18n, p.lang));
  const description = (d: LayoutProps["featured"][number]) => menuText(p.r.text_styles, `description:${d.id}`, tr(d.description, d.description_i18n, p.lang));
  const detail = (d: LayoutProps["featured"][number]) => <>
    <h3 data-menu-edit={`dish:${d.id}`} style={textStyle(p.r.text_styles, `dish:${d.id}`)}>{title(d)}</h3>
    {description(d) && <MenuElement id={`description:${d.id}`} styles={p.r.text_styles}><p data-menu-edit={`description:${d.id}`} style={textStyle(p.r.text_styles, `description:${d.id}`)}>{description(d)}</p></MenuElement>}
    <MenuElement id={`price:${d.id}`} styles={p.r.text_styles}><p className="experience-price" data-menu-edit={`price:${d.id}`} style={textStyle(p.r.text_styles, `price:${d.id}`)}>{formatPrice(d.promo_price ?? d.price, p.lang)}{d.promo_price != null && <s>{formatPrice(d.price, p.lang)}</s>}</p></MenuElement>
  </>;
  const add = (d: LayoutProps["featured"][number]) => d.available ? <button type="button" data-product-add="fill" className="experience-add" aria-label={`${pt ? "Adicionar" : "Add"} ${d.name}`} onClick={() => p.add(d)}><Plus size={18} /><span>{pt ? "Adicionar" : "Add"}{p.qtyOf(d.id) > 0 ? ` · ${p.qtyOf(d.id)}` : ""}</span></button> : <span className="experience-sold">{p.u.sold}</span>;
  const photo = (d: LayoutProps["featured"][number], priority = false) => {
    const url = mediaUrl(p.r.text_styles, `image:${d.id}`, d.image_url);
    return <MenuElement id={`image:${d.id}`} styles={p.r.text_styles}>{url ? <img data-menu-edit={`image:${d.id}`} src={url} alt={title(d)} width={720} height={900} {...(priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} style={mediaStyle(p.r.text_styles, `image:${d.id}`)} /> : <div className="experience-no-photo" data-menu-edit={`image:${d.id}`} style={mediaStyle(p.r.text_styles, `image:${d.id}`)} aria-hidden="true">{title(d).charAt(0)}</div>}</MenuElement>;
  };
  const pager = <div className="experience-pager">
    <button type="button" aria-label={previous} disabled={active === 0} onClick={() => move(-1)}><ChevronLeft size={22} /></button>
    <span role="status" aria-live="polite">{list.length ? active + 1 : 0} / {list.length}</span>
    <button type="button" aria-label={next} disabled={active >= list.length - 1} onClick={() => move(1)}><ChevronRight size={22} /></button>
  </div>;
  return <div className="menu-experience" data-experience={p.layout} style={vars}>
    <MenuHeader r={p.r} lang={p.lang} items={{ languages: p.langSwitch, menus: p.menuTabs, contacts: p.contacts,
      search: <MenuElement id="search" styles={p.r.text_styles}><label className="experience-search" data-menu-edit="search" style={textStyle(p.r.text_styles, "search")}><Search size={17} /><input aria-label={p.u.search} placeholder={p.u.search} value={p.q} onChange={(e) => { p.setQ(e.target.value); setIndex(0); }} /></label></MenuElement>,
      nav: <nav className="experience-tabs" aria-label={pt ? "Categorias" : "Categories"}>{[{ id: null, name: pt ? "Tudo" : "All" }, ...p.cats.filter((c) => menuText(p.r.text_styles, `category:${c.id}`, tr(c.name, c.name_i18n, p.lang)).trim()).map((c) => ({ id: c.id, name: menuText(p.r.text_styles, `category:${c.id}`, tr(c.name, c.name_i18n, p.lang)) }))].map((c) => <MenuElement key={c.id ?? "all"} id={`nav:${c.id ?? "all"}`} styles={p.r.text_styles}><button type="button" data-menu-edit={`nav:${c.id ?? "all"}`} style={textStyle(p.r.text_styles, `nav:${c.id ?? "all"}`)} aria-pressed={category === c.id} onClick={() => { setCategory(c.id); setIndex(0); }}>{c.name}</button></MenuElement>)}</nav>,
    }} />
    {(p.layout === "stories" || p.layout === "deck") ? <div data-menu-products data-menu-section="products" data-section-label={pt ? "Produtos" : "Items"}>
      {product ? <>
        {p.layout === "stories" && <div className="experience-progress" aria-hidden="true">{list.map((d, i) => <i key={d.id} data-current={i <= active} />)}</div>}
        <article key={product.id} className="experience-focus" data-menu-edit={`card:${product.id}`} style={textStyle(p.r.text_styles, `card:${product.id}`)} onClickCapture={(e) => { if (swiped.current) { e.preventDefault(); e.stopPropagation(); swiped.current = false; } }} onPointerDown={(e) => { swiped.current = false; pointer.current = { x: e.clientX, y: e.clientY }; }} onPointerCancel={() => { pointer.current = null; }} onPointerUp={(e) => { const start = pointer.current; pointer.current = null; if (!start) return; const dx = e.clientX - start.x; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - start.y) * 1.5) { swiped.current = true; move(dx < 0 ? 1 : -1); } }}>
          <button type="button" className="experience-photo" aria-label={`${pt ? "Detalhes" : "Details"} ${product.name}`} onClick={() => p.open(product)}>{photo(product, true)}</button>
          <div className="experience-caption">
            {Array.isArray(product.dietary) && product.dietary.length > 0 && <div className="experience-tags">{product.dietary.map((tag: string) => <span key={tag}>{labelOf(DIETARY, tag, p.lang)}</span>)}</div>}
            {p.ratingOf(product.id) && <span className="experience-rating"><Star size={14} />{Number(p.ratingOf(product.id)?.avg_stars).toFixed(1)}</span>}
            <button type="button" className="experience-text" onClick={() => p.open(product)}>{detail(product)}</button>
            {add(product)}
          </div>
        </article>
        {pager}
      </> : <p className="experience-empty">{p.u.none}</p>}
    </div> : <div className="experience-collection">
      {cats.map((c) => {
        const items = p.dishesOf(c.id); if (!items.length) return null;
        const heading = menuText(p.r.text_styles, `category:${c.id}`, tr(c.name, c.name_i18n, p.lang));
        return <section key={c.id} data-menu-edit={`section:${c.id}`} style={textStyle(p.r.text_styles, `section:${c.id}`)}>
          {heading.trim() && <MenuElement id={`category:${c.id}`} styles={p.r.text_styles}><h2 data-menu-edit={`category:${c.id}`} style={textStyle(p.r.text_styles, `category:${c.id}`)}>{heading}</h2></MenuElement>}
          <div className="experience-grid" data-menu-products data-menu-section="products" data-section-label={pt ? "Produtos" : "Items"}>
            {items.map((d, i) => <article key={d.id} data-menu-edit={`card:${d.id}`} data-featured={d.featured === true} style={textStyle(p.r.text_styles, `card:${d.id}`)}>
              {p.layout === "bento" && mediaUrl(p.r.text_styles, `image:${d.id}`, d.image_url) && <button type="button" className="experience-tile-photo" aria-label={`${pt ? "Detalhes" : "Details"} ${d.name}`} onClick={() => p.open(d)}>{photo(d, i === 0)}</button>}
              <button type="button" className="experience-text" onClick={() => p.open(d)}>{detail(d)}</button>
              {add(d)}
            </article>)}
          </div>
        </section>;
      })}
      {!list.length && <p className="experience-empty">{p.u.none}</p>}
    </div>}
  </div>;
}