import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Circle, Square, RectangleHorizontal, RotateCw, Copy, Trash2, Undo2, Redo2, ZoomIn, ZoomOut, Save, Users, Clock, Grid3x3, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useRestaurant } from "@/lib/restaurant";
import { canAccess } from "@/lib/team-rules";
import { useResData, useTablesWithUndeliveredOrders } from "./data";
import { TableOrderDialog, TableOrdersList } from "./TableOrderDialog";
import { ChefHat } from "lucide-react";
import { hhmm, tableState, type ResStatus } from "@/lib/reservations";

type Item = { id: string; kind: "table" | "decor"; type: string; label: string; seats: number; x: number; y: number; w: number; h: number; rotation: number; color: string | null };
const DECOR = [["wall", "Parede", 200, 12], ["door", "Porta", 70, 12], ["window", "Janela", 100, 8], ["bar", "Balcão", 220, 50], ["pillar", "Pilar", 30, 30], ["plant", "Planta", 36, 36]] as const;
const NO_ZONE = "__none";
const STATE_BG = { free: "var(--st-free)", reserved: "var(--st-reserved)", seated: "var(--st-seated)", late: "var(--st-reserved)" } as const;
const STATE_LABEL = { free: "Livre", reserved: "Reservada", seated: "Ocupada", late: "Atrasada" } as const;

function Chairs({ it, bg }: { it: Item; bg: string }) {
  const n = Math.min(it.seats, 16); const out: React.CSSProperties[] = [];
  if (it.type === "round") {
    const rx = it.w / 2 + 6, ry = it.h / 2 + 6;
    for (let i = 0; i < n; i++) { const a = (2 * Math.PI * i) / n - Math.PI / 2; out.push({ left: it.w / 2 + rx * Math.cos(a) - 7, top: it.h / 2 + ry * Math.sin(a) - 4, width: 14, height: 8, transform: `rotate(${(a * 180) / Math.PI + 90}deg)` }); }
  } else {
    const horiz = it.w >= it.h; const a = Math.ceil(n / 2), b = n - a; const len = horiz ? it.w : it.h;
    const place = (k: number, cnt: number, side: 0 | 1) => { const pos = (len * (k + 1)) / (cnt + 1); return horiz ? { left: pos - 8, top: side ? it.h + 3 : -9, width: 16, height: 6 } : { top: pos - 8, left: side ? it.w + 3 : -9, width: 6, height: 16 }; };
    for (let k = 0; k < a; k++) out.push(place(k, a, 0)); for (let k = 0; k < b; k++) out.push(place(k, b, 1));
  }
  return <>{out.map((st, i) => <span key={i} className="pointer-events-none absolute rounded-full" style={{ ...st, background: bg, opacity: 0.55 }} />)}</>;
}

function chip(st: ReturnType<typeof tableState> | null, now: number) {
  if (!st) return null;
  if (st.seated) { const m = Math.round((Date.parse(st.seated.ends_at) - now) / 60000); return m >= 0 ? `${m}m` : `+${-m}m`; }
  if (st.next) return hhmm(st.next.starts_at);
  return null;
}

export function FloorPlan({ date, live: operational, onBook, fullscreen = false }: { date: string; live: boolean; onBook: (tableId: string) => void; fullscreen?: boolean }) {
  const { restaurant } = useRestaurant();
  const canEditRoom = canAccess(restaurant.role, restaurant.permissions, "room_edit");
  const live = operational || !canEditRoom;
  const { r, zones, tables, res } = useResData(date);
  const pendingOrderTables = useTablesWithUndeliveredOrders(r.id);
  const qc = useQueryClient();
  const [zoneId, setZoneId] = useState<string>("");
  // Tables can live outside any zone, so the plan works with no zones at all.
  const orphans = tables.some((t) => !t.zone_id);
  const zone = zoneId === NO_ZONE ? undefined : zones.find((z) => z.id === zoneId) ?? (orphans && !zones.length ? undefined : zones[0]);
  const showNoZone = orphans || !zones.length;
  const [items, setItems] = useState<Item[]>([]);
  const [size, setSize] = useState({ w: 1000, h: 700 });
  const [hist, setHist] = useState<{ past: Item[][]; future: Item[][] }>({ past: [], future: [] });
  const [sel, setSel] = useState<string[]>([]);
  const [zoom, setZoom] = useState(0.8);
  const [snap, setSnap] = useState(true);
  const [statusColors, setStatusColors] = useState(fullscreen);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  const [deleted, setDeleted] = useState<string[]>([]);
  const [dirty, setDirty] = useState(false);
  const drag = useRef<{ mode: "move" | "resize"; sx: number; sy: number; orig: Item[] } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (dirty) return;
    const t: Item[] = tables.filter((t) => (t.zone_id ?? null) === (zone?.id ?? null)).map((t) => ({ id: t.id, kind: "table", type: t.shape, label: t.label, seats: t.seats, x: t.x, y: t.y, w: t.w, h: t.h, rotation: t.rotation, color: t.color }));
    const d = (zone && Array.isArray(zone.decor) ? zone.decor : []) as Item[];
    setItems([...t, ...d.map((x) => ({ ...x, kind: "decor" as const }))]);
    setSize(zone ? { w: zone.width, h: zone.height } : { w: Math.max(1000, ...t.map((i) => i.x + i.w + 80)), h: Math.max(700, ...t.map((i) => i.y + i.h + 80)) });
  }, [zone?.id, zone?.decor, tables, dirty]);

  // fit to width on mount
  useEffect(() => { const w = box.current?.clientWidth; if (w) setZoom(Math.min(1, Math.max(0.3, (w - 8) / (zone?.width ?? 1000)))); }, [zone?.id]);

  const commit = (next: Item[]) => { setHist((h) => ({ past: [...h.past.slice(-50), items], future: [] })); setItems(next); setDirty(true); };
  const undo = () => { const p = hist.past.at(-1); if (!p) return; setHist({ past: hist.past.slice(0, -1), future: [items, ...hist.future] }); setItems(p); };
  const redo = () => { const f = hist.future[0]; if (!f) return; setHist({ past: [...hist.past, items], future: hist.future.slice(1) }); setItems(f); };
  const g = (v: number) => (snap ? Math.round(v / 10) * 10 : Math.round(v));
  const selected = items.filter((i) => sel.includes(i.id));
  const selectedItem = selected[0];
  const update = (patch: Partial<Item>) => commit(items.map((i) => (sel.includes(i.id) ? { ...i, ...patch } : i)));

  function addTable(shape: string) {
    const n = items.filter((i) => i.kind === "table").length + 1;
    const w = shape === "rect" ? 140 : 80;
    commit([...items, { id: `new-${crypto.randomUUID()}`, kind: "table", type: shape, label: String(tables.length + n), seats: shape === "rect" ? 6 : 4, x: 40, y: 40, w, h: 80, rotation: 0, color: null }]);
  }
  function addDecor(type: string, w: number, h: number, label: string) {
    commit([...items, { id: crypto.randomUUID(), kind: "decor", type, label, seats: 0, x: 60, y: 60, w, h, rotation: 0, color: null }]);
  }
  function duplicate() {
    const copies = selected.map((i) => ({ ...i, id: i.kind === "table" ? `new-${crypto.randomUUID()}` : crypto.randomUUID(), x: i.x + 20, y: i.y + 20, label: i.kind === "table" ? `${i.label}b` : i.label }));
    commit([...items, ...copies]); setSel(copies.map((c) => c.id));
  }
  function remove() {
    setDeleted([...deleted, ...selected.filter((i) => i.kind === "table" && !i.id.startsWith("new-")).map((i) => i.id)]);
    commit(items.filter((i) => !sel.includes(i.id))); setSel([]);
  }
  async function save() {
    if (live) return;
    const ts = items.filter((i) => i.kind === "table");
    for (const t of ts) {
      const row = { label: t.label, seats: t.seats, max_seats: Math.max(t.seats, tables.find((x) => x.id === t.id)?.max_seats ?? t.seats), shape: t.type, x: t.x, y: t.y, w: t.w, h: t.h, rotation: t.rotation, color: t.color, zone_id: zone?.id ?? null };
      const { error } = t.id.startsWith("new-")
        ? await supabase.from("dining_tables").insert({ ...row, restaurant_id: r.id, min_seats: 1 })
        : await supabase.from("dining_tables").update(row).eq("id", t.id);
      if (error) {
        toast.error(error.message);
        return;
      }
    }
    if (deleted.length) {
      const { error } = await supabase.from("dining_tables").delete().in("id", deleted);
      if (error) {
        toast.error(error.message);
        return;
      }
    }
    const decor = items.filter((i) => i.kind === "decor").map(({ kind: _k, ...d }) => d);
    if (zone) {
      const { error } = await supabase.from("zones").update({ decor, width: size.w, height: size.h }).eq("id", zone.id);
      if (error) {
        toast.error(error.message);
        return;
      }
    }
    setDeleted([]); setDirty(false); setHist({ past: [], future: [] });
    qc.invalidateQueries({ queryKey: ["zones", r.id] }); qc.invalidateQueries({ queryKey: ["tables", r.id] });
    toast.success("Planta guardada");
  }

  function down(e: React.PointerEvent, it: Item, mode: "move" | "resize") {
    e.stopPropagation();
    if (live) { setSel([it.id]); return; }
    const ids = e.shiftKey ? (sel.includes(it.id) ? sel : [...sel, it.id]) : sel.includes(it.id) ? sel : [it.id];
    setSel(ids);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { mode, sx: e.clientX, sy: e.clientY, orig: items };
  }
  function move(e: React.PointerEvent) {
    const d = drag.current; if (!d || live) return;
    const dx = (e.clientX - d.sx) / zoom, dy = (e.clientY - d.sy) / zoom;
    setItems(d.orig.map((i) => {
      if (!sel.includes(i.id)) return i;
      if (d.mode === "resize") return { ...i, w: Math.max(20, g(i.w + dx)), h: Math.max(8, g(i.h + dy)) };
      return { ...i, x: Math.min(size.w - 10, Math.max(0, g(i.x + dx))), y: Math.min(size.h - 10, Math.max(0, g(i.y + dy))) };
    }));
  }
  function up() {
    const d = drag.current; if (!d) return; drag.current = null;
    if (d.orig !== items) { setHist((h) => ({ past: [...h.past.slice(-50), d.orig], future: [] })); setDirty(true); }
  }

  const [orderT, setOrderT] = useState<{ id: string; label: string } | null>(null);
  const info = live && selectedItem?.kind === "table" ? selectedItem : null;
  const infoState = info ? tableState(info.id, res, r.late_tolerance_minutes) : null;
  const POP_W = 250;
  const popLeft = info ? ((info.x + info.w) * zoom + 10 + POP_W <= size.w * zoom ? (info.x + info.w) * zoom + 10 : Math.max(0, info.x * zoom - POP_W - 10)) : 0;
  const popTop = info ? Math.max(0, Math.min(info.y * zoom, size.h * zoom - 190)) : 0;
  async function setStatus(id: string, status: ResStatus) {
    await supabase.from("reservations").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["reservations", r.id] });
  }

  return (
    <div className={fullscreen ? "flex h-full min-h-0 flex-col gap-3" : "space-y-3"}>
      <div className="flex flex-wrap items-center gap-2">
        {zones.map((z) => <button key={z.id} onClick={() => { if (dirty && !confirm("Descartar alterações não guardadas?")) return; setDirty(false); setSel([]); setZoneId(z.id); }} className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${zone?.id === z.id ? "border-primary bg-primary text-primary-foreground shadow-sm" : "bg-card hover:bg-muted"}`}>{z.name}</button>)}
        {showNoZone && zones.length > 0 && <button onClick={() => { if (dirty && !confirm("Descartar alterações não guardadas?")) return; setDirty(false); setSel([]); setZoneId(NO_ZONE); }} className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${!zone ? "border-primary bg-primary text-primary-foreground shadow-sm" : "bg-card hover:bg-muted"}`}>Sem zona</button>}
        <div className="ml-auto flex items-center gap-1">
          {live && <Button size="sm" variant="outline" onClick={() => setStatusColors((v) => !v)}><span className="h-3 w-3 rounded-full" style={{ background: statusColors ? STATE_BG.free : "var(--secondary)", border: "1px solid var(--border)" }} />{statusColors ? "Disponibilidade" : "Cores da planta"}</Button>}
          <Button size="icon" variant="ghost" aria-label="Diminuir zoom" onClick={() => setZoom((z) => Math.max(0.3, z / 1.2))}><ZoomOut className="h-4 w-4" /></Button>
          <span className="w-10 text-center text-xs">{Math.round(zoom * 100)}%</span>
          <Button size="icon" variant="ghost" aria-label="Aumentar zoom" onClick={() => setZoom((z) => Math.min(2, z * 1.2))}><ZoomIn className="h-4 w-4" /></Button>
        </div>
      </div>

      {!live && (
        <>
          <p className="rounded-md bg-muted p-2 text-xs text-muted-foreground md:hidden">Para desenhar a planta recomendamos um tablet ou computador.</p>
          <div className="flex flex-wrap items-center gap-1 rounded-md border bg-card p-2">
            <Button size="sm" variant="outline" onClick={() => addTable("round")}><Circle className="h-4 w-4" />Redonda</Button>
            <Button size="sm" variant="outline" onClick={() => addTable("square")}><Square className="h-4 w-4" />Quadrada</Button>
            <Button size="sm" variant="outline" onClick={() => addTable("rect")}><RectangleHorizontal className="h-4 w-4" />Retangular</Button>
            {zone && <select className="h-8 rounded-md border bg-card px-2 text-xs" value="" onChange={(e) => { const d = DECOR.find((x) => x[0] === e.target.value); if (d) addDecor(d[0], d[2], d[3], d[1]); }}>
              <option value="">+ Elemento…</option>{DECOR.map((d) => <option key={d[0]} value={d[0]}>{d[1]}</option>)}
            </select>}
            <span className="mx-1 h-6 w-px bg-border" />
            <Button size="icon" variant="ghost" aria-label="Desfazer" disabled={!hist.past.length} onClick={undo}><Undo2 className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" aria-label="Refazer" disabled={!hist.future.length} onClick={redo}><Redo2 className="h-4 w-4" /></Button>
            <Button size="icon" variant={snap ? "secondary" : "ghost"} aria-label="Grelha" title="Alinhar à grelha" onClick={() => setSnap(!snap)}><Grid3x3 className="h-4 w-4" /></Button>
            {zone && <label className="flex items-center gap-1 text-xs">Sala<Input type="number" className="h-8 w-16" value={size.w} onChange={(e) => { setSize({ ...size, w: Math.max(300, Number(e.target.value)) }); setDirty(true); }} />×<Input type="number" className="h-8 w-16" value={size.h} onChange={(e) => { setSize({ ...size, h: Math.max(200, Number(e.target.value)) }); setDirty(true); }} /></label>}
            <Button size="sm" className="ml-auto" disabled={!dirty} onClick={save}><Save className="h-4 w-4" />Guardar</Button>
          </div>
          {selectedItem && (
            <div className="flex flex-wrap items-center gap-2 rounded-md border bg-card p-2 text-xs">
              <span className="font-medium">{selected.length} selecionado(s)</span>
              {selected.length === 1 && selectedItem.kind === "table" && <>
                <label className="flex items-center gap-1">Nº<Input className="h-7 w-14" value={selectedItem.label} onChange={(e) => update({ label: e.target.value })} /></label>
                <label className="flex items-center gap-1">Lugares<Input type="number" min={1} className="h-7 w-14" value={selectedItem.seats} onChange={(e) => update({ seats: Number(e.target.value) })} /></label>
                <select className="h-7 rounded border bg-card px-1" value={selectedItem.type} onChange={(e) => update({ type: e.target.value })}><option value="round">Redonda</option><option value="square">Quadrada</option><option value="rect">Retangular</option></select>
              </>}
              <label className="flex items-center gap-1">Cor<input type="color" value={selectedItem.color ?? "#d9d4c7"} onChange={(e) => update({ color: e.target.value })} /></label>
              <Button size="sm" variant="ghost" onClick={() => update({ rotation: ((selectedItem.rotation ?? 0) + 15) % 360 })}><RotateCw className="h-4 w-4" />Rodar</Button>
              <Button size="sm" variant="ghost" onClick={duplicate}><Copy className="h-4 w-4" />Duplicar</Button>
              <Button size="sm" variant="ghost" onClick={remove}><Trash2 className="h-4 w-4" />Eliminar</Button>
            </div>
          )}
        </>
      )}

      <div ref={box} className={`overflow-auto rounded-xl border bg-card ${fullscreen ? "min-h-0 flex-1" : ""}`} onPointerDown={() => setSel([])}
        style={{
          backgroundImage: live ? "none" : "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
          backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
          backgroundAttachment: "local",
        }}>
        <div className="relative touch-none" style={{ width: size.w * zoom, height: size.h * zoom }} onPointerMove={move} onPointerUp={up}>
          <div className="absolute left-0 top-0 origin-top-left" style={{ width: size.w, height: size.h, transform: `scale(${zoom})` }}>
            {items.map((it) => {
              const st = it.kind === "table" && live ? tableState(it.id, res, r.late_tolerance_minutes) : null;
              const isSel = sel.includes(it.id);
              const full = !!st && statusColors;
              const bg = full ? STATE_BG[st.state] : it.color ?? (it.kind === "decor" ? "var(--muted-foreground)" : "var(--secondary)");
              return (
                <div key={it.id} onPointerDown={(e) => down(e, it, "move")}
                  className={`absolute flex select-none flex-col items-center justify-center text-center ${live ? "cursor-pointer" : "cursor-move"} ${isSel ? "ring-2 ring-primary ring-offset-2" : ""} ${st?.state === "late" ? "animate-pulse" : ""} ${it.type === "round" || it.type === "plant" ? "rounded-full" : it.kind === "table" ? "rounded-md" : "rounded-sm"}`}
                  style={{ left: it.x, top: it.y, width: it.w, height: it.h, transform: `rotate(${it.rotation}deg)`, background: bg, color: full ? "var(--primary-foreground)" : "var(--foreground)", opacity: it.kind === "decor" ? 0.55 : 1, border: it.kind === "table" ? "1px solid var(--border)" : undefined }}>
                  {it.kind === "table" && <Chairs it={it} bg={bg} />}
                  {it.kind === "table" && pendingOrderTables.has(it.id) && <svg viewBox="-3 -3 24 24" className="pointer-events-none absolute -top-6 left-1/2 h-6 w-6 -translate-x-1/2 overflow-visible" aria-label="Pedidos por entregar">
                    <title>Pedidos por entregar</title>
                    <rect width={18} height={18} rx={6} className="room-status-badge" />
                    <path d="M4 12h10M5 10a4 4 0 0 1 8 0M9 4v2" fill="none" className="room-status-mark" strokeWidth={1.2} />
                    <circle cx={17} cy={1} r={2.8} className="fill-destructive" />
                  </svg>}
                  {it.kind === "table" && live && chip(st, now) && <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-card px-1.5 py-px text-[9px] font-semibold tabular-nums text-foreground shadow-sm ring-1 ring-border" style={{ transform: `translateX(-50%) rotate(${-it.rotation}deg)` }}>{chip(st, now)}</span>}
                  {it.kind === "table" && live && (st?.seated ?? st?.next) && <span className="pointer-events-none absolute left-1/2 top-full mt-3 max-w-[90px] -translate-x-1/2 truncate text-[10px] text-muted-foreground">{(st?.seated ?? st?.next)!.name}</span>}
                  {it.kind === "table" && <><span className={`${fullscreen ? "text-lg" : "text-sm"} font-bold leading-none`}>{it.label}</span><span className="text-[10px] opacity-80">{it.seats}p{st?.next && st.state !== "seated" ? ` · ${hhmm(st.next.starts_at)}` : st?.seated ? ` · ${hhmm(st.seated.ends_at)}` : ""}</span></>}
                  {st && !full && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full ring-1 ring-card" style={{ background: STATE_BG[st.state] }} />}
                  {!live && isSel && sel.length === 1 && <span onPointerDown={(e) => down(e, it, "resize")} className="absolute -bottom-1.5 -right-1.5 h-3 w-3 cursor-nwse-resize rounded-sm border bg-card" />}
                </div>
              );
            })}
          </div>
          {info && infoState && (
            <div className="absolute z-10 rounded-md border bg-card p-4 text-sm shadow-lg" style={{ left: popLeft, top: popTop, width: POP_W }} onPointerDown={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-xl">Mesa {info.label}</p>
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="h-4 w-4" />{info.seats}</span>
                  <button type="button" aria-label="Fechar" onClick={() => setSel([])} className="rounded-full p-0.5 hover:bg-muted"><X className="h-4 w-4" /></button>
                </span>
              </div>
              <p className="mt-1 text-muted-foreground">{STATE_LABEL[infoState.state]}</p>
              {infoState.seated && <p className="mt-1">{infoState.seated.name} ({infoState.seated.party}) · liberta {hhmm(infoState.seated.ends_at)}</p>}
              {infoState.next && <p className="mt-1 flex items-center gap-1"><Clock className="h-3 w-3" />{hhmm(infoState.next.starts_at)} · {infoState.next.name} ({infoState.next.party})</p>}
              <TableOrdersList restaurantId={restaurant.id} tableId={info.id} />
              <div className="mt-3 flex gap-2">
                {infoState.seated ? <><Button size="sm" onClick={() => { setOrderT({ id: info.id, label: info.label }); setSel([]); }}><ChefHat className="mr-1 h-4 w-4" />Fazer pedido</Button><Button size="sm" variant="outline" onClick={() => setStatus(infoState.seated!.id, "completed")}>Limpar</Button></>
                  : infoState.next ? <><Button size="sm" onClick={() => setStatus(infoState.next!.id, "seated")}>Sentar</Button>{infoState.state === "late" && <Button size="sm" variant="outline" onClick={() => setStatus(infoState.next!.id, "no_show")}>No-show</Button>}</>
                  : <Button size="sm" variant="outline" onClick={() => onBook(info.id)}>Reservar / sentar</Button>}
              </div>
            </div>
          )}
        </div>
      </div>
      <TableOrderDialog restaurantId={restaurant.id} table={orderT} onClose={() => setOrderT(null)} />

      {live && !fullscreen && (
        <div className="flex flex-wrap gap-3 text-xs">{(["free", "reserved", "seated"] as const).map((s) => <span key={s} className="flex items-center gap-1"><span className="h-3 w-3 rounded-full" style={{ background: STATE_BG[s] }} />{STATE_LABEL[s]}</span>)}</div>
      )}
    </div>
  );
}
