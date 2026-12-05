import { useState } from "react";
import { BookmarkPlus, Check, Copy, GripVertical, Heart, Plus, Sparkles, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MOD_TEMPLATES, newGroup, priceWith, toggleSelection, uid, type Combo, type ModGroup } from "@/lib/modifiers";

export type SavedTemplate = { id: string; name: string; data: ModGroup };
const eur = (n: number) => n.toLocaleString("pt-PT", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
const parse = (v: string) => { const n = Number(v.replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : 0; };
const reorder = <T,>(a: T[], from: number, to: number) => { const c = [...a]; const [x] = c.splice(from, 1); if (x === undefined) return c; c.splice(to, 0, x); return c; };

function PriceInput({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  const [txt, setTxt] = useState(value ? String(value).replace(".", ",") : "");
  return <div className="relative w-[84px] shrink-0"><span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">+</span>
    <Input aria-label={label} inputMode="decimal" placeholder="0,00" value={txt} onChange={(e) => { setTxt(e.target.value); onChange(parse(e.target.value)); }} className="h-8 min-h-8 pl-5 pr-6 text-right text-xs tabular-nums" />
    <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">€</span></div>;
}

function GroupCard({ g, onChange, onRemove, onDuplicate, onSaveTemplate, drag }: { g: ModGroup; onChange: (g: ModGroup) => void; onRemove: () => void; onDuplicate: () => void; onSaveTemplate: () => void; drag: React.HTMLAttributes<HTMLDivElement> }) {
  const [draft, setDraft] = useState("");
  const addOption = () => { const n = draft.trim(); if (!n) return; onChange({ ...g, options: [...g.options, { id: uid(), name: n, price: 0 }] }); setDraft(""); };
  const setOpt = (id: string, p: Partial<ModGroup["options"][number]>) => onChange({ ...g, options: g.options.map((o) => (o.id === id ? { ...o, ...p } : o)) });
  return <div {...drag} className="product-group menu-enter rounded-2xl border bg-card p-3.5">
    <div className="flex items-center gap-2">
      <GripVertical className="size-4 shrink-0 cursor-grab text-muted-foreground" aria-hidden />
      <Input aria-label="Nome do grupo" placeholder="Nome do grupo (ex.: Tipo de leite)" value={g.name} onChange={(e) => onChange({ ...g, name: e.target.value })} className="h-8 min-h-8 min-w-0 flex-1 border-transparent bg-transparent px-1 text-sm font-semibold shadow-none" />
      <button type="button" onClick={() => onChange({ ...g, required: !g.required, min: !g.required ? Math.max(1, g.min) : 0 })} className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${g.required ? "bg-primary/12 text-primary" : "bg-muted text-muted-foreground"}`}>{g.required ? "Obrigatório" : "Opcional"}</button>
      <button type="button" onClick={() => onChange({ ...g, multi: !g.multi, max: !g.multi ? Math.max(2, g.options.length) : 1 })} className="shrink-0 rounded-md px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted">{g.multi ? "Escolha múltipla" : "Escolha única"}</button>
      <Button type="button" variant="ghost" size="icon" className="size-7" title="Duplicar" aria-label="Duplicar grupo" onClick={onDuplicate}><Copy className="size-3.5" /></Button>
      <Button type="button" variant="ghost" size="icon" className="size-7" title="Guardar como modelo" aria-label="Guardar como modelo" onClick={onSaveTemplate}><BookmarkPlus className="size-3.5" /></Button>
      <Button type="button" variant="ghost" size="icon" className="size-7" title="Eliminar" aria-label="Eliminar grupo" onClick={onRemove}><Trash2 className="size-3.5" /></Button>
    </div>
    {g.multi && <div className="menu-enter mt-2 flex items-center gap-2 pl-6 text-xs text-muted-foreground">
      <span>Mín.</span><Input aria-label="Mínimo" type="number" min={0} value={g.min} onChange={(e) => onChange({ ...g, min: Math.max(0, Number(e.target.value) || 0) })} className="h-7 min-h-7 w-14 text-xs" />
      <span>Máx.</span><Input aria-label="Máximo" type="number" min={1} value={g.max} onChange={(e) => onChange({ ...g, max: Math.max(1, Number(e.target.value) || 1) })} className="h-7 min-h-7 w-14 text-xs" />
    </div>}
    <div className="mt-2 space-y-1 pl-6">
      {g.options.map((o) => <div key={o.id} className="menu-enter flex items-center gap-2 border-b border-border/50 py-1 last:border-0">
        <button type="button" title="Incluído por defeito" aria-pressed={g.defaults.includes(o.id)} onClick={() => onChange({ ...g, defaults: g.defaults.includes(o.id) ? g.defaults.filter((x) => x !== o.id) : g.multi ? [...g.defaults, o.id] : [o.id] })} className={`grid size-4 shrink-0 place-items-center rounded border transition-colors ${g.defaults.includes(o.id) ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{g.defaults.includes(o.id) && <Check className="size-3" />}</button>
        <Input aria-label="Opção" value={o.name} onChange={(e) => setOpt(o.id, { name: e.target.value })} className="h-8 min-h-8 min-w-0 flex-1 border-transparent bg-transparent px-1 text-sm shadow-none" />
        {o.price === 0 && <span className="hidden text-[11px] text-muted-foreground sm:inline">Incluído</span>}
        <PriceInput label={`Preço de ${o.name}`} value={o.price} onChange={(price) => setOpt(o.id, { price })} />
        <Button type="button" variant="ghost" size="icon" className="size-7" aria-label={`Remover ${o.name}`} onClick={() => onChange({ ...g, options: g.options.filter((x) => x.id !== o.id), defaults: g.defaults.filter((x) => x !== o.id) })}><X className="size-3.5" /></Button>
      </div>)}
      <div className="flex items-center gap-2 pt-1"><Plus className="size-3.5 shrink-0 text-muted-foreground" />
        <Input aria-label="Nova opção" placeholder="Nova opção e Enter" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addOption(); } }} onBlur={addOption} className="h-8 min-h-8 border-transparent bg-transparent px-1 text-sm shadow-none" /></div>
    </div>
  </div>;
}

export function ModifierBuilder({ groups, onChange, saved, onSaveTemplate, onDeleteTemplate }: { groups: ModGroup[]; onChange: (g: ModGroup[]) => void; saved: SavedTemplate[]; onSaveTemplate: (g: ModGroup) => void; onDeleteTemplate: (id: string) => void }) {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const clone = (g: ModGroup): ModGroup => { const map = new Map(g.options.map((o) => [o.id, uid()])); return { ...g, id: uid(), options: g.options.map((o) => ({ ...o, id: map.get(o.id)! })), defaults: g.defaults.map((d) => map.get(d) ?? d) }; };
  return <div className="space-y-2.5">
    {groups.map((g, i) => <GroupCard key={g.id} g={g}
      drag={{ draggable: true, onDragStart: () => setDragIdx(i), onDragOver: (e) => { e.preventDefault(); if (dragIdx !== null && dragIdx !== i) { onChange(reorder(groups, dragIdx, i)); setDragIdx(i); } }, onDragEnd: () => setDragIdx(null), style: { opacity: dragIdx === i ? 0.5 : 1 } }}
      onChange={(n) => onChange(groups.map((x) => (x.id === g.id ? n : x)))} onRemove={() => onChange(groups.filter((x) => x.id !== g.id))}
      onDuplicate={() => onChange([...groups.slice(0, i + 1), { ...clone(g), name: `${g.name} (cópia)` }, ...groups.slice(i + 1)])} onSaveTemplate={() => onSaveTemplate(g)} />)}
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...groups, newGroup()])}><Plus />Adicionar modificador</Button>
      <DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="sm"><Sparkles />Modelos rápidos</Button></DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-60">
          <DropdownMenuLabel>Sugestões</DropdownMenuLabel>
          {MOD_TEMPLATES.map((t) => <DropdownMenuItem key={t.key} onSelect={() => onChange([...groups, t.make()])}>{t.pt}</DropdownMenuItem>)}
          {saved.length > 0 && <><DropdownMenuSeparator /><DropdownMenuLabel>Os teus modelos</DropdownMenuLabel>
            {saved.map((t) => <DropdownMenuItem key={t.id} onSelect={() => onChange([...groups, clone(t.data)])} className="justify-between">{t.name}<button type="button" aria-label={`Apagar modelo ${t.name}`} onClick={(e) => { e.stopPropagation(); e.preventDefault(); onDeleteTemplate(t.id); }} className="text-muted-foreground hover:text-foreground"><Trash2 className="size-3.5" /></button></DropdownMenuItem>)}</>}
        </DropdownMenuContent></DropdownMenu>
    </div>
  </div>;
}

type DishLite = { id: string; name: string; price: number; image_url: string | null };
export function ComboBuilder({ combo, onChange, dishes }: { combo: Combo; onChange: (c: Combo) => void; dishes: DishLite[] }) {
  const setStep = (id: string, p: Partial<Combo["steps"][number]>) => onChange({ ...combo, steps: combo.steps.map((s) => (s.id === id ? { ...s, ...p } : s)) });
  return <div className="space-y-4">
    <label className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-3.5"><span><span className="block text-sm font-medium">Vender como combo / menu</span><span className="text-xs text-muted-foreground">O cliente monta o menu escolhendo um produto em cada passo.</span></span><Switch checked={combo.enabled} onCheckedChange={(enabled) => onChange({ ...combo, enabled, steps: enabled && !combo.steps.length ? [{ id: uid(), name: "Bebida", required: true, min: 1, max: 1, items: [] }] : combo.steps })} /></label>
    {combo.enabled && <div className="menu-enter space-y-3">
      <div className="flex items-center gap-3"><span className="text-sm">Preço fixo do combo</span><div className="w-28"><Input aria-label="Preço do combo" inputMode="decimal" defaultValue={combo.basePrice ? String(combo.basePrice).replace(".", ",") : ""} onChange={(e) => onChange({ ...combo, basePrice: parse(e.target.value) })} placeholder="0,00" /></div></div>
      {combo.steps.map((s, i) => <div key={s.id} className="menu-enter rounded-2xl border bg-card p-3.5">
        <div className="flex items-center gap-2"><span className="grid size-6 shrink-0 place-items-center rounded-md bg-muted text-xs font-semibold">{i + 1}</span>
          <Input aria-label="Nome do passo" value={s.name} placeholder="Nome do passo (ex.: Bebida)" onChange={(e) => setStep(s.id, { name: e.target.value })} className="h-8 min-h-8 flex-1 border-transparent bg-transparent px-1 text-sm font-semibold shadow-none" />
          <button type="button" onClick={() => setStep(s.id, { required: !s.required, min: !s.required ? Math.max(1, s.min) : 0 })} className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${s.required ? "bg-primary/12 text-primary" : "bg-muted text-muted-foreground"}`}>{s.required ? "Obrigatório" : "Opcional"}</button>
          <span className="text-xs text-muted-foreground">Máx.</span><Input aria-label="Máximo do passo" type="number" min={1} value={s.max} onChange={(e) => setStep(s.id, { max: Math.max(1, Number(e.target.value) || 1) })} className="h-7 min-h-7 w-14 text-xs" />
          <Button type="button" variant="ghost" size="icon" className="size-7" aria-label="Eliminar passo" onClick={() => onChange({ ...combo, steps: combo.steps.filter((x) => x.id !== s.id) })}><Trash2 className="size-3.5" /></Button></div>
        <div className="mt-2 space-y-1 pl-8">
          {s.items.map((it) => { const d = dishes.find((x) => x.id === it.dishId); return <div key={it.dishId} className="flex items-center gap-2 border-b border-border/50 py-1 last:border-0"><span className="min-w-0 flex-1 truncate text-sm">{d?.name ?? "Produto removido"}</span><span className="text-[11px] text-muted-foreground">Suplemento</span><PriceInput label="Suplemento" value={it.extra} onChange={(extra) => setStep(s.id, { items: s.items.map((x) => (x.dishId === it.dishId ? { ...x, extra } : x)) })} /><Button type="button" variant="ghost" size="icon" className="size-7" aria-label="Remover produto" onClick={() => setStep(s.id, { items: s.items.filter((x) => x.dishId !== it.dishId) })}><X className="size-3.5" /></Button></div>; })}
          <DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="sm" className="px-1"><Plus />Adicionar produto</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-h-72 w-64 overflow-y-auto">{dishes.filter((d) => !s.items.some((x) => x.dishId === d.id)).map((d) => <DropdownMenuItem key={d.id} onSelect={() => setStep(s.id, { items: [...s.items, { dishId: d.id, extra: 0 }] })}>{d.name}</DropdownMenuItem>)}{!dishes.length && <p className="p-2 text-xs text-muted-foreground">Ainda não há outros produtos.</p>}</DropdownMenuContent></DropdownMenu>
        </div>
      </div>)}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange({ ...combo, steps: [...combo.steps, { id: uid(), name: "", required: false, min: 0, max: 1, items: [] }] })}><Plus />Adicionar passo</Button>
    </div>}
  </div>;
}

export function ProductPreview({ name, description, image, price, groups, combo, dishes }: { name: string; description: string; image?: string; price: number; groups: ModGroup[]; combo: Combo; dishes: DishLite[] }) {
  const [sel, setSel] = useState<Record<string, string[]>>({});
  const [comboSel, setComboSel] = useState<Record<string, string[]>>({});
  const [tab, setTab] = useState<"item" | "combo">("item");
  const valid = groups.filter((g) => g.options.length);
  const pick = (g: ModGroup) => sel[g.id] ?? g.defaults;
  const effective = Object.fromEntries(valid.map((g) => [g.id, pick(g)]));
  const total = priceWith(price, valid, effective);
  const comboOn = combo.enabled && combo.steps.length > 0;
  const comboTotal = Math.round((combo.basePrice + combo.steps.reduce((sum, s) => sum + (comboSel[s.id] ?? []).reduce((a, id) => a + (s.items.find((i) => i.dishId === id)?.extra ?? 0), 0), 0)) * 100) / 100;
  return <div className="product-preview flex h-full flex-col rounded-2xl border bg-card p-3">
    <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1 text-xs">
      <button type="button" onClick={() => setTab("item")} className={`rounded-lg py-1.5 transition-colors ${tab === "item" ? "bg-background font-medium shadow-xs" : "text-muted-foreground"}`}>Pré-visualização</button>
      <button type="button" disabled={!comboOn} onClick={() => setTab("combo")} className={`rounded-lg py-1.5 transition-colors disabled:opacity-40 ${tab === "combo" ? "bg-background font-medium shadow-xs" : "text-muted-foreground"}`}>Combo</button>
    </div>
    <div key={tab} className="menu-enter min-h-0 flex-1 overflow-y-auto">
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-muted">{image ? <img src={image} alt="" className="size-full object-cover" /> : <div className="grid size-full place-items-center text-xs text-muted-foreground">Sem fotografia</div>}<span className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-background/90"><Heart className="size-3.5" /></span></div>
      <div className="mt-3 flex items-start justify-between gap-2"><h3 className="min-w-0 text-base font-semibold leading-tight">{name || "Nome do produto"}</h3><span className="shrink-0 text-sm font-medium tabular-nums">{eur(tab === "combo" ? combo.basePrice : price)}</span></div>
      {description && <p className="mt-1 line-clamp-3 text-xs text-muted-foreground">{description}</p>}
      {tab === "item" ? valid.map((g) => <div key={g.id} className="mt-4"><p className="mb-1.5 text-xs font-semibold">{g.name || "Grupo"}{g.required && <span className="text-destructive"> *</span>}{g.multi && <span className="ml-1 font-normal text-muted-foreground">até {g.max}</span>}</p>
        {g.multi ? g.options.map((o) => <label key={o.id} className="flex cursor-pointer items-center gap-2 border-b border-border/50 py-1.5 text-xs last:border-0"><input type="checkbox" checked={pick(g).includes(o.id)} onChange={() => setSel({ ...sel, [g.id]: toggleSelection(g, pick(g), o.id) })} className="accent-[var(--primary)]" /><span className="flex-1">{o.name}</span>{o.price > 0 && <span className="tabular-nums text-muted-foreground">+{eur(o.price)}</span>}</label>)
          : <div className="flex flex-wrap gap-1.5">{g.options.map((o) => { const on = pick(g).includes(o.id); return <button type="button" key={o.id} onClick={() => setSel({ ...sel, [g.id]: toggleSelection(g, pick(g), o.id) })} className={`rounded-lg border px-2.5 py-1 text-[11px] transition-colors ${on ? "border-primary bg-primary/10 font-medium" : "hover:bg-muted"}`}>{o.name}{o.price > 0 && ` (+${eur(o.price)})`}</button>; })}</div>}
      </div>) : combo.steps.map((s) => <div key={s.id} className="mt-4"><p className="mb-1.5 text-xs font-semibold">{s.name}{s.required && <span className="text-destructive"> *</span>}</p><div className="flex flex-wrap gap-1.5">{s.items.map((it) => { const d = dishes.find((x) => x.id === it.dishId); const cur = comboSel[s.id] ?? []; const on = cur.includes(it.dishId); return <button type="button" key={it.dishId} onClick={() => setComboSel({ ...comboSel, [s.id]: on ? cur.filter((x) => x !== it.dishId) : s.max === 1 ? [it.dishId] : cur.length < s.max ? [...cur, it.dishId] : cur })} className={`rounded-lg border px-2.5 py-1 text-[11px] transition-colors ${on ? "border-primary bg-primary/10 font-medium" : "hover:bg-muted"}`}>{d?.name ?? "—"}{it.extra > 0 && ` (+${eur(it.extra)})`}</button>; })}</div></div>)}
    </div>
    <div className="mt-3 rounded-xl bg-primary py-2.5 text-center text-sm font-medium text-primary-foreground tabular-nums">Adicionar · {eur(tab === "combo" ? comboTotal : total)}</div>
  </div>;
}
