import { useEffect, useState } from "react";
import { Info, Layers, LayoutGrid, NotebookText } from "lucide-react";
import { ComboBuilder, ModifierBuilder, type SavedTemplate } from "./ProductEditorParts";
import { sanitizeCombo, sanitizeGroups, type Combo, type ModGroup } from "@/lib/modifiers";
import { Check, CircleCheck, Clock, Sun, FileText, Flame, Leaf, Loader2, Plus, ShieldCheck, Sparkles, Star, Tag, Utensils } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import { useI18n, useMenuEditorCopy } from "@/lib/i18n";
import { MenuOptionalSection } from "./MenuOptionalSection";
import { ALLERGENS, DIETARY, uploadImage } from "@/lib/menu";
import { setDailyDay, useCatalog, useDailyDays } from "@/lib/use-catalog";
import { DAILY, activeDailyIds, dailyCopy, dailyTitle, venueToday } from "@/lib/daily-dishes";
import { useRestaurant } from "@/lib/restaurant";
import { useQueryClient } from "@tanstack/react-query";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { SelectSeparator } from "@/components/ui/select";
import { DishImages } from "./DishImages";
import { dishImages, splitImages } from "@/lib/dish-images";

type Dish = Database["public"]["Tables"]["dishes"]["Row"];
type Cat = Database["public"]["Tables"]["categories"]["Row"];

export function DishDialog({ dish, cats, restaurantId, defaultCategoryId, open, onClose, onSaved }: {
  dish: Dish | null; cats: Cat[]; restaurantId: string; defaultCategoryId: string; open: boolean; onClose: () => void; onSaved: () => void;
}) {
  const { t, lang } = useI18n();
  const c = useMenuEditorCopy();
  const blank = { name: "", description: "", price: "", promo: "", images: [] as string[], category_id: defaultCategoryId, allergens: [] as string[], dietary: [] as string[], ingredients: "", featured: false, available: true, prep: "", calories: "" };
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [tag, setTag] = useState("");
  const [groups, setGroups] = useState<ModGroup[]>([]);
  const [modsOn, setModsOn] = useState(false);
  const [combo, setCombo] = useState<Combo>({ enabled: false, basePrice: 0, steps: [] });
  const [section, setSection] = useState<Section>("essential");
  const [saved, setSaved] = useState<SavedTemplate[]>([]);

  const { data: catalog } = useCatalog(restaurantId);
  const dc = dailyCopy(lang);
  const qc = useQueryClient();
  const { restaurant: venue } = useRestaurant();
  const today = venueToday(venue.timezone);
  const dailyName = dailyTitle(venue.text_styles, lang);
  const { data: days } = useDailyDays(restaurantId);
  const [activeEdit, setActiveEdit] = useState<boolean | null>(null);
  const [confirmMove, setConfirmMove] = useState(false);
  const isDailyNow = f.category_id === DAILY;
  // A dish that is already a daily dish keeps today's state; a new or newly moved one starts active.
  const activeToday = activeEdit ?? (dish && dish.category_id === null ? activeDailyIds(days ?? [], today).has(dish.id) : true);
  const movingToDaily = !!dish && dish.category_id !== null && isDailyNow;
  const [recs, setRecs] = useState<string[]>([]);
  const others = (catalog?.dishes ?? []).filter((d) => !d.archived && d.id !== dish?.id);
  const addTag = () => { const v = tag.trim(); if (v && !f.dietary.includes(v)) setF((p) => ({ ...p, dietary: [...p.dietary, v] })); setTag(""); };

  useEffect(() => {
    if (!open) return;
    if (dish) {
      setF({ name: dish.name, description: dish.description ?? "", price: String(dish.price), promo: dish.promo_price != null ? String(dish.promo_price) : "", images: dishImages(dish.image_url, dish.gallery), category_id: dish.category_id ?? DAILY, allergens: dish.allergens, dietary: dish.dietary, ingredients: dish.ingredients ?? "", featured: dish.featured, available: dish.available, prep: dish.prep_minutes?.toString() ?? "", calories: dish.calories?.toString() ?? "" });
    } else setF({ ...blank, category_id: defaultCategoryId });
    setRecs([]);
    setActiveEdit(null);
    setConfirmMove(false);
    setTag("");
    setSection("essential");
    const g = sanitizeGroups(dish?.modifiers); setGroups(g); setModsOn(g.length > 0);
    const cb = sanitizeCombo(dish?.combo); setCombo(cb ?? { enabled: false, basePrice: dish ? Number(dish.price) : 0, steps: [] });
    supabase.from("modifier_templates").select("id,name,data").eq("restaurant_id", restaurantId).order("created_at").then(({ data }) => setSaved((data ?? []).map((x) => ({ id: x.id, name: x.name, data: x.data as unknown as ModGroup }))));
    if (dish) supabase.from("recommendations").select("recommended_dish_id").eq("dish_id", dish.id).then(({ data }) => setRecs((data ?? []).map((x) => x.recommended_dish_id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dish, defaultCategoryId]);

  const toggle = (k: "allergens" | "dietary", id: string) => setF((p) => ({ ...p, [k]: p[k].includes(id) ? p[k].filter((x) => x !== id) : [...p[k], id] }));

  async function onGallery(files?: FileList | null) {
    if (!files?.length) return;
    try { setBusy(true); for (const file of Array.from(files)) { const url = await uploadImage(restaurantId, file); setF((p) => ({ ...p, images: p.images.includes(url) ? p.images : [...p.images, url] })); } }
    catch { toast.error(t("common.error")); } finally { setBusy(false); }
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (movingToDaily) setConfirmMove(true); else void commit();
  }
  async function commit() {
    const price = Number(f.price.replace(",", "."));
    const promo = f.promo ? Number(f.promo.replace(",", ".")) : null;
    if (!f.name.trim() || isNaN(price) || price < 0 || (promo !== null && (isNaN(promo) || promo < 0))) {
      toast.error(t("common.error"));
      return;
    }
    if (!isDailyNow && !f.category_id) {
      toast.error(t("dish.category"));
      return;
    }
    setBusy(true);
    const row = {
      restaurant_id: restaurantId, category_id: isDailyNow ? null : f.category_id, name: f.name.trim(), description: f.description || null,
      price, promo_price: promo, ...splitImages(f.images), allergens: f.allergens,
      dietary: f.dietary, ingredients: f.ingredients.trim() || null, featured: f.featured, available: f.available, prep_minutes: f.prep ? Number(f.prep) : null, calories: f.calories ? Number(f.calories) : null, updated_at: new Date().toISOString(),
      modifiers: (modsOn ? sanitizeGroups(groups) : []) as unknown as NonNullable<Json>,
      combo: (sanitizeCombo(combo) ?? null) as unknown as Json,
    };
    const res = dish ? await supabase.from("dishes").update(row).eq("id", dish.id).select("id").single() : await supabase.from("dishes").insert({ ...row, position: 999 }).select("id").single();
    if (res.error) {
      setBusy(false);
      toast.error(res.error.message);
      return;
    }
    const id = res.data.id;
    await supabase.from("recommendations").delete().eq("dish_id", id);
    if (recs.length) await supabase.from("recommendations").insert(recs.map((rid) => ({ restaurant_id: restaurantId, dish_id: id, recommended_dish_id: rid, label: "Combina bem com" })));
    if (isDailyNow) {
      try { await setDailyDay(restaurantId, id, today, activeToday); } catch { toast.error(t("common.error")); }
    }
    void qc.invalidateQueries({ queryKey: ["daily-days", restaurantId] });
    setBusy(false);

    onSaved();
    onClose();
  }

  const savedTemplate = async (g: ModGroup) => {
    if (!g.name.trim()) {
      toast.error("Dá um nome ao grupo primeiro");
      return;
    }
    const { data, error } = await supabase.from("modifier_templates").insert({ restaurant_id: restaurantId, name: g.name.trim(), data: g as unknown as NonNullable<Json> }).select("id,name,data").single();
    if (error) {
      toast.error(error.message);
      return;
    }
    setSaved((p) => [...p, { id: data.id, name: data.name, data: data.data as unknown as ModGroup }]);
  };
  const deleteTemplate = async (id: string) => { await supabase.from("modifier_templates").delete().eq("id", id); setSaved((p) => p.filter((x) => x.id !== id)); };
  const nav: { id: Section; label: string; icon: typeof Info; count?: number }[] = [
    { id: "essential", label: "Essencial", icon: NotebookText },
    { id: "modifiers", label: "Modificadores", icon: Layers, count: modsOn ? groups.length : 0 },
    { id: "combo", label: "Combo / Menu", icon: LayoutGrid, count: combo.enabled ? combo.steps.length : 0 },
    { id: "details", label: "Detalhes", icon: Info },
  ];
  const modifiersBlock = <section className="space-y-3">
    <div className="flex items-start justify-between gap-3"><div><h3 className="text-base font-semibold">Modificadores</h3><p className="text-xs text-muted-foreground">Permite ao cliente personalizar o produto (ex.: tipo de leite, ponto do ovo, extras).</p></div><Switch aria-label="Ativar modificadores" checked={modsOn} onCheckedChange={setModsOn} /></div>
    {modsOn && <div className="menu-enter"><ModifierBuilder groups={groups} onChange={setGroups} saved={saved} onSaveTemplate={savedTemplate} onDeleteTemplate={deleteTemplate} /></div>}
  </section>;

  return <Dialog open={open} onOpenChange={o => !o && !busy && onClose()}>
    <DialogContent className="dish-composer product-editor w-[min(940px,calc(100vw-24px))] max-w-none gap-0 overflow-hidden p-0 sm:max-w-none" aria-describedby={undefined}>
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
            <DishImages images={f.images} disabled={busy} onFiles={files => void onGallery(files)} onChange={images => setF(p => ({ ...p, images }))} />
            <div className="min-w-0 space-y-2.5">
              <div className="space-y-1.5"><Label htmlFor="dish-name" className="dish-field-label">{c.dishName}</Label><Input id="dish-name" autoFocus required value={f.name} onChange={e => setF({...f,name:e.target.value})} className="dish-name-input" /></div>
              <div className="dish-price-category-grid">
                <div className="min-w-0 space-y-1.5"><Label htmlFor="dish-price" className="dish-field-label">{c.price}</Label><Input id="dish-price" required inputMode="decimal" value={f.price} onChange={e => setF({...f,price:e.target.value})} className="dish-compact-input" /></div>
                <div className="min-w-0 space-y-1.5"><Label htmlFor="dish-category" className="dish-field-label">{t('dish.category')}</Label><Select value={f.category_id} onValueChange={category_id => setF({...f,category_id})}><SelectTrigger id="dish-category" data-selection="plain" className="dish-compact-select"><SelectValue placeholder={t('dish.category')} /></SelectTrigger><SelectContent className="dish-category-list" align="start" sideOffset={4}><SelectItem value={DAILY}><span className="flex items-center gap-2"><Sun className="size-3.5" />{dailyName}</span></SelectItem>{cats.length > 0 && <SelectSeparator />}{cats.map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.name.trim() || c.unnamedCategory}</SelectItem>)}</SelectContent></Select></div>
              </div>
              {isDailyNow && <label className="menu-enter flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5"><span className="min-w-0"><span className="flex items-center gap-1.5 text-xs font-medium"><Sun className="size-3.5 text-muted-foreground" />{dc.activeToday}</span><span className="block text-[11px] leading-snug text-muted-foreground">{dc.activeTodayHint}</span></span><Switch aria-label={dc.activeToday} checked={activeToday} onCheckedChange={setActiveEdit} /></label>}
            </div>
          </div>
          
              <div className="space-y-1.5"><Label htmlFor="dish-short-desc" className="dish-field-label">{t('f.description')}</Label><Textarea id="dish-short-desc" rows={2} value={f.description} onChange={e=>setF({...f,description:e.target.value})} /></div>
              <div className="dish-availability-row">
                <label className="dish-toggle-label"><CircleCheck className="size-3.5 text-muted-foreground" /><span>{t('dish.available')}</span><Switch checked={f.available} onCheckedChange={available => setF({...f,available})} /></label>
                <label className="dish-toggle-label"><Star className="size-3.5 text-muted-foreground" /><span>{t('dish.featured')}</span><Switch checked={f.featured} onCheckedChange={featured => setF({...f,featured})} /></label>
                <label className="dish-toggle-label" htmlFor="dish-promo"><Sparkles className="size-3.5 text-muted-foreground" /><span>{c.promo}</span><Input id="dish-promo" inputMode="decimal" placeholder="—" value={f.promo} onChange={e=>setF({...f,promo:e.target.value})} className="dish-promo-input" /></label>
              </div>
              <div className="border-t pt-5">{modifiersBlock}</div>
            </>}
            {section === "modifiers" && modifiersBlock}
            {section === "combo" && <section className="space-y-3"><div><h3 className="text-base font-semibold">Combo / Menu</h3><p className="text-xs text-muted-foreground">Ex.: menu brunch com bebida e sobremesa a preço fixo, com suplementos opcionais.</p></div><ComboBuilder combo={combo} onChange={setCombo} dishes={others.map(d => ({ id: d.id, name: d.name, price: Number(d.price), image_url: d.image_url }))} /></section>}
            {section === "details" && <section><div className="mb-2"><h3 className="text-base font-semibold">Detalhes</h3><p className="text-xs text-muted-foreground">Tudo opcional — abre só o que precisares.</p></div><div key={`${dish?.id ?? 'new'}-${open}`}><MenuOptionalSection title={c.details} icon={FileText} filled={!!f.ingredients}>
              <div className="space-y-2"><Label htmlFor="dish-ingredients">{c.ingredients}</Label><Textarea id="dish-ingredients" rows={2} value={f.ingredients} onChange={e=>setF({...f,ingredients:e.target.value})} /></div>
            </MenuOptionalSection>
            <MenuOptionalSection title={t('dish.allergens')} icon={ShieldCheck} filled={!!f.allergens.length}>
              <div className="flex flex-wrap gap-2">{ALLERGENS.map(a=><Button type="button" variant="ghost" size="sm" key={a.id} data-selection="filled" aria-pressed={f.allergens.includes(a.id)} onClick={()=>toggle('allergens',a.id)} className="h-auto min-h-9 whitespace-normal text-left">{a[lang]}{f.allergens.includes(a.id)&&<Check className="size-3" />}</Button>)}</div>
            </MenuOptionalSection>
            <MenuOptionalSection title={c.labels} icon={Leaf} filled={!!f.dietary.length}>
              <div className="flex flex-wrap gap-2">{DIETARY.map(a=><Button type="button" variant="ghost" size="sm" key={a.id} data-selection="filled" aria-pressed={f.dietary.includes(a.id)} onClick={()=>toggle('dietary',a.id)}>{a[lang]}{f.dietary.includes(a.id)&&<Check className="size-3" />}</Button>)}{f.dietary.filter(x=>!DIETARY.some(d=>d.id===x)).map(x=><Button type="button" variant="ghost" size="sm" key={x} data-selection="filled" aria-pressed onClick={()=>toggle('dietary',x)}>{x} ×</Button>)}</div>
              <div className="flex items-center gap-2"><Tag className="size-4 shrink-0 text-muted-foreground" /><Input aria-label={c.newLabel} value={tag} maxLength={30} placeholder={c.newLabel} onChange={e=>setTag(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addTag();}}} /><Button type="button" variant="ghost" size="icon" title={t('common.add')} aria-label={t('common.add')} disabled={!tag.trim()} onClick={addTag}><Plus /></Button></div>
            </MenuOptionalSection>
            <MenuOptionalSection title={c.recommendations} icon={Utensils} filled={!!recs.length}>
              {others.length ? <div className="flex flex-wrap gap-2">{others.map(d=><Button type="button" variant="ghost" size="sm" data-selection="filled" aria-pressed={recs.includes(d.id)} key={d.id} onClick={()=>setRecs(p=>p.includes(d.id)?p.filter(x=>x!==d.id):[...p,d.id])} className="h-auto min-h-9 whitespace-normal text-left">{d.name}{recs.includes(d.id)&&<Check className="size-3" />}</Button>)}</div> : <p className="text-xs text-muted-foreground">{c.noRecommendations}</p>}
            </MenuOptionalSection>
            <MenuOptionalSection title={c.nutrition} icon={Flame} filled={!!(f.prep||f.calories)}><div className="grid grid-cols-2 gap-4"><div className="space-y-2"><Label htmlFor="dish-prep" className="flex items-center gap-1.5"><Clock className="size-3.5" />{t('dish.prep')}</Label><Input id="dish-prep" type="number" min={0} value={f.prep} onChange={e=>setF({...f,prep:e.target.value})} /></div><div className="space-y-2"><Label htmlFor="dish-calories">{t('dish.calories')}</Label><Input id="dish-calories" type="number" min={0} value={f.calories} onChange={e=>setF({...f,calories:e.target.value})} /></div></div></MenuOptionalSection>
          </div></section>}
          </div>
        </div>
        <footer className="flex shrink-0 items-center justify-end gap-2 border-t px-6 py-4"><Button type="button" variant="ghost" disabled={busy} onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" variant="ghost" disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Check />}{busy ? c.saving : dish ? t('common.save') : c.create}</Button></footer>
      </form>
    </DialogContent>
    <AlertDialog open={confirmMove} onOpenChange={setConfirmMove}><AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>{dc.moveTitle}</AlertDialogTitle><AlertDialogDescription>{dc.moveBody(f.name.trim() || dish?.name || "", (catalog?.cats.find(x => x.id === dish?.category_id)?.name ?? "").trim())}</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel><AlertDialogAction onClick={() => void commit()}>{dc.moveConfirm}</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent></AlertDialog>
  </Dialog>;
}

type Section = "essential" | "modifiers" | "combo" | "details";
