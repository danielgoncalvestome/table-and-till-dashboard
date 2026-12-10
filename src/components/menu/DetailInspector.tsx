import { useRef } from "react";
import { Loader2, Star, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDetailEditorCopy, useEditorGroupCopy, useMenuAreaCopy, useVisualDesignCopy } from "@/lib/i18n";
import { DETAIL_INFO_PARTS, GALLERY_LAYOUTS, RATING_MODELS, detailGallery, detailHeader, detailRating, type DetailArea } from "@/lib/menu-sections";
import type { MenuDesign } from "@/lib/menu-design";
import { PRODUCT_ASPECTS, type TextStyle } from "@/lib/text-styles";
import { Colour, InspectorGroup, Range, TextControls } from "./EditorControls";
import { SectionItemControls } from "./MenuSectionInspector";

const ASPECTS = [["square", "1:1"], ["landscape", "4:3"], ["photo", "3:2"], ["wide", "16:9"], ["portrait", "3:4"]] as const;

/** The product page is edited section by section; nothing is dragged to free coordinates. */
export function DetailInspector({ area, f, onChange, onUpload, uploading, item, setItem }: { area: DetailArea; f: MenuDesign; onChange: (f: MenuDesign) => void; onUpload: (file: File) => Promise<string>; uploading: boolean; item: string | null; setItem: (item: string | null) => void }) {
  const d = useDetailEditorCopy(), g = useEditorGroupCopy(), c = useMenuAreaCopy(), v = useVisualDesignCopy();
  const file = useRef<HTMLInputElement>(null);
  const styles = f.text_styles;
  const set = (key: string, patch: Partial<TextStyle>) => onChange({ ...f, text_styles: { ...styles, [key]: { ...styles[key], ...patch } } });
  const page = styles["detail_page"] ?? {};
  const pageInk = page.color || f.primary_color, pageGround = page.background || f.background_color;
  if (area === "detail_header") {
    const head = detailHeader(styles), value = styles["detail_header"] ?? {}, rating = detailRating(styles);
    if (item) return <div className="editor-area-controls"><SectionItemControls area={area} item={item} setItem={setItem} f={f} onChange={onChange} onUpload={onUpload} uploading={uploading} scaleText sectionGround="detail_header" ink={value.color || pageGround} ground={pageInk}>
      {item === "detail_rating" && <InspectorGroup title={d.ratingModel}>
        <div className="editor-layout-options" data-columns="2"><div>{RATING_MODELS.map((model) => <Button key={model} variant="ghost" aria-label={`${d.ratingModel}: ${d[model]}`} aria-pressed={rating.model === model} onClick={() => set("detail_rating", { rating: model })}><Star /><span>{d[model]}</span></Button>)}</div></div>
        <label className="editor-switch-row"><span>{d.rateButtons}</span><Switch aria-label={d.rateButtons} checked={rating.buttons} onCheckedChange={(rateButtons) => set("detail_rating", { rateButtons })} /></label>
        <p className="editor-products-hint">{d.rateHint}</p>
        <Colour label={d.starColor} value={rating.starColor || "#F5B301"} onChange={(starColor) => set("detail_rating", { starColor })} clear={() => set("detail_rating", { starColor: "" })} />
      </InspectorGroup>}
    </SectionItemControls></div>;
    return <div className="editor-area-controls">
      <InspectorGroup title={g.visibility}>
        <label className="editor-switch-row"><span>{d.showHeader}</span><Switch aria-label={d.showHeader} checked={!head.hidden} onCheckedChange={(on) => set("detail_header", { hidden: !on })} /></label>
        <p className="editor-products-hint">{d.headerHint}</p>
      </InspectorGroup>
      <InspectorGroup title={g.layout}>
        <div className="editor-layout-options" data-columns="2"><span className="editor-group-title">{d.headerPlace}</span><div>{(["above", "below"] as const).map((place) => <Button key={place} variant="ghost" aria-pressed={head.below === (place === "below")} onClick={() => set("detail_header", { placement: place === "below" ? "bottom" : "top" })}><span>{d[place]}</span></Button>)}</div></div>
        <Range label={v.spacing} value={value.spacing ?? 0} max={40} unit="px" onChange={(spacing) => set("detail_header", { spacing })} />
      </InspectorGroup>
      <TextControls value={value} font={page.font ?? f.font} color={pageGround} size={16} onChange={(patch) => set("detail_header", patch)} />
      <p className="editor-products-hint">{d.headerText}</p>
      <InspectorGroup title={g.appearance}>
        <Colour label={c.background} value={value.background || pageInk} onChange={(background) => set("detail_header", { background })} clear={() => set("detail_header", { background: "" })} />
        <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { const fl = e.target.files?.[0]; if (fl) void onUpload(fl).then((url) => { if (url) set("detail_header", { imageUrl: url }); }); e.target.value = ""; }} />
        <span className="editor-group-title">{d.bgImage}</span>
        {head.image && !head.usePhoto && <div className="editor-image-preview"><img src={head.image} alt="" /></div>}
        <Button variant="outline" size="sm" disabled={uploading || head.usePhoto} onClick={() => file.current?.click()}>{uploading ? <Loader2 className="animate-spin" /> : <Upload />}{d.chooseBg}</Button>
        {head.image && <Button variant="ghost" size="sm" onClick={() => set("detail_header", { imageUrl: "" })}><Trash2 />{d.removeBg}</Button>}
        <label className="editor-switch-row"><span>{d.bgPhoto}</span><Switch aria-label={d.bgPhoto} checked={head.usePhoto} onCheckedChange={(photoBg) => set("detail_header", { photoBg })} /></label>
        <p className="editor-products-hint">{d.bgPhotoHint}</p>
        {(head.image || head.usePhoto) && <>
          <Range label={d.overlay} value={head.overlay} max={90} unit="%" onChange={(overlay) => set("detail_header", { overlay })} />
          <Range label={d.bgHeight} value={head.height} min={120} max={480} unit="px" onChange={(height) => set("detail_header", { height })} />
        </>}
      </InspectorGroup>
      <p className="editor-products-hint">{c.empty}</p>
    </div>;
  }
  if (area === "detail_gallery") {
    const gal = detailGallery(styles), value = styles["detail_gallery"] ?? {};
    return <div className="editor-area-controls">
      <InspectorGroup title={g.layout}>
        <div className="editor-layout-options" data-columns="2"><div>{GALLERY_LAYOUTS.map((layout) => <Button key={layout} variant="ghost" aria-label={`${g.layout}: ${d[layout]}`} aria-pressed={gal.layout === layout} onClick={() => set("detail_gallery", { gallery: layout })}><i className="editor-gallery-layout" data-layout={layout} /><span>{d[layout]}</span></Button>)}</div></div>
        <label className="editor-switch-row"><span>{d.showGallery}</span><Switch aria-label={d.showGallery} checked={!gal.hidden} onCheckedChange={(on) => set("detail_gallery", { hidden: !on })} /></label>
      </InspectorGroup>
      <InspectorGroup title={g.images}>
        <div className="editor-layout-options"><span className="editor-group-title">{d.ratio}</span><div>
          <Button variant="ghost" aria-label={`${d.ratio} ${d.original}`} aria-pressed={value.aspect === "auto" || (!value.aspect && !gal.ratio)} onClick={() => set("detail_gallery", { aspect: "auto" })}><i className="editor-aspect-shape" data-auto /><span>{d.original}</span></Button>
          {ASPECTS.map(([id, label]) => <Button key={id} variant="ghost" aria-label={`${d.ratio} ${label}`} aria-pressed={value.aspect !== "auto" && gal.ratio === PRODUCT_ASPECTS[id]} onClick={() => set("detail_gallery", { aspect: id })}><i className="editor-aspect-shape" style={{ aspectRatio: PRODUCT_ASPECTS[id] }} /><span>{label}</span></Button>)}
        </div></div>
        <label className="editor-field"><span>{d.fit}</span><Select value={gal.fit} onValueChange={(fit) => set("detail_gallery", { fit: fit as "cover" | "contain" })}><SelectTrigger aria-label={d.fit}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="cover">{d.crop}</SelectItem><SelectItem value="contain">{d.contain}</SelectItem></SelectContent></Select></label>
        <Range label={d.radius} value={gal.radius} max={32} unit="px" onChange={(radius) => set("detail_gallery", { radius })} />
        <Range label={d.gap} value={gal.gap} max={24} unit="px" onChange={(gap) => set("detail_gallery", { gap })} />
        <Range label={d.margin} value={gal.margin} max={32} unit="px" onChange={(spacing) => set("detail_gallery", { spacing })} />
      </InspectorGroup>
    </div>;
  }
  const value = styles["detail_info"] ?? {};
  return <div className="editor-area-controls">
    <TextControls value={value} font={page.font ?? f.font} color={pageInk} size={14} onChange={(patch) => set("detail_info", patch)} />
    <InspectorGroup title={g.visibility}>
      {DETAIL_INFO_PARTS.map((key) => <label key={key} className="editor-switch-row"><span>{d[key]}</span><Switch aria-label={d[key]} checked={!styles[key]?.hidden} onCheckedChange={(on) => set(key, { hidden: !on })} /></label>)}
      <p className="editor-products-hint">{d.allergens}</p>
    </InspectorGroup>
    <InspectorGroup title={g.appearance}><Colour label={c.background} value={value.background || pageGround} onChange={(background) => set("detail_info", { background })} clear={() => set("detail_info", { background: "" })} /></InspectorGroup>
  </div>;
}
