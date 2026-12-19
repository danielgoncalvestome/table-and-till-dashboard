import { useState } from "react";
import { ChevronDown, Columns2, Columns3, List, RectangleHorizontal, RotateCcw, Rows2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useI18n, useCreativeEditorCopy, useEditorGroupCopy, useProductsBlockCopy, useVisualDesignCopy } from "@/lib/i18n";
import { layoutOf } from "@/lib/menu";
import { PRODUCTS, PRODUCT_ASPECTS, resetProducts, type TextStyle } from "@/lib/text-styles";
import type { MenuDesign } from "@/lib/menu-design";
import { Colour, InspectorGroup, Range, TextControls } from "./EditorControls";

const LAYOUTS = [["grid2", Columns2], ["grid3", Columns3], ["horizontal", List], ["large", RectangleHorizontal], ["compact", Rows2]] as const;
const ASPECTS = [["square", "1:1"], ["landscape", "4:3"], ["photo", "3:2"], ["wide", "16:9"], ["portrait", "3:4"]] as const;

/** Every setting of the products block; the preview only selects the block, it is edited here. */
export function MenuProductsInspector({ f, onChange, sizeOf }: { f: MenuDesign; onChange: (f: MenuDesign) => void; sizeOf: (part: "dish" | "description" | "price") => number }) {
  const p = useProductsBlockCopy(); const c = useVisualDesignCopy(); const ec = useCreativeEditorCopy();
  const g = useEditorGroupCopy();
  const { lang } = useI18n();
  const model = layoutOf(f.template);
  const [textPart, setTextPart] = useState<"dish" | "description" | "price">("dish");
  const styles = f.text_styles;
  const of = (key: string): TextStyle => styles[key] ?? {};
  const set = (key: string, part: Partial<TextStyle>) => onChange({ ...f, text_styles: { ...styles, [key]: { ...styles[key], ...part } } });
  const block = of(PRODUCTS); const page = of("page");
  const layout = (productLayout?: NonNullable<TextStyle["productLayout"]>) => {
    const { productLayout: _current, ...rest } = page;
    onChange({ ...f, text_styles: { ...styles, page: productLayout ? { ...rest, productLayout } : rest } });
  };
  return <div className="editor-products">
    <p className="editor-products-hint">{p.hint}</p>
    <InspectorGroup title={g.layout}>
    <div className="editor-layout-options"><span className="editor-group-title">{ec.layout}</span><div>
      <Button variant="ghost" aria-pressed={!page.productLayout} onClick={() => layout()}><Sparkles /><span>{ec.original}</span></Button>
      {LAYOUTS.map(([id, Icon]) => <Button key={id} variant="ghost" aria-pressed={page.productLayout === id} onClick={() => layout(id)}><Icon /><span>{ec[id]}</span></Button>)}
    </div></div>
    <Range label={c.size} value={block.scale ?? 100} min={70} max={140} step={5} unit="%" onChange={(scale) => set(PRODUCTS, { scale })} />
    <Range label={p.gap} value={page.gap ?? 16} min={4} max={48} unit="px" onChange={(gap) => set("page", { gap })} />
    </InspectorGroup>
    <TextControls value={of(textPart)} font={f.font} color={block.color || f.primary_color} size={sizeOf(textPart)} onChange={(patch) => set(textPart, patch)}>
      <label className="editor-field"><span>{g.textTarget}</span><Select value={textPart} onValueChange={(part) => setTextPart(part as typeof textPart)}><SelectTrigger aria-label={g.textTarget}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="dish">{p.name}</SelectItem><SelectItem value="description">{p.description}</SelectItem><SelectItem value="price">{c.price}</SelectItem></SelectContent></Select></label>
    </TextControls>
    <InspectorGroup title={g.images}>
    <div className="editor-layout-options"><span className="editor-group-title">{p.photos}</span><div>
      <Button variant="ghost" aria-pressed={!block.aspect || block.aspect === "auto"} onClick={() => set(PRODUCTS, { aspect: "auto" })}><i className="editor-aspect-shape" data-auto /><span>{ec.original}</span></Button>
      {ASPECTS.map(([id, label]) => <Button key={id} variant="ghost" aria-label={`${p.photos} ${label}`} aria-pressed={block.aspect === id} onClick={() => set(PRODUCTS, { aspect: id })}><i className="editor-aspect-shape" style={{ aspectRatio: PRODUCT_ASPECTS[id] }} /><span>{label}</span></Button>)}
    </div></div>
    </InspectorGroup>
    <InspectorGroup title={g.buttons}>
    <Colour label={p.add} value={block.addColor || f.accent_color} onChange={(addColor) => set(PRODUCTS, { addColor })} clear={() => set(PRODUCTS, { addColor: "" })} />
    </InspectorGroup>
    {["stories", "deck", "bento"].includes(model) && <InspectorGroup title={lang === "pt" ? "Cores do modelo" : "Model colours"}>
      <Colour label={lang === "pt" ? "Fundo da ficha" : "Panel background"} value={block.panelColor || (model === "bento" ? f.accent_color : model === "deck" ? "#FCFCF8" : f.primary_color)} onChange={(panelColor) => set(PRODUCTS, { panelColor })} clear={() => set(PRODUCTS, { panelColor: "" })} />
      <Colour text label={lang === "pt" ? "Texto da ficha" : "Panel text"} value={block.panelInk || (model === "stories" ? "#FCFCF8" : model === "deck" ? f.primary_color : f.background_color)} onChange={(panelInk) => set(PRODUCTS, { panelInk })} clear={() => set(PRODUCTS, { panelInk: "" })} />
      {model === "bento" && <Colour label={lang === "pt" ? "Cor dos cartões secundários" : "Secondary tile colour"} value={block.tileColor || f.accent_color} onChange={(tileColor) => set(PRODUCTS, { tileColor })} clear={() => set(PRODUCTS, { tileColor: "" })} />}
    </InspectorGroup>}
    <InspectorGroup title={g.visibility}>
    <label className="editor-switch-row"><span>{p.descriptions}</span><Switch aria-label={p.descriptions} checked={!of("description").hidden} onCheckedChange={(on) => set("description", { hidden: !on })} /></label>
    <label className="editor-switch-row"><span>{p.prices}</span><Switch aria-label={p.prices} checked={!of("price").hidden} onCheckedChange={(on) => set("price", { hidden: !on })} /></label>
    </InspectorGroup>
    <details className="editor-detail"><summary>{p.advanced}<ChevronDown size={13} /></summary><div className="space-y-4 pt-3">
      <span className="editor-group-title">{p.photo}</span>
      <Range label={c.radius} value={block.radius ?? 12} max={40} unit="px" onChange={(radius) => set(PRODUCTS, { radius })} />
      <label className="editor-field"><span>{c.fit}</span><Select value={of("image").fit ?? "cover"} onValueChange={(fit) => set("image", { fit: fit as NonNullable<TextStyle["fit"]> })}><SelectTrigger aria-label={c.fit}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="cover">{c.crop}</SelectItem><SelectItem value="contain">{c.contain}</SelectItem></SelectContent></Select></label>
      <span className="editor-group-title">{p.card}</span>
      <Colour label={c.background} value={of("card").background || f.background_color} onChange={(background) => set("card", { background })} clear={() => set("card", { background: "" })} />
      <Range label={p.padding} value={of("card").spacing ?? 0} max={32} unit="px" onChange={(spacing) => set("card", { spacing })} />
      <Range label={ec.border} value={of("card").borderWidth ?? 0} max={6} unit="px" onChange={(borderWidth) => set("card", { borderWidth })} />
      <Colour label={ec.border} value={of("card").borderColor ?? f.primary_color} onChange={(borderColor) => set("card", { borderColor })} />
    </div></details>
    <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground" onClick={() => onChange({ ...f, text_styles: resetProducts(styles) })}><RotateCcw />{p.reset}</Button>
  </div>;
}
