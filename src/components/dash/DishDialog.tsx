import { useEffect, useState } from "react";
import { CalendarClock, Info, Layers, LayoutGrid, NotebookText } from "lucide-react";
import { ComboBuilder, ModifierBuilder, ProductPreview, type SavedTemplate } from "./ProductEditorParts";
import { sanitizeCombo, sanitizeGroups, type Combo, type ModGroup } from "@/lib/modifiers";
import { Check, CircleCheck, Clock, FileText, Flame, ImagePlus, Languages, Leaf, Loader2, Plus, ShieldCheck, Sparkles, Star, Tag, Utensils } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useI18n, useMenuEditorCopy } from "@/lib/i18n";
import { MenuOptionalSection } from "./MenuOptionalSection";
import { ALLERGENS, DIETARY, uploadImage } from "@/lib/menu";
import { useCatalog } from "@/lib/use-catalog";
import { ImageUploadField } from "@/components/dash/ImageUploadField";

type Dish = Database["public"]["Tables"]["dishes"]["Row"];
type Cat = Database["public"]["Tables"]["categories"]["Row"];

export function DishDialog({ dish, cats, restaurantId, defaultCategoryId, open, onClose, onSaved }: {
  dish: Dish | null; cats: Cat[]; restaurantId: string; defaultCategoryId: string; open: boolean; onClose: () => void; onSaved: () => void;
}) {
  const { t, lang } = useI18n();
  const c = useMenuEditorCopy();
  const blank = { name: "", description: "", nameEn: "", descEn: "", price: "", promo: "", image_url: "", category_id: defaultCategoryId, allergens: [] as string[], allergens_verified: false, dietary: [] as string[], longDesc: "", longDescEn: "", ingredients: "", ingredientsEn: "", gallery: [] as string[], featured: false, available: true, prep: "", calories: "" };
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [tag, setTag] = useState("");
  const [groups, setGroups] = useState<ModGroup[]>([]);
  const [modsOn, setModsOn] = useState(false);
  const [combo, setCombo] = useState<Combo>({ enabled: false, basePrice: 0, steps: [] });
  const [section, setSection] = useState<Section>("essential");
  const [saved, setSaved] = useState<SavedTemplate[]>([]);

  const { data: catalog } = useCatalog(restaurantId);
  const [recs, setRecs] = useState<string[]>([]);
  const others = (catalog?.dishes ?? []).filter((d) => !d.archived && d.id !== dish?.id);
  const addTag = () => { const v = tag.trim(); if (v && !f.dietary.includes(v)) setF((p) => ({ ...p, dietary: [...p.dietary, v] })); setTag(""); };

  useEffect(() => {
    if (!open) return;
    if (dish) {
      const ni = dish.name_i18n as Record<string, string>; const di = dish.description_i18n as Record<string, string>;
      setF({ name: dish.name, description: dish.description ?? "", nameEn: ni?.en ?? "", descEn: di?.en ?? "", price: String(dish.price), promo: dish.promo_price != null ? String(dish.promo_price) : "", image_url: dish.image_url ?? "", category_id: dish.category_id, allergens: dish.allergens, allergens_verified: dish.allergens_verified, dietary: dish.dietary, longDesc: dish.long_description ?? "", longDescEn: (dish.long_description_i18n as Record<string, string>)?.en ?? "", ingredients: dish.ingredients ?? "", ingredientsEn: (dish.ingredients_i18n as Record<string, string>)?.en ?? "", gallery: dish.gallery ?? [], featured: dish.featured, available: dish.available, prep: dish.prep_minutes?.toString() ?? "", calories: dish.calories?.toString() ?? "" });
    } else setF({ ...blank, category_id: defaultCategoryId });
    setRecs([]);
    setTag("");
    setSection("essential");
    const g = sanitizeGroups(dish?.modifiers); setGroups(g); setModsOn(g.length > 0);
    const cb = sanitizeCombo(dish?.combo); setCombo(cb ?? { enabled: false, basePrice: dish ? Number(dish.price) : 0, steps: [] });
    supabase.from("modifier_templates").select("id,name,data").eq("restaurant_id", restaurantId).order("created_at").then(({ data }) => setSaved((data ?? []).map((x) => ({ id: x.id, name: x.name, data: x.data as unknown as ModGroup }))));
    if (dish) supabase.from("recommendations").select("recommended_dish_id").eq("dish_id", dish.id).then(({ data }) => setRecs((data ?? []).map((x) => x.recommended_dish_id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dish, defaultCategoryId]);

  const toggle = (k: "allergens" | "dietary", id: string) => setF((p) => ({ ...p, [k]: p[k].includes(id) ? p[k].filter((x) => x !== id) : [...p[k], id] }));

  async function onFile(file?: File) {
    if (!file) return;
    try { setBusy(true); const url = await uploadImage(restaurantId, file); setF((p) => ({ ...p, image_url: url })); }
    catch { toast.error(t("common.error")); } finally { setBusy(false); }
  }
  async function onGallery(files?: FileList | null) {
    if (!files?.length) return;
    try { setBusy(true); for (const file of Array.from(files)) { const url = await uploadImage(restaurantId, file); setF((p) => ({ ...p, gallery: [...p.gallery, url] })); } }
    catch { toast.error(t("common.error")); } finally { setBusy(false); }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const price = Number(f.price.replace(",", "."));
    const promo = f.promo ? Number(f.promo.replace(",", ".")) : null;
    if (!f.name.trim() || isNaN(price) || price < 0 || (promo !== null && (isNaN(promo) || promo < 0))) return toast.error(t("common.error"));
    setBusy(true);
    const row = {
      restaurant_id: restaurantId, category_id: f.category_id, name: f.name.trim(), description: f.description || null,
      name_i18n: f.nameEn ? { en: f.nameEn } : {}, description_i18n: f.descEn ? { en: f.descEn } : {},
      price, promo_price: promo, image_url: f.image_url || null, allergens: f.allergens, allergens_verified: f.allergens_verified,
      dietary: f.dietary, long_description: f.longDesc.trim() || null, long_description_i18n: f.longDescEn ? { en: f.longDescEn } : {}, ingredients: f.ingredients.trim() || null, ingredients_i18n: f.ingredientsEn ? { en: f.ingredientsEn } : {}, gallery: f.gallery, featured: f.featured, available: f.available, prep_minutes: f.prep ? Number(f.prep) : null, calories: f.calories ? Number(f.calories) : null, updated_at: new Date().toISOString(),
      modifiers: (modsOn ? sanitizeGroups(groups) : []) as unknown as Database["public"]["Tables"]["dishes"]["Insert"]["modifiers"],
      combo: sanitizeCombo(combo) as unknown as Database["public"]["Tables"]["dishes"]["Insert"]["combo"],
    };
    const res = dish ? await supabase.from("dishes").update(row).eq("id", dish.id).select("id").single() : await supabase.from("dishes").insert({ ...row, position: 999 }).select("id").single();
    if (res.error) { setBusy(false); return toast.error(res.error.message); }
    const id = res.data.id;
    await supabase.from("recommendations").delete().eq("dish_id", id);
    if (recs.length) await supabase.from("recommendations").insert(recs.map((rid) => ({ restaurant_id: restaurantId, dish_id: id, recommended_dish_id: rid, label: "Combina bem com", label_i18n: { en: "Pairs well with" } })));
    setBusy(false);
    toast.success(t("common.saved"));
    onSaved();
    onClose();
  }

  const savedTemplate = async (g: ModGroup) => {
    if (!g.name.trim()) return toast.error("Dá um nome ao grupo primeiro");
    const { data, error } = await supabase.from("modifier_templates").insert({ restaurant_id: restaurantId, name: g.name.trim(), data: g as unknown as Database["public"]["Tables"]["modifier_templates"]["Insert"]["data"] }).select("id,name,data").single();
    if (error) return toast.error(error.message);
    setSaved((p) => [...p, { id: data.id, name: data.name, data: data.data as unknown as ModGroup }]); toast.success("Modelo guardado");
  };
  const deleteTemplate = async (id: string) => { await supabase.from("modifier_templates").delete().eq("id", id); setSaved((p) => p.filter((x) => x.id !== id)); };
  const price = Number(f.price.replace(",", ".")) || 0;
  const nav: { id: Section; label: string; icon: typeof Info; count?: number }[] = [
    { id: "essential", label: "Essencial", icon: NotebookText },
    { id: "modifiers", label: "Modificadores", icon: Layers, count: modsOn ? groups.length : 0 },
    { id: "combo", label: "Combo / Menu", icon: LayoutGrid, count: combo.enabled ? combo.steps.length : 0 },
    { id: "details", label: "Detalhes", icon: Info },
    { id: "availability", label: "Disponibilidade", icon: CalendarClock },
  ];
  const modifiersBlock = <section className="space-y-3">
    <div className="flex items-start justify-between gap-3"><div><h3 className="text-base font-semibold">Modificadores</h3><p className="text-xs text-muted-foreground">Permite ao cliente personalizar o produto (ex.: tipo de leite, ponto do ovo, extras).</p></div><Switch aria-label="Ativar modificadores" checked={modsOn} onCheckedChange={setModsOn} /></div>
    {modsOn && <div className="menu-enter"><ModifierBuilder groups={groups} onChange={setGroups} saved={saved} onSaveTemplate={savedTemplate} onDeleteTemplate={deleteTemplate} /></div>}
  </section>;

  return <Dialog open={open} onOpenChange={o => !o && !busy && onClose()}>
    <DialogContent className="dish-composer product-editor w-[min(1240px,calc(100vw-24px))] max-w-none gap-0 overflow-hidden p-0 sm:max-w-none" aria-describedby={undefined}>
      <DialogHeader className="border-b px-6 py-4 text-left"><DialogTitle className="flex items-center gap-3 text-lg"><Utensils className="size-5 text-muted-foreground" />{dish ? c.editDish : c.newDish}</DialogTitle></DialogHeader>
      <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
        <div className="product-editor-grid min-h-0 flex-1">
          <nav className="product-editor-nav" aria-label="Secções do produto">
            {nav.map(n => <button type="button" key={n.id} aria-current={section === n.id ? "page" : undefined} onClick={() => setSection(n.id)} className="product-nav-item"><n.icon className="size-4 shrink-0" /><span className="min-w-0 flex-1 truncate">{n.label}</span>{!!n.count && <span className="text-[11px] text-muted-foreground">{n.count}</span>}</button>)}
          </nav>
          <div key={section} className="product-editor-main menu-enter space-y-6 overflow-y-auto px-6 py-5">
            {section === "essential" && <>
              <div><h3 className="text-base font-semibold">Essencial</h3><p className="text-xs text-muted-foreground">Informação principal do produto.</p></div>
              <div className="dish-essential-grid">
            <div className="dish-primary-photo min-w-0 space-y-2" role="group" aria-labelledby="dish-photo-label">
              <Label id="dish-photo-label" className="dish-field-label">{c.mainPhoto}</Label>
              <ImageUploadField value={f.image_url || undefined} accept="image/jpeg,image/png,image/webp" disabled={busy} onFile={files => onFile(files?.[0])} onRemove={() => setF({...f,image_url:''})} hint="" />
            </div>
            <div className="min-w-0 space-y-2.5">
              <div className="space-y-1.5"><Label htmlFor="dish-name" className="dish-field-label">{c.dishName}</Label><Input id="dish-name" autoFocus required value={f.name} onChange={e => setF({...f,name:e.target.value})} className="dish-name-input" /></div>
              <div className="dish-price-category-grid">
                <div className="min-w-0 space-y-1.5"><Label htmlFor="dish-price" className="dish-field-label">{c.price}</Label><Input id="dish-price" required inputMode="decimal" value={f.price} onChange={e => setF({...f,price:e.target.value})} className="dish-compact-input" /></div>
                <div className="min-w-0 space-y-1.5"><Label htmlFor="dish-category" className="dish-field-label">{t('dish.category')}</Label><Select value={f.category_id} onValueChange={category_id => setF({...f,category_id})}><SelectTrigger id="dish-category" data-selection="plain" className="dish-compact-select"><SelectValue placeholder={t('dish.category')} /></SelectTrigger><SelectContent className="dish-category-list" align="start" sideOffset={4}>{cats.map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}</SelectContent></Select></div>
              </div>
              
            </div>
          </div>
          
              <div className="space-y-1.5"><Label htmlFor="dish-short-desc" className="dish-field-label">{t('f.description')}</Label><Textarea id="dish-short-desc" rows={2} value={f.description} onChange={e=>setF({...f,description:e.target.value})} /></div>
              <div className="border-t pt-5">{modifiersBlock}</div>
            </>}
            {section === "modifiers" && modifiersBlock}
            {section === "combo" && <section className="space-y-3"><div><h3 className="text-base font-semibold">Combo / Menu</h3><p className="text-xs text-muted-foreground">Ex.: menu brunch com bebida e sobremesa a preço fixo, com suplementos opcionais.</p></div><ComboBuilder combo={combo} onChange={setCombo} dishes={others.map(d => ({ id: d.id, name: d.name, price: Number(d.price), image_url: d.image_url }))} /></section>}
            {section === "details" && <section><div className="mb-2"><h3 className="text-base font-semibold">Detalhes</h3><p className="text-xs text-muted-foreground">Tudo opcional — abre só o que precisares.</p></div><div key={`${dish?.id ?? 'new'}-${open}`}><MenuOptionalSection title={c.gallery} icon={ImagePlus} filled={!!f.gallery.length}>
              <div className="space-y-2"><Label>{c.gallery}</Label><div className="grid grid-cols-2 gap-2">
                {f.gallery.map((g,i) => <ImageUploadField key={`${g}-${i}`} value={g} disabled={busy} onFile={files => {const file=files?.[0]; if(!file) return; void (async()=>{try{setBusy(true);const url=await uploadImage(restaurantId,file);setF(p=>({...p,gallery:p.gallery.map((x,j)=>j===i?url:x)}));}catch{toast.error(t('common.error'));}finally{setBusy(false);}})();}} onRemove={()=>setF(p=>({...p,gallery:p.gallery.filter((_,j)=>j!==i)}))} />)}
                <ImageUploadField accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onFile={onGallery} hint={c.extraImages} />
              </div></div>
            </MenuOptionalSection>
            <MenuOptionalSection title={c.details} icon={FileText} filled={!!(f.longDesc || f.ingredients)}>
              <div className="space-y-2"><Label htmlFor="dish-long-description">{c.longDescription}</Label><Textarea id="dish-long-description" rows={3} value={f.longDesc} onChange={e=>setF({...f,longDesc:e.target.value})} /></div>
              <div className="space-y-2"><Label htmlFor="dish-ingredients">{c.ingredients}</Label><Textarea id="dish-ingredients" rows={2} value={f.ingredients} onChange={e=>setF({...f,ingredients:e.target.value})} /></div>
            </MenuOptionalSection>
            <MenuOptionalSection title={t('dish.allergens')} icon={ShieldCheck} filled={!!f.allergens.length || f.allergens_verified}>
              <div className="flex flex-wrap gap-2">{ALLERGENS.map(a=><Button type="button" variant="ghost" size="sm" key={a.id} data-selection="filled" aria-pressed={f.allergens.includes(a.id)} onClick={()=>toggle('allergens',a.id)} className="h-auto min-h-9 whitespace-normal text-left">{a[lang]}{f.allergens.includes(a.id)&&<Check className="size-3" />}</Button>)}</div>
              <label className="flex items-start gap-3 border-t pt-4 text-xs leading-relaxed"><input type="checkbox" checked={f.allergens_verified} onChange={e=>setF({...f,allergens_verified:e.target.checked})} className="mt-0.5" />{t('dish.allergensVerified')}</label>
            </MenuOptionalSection>
            <MenuOptionalSection title={c.labels} icon={Leaf} filled={!!f.dietary.length}>
              <div className="flex flex-wrap gap-2">{DIETARY.map(a=><Button type="button" variant="ghost" size="sm" key={a.id} data-selection="filled" aria-pressed={f.dietary.includes(a.id)} onClick={()=>toggle('dietary',a.id)}>{a[lang]}{f.dietary.includes(a.id)&&<Check className="size-3" />}</Button>)}{f.dietary.filter(x=>!DIETARY.some(d=>d.id===x)).map(x=><Button type="button" variant="ghost" size="sm" key={x} data-selection="filled" aria-pressed onClick={()=>toggle('dietary',x)}>{x} ×</Button>)}</div>
              <div className="flex items-center gap-2"><Tag className="size-4 shrink-0 text-muted-foreground" /><Input aria-label={c.newLabel} value={tag} maxLength={30} placeholder={c.newLabel} onChange={e=>setTag(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addTag();}}} /><Button type="button" variant="ghost" size="icon" title={t('common.add')} aria-label={t('common.add')} disabled={!tag.trim()} onClick={addTag}><Plus /></Button></div>
            </MenuOptionalSection>
            <MenuOptionalSection title={c.translations} icon={Languages} filled={!!(f.nameEn||f.descEn||f.longDescEn||f.ingredientsEn)}>
              <div className="space-y-2"><Label htmlFor="dish-name-en">{t('dish.nameEn')}</Label><Input id="dish-name-en" value={f.nameEn} onChange={e=>setF({...f,nameEn:e.target.value})} /></div>
              <div className="space-y-2"><Label htmlFor="dish-description-en">{t('dish.descEn')}</Label><Textarea id="dish-description-en" value={f.descEn} onChange={e=>setF({...f,descEn:e.target.value})} /></div>
              <div className="space-y-2"><Label htmlFor="dish-long-en">{c.longDescription} · EN</Label><Textarea id="dish-long-en" value={f.longDescEn} onChange={e=>setF({...f,longDescEn:e.target.value})} /></div>
              <div className="space-y-2"><Label htmlFor="dish-ingredients-en">{c.ingredients} · EN</Label><Input id="dish-ingredients-en" value={f.ingredientsEn} onChange={e=>setF({...f,ingredientsEn:e.target.value})} /></div>
            </MenuOptionalSection>
            <MenuOptionalSection title={c.recommendations} icon={Utensils} filled={!!recs.length}>
              {others.length ? <div className="flex flex-wrap gap-2">{others.map(d=><Button type="button" variant="ghost" size="sm" data-selection="filled" aria-pressed={recs.includes(d.id)} key={d.id} onClick={()=>setRecs(p=>p.includes(d.id)?p.filter(x=>x!==d.id):[...p,d.id])} className="h-auto min-h-9 whitespace-normal text-left">{d.name}{recs.includes(d.id)&&<Check className="size-3" />}</Button>)}</div> : <p className="text-xs text-muted-foreground">{c.noRecommendations}</p>}
            </MenuOptionalSection>
            <MenuOptionalSection title={c.nutrition} icon={Flame} filled={!!(f.prep||f.calories)}><div className="grid grid-cols-2 gap-4"><div className="space-y-2"><Label htmlFor="dish-prep" className="flex items-center gap-1.5"><Clock className="size-3.5" />{t('dish.prep')}</Label><Input id="dish-prep" type="number" min={0} value={f.prep} onChange={e=>setF({...f,prep:e.target.value})} /></div><div className="space-y-2"><Label htmlFor="dish-calories">{t('dish.calories')}</Label><Input id="dish-calories" type="number" min={0} value={f.calories} onChange={e=>setF({...f,calories:e.target.value})} /></div></div></MenuOptionalSection>
          </div></section>}
            {section === "availability" && <section className="space-y-4"><div><h3 className="text-base font-semibold">Disponibilidade</h3><p className="text-xs text-muted-foreground">Controla quando e como o produto aparece no menu.</p></div><div className="dish-availability-row">
                <label className="dish-toggle-label"><CircleCheck className="size-3.5 text-muted-foreground" /><span>{t('dish.available')}</span><Switch checked={f.available} onCheckedChange={available => setF({...f,available})} /></label>
                <label className="dish-toggle-label"><Star className="size-3.5 text-muted-foreground" /><span>{t('dish.featured')}</span><Switch checked={f.featured} onCheckedChange={featured => setF({...f,featured})} /></label>
              </div><div><MenuOptionalSection title={c.promotion} icon={Sparkles} filled={!!f.promo}><div className="space-y-2"><Label htmlFor="dish-promo">{c.promo}</Label><Input id="dish-promo" inputMode="decimal" value={f.promo} onChange={e=>setF({...f,promo:e.target.value})} /></div></MenuOptionalSection>
            </div></section>}
          </div>
          <aside className="product-editor-preview"><ProductPreview name={f.name} description={f.description} image={f.image_url || undefined} price={f.promo ? Number(f.promo.replace(",", ".")) || price : price} groups={modsOn ? groups : []} combo={combo} dishes={others.map(d => ({ id: d.id, name: d.name, price: Number(d.price), image_url: d.image_url }))} /></aside>
        </div>
        <footer className="flex shrink-0 items-center justify-end gap-2 border-t px-6 py-4"><Button type="button" variant="ghost" disabled={busy} onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" variant="ghost" disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Check />}{busy ? c.saving : dish ? t('common.save') : c.create}</Button></footer>
      </form>
    </DialogContent>
  </Dialog>;
}

type Section = "essential" | "modifiers" | "combo" | "details" | "availability";
