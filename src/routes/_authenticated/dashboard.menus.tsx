import { createFileRoute } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Copy, Archive, ArchiveRestore, BookOpen, ChevronDown, GripVertical, LayoutGrid, Languages, List, Loader2, MoreHorizontal, Pencil, Plus, Search, Star, Trash2, Utensils, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { DishDialog } from '@/components/dash/DishDialog';
import { MenuOptionalSection } from '@/components/dash/MenuOptionalSection';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { useI18n, useMenuEditorCopy } from '@/lib/i18n';
import { useRestaurant, audit } from '@/lib/restaurant';
import { useCatalog } from '@/lib/use-catalog';
import { formatPrice } from '@/lib/menu';

type Dish = Database['public']['Tables']['dishes']['Row'];
type NameEdit = { kind: 'menus' | 'categories'; id?: string; name: string; en: string };
export const Route = createFileRoute('/_authenticated/dashboard/menus')({ head: () => ({ meta: [{ title: 'Menus e produtos — Crumb' }, { name: 'description', content: 'Gira os menus, produtos e preços do espaço.' }, { property: 'og:title', content: 'Menus e produtos — Crumb' }, { property: 'og:description', content: 'Gira os menus, produtos e preços do espaço.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }), component: Menus });

function Menus() {
  const { t, lang } = useI18n();
  const c = useMenuEditorCopy();
  const { restaurant: r } = useRestaurant();
  const qc = useQueryClient();
  const { data, isLoading } = useCatalog(r.id);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ dish: Dish | null; cat: string } | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [drag, setDrag] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [closedCats, setClosedCats] = useState<string[]>([]);
  const [nameEdit, setNameEdit] = useState<NameEdit | null>(null);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<'list' | 'cards'>('list');
  useEffect(() => { const v = localStorage.getItem('crumb.menuView'); if (v === 'cards' || v === 'list') setView(v); }, []);
  const changeView = (v: 'list' | 'cards') => { setView(v); localStorage.setItem('crumb.menuView', v); };
  const reload = () => qc.invalidateQueries({ queryKey: ['catalog', r.id] });
  useEffect(() => { if (data && (!menuId || !data.menus.some(m => m.id === menuId))) setMenuId(data.menus[0]?.id ?? null); }, [data, menuId]);
  if (isLoading || !data) return <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />{t('common.loading')}</div>;
  const menu = data.menus.find(m => m.id === menuId) ?? null;
  const cats = data.cats.filter(cat => cat.menu_id === menuId);
  const query = search.trim().toLocaleLowerCase();
  const visible = data.dishes.filter(d => (showArchived || !d.archived) && (!query || `${d.name} ${d.description ?? ''}`.toLocaleLowerCase().includes(query)));
  const run = async (p: PromiseLike<{ error: unknown }>) => { const { error } = await p; if (error) toast.error(t('common.error')); await reload(); };
  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    if (!nameEdit || busy || !nameEdit.name.trim()) return;
    setBusy(true);
    const row = { name: nameEdit.name.trim(), name_i18n: nameEdit.en ? { en: nameEdit.en } : {} };
    const result = nameEdit.id ? await supabase.from(nameEdit.kind).update(row).eq('id', nameEdit.id).select('id').single() : nameEdit.kind === 'menus' ? await supabase.from('menus').insert({ ...row, restaurant_id: r.id, position: data?.menus.length ?? 0 }).select('id').single() : await supabase.from('categories').insert({ ...row, restaurant_id: r.id, menu_id: menuId ?? '', position: cats.length }).select('id').single();
    setBusy(false);
    if (result.error) { toast.error(t('common.error')); return; }
    if (nameEdit.kind === 'menus' && !nameEdit.id) setMenuId(result.data.id);
    setNameEdit(null); await reload();
  }
  async function moveCat(i: number, dir: -1 | 1) {
    const a = cats[i], b = cats[i + dir]; if (!a || !b) return;
    await Promise.all([supabase.from('categories').update({ position: i + dir }).eq('id', a.id), supabase.from('categories').update({ position: i }).eq('id', b.id)]); await reload();
  }
  async function reorder(catId: string, fromId: string, toId: string) {
    const list = (data?.dishes ?? []).filter(d => d.category_id === catId).map(d => d.id);
    const from = list.indexOf(fromId), to = list.indexOf(toId); if (from < 0 || to < 0 || from === to) return;
    const removed = list.splice(from, 1)[0]; if (!removed) return;
    list.splice(to, 0, removed);
    await Promise.all(list.map((id, position) => supabase.from('dishes').update({ position }).eq('id', id))); await reload();
  }
  async function quickPrice(d: Dish, v: string) {
    const n = Number(v.replace(',', '.')); if (isNaN(n) || n < 0 || n === Number(d.price)) return;
    await run(supabase.from('dishes').update({ price: n, updated_at: new Date().toISOString() }).eq('id', d.id));
    await audit('dish.price', r.id, { dish: d.name, from: d.price, to: n }); toast.success(t('common.saved'));
  }
  async function duplicate(d: Dish) {
    const { id: _id, created_at: _c, updated_at: _u, ...rest } = d;
    await run(supabase.from('dishes').insert({ ...rest, name: `${d.name} (2)`, position: d.position + 1 }));
  }
  const startName = (kind: NameEdit['kind']) => setNameEdit({ kind, name: '', en: '' });
  return <div className="menu-workbench">
    <header className="menu-toolbar flex flex-wrap items-center gap-2 border-b pb-4">
      <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto" role="tablist" aria-label={t('dash.menus')}>
        {data.menus.map(m => <span key={m.id} role="presentation" className="menu-tab-pill" data-active={m.id === menuId}><Button role="tab" variant="ghost" aria-selected={m.id === menuId} onClick={() => { setMenuId(m.id); setSearch(''); }} className="h-9 shrink-0 gap-2 px-3"><BookOpen className="size-4 text-muted-foreground" />{m.name}{!m.published && <span className="size-1.5 rounded-full bg-muted-foreground" />}</Button></span>)}
      </div>
      <div className="menu-view-toggle flex items-center rounded-lg bg-muted p-0.5" role="group">
        <Button variant="ghost" size="icon" className="size-8" aria-label={c.viewList} title={c.viewList} aria-pressed={view === 'list'} data-active={view === 'list'} onClick={() => changeView('list')}><List /></Button>
        <Button variant="ghost" size="icon" className="size-8" aria-label={c.viewCards} title={c.viewCards} aria-pressed={view === 'cards'} data-active={view === 'cards'} onClick={() => changeView('cards')}><LayoutGrid /></Button>
      </div>
      <Button variant="ghost" size="icon" title={t('menu.new')} aria-label={t('menu.new')} onClick={() => startName('menus')}><Plus /></Button>
      <Button variant="ghost" size="icon" title={c.search} aria-label={c.search} aria-expanded={searchOpen} onClick={() => { setSearchOpen(!searchOpen); setSearch(''); }}><Search /></Button>
      <Button variant="ghost" size="icon" title={c.archived} aria-label={c.archived} aria-pressed={showArchived} onClick={() => setShowArchived(!showArchived)} className={showArchived ? 'text-foreground' : 'text-muted-foreground'}><Archive /></Button>
      {menu && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={c.menuActions} title={c.menuActions}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => setNameEdit({ kind: 'menus', id: menu.id, name: menu.name, en: (menu.name_i18n as Record<string,string>)?.['en'] ?? '' })}><Pencil />{c.rename}</DropdownMenuItem>
        <DropdownMenuSeparator /><DropdownMenuItem className="text-destructive" onSelect={() => confirm(t('common.confirmDelete')) && void run(supabase.from('menus').delete().eq('id', menu.id))}><Trash2 />{c.deleteMenu}</DropdownMenuItem>
      </DropdownMenuContent></DropdownMenu>}
    </header>
    {searchOpen && <div className="menu-enter relative mt-4"><Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" /><Input autoFocus aria-label={c.search} placeholder={c.search} value={search} onChange={e => setSearch(e.target.value)} className="pl-10 pr-10" /><Button variant="ghost" size="icon" aria-label={t('common.cancel')} className="absolute right-0 top-0" onClick={() => { setSearchOpen(false); setSearch(''); }}><X /></Button></div>}
    {menu ? <>
      <div className="flex flex-wrap items-center justify-between gap-3 py-5">
        <label className="flex items-center gap-2 text-xs text-muted-foreground"><Switch checked={menu.published} onCheckedChange={published => run(supabase.from('menus').update({ published }).eq('id', menu.id))} />{menu.published ? t('dash.published') : t('dash.unpublished')}</label>
        <Button variant="ghost" onClick={() => startName('categories')}><Plus />{t('menu.newCat')}</Button>
      </div>
      <div key={menu.id} className="menu-enter space-y-5">
        {cats.map((cat, index) => {
          const dishes = visible.filter(d => d.category_id === cat.id);
          if (query && !dishes.length) return null;
          return <Collapsible key={cat.id} open={!!query || !closedCats.includes(cat.id)} onOpenChange={open => setClosedCats(v => open ? v.filter(id => id !== cat.id) : [...v, cat.id])} className="menu-category">
            <header className="flex items-center gap-1 border-b pb-2">
              <CollapsibleTrigger asChild><Button variant="ghost" className="h-auto min-h-10 min-w-0 justify-start gap-2 px-0 text-left"><ChevronDown className={`size-4 shrink-0 text-muted-foreground transition-transform ${closedCats.includes(cat.id) && !query ? '-rotate-90' : ''}`} /><h2 className={`min-w-0 break-words text-base ${cat.name.trim() ? '' : 'font-normal italic text-muted-foreground'}`}>{cat.name.trim() || c.unnamedCategory}</h2><span className="text-xs font-normal tabular-nums text-muted-foreground">{dishes.length}</span></Button></CollapsibleTrigger>
              <div className="ml-auto flex shrink-0 items-center">
                <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" title={c.categoryActions} aria-label={`${c.categoryActions}: ${cat.name.trim() || c.unnamedCategory}`}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => setNameEdit({ kind: 'categories', id: cat.id, name: cat.name, en: (cat.name_i18n as Record<string,string>)?.['en'] ?? '' })}><Pencil />{c.rename}</DropdownMenuItem>
                  <DropdownMenuItem disabled={index === 0} onSelect={() => void moveCat(index,-1)}><ArrowUp />{c.moveUp}</DropdownMenuItem><DropdownMenuItem disabled={index === cats.length-1} onSelect={() => void moveCat(index,1)}><ArrowDown />{c.moveDown}</DropdownMenuItem>
                  <DropdownMenuSeparator /><DropdownMenuItem className="text-destructive" onSelect={() => confirm(t('common.confirmDelete')) && void run(supabase.from('categories').delete().eq('id',cat.id))}><Trash2 />{c.deleteCategory}</DropdownMenuItem>
                </DropdownMenuContent></DropdownMenu>
                <Button variant="ghost" size="sm" aria-label={`${c.newDish}: ${cat.name.trim() || c.unnamedCategory}`} onClick={() => setEdit({ dish:null,cat:cat.id })}><Plus /><span className="hidden sm:inline">{c.newDish}</span></Button>
              </div>
            </header>
            <CollapsibleContent className="menu-optional-content">
              {dishes.length ? <ul key={view} className={view === 'cards' ? 'menu-dish-grid menu-enter' : 'divide-y menu-enter'}>{dishes.map((d, dishIndex) => <li key={d.id} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (drag) void reorder(cat.id,drag,d.id); setDrag(null); }} className={`${view === 'cards' ? 'menu-dish-card' : 'menu-dish-row'} group ${d.archived ? 'opacity-50' : ''} ${drag === d.id ? 'bg-muted' : ''}`}>
                <span draggable onDragStart={e => { e.dataTransfer.setData('text/plain',d.id); setDrag(d.id); }} onDragEnd={() => setDrag(null)} title={c.reorder} className="menu-drag cursor-grab text-muted-foreground"><GripVertical className="size-4" /></span>
                <Button variant="ghost" className="menu-dish-image h-auto p-0" aria-label={`${t('common.edit')}: ${d.name}`} onClick={() => setEdit({dish:d,cat:cat.id})}>{d.image_url ? <img src={d.image_url} alt={d.name} loading="lazy" className="size-14 rounded-lg object-cover" /> : <span className="grid size-14 place-items-center rounded-lg bg-muted"><Utensils className="size-5 text-muted-foreground" /></span>}</Button>
                <Button variant="ghost" className="menu-dish-name h-auto min-w-0 items-start justify-start whitespace-normal px-0 text-left" onClick={() => setEdit({dish:d,cat:cat.id})}><span className="min-w-0"><span className="flex items-center gap-2 text-sm font-semibold">{d.name}{d.featured && <Star className="size-3.5 shrink-0 text-star" />}</span><span className="mt-1 block line-clamp-1 text-xs font-normal text-muted-foreground">{d.description || (d.archived ? t('dish.archived') : '')}</span>{d.promo_price != null && <span className="block text-xs text-st-free">{formatPrice(d.promo_price,lang)}</span>}</span></Button>
                <Input key={`${d.id}-${d.price}`} aria-label={`${c.price}: ${d.name}`} defaultValue={String(d.price)} inputMode="decimal" className="menu-dish-price text-right tabular-nums" onBlur={e => void quickPrice(d,e.target.value)} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} />
                <Switch aria-label={`${t('dish.available')}: ${d.name}`} title={d.available ? t('dish.available') : t('dish.unavailable')} checked={d.available} onCheckedChange={available => run(supabase.from('dishes').update({available}).eq('id',d.id))} />
                <div className="menu-row-actions flex items-center"><Button variant="ghost" size="icon" title={t('common.edit')} aria-label={`${t('common.edit')}: ${d.name}`} onClick={() => setEdit({dish:d,cat:cat.id})}><Pencil /></Button><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" title={c.options} aria-label={`${c.options}: ${d.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => void duplicate(d)}><Copy />{t('common.duplicate')}</DropdownMenuItem><DropdownMenuItem onSelect={() => void run(supabase.from('dishes').update({archived:!d.archived}).eq('id',d.id))}>{d.archived ? <ArchiveRestore /> : <Archive />}{d.archived ? t('common.restore') : t('common.archive')}</DropdownMenuItem>
                  <DropdownMenuItem disabled={dishIndex === 0} onSelect={() => { const previous=dishes[dishIndex-1]; if(previous) void reorder(cat.id,d.id,previous.id); }}><ArrowUp />{c.moveUp}</DropdownMenuItem><DropdownMenuItem disabled={dishIndex === dishes.length-1} onSelect={() => { const next=dishes[dishIndex+1]; if(next) void reorder(cat.id,d.id,next.id); }}><ArrowDown />{c.moveDown}</DropdownMenuItem>
                  <DropdownMenuSeparator /><DropdownMenuItem className="text-destructive" onSelect={() => confirm(t('common.confirmDelete')) && void run(supabase.from('dishes').delete().eq('id',d.id))}><Trash2 />{t('common.delete')}</DropdownMenuItem>
                </DropdownMenuContent></DropdownMenu></div>
              </li>)}</ul> : <div className="flex items-center justify-between gap-3 py-6 text-sm text-muted-foreground"><span>{t('menu.noDishes')}</span><Button variant="ghost" size="icon" aria-label={c.newDish} onClick={() => setEdit({dish:null,cat:cat.id})}><Plus /></Button></div>}
            </CollapsibleContent>
          </Collapsible>;
        })}
        {!cats.length && <div className="menu-empty"><Utensils className="size-7" /><p>{c.noCats}</p><Button variant="ghost" onClick={() => startName('categories')}><Plus />{t('menu.newCat')}</Button></div>}
        {query && !visible.some(d => cats.some(cat => cat.id===d.category_id)) && <div className="menu-empty"><Search className="size-6" /><p>{c.noResults}</p></div>}
      </div>
    </> : <div className="menu-empty"><BookOpen className="size-8" /><p>{c.noMenus}</p><Button variant="ghost" onClick={() => startName('menus')}><Plus />{t('menu.new')}</Button></div>}
    <Dialog open={!!nameEdit} onOpenChange={open => !open && !busy && setNameEdit(null)}><DialogContent className="menu-name-dialog max-w-md" aria-describedby={undefined}><DialogHeader><DialogTitle>{nameEdit?.kind === 'menus' ? c.menuName : c.categoryName}</DialogTitle></DialogHeader><form onSubmit={saveName} className="space-y-4"><div className="space-y-2"><Label htmlFor="menu-item-name">{t('f.name')}</Label><Input id="menu-item-name" autoFocus required value={nameEdit?.name ?? ''} onChange={e => setNameEdit(v => v ? {...v,name:e.target.value} : v)} /></div><MenuOptionalSection key={`${nameEdit?.kind}-${nameEdit?.id ?? 'new'}`} title={c.translations} icon={Languages} filled={!!nameEdit?.en}><div className="space-y-2"><Label htmlFor="menu-item-en">{c.nameEn}</Label><Input id="menu-item-en" value={nameEdit?.en ?? ''} onChange={e => setNameEdit(v => v ? {...v,en:e.target.value} : v)} /></div></MenuOptionalSection><footer className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setNameEdit(null)} disabled={busy}>{t('common.cancel')}</Button><Button type="submit" variant="ghost" disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Plus />}{busy ? c.saving : nameEdit?.id ? t('common.save') : nameEdit?.kind === 'menus' ? c.createMenu : c.createCategory}</Button></footer></form></DialogContent></Dialog>
    <DishDialog open={!!edit} dish={edit?.dish ?? null} defaultCategoryId={edit?.cat ?? ''} cats={cats} restaurantId={r.id} onClose={() => setEdit(null)} onSaved={reload} />
  </div>;
}
