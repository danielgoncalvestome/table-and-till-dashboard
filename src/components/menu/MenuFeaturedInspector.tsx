import { useState } from "react";
import { Columns2, Columns3, GalleryHorizontal, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEditorGroupCopy, useI18n, useVisualDesignCopy } from "@/lib/i18n";
import { FEATURED, FEATURED_NAME, PRODUCT_ASPECTS, featuredBlock, resetFeatured, type TextStyle } from "@/lib/text-styles";
import type { MenuDesign } from "@/lib/menu-design";
import { InspectorGroup, Range, TextControls } from "./EditorControls";

export const FEATURED_COPY = {
  pt: { title: "Recomendados", hint: "Estes ajustes só mudam a faixa de recomendados; os produtos do menu ficam como estão.", empty: "Ainda não há produtos em destaque: marque um produto com a estrela para a faixa aparecer.", show: "Mostrar recomendados", layout: "Disposição", carousel: "Faixa", grid2: "2 colunas", grid3: "3 colunas", size: "Tamanho dos cartões", gap: "Espaço entre cartões", heading: "Título", name: "Nome do produto", names: "Mostrar nomes", headingOn: "Mostrar título", ratio: "Proporção das fotografias", reset: "Repor recomendados" },
  en: { title: "Recommended", hint: "These settings only change the recommended strip; the menu items stay as they are.", empty: "No featured items yet: star an item for the strip to appear.", show: "Show recommended", layout: "Layout", carousel: "Strip", grid2: "2 columns", grid3: "3 columns", size: "Card size", gap: "Space between cards", heading: "Title", name: "Item name", names: "Show names", headingOn: "Show title", ratio: "Photo proportion", reset: "Reset recommended" },
} as const;

const LAYOUTS = [["carousel", GalleryHorizontal], ["grid2", Columns2], ["grid3", Columns3]] as const;
const ASPECTS = [["square", "1:1"], ["landscape", "4:3"], ["photo", "3:2"], ["wide", "16:9"], ["portrait", "3:4"]] as const;

/** Every setting of the recommended strip, kept apart from the products block. */
export function MenuFeaturedInspector({ f, onChange, sizeOf, present }: { f: MenuDesign; onChange: (f: MenuDesign) => void; sizeOf: (part: "title" | "name") => number; present: boolean }) {
  const { lang } = useI18n(); const x = FEATURED_COPY[lang];
  const c = useVisualDesignCopy(); const g = useEditorGroupCopy();
  const [textPart, setTextPart] = useState<"title" | "name">("title");
  const styles = f.text_styles;
  const of = (key: string): TextStyle => styles[key] ?? {};
  const set = (key: string, part: Partial<TextStyle>) => onChange({ ...f, text_styles: { ...styles, [key]: { ...styles[key], ...part } } });
  const block = of(FEATURED); const fb = featuredBlock(styles);
  const layout = (id: (typeof LAYOUTS)[number][0]) => {
    const { productLayout: _current, ...rest } = block;
    onChange({ ...f, text_styles: { ...styles, [FEATURED]: id === "carousel" ? rest : { ...rest, productLayout: id } } });
  };
  const textKey = textPart === "title" ? "featured" : FEATURED_NAME;
  return <div className="editor-products">
    <p className="editor-products-hint">{present || fb.hidden ? x.hint : x.empty}</p>
    <InspectorGroup title={g.visibility}>
      <label className="editor-switch-row"><span>{x.show}</span><Switch aria-label={x.show} checked={!fb.hidden} onCheckedChange={(on) => set(FEATURED, { hidden: !on })} /></label>
      <label className="editor-switch-row"><span>{x.headingOn}</span><Switch aria-label={x.headingOn} checked={!of("featured").hidden} onCheckedChange={(on) => set("featured", { hidden: !on })} /></label>
      <label className="editor-switch-row"><span>{x.names}</span><Switch aria-label={x.names} checked={fb.names} onCheckedChange={(on) => set(FEATURED_NAME, { hidden: !on })} /></label>
    </InspectorGroup>
    <InspectorGroup title={g.layout}>
      <div className="editor-layout-options"><div>
        {LAYOUTS.map(([id, Icon]) => <Button key={id} variant="ghost" aria-pressed={fb.layout === id} onClick={() => layout(id)}><Icon /><span>{x[id]}</span></Button>)}
      </div></div>
      {fb.layout === "carousel" && <Range label={x.size} value={block.scale ?? 100} min={60} max={180} step={5} unit="%" onChange={(scale) => set(FEATURED, { scale })} />}
      <Range label={x.gap} value={block.gap ?? 12} min={0} max={40} unit="px" onChange={(gap) => set(FEATURED, { gap })} />
    </InspectorGroup>
    <TextControls value={of(textKey)} font={f.font} color={textPart === "title" ? f.accent_color : f.primary_color} size={sizeOf(textPart)} onChange={(patch) => set(textKey, patch)}>
      <label className="editor-field"><span>{g.textTarget}</span><Select value={textPart} onValueChange={(part) => setTextPart(part as typeof textPart)}><SelectTrigger aria-label={g.textTarget}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="title">{x.heading}</SelectItem><SelectItem value="name">{x.name}</SelectItem></SelectContent></Select></label>
    </TextControls>
    <InspectorGroup title={g.images}>
      <div className="editor-layout-options"><span className="editor-group-title">{x.ratio}</span><div>
        {ASPECTS.map(([id, label]) => <Button key={id} variant="ghost" aria-label={`${x.ratio} ${label}`} aria-pressed={(block.aspect ?? "landscape") === id} onClick={() => set(FEATURED, { aspect: id })}><i className="editor-aspect-shape" style={{ aspectRatio: PRODUCT_ASPECTS[id] }} /><span>{label}</span></Button>)}
      </div></div>
      <Range label={c.radius} value={block.radius ?? 4} max={40} unit="px" onChange={(radius) => set(FEATURED, { radius })} />
    </InspectorGroup>
    <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground" onClick={() => onChange({ ...f, text_styles: resetFeatured(styles) })}><RotateCcw />{x.reset}</Button>
  </div>;
}
