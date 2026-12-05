import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Armchair, Layers, Plus, Search, Pencil, Trash2, Circle, Square, RectangleHorizontal, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { canAccess } from '@/lib/team-rules';
import { useRoomPageCopy } from '@/lib/i18n';
import { todayStr } from '@/lib/reservations';
import { useResData } from './data';

type Kind = 'table' | 'zone';
const blank = { name: '', zone: 'none', min: 1, seats: 4, max: 4, shape: 'square', online: true, active: true };

export function RoomSetupDialog({ initial, onClose }: { initial: Kind | 'manage'; onClose: () => void }) {
  const c = useRoomPageCopy();
  const { r, tables, zones } = useResData(todayStr());
  const qc = useQueryClient();
  const [kind, setKind] = useState<Kind>(initial === 'zone' ? 'zone' : 'table');
  const [editing, setEditing] = useState<string | null>(initial === 'manage' ? null : 'new');
  const [form, setForm] = useState(blank);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const allowed = canAccess(r.role, r.permissions, 'room_edit');
  const rows = kind === 'table' ? tables.map(t => ({ id: t.id, name: t.label, sub: `${t.seats} ${c.seats.toLowerCase()} · ${zones.find(z => z.id === t.zone_id)?.name ?? c.noZone}`, active: t.active, online: t.online })) : zones.map(z => ({ id: z.id, name: z.name, sub: `${tables.filter(t => t.zone_id === z.id).length} ${c.tables.toLowerCase()}`, active: z.active, online: z.online }));
  const filtered = rows.filter(row => `${row.name} ${row.sub}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  function edit(id: string) {
    setDeleting(false);
    if (id === 'new') { setForm(blank); setEditing(id); return; }
    const table = tables.find(t => t.id === id);
    const zone = zones.find(z => z.id === id);
    if (kind === 'table' && table) setForm({ name: table.label, zone: table.zone_id ?? 'none', min: table.min_seats, seats: table.seats, max: table.max_seats, shape: table.shape, online: table.online, active: table.active });
    else if (zone) setForm({ ...blank, name: zone.name, online: zone.online, active: zone.active });
    setEditing(id);
  }
  async function save(remove = false) {
    if (!allowed || !editing || busy) return;
    if (!remove && !form.name.trim()) return;
    if (!remove && kind === 'table' && (!Number.isInteger(form.min) || !Number.isInteger(form.seats) || !Number.isInteger(form.max) || form.min < 1 || form.min > form.seats || form.seats > form.max)) {
      toast.error(c.invalid);
      return;
    }
    setBusy(true);
    let error;
    if (kind === 'zone') {
      const row = { name: form.name.trim(), online: form.online, active: form.active };
      const result = remove ? await supabase.from('zones').delete().eq('id', editing).eq('restaurant_id', r.id) : editing === 'new' ? await supabase.from('zones').insert({ ...row, restaurant_id: r.id, position: zones.length }) : await supabase.from('zones').update(row).eq('id', editing).eq('restaurant_id', r.id);
      error = result.error;
    } else {
      const row = { label: form.name.trim(), zone_id: form.zone === 'none' ? null : form.zone, min_seats: form.min, seats: form.seats, max_seats: form.max, shape: form.shape, online: form.online, active: form.active };
      const result = remove ? await supabase.from('dining_tables').delete().eq('id', editing).eq('restaurant_id', r.id) : editing === 'new' ? await supabase.from('dining_tables').insert({ ...row, restaurant_id: r.id, position: tables.length, x: 50 + (tables.length % 4) * 150, y: 50 + Math.floor(tables.length / 4) * 140, w: form.shape === 'rect' ? 140 : 80, h: 80 }) : await supabase.from('dining_tables').update(row).eq('id', editing).eq('restaurant_id', r.id);
      error = result.error;
    }
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await Promise.all([qc.invalidateQueries({ queryKey: ['tables', r.id] }), qc.invalidateQueries({ queryKey: ['zones', r.id] })]);
    toast.success(c.saved);
    setEditing(null); setDeleting(false);
  }
  return <Dialog open onOpenChange={o => !o && onClose()}><DialogContent className="room-setup-dialog max-w-lg">
    <DialogHeader><DialogTitle className="flex items-center gap-2 pr-8"><Layers className="h-4 w-4 text-muted-foreground" />{editing ? kind === 'table' ? editing === 'new' ? c.addTable : c.editTable : editing === 'new' ? c.addZone : c.editZone : c.manage}</DialogTitle></DialogHeader>
    {!editing ? <>
      <div className="flex items-center justify-between gap-2"><div className="room-segment" role="tablist">{(['table', 'zone'] as const).map(k => <Button key={k} variant="ghost" size="sm" role="tab" aria-selected={kind === k} onClick={() => { setKind(k); setSearch(''); }}>{k === 'table' ? <Armchair /> : <Layers />}{k === 'table' ? c.tables : c.zones}<span className="text-muted-foreground">{k === 'table' ? tables.length : zones.length}</span></Button>)}</div><Button variant="ghost" size="icon" title={kind === 'table' ? c.addTable : c.addZone} aria-label={kind === 'table' ? c.addTable : c.addZone} disabled={!allowed} onClick={() => edit('new')}><Plus className="h-4 w-4" /></Button></div>
      <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="pl-9" placeholder={c.search} aria-label={c.search} value={search} onChange={e => setSearch(e.target.value)} /></div>
      <div className="room-setup-list">{filtered.length ? filtered.map(row => <Button key={row.id} variant="ghost" className="!h-auto w-full justify-start gap-3 !px-2 !py-3" onClick={() => edit(row.id)} disabled={!allowed}>{kind === 'table' ? <Armchair className="h-4 w-4 text-muted-foreground" /> : <Layers className="h-4 w-4 text-muted-foreground" />}<span className="min-w-0 flex-1 text-left"><span className="block truncate text-sm">{row.name}</span><span className="block truncate text-xs text-muted-foreground">{row.sub}</span></span>{!row.active && <span className="text-xs text-muted-foreground">{c.active}: —</span>}<Pencil className="h-3.5 w-3.5 text-muted-foreground" /></Button>) : <p className="py-10 text-center text-sm text-muted-foreground">{search ? c.noResults : c.empty}</p>}</div>
    </> : <form key={`${kind}-${editing}`} className="space-y-5" onSubmit={e => { e.preventDefault(); void save(); }}>
      <div className="space-y-2"><Label htmlFor="room-item-name">{kind === 'table' ? c.label : c.name}</Label><Input id="room-item-name" autoFocus required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
      {kind === 'table' && <>
        <div className="space-y-2"><Label>{c.zone}</Label><Select value={form.zone} onValueChange={zone => setForm({ ...form, zone })}><SelectTrigger aria-label={c.zone}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">{c.noZone}</SelectItem>{zones.map(z => <SelectItem key={z.id} value={z.id}>{z.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="grid grid-cols-3 gap-3">{(['min', 'seats', 'max'] as const).map(key => <div key={key} className="space-y-2"><Label htmlFor={`room-${key}`}>{key === 'seats' ? c.ideal : c[key]}</Label><Input id={`room-${key}`} type="number" min={1} required value={form[key]} onChange={e => setForm({ ...form, [key]: Number(e.target.value) })} /></div>)}</div>
        <div className="space-y-2"><Label>{c.shape}</Label><div className="grid grid-cols-3 gap-2">{([['round', Circle, c.round], ['square', Square, c.square], ['rect', RectangleHorizontal, c.rect]] as const).map(([shape, Icon, label]) => <Button key={shape} type="button" variant="ghost" className="!h-14 flex-col gap-1 text-xs" aria-pressed={form.shape === shape} onClick={() => setForm({ ...form, shape })}><Icon className="h-4 w-4" />{label}</Button>)}</div></div>
      </>}
      <div className="grid grid-cols-2 gap-4 border-t pt-4">{(['online', 'active'] as const).map(key => <Label key={key} className="flex items-center justify-between gap-2 text-xs">{c[key]}<Switch checked={form[key]} disabled={!allowed || busy} onCheckedChange={value => setForm({ ...form, [key]: value })} /></Label>)}</div>
      {deleting && <p className="text-sm text-destructive" role="alert">{c.confirmDelete}</p>}
      <div className="flex items-center gap-2 border-t pt-4">{editing !== 'new' && <Button type="button" variant="ghost" size="icon" className="text-destructive" disabled={busy} aria-label={c.delete} title={c.delete} onClick={() => setDeleting(!deleting)}><Trash2 className="h-4 w-4" /></Button>}<Button type="button" variant="ghost" className="ml-auto" disabled={busy} onClick={() => { setEditing(null); setDeleting(false); }}>{c.cancel}</Button>{deleting ? <Button type="button" variant="destructive" disabled={busy} onClick={() => void save(true)}>{c.delete}</Button> : <Button type="submit" variant="secondary" disabled={!allowed || busy || !form.name.trim()}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{busy ? c.saving : c.save}</Button>}</div>
    </form>}
  </DialogContent></Dialog>;
}