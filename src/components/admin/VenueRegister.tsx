import { useEffect, useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Check, Copy, Flag, NotebookPen, BadgeCheck, Link2, Maximize2, Minimize2, Plus, RefreshCw, Search, ArrowUpDown } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { supabase } from '@/integrations/supabase/client';
import type { Restaurant } from '@/lib/restaurant';
import type { Database } from '@/integrations/supabase/types';
import { useI18n, useVenueCopy } from '@/lib/i18n';
import { hasPaidAccess } from '@/lib/billing-rules';
import { allocateRevenue, isActiveRegisterSubscription, missingTableIds, validDeviceCount } from '@/lib/venue-register';
import { getVenueRevenues } from '@/utils/venue-register.functions';

type Subscription = Database['public']['Tables']['account_subscriptions']['Row'];
export function VenueRegister({ venues, subscriptions }: { venues: Restaurant[]; subscriptions: Subscription[] }) {
 const c = useVenueCopy(); const { lang } = useI18n(); const qc = useQueryClient();
 const revenueFn = useServerFn(getVenueRevenues);
 const [full, setFull] = useState(false); const [search, setSearch] = useState(''); const [marked, setMarked] = useState(false); const [onlyActive, setOnlyActive] = useState(false);
 const [sort, setSort] = useState<{ key: 'name' | 'created_at' | 'city'; desc: boolean }>({ key: 'created_at', desc: true });
 const [busy, setBusy] = useState<string | null>(null);
 useEffect(() => { if (!full) return; const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setFull(false); }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, [full]);
 const resources = useQuery({ queryKey: ['admin-register'], queryFn: async () => {
  const [tables, links, devices, records, users] = await Promise.all([
   supabase.from('dining_tables').select('id,restaurant_id,label,active,position').order('position'),
   supabase.from('table_links').select('id,restaurant_id,table_id,token'),
   supabase.from('restaurant_devices').select('*'),
   supabase.from('admin_venue_records').select('*'), supabase.rpc('admin_venue_usernames'),
  ]);
  for (const result of [tables, links, devices, records, users]) if (result.error) throw new Error(result.error.message);
  return { tables: tables.data ?? [], links: links.data ?? [], devices: devices.data ?? [], records: records.data ?? [], users: users.data ?? [] };
 } });
 const revenues = useQuery({ queryKey: ['admin-venue-revenues'], queryFn: () => revenueFn(), staleTime: 300000, retry: false });
 const data = resources.data;
 const rows = useMemo(() => venues.filter(r => {
  const user = data?.users.find(u => u.user_id === r.created_by)?.username ?? '';
  const live = subscriptions.find(s => s.user_id === r.created_by && isActiveRegisterSubscription(s));
  if (onlyActive && !live) return false;
  return (!marked || data?.records.find(n => n.restaurant_id === r.id)?.needs_review) && `${r.name} ${r.slug} ${r.address ?? ''} ${r.postal_code ?? ''} ${r.city ?? ''} ${user}`.toLowerCase().includes(search.toLowerCase());
 }).sort((a,b) => (a[sort.key] ?? '').localeCompare(b[sort.key] ?? '', lang) * (sort.desc ? -1 : 1)), [venues, data, marked, onlyActive, subscriptions, search, sort, lang]);
 async function copy(url: string) { try { await navigator.clipboard.writeText(url); toast.success(c.copied); } catch { toast.error(c.error); } }
 async function saveRecord(id: string, patch: { notes?: string; needs_review?: boolean }) {
  const { error } = await supabase.rpc('admin_update_venue_record', { _restaurant_id: id, ...(patch.notes !== undefined ? { _notes: patch.notes } : {}), ...(patch.needs_review !== undefined ? { _needs_review: patch.needs_review } : {}) });
  if (error) { toast.error(c.error); throw error; }
  await qc.invalidateQueries({ queryKey: ['admin-register'] });
 }
 async function saveLocation(r: Restaurant, field: 'address' | 'postal_code' | 'city', value: string) {
  if (value.trim() === (r[field] ?? '')) return;
  const next = { address: r.address ?? '', postal_code: r.postal_code ?? '', city: r.city ?? '', [field]: value };
  const { error } = await supabase.rpc('admin_update_venue_location', { _restaurant_id: r.id, _address: next.address, _postal_code: next.postal_code, _city: next.city });
  if (error) { toast.error(c.error); return; }
  toast.success(c.saved); await qc.invalidateQueries({ queryKey: ['admin-restaurants'] });
 }
 async function saveDevices(id: string, input: HTMLInputElement) {
  const count = Number(input.value); const old = data?.devices.find(d => d.restaurant_id === id);
  if (!input.value.trim() || !validDeviceCount(count)) { toast.error(c.devicesInvalid); input.value = String(old?.devices_count ?? 0); return; }
  if (count === (old?.devices_count ?? 0)) return;
  const { error } = await supabase.from('restaurant_devices').upsert({ restaurant_id: id, devices_count: count, all_working: old?.all_working ?? false, updated_at: new Date().toISOString() });
  if (error) { toast.error(c.error); input.value = String(old?.devices_count ?? 0); return; }
  toast.success(c.saved); await Promise.all([qc.invalidateQueries({ queryKey: ['admin-register'] }), qc.invalidateQueries({ queryKey: ['admin-devices'] }), qc.invalidateQueries({ queryKey: ['admin-alerts'] })]);
 }
 async function generate(id: string) {
  setBusy(id);
  try { const { data: n, error } = await supabase.rpc('admin_create_missing_table_links', { _restaurant_id: id }); if (error) throw error;
   toast.success(n ? `${n} ${c.linksCreated}` : c.noMissing); await qc.invalidateQueries({ queryKey: ['admin-register'] }); await qc.invalidateQueries({ queryKey: ['admin-links', id] });
  } catch { toast.error(c.error); } finally { setBusy(null); }
 }
 const date = (value: string | null) => value ? new Date(value).toLocaleDateString(lang === 'pt' ? 'pt-PT' : 'en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' }) : '—';
 const heads = [c.name,c.username,c.address,c.postal,c.city,c.tableLinks,c.menuLink,c.tables,c.devices,c.created,c.ends,c.active,c.revenue,c.notes,c.actions];
 const weights = [11,7,12,6,7,12,4,4,4,6,6,4,7,4,5]; const total = weights.reduce((a,b) => a+b,0);
 return <div className={`venue-register ${full ? 'is-fullscreen' : ''}`}>
  <header className="venue-register-toolbar">
   <div className="flex items-center gap-2"><h2 className="text-sm font-semibold">{c.register}</h2><span className="text-xs text-muted-foreground">{rows.length}</span></div>
   <label className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input aria-label={c.search} placeholder={c.search} value={search} onChange={e=>setSearch(e.target.value)} className="pl-9"/></label>
   <Button size="sm" variant="ghost" aria-pressed={marked} onClick={()=>setMarked(v=>!v)}><Flag className={marked ? 'text-primary' : ''}/><span className="hidden sm:inline">{marked ? c.marked : c.all}</span></Button>
   <Button size="sm" variant="ghost" aria-pressed={onlyActive} onClick={()=>setOnlyActive(v=>!v)}><BadgeCheck className={onlyActive ? 'text-primary' : ''}/><span className="hidden sm:inline">{onlyActive ? c.onlyActive : c.anySub}</span></Button>
   <Button asChild size="sm" variant="ghost"><Link to="/dashboard/new"><Plus/><span className="hidden sm:inline">{c.newSpace}</span></Link></Button>
   <Button size="icon" variant="ghost" title={c.refresh} aria-label={c.refresh} onClick={()=>{ resources.refetch(); revenues.refetch(); }}><RefreshCw className={revenues.isFetching ? 'animate-spin' : ''}/></Button>
   <Button size="icon" variant="ghost" title={full ? c.exit : c.fullscreen} aria-label={full ? c.exit : c.fullscreen} onClick={()=>setFull(v=>!v)}>{full ? <Minimize2/> : <Maximize2/>}</Button>
  </header>
  {resources.isError && <p role="alert" className="p-4 text-sm text-destructive">{c.error}<Button variant="ghost" onClick={()=>resources.refetch()}><RefreshCw/></Button></p>}
  <div className="venue-sheet-scroll">
   <table className="venue-sheet" aria-label={c.register}>
    <colgroup>{weights.map((w,i)=><col key={i} style={{width: `${w/total*100}%`}}/>)}</colgroup>
    <thead><tr>{heads.map((h,i)=><th key={h} scope="col">{[0,4,9].includes(i) ? <Button variant="ghost" onClick={()=>{ const key = i===0?'name':i===4?'city':'created_at'; setSort(v=>({key,desc: v.key===key ? !v.desc : false})); }} className="sheet-sort">{h}<ArrowUpDown className="size-3"/></Button> : i===13 ? <span title={c.notes}><NotebookPen className="mx-auto size-3.5"/><span className="sr-only">{c.notes}</span></span> : <span title={i===12 ? c.revenueHint : undefined}>{h}</span>}</th>)}</tr></thead>
    <tbody>{rows.map(r=>{
     const tables = data?.tables.filter(t=>t.restaurant_id===r.id && t.active) ?? []; const links = data?.links.filter(l=>l.restaurant_id===r.id) ?? [];
     const record = data?.records.find(n=>n.restaurant_id===r.id); const dev = data?.devices.find(d=>d.restaurant_id===r.id);
     const subs = subscriptions.filter(s=>s.user_id===r.created_by && s.environment==='live');
     const activeSub = subs.find(s=>isActiveRegisterSubscription(s));
     const sub = activeSub ?? subs.find(s=>hasPaidAccess(s.status,s.current_period_end)); const latest = sub ?? subs[0];
     const paid = !!activeSub; const end = latest?.current_period_end ?? r.trial_ends_at;
     const accountVenues = venues.filter(v=>v.created_by===r.created_by).map(v=>v.id);
     const cents = r.created_by ? revenues.data?.[r.created_by] ?? (subs.length === 0 && revenues.isSuccess ? 0 : null) : 0;
     const share = cents == null ? null : allocateRevenue(cents, accountVenues)[r.id] ?? 0;
     const missing = missingTableIds(tables,links).length;
     return <tr key={r.id} className={record?.needs_review ? 'needs-review' : ''}>
      <td><Link className="font-semibold hover:text-primary" to="/admin/restaurants/$id" params={{id:r.id}}>{r.name}</Link></td>
      <td>{data?.users.find(u=>u.user_id===r.created_by)?.username ?? '—'}</td>
      {(['address','postal_code','city'] as const).map(k=><EditCell key={k} value={r[k] ?? ''} label={`${k==='address'?c.address:k==='city'?c.city:c.postal} ${r.name}`} hint={c.dblEdit} onSave={v=>saveLocation(r,k,v)}/>)}
      <td><div className="sheet-table-links">{tables.map(t=>{const link=links.find(l=>l.table_id===t.id); return <Button key={t.id} size="sm" variant="ghost" disabled={!link} title={link ? `${c.copyTable} ${t.label}` : `${t.label} · ${c.missing}`} aria-label={`${c.copyTable} ${t.label}`} onClick={()=>{if(link) copy(`https://crumb.pt/r/${r.slug}?t=${link.token}&src=nfc`);}}><span>{t.label}</span><Copy/></Button>;})}{!tables.length && '—'}</div></td>
      <td><Button size="sm" variant="ghost" aria-label={`${c.general} ${r.name}`} title={`crumb.pt/r/${r.slug}`} onClick={()=>copy(`https://crumb.pt/r/${r.slug}`)}><Copy/><span className="sr-only">{c.menuLink}</span></Button></td>
      <td className="tabular-nums">{tables.length}</td>
      <td><input key={dev?.devices_count ?? 0} className="sheet-input sheet-device" aria-label={`${c.devices} ${r.name}`} title={c.deviceHint} type="number" min="0" step="1" defaultValue={dev?.devices_count ?? 0} onBlur={e=>void saveDevices(r.id,e.currentTarget)} onKeyDown={e=>{if(e.key==='Enter') e.currentTarget.blur();}}/></td>
      <td className="tabular-nums">{date(r.created_at)}</td><td className="tabular-nums" title={end ?? (sub ? c.noEnd : c.pending)}>{date(end)}</td>
      <td><span title={paid ? c.active : c.noSubscription} aria-label={paid ? c.active : c.noSubscription}>{paid ? <Check className="mx-auto size-4 text-primary"/> : <span className="text-muted-foreground">—</span>}</span></td>
      <td className="tabular-nums" title={share===null ? c.revenueUnavailable : accountVenues.length>1 ? c.shared : c.revenueHint}>{revenues.isPending ? '…' : share===null ? '—' : new Intl.NumberFormat(lang==='pt'?'pt-PT':'en-GB',{style:'currency',currency:'EUR'}).format(share/100)}</td>
      <td className="text-center"><RegisterNotes value={record?.notes ?? ''} label={`${c.notes} ${r.name}`} onSave={async value=>{await saveRecord(r.id,{notes:value});toast.success(c.saved);}}/></td>
      <td><div className="flex flex-wrap justify-center gap-1"><Button size="icon" variant="ghost" disabled={!missing || busy===r.id} title={`${c.generate} (${missing})`} aria-label={`${c.generate} ${r.name}`} onClick={()=>generate(r.id)}><Link2/></Button><Button size="icon" variant="ghost" aria-pressed={!!record?.needs_review} title={record?.needs_review ? c.reviewed : c.review} aria-label={`${c.review} ${r.name}`} className={record?.needs_review ? 'text-primary' : ''} onClick={()=>void saveRecord(r.id,{needs_review:!record?.needs_review}).catch(()=>{})}><Flag/></Button></div></td>
     </tr>;
    })}</tbody>
   </table>
   {!rows.length && <p className="p-10 text-center text-sm text-muted-foreground">{resources.isPending ? c.loading : c.noRows}</p>}
  </div>
 </div>;
}

function RegisterNotes({ value, label, onSave }: { value: string; label: string; onSave: (v: string) => Promise<void> }) {
 const [open, setOpen] = useState(false);
 const [draft, setDraft] = useState(value);
 const [saving, setSaving] = useState(false);
 async function changeOpen(next: boolean) {
  if (saving) return;
  if (next) { setDraft(value); setOpen(true); return; }
  if (draft === value) { setOpen(false); return; }
  setSaving(true);
  try { await onSave(draft); setOpen(false); } catch { /* Keep the editable draft open when saving fails. */ }
  finally { setSaving(false); }
 }
 return <Popover open={open} onOpenChange={next=>void changeOpen(next)}>
  <PopoverTrigger asChild><Button size="icon" variant="ghost" className="relative" aria-label={label} title={label}><NotebookPen/>{value.trim() && <span className="absolute right-1 top-1 size-2 rounded-full bg-destructive" />}</Button></PopoverTrigger>
  <PopoverContent className="w-72 p-2"><p className="mb-1.5 px-1 text-xs font-semibold">{label}</p><textarea autoFocus disabled={saving} className="sheet-input min-h-28 w-full rounded-md border p-2 text-sm" aria-label={label} value={draft} onChange={e=>setDraft(e.target.value)}/></PopoverContent>
 </Popover>;
}

function EditCell({ value, label, hint, onSave }: { value: string; label: string; hint: string; onSave: (v: string) => Promise<void> }) {
 const [edit, setEdit] = useState(false);
 if (!edit) return <td title={hint} onDoubleClick={()=>setEdit(true)} className="cursor-text select-none">{value || '—'}</td>;
 return <td><input autoFocus aria-label={label} defaultValue={value} className="sheet-input w-full" onBlur={e=>{const v=e.currentTarget.value; setEdit(false); void onSave(v);}} onKeyDown={e=>{ if(e.key==='Enter') e.currentTarget.blur(); if(e.key==='Escape'){ e.currentTarget.value=value; e.currentTarget.blur(); } }}/></td>;
}
