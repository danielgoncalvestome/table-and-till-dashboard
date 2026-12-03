import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useCreativeEditorCopy, useI18n } from "@/lib/i18n";
import type { ContentPatch } from "@/lib/menu-design";

export type EditorProduct = { id: string; name: string; description?: string | null; price: number; image_url?: string | null; category_id: string; available: boolean; name_i18n?: Record<string, string>; description_i18n?: Record<string, string> };
export type EditorCategory = { id: string; name: string; name_i18n?: Record<string, string> };
export type EditorContentActions = {
  products: EditorProduct[]; categories: EditorCategory[];
  onProduct: (id: string, patch: ContentPatch) => void;
  onCategory: (id: string, patch: ContentPatch) => void;
  onEdit: (id?: string) => void; onDuplicate: (id: string) => void; onArchive: (id: string) => void;
  onReorder: (kind: "product" | "category", source: string, target: string) => void;
};

export function MenuContentInspector({ selected, actions }: { selected: string | null; actions: EditorContentActions }) {
  const c = useCreativeEditorCopy(); const { lang } = useI18n();
  const key = selected?.split(":")[1];
  const category = selected?.startsWith("category:") || selected?.startsWith("section:") ? actions.categories.find((x) => x.id === key) : undefined;
  const product = category ? undefined : actions.products.find((x) => x.id === key);
  function localized(row: EditorProduct | EditorCategory, field: "name" | "description") {
    const fallback = field === "name" ? row.name : "description" in row ? row.description ?? "" : "";
    const translations = field === "name" ? row.name_i18n : "description_i18n" in row ? row.description_i18n : undefined;
    return lang === "en" ? translations?.["en"] ?? fallback : fallback;
  }
  function text(row: EditorProduct | EditorCategory, field: "name" | "description", value: string): ContentPatch {
    if (lang === "pt") return { [field]: value };
    const translations = field === "name" ? row.name_i18n : "description_i18n" in row ? row.description_i18n : undefined;
    return { [`${field}_i18n`]: { ...translations, en: value } };
  }
  if (category) return <label className="editor-field"><span>{c.category}</span><input aria-label={c.name} value={localized(category, "name")} onChange={(e) => actions.onCategory(category.id, text(category, "name", e.target.value))} /></label>;
  if (!product) return <div className="editor-content-list"><Button variant="ghost" size="sm" onClick={() => actions.onEdit()} disabled={!actions.categories.length}><Plus />{c.newProduct}</Button>{actions.products.map((p) => <Button variant="ghost" key={p.id} className="editor-product-row" onClick={() => actions.onEdit(p.id)}>{p.image_url && <img src={p.image_url} alt="" />}<span>{localized(p, "name")}</span><Pencil size={14} /></Button>)}</div>;
  return <>
    {product.image_url && <div className="editor-image-preview"><img src={product.image_url} alt="" /></div>}
    <label className="editor-field"><span>{c.name}</span><input aria-label={c.name} value={localized(product, "name")} onChange={(e) => actions.onProduct(product.id, text(product, "name", e.target.value))} /></label>
    <label className="editor-field"><span>{c.description}</span><textarea rows={3} aria-label={c.description} value={localized(product, "description")} onChange={(e) => actions.onProduct(product.id, text(product, "description", e.target.value))} /></label>
    <label className="editor-field"><span>{c.price}</span><input type="number" min="0" step="0.01" aria-label={c.price} value={product.price} onChange={(e) => { const price = Number(e.target.value); if (Number.isFinite(price) && price >= 0) actions.onProduct(product.id, { price }); }} /></label>
    <label className="editor-field"><span>{c.category}</span><Select value={product.category_id} onValueChange={(category_id) => actions.onProduct(product.id, { category_id })}><SelectTrigger aria-label={c.category}><SelectValue /></SelectTrigger><SelectContent>{actions.categories.map((x) => <SelectItem key={x.id} value={x.id}>{localized(x, "name")}</SelectItem>)}</SelectContent></Select></label>
    <label className="flex items-center justify-between text-xs">{c.available}<Switch aria-label={c.available} checked={product.available} onCheckedChange={(available) => actions.onProduct(product.id, { available })} /></label>
    <div className="flex gap-1"><Button variant="ghost" size="icon" title={c.duplicate} aria-label={c.duplicate} onClick={() => actions.onDuplicate(product.id)}><Copy /></Button><Button variant="ghost" size="icon" title={c.delete} aria-label={c.delete} onClick={() => actions.onArchive(product.id)}><Trash2 /></Button><Button variant="ghost" size="sm" onClick={() => actions.onEdit(product.id)}><Pencil />{c.advanced}</Button></div>
  </>;
}