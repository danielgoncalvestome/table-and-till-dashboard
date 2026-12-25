import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useBlocker } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { moved, resized, turned, planWrites, nextLabel, tableRow, NEW_PREFIX, type PlanItem } from "@/lib/room-plan";

/** A single draft for the existing RoomWidget canvas; never a second floor plan. */
export function useRoomEditor(source: PlanItem[], restaurantId: string, allowed: boolean) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [items, setItems] = useState<PlanItem[]>([]);
  const [ids, setIds] = useState<string[]>([]);
  const [past, setPast] = useState<PlanItem[][]>([]);
  const [future, setFuture] = useState<PlanItem[][]>([]);
  const [snap, setSnap] = useState(true);
  const [pendingExit, setPendingExit] = useState<(() => void) | null>(null);
  const before = useRef<PlanItem[]>([]);
  const current = useRef(items); current.current = items;
  const drag = useRef<{ mode: "move" | "resize" | "rotate"; start: { x: number; y: number }; orig: PlanItem[]; ids: string[]; target: PlanItem } | null>(null);
  const dirty = editing && JSON.stringify(items) !== JSON.stringify(before.current);
  const busyRef = useRef(false);
  const exitApproved = useRef(false);
  const leave = useBlocker({ shouldBlockFn: ({ current, next }) => !exitApproved.current && dirty && current.pathname !== next.pathname, enableBeforeUnload: () => !exitApproved.current && dirty, withResolver: true });
  const selected = items.filter((i) => ids.includes(i.id));
  const begin = () => {
    if (!allowed || editing) return;
    exitApproved.current = false;
    before.current = source;
    setItems(source); setIds([]); setPast([]); setFuture([]); setEditing(true);
  };
  const commit = (next: PlanItem[]) => {
    if (!allowed || !editing || busyRef.current) return;
    setPast((p) => [...p.slice(-49), current.current]); setFuture([]); setItems(next);
  };
  const update = (patch: Partial<PlanItem>) => commit(items.map((i) => ids.includes(i.id) ? { ...i, ...patch } : i));
  const updateOne = (map: (i: PlanItem) => PlanItem) => commit(items.map((i) => ids.includes(i.id) ? map(i) : i));
  const add = (kind: "table" | "decor", type: string, label: string, w: number, h: number, zoneId: string | null, x: number, y: number) => {
    if (kind === "decor" && !zoneId) return;
    const id = `${kind === "table" ? NEW_PREFIX : ""}${crypto.randomUUID()}`;
    const seats = type === "rect" ? 6 : 4;
    // Find a clear place in the current room, instead of burying a new object under a table.
    let px = x, py = y;
    for (let n = 0; n < 100 && items.some(i => i.zoneId === zoneId && px < i.x + i.w + 12 && px + w + 12 > i.x && py < i.y + i.h + 12 && py + h + 12 > i.y); n++) {
      px = x + (n % 4) * (w + 30); py = y + Math.floor(n / 4) * (h + 30);
    }
    commit([...items, { id, kind, type, label: kind === "table" ? nextLabel(items) : label, seats: kind === "table" ? seats : 0, min: kind === "table" ? 1 : 0, max: kind === "table" ? seats : 0, x: px, y: py, w, h, rotation: 0, color: null, zoneId, online: kind === "table", active: true }]);
    setIds([id]);
  };
  const duplicate = () => {
    const copies = selected.map((i, n) => ({ ...i, id: `${i.kind === "table" ? NEW_PREFIX : ""}${crypto.randomUUID()}`, x: i.x + 30, y: i.y + 30, label: i.kind === "table" ? String(Number(nextLabel(items)) + n) : i.label }));
    commit([...items, ...copies]); setIds(copies.map((i) => i.id));
  };
  const remove = () => { commit(items.filter((i) => !ids.includes(i.id))); setIds([]); };
  const undo = () => { const p = past.at(-1); if (!p || busyRef.current) return; setFuture((f) => [items, ...f]); setPast(past.slice(0, -1)); setItems(p); setIds([]); };
  const redo = () => { const f = future[0]; if (!f || busyRef.current) return; setPast((p) => [...p, items]); setFuture(future.slice(1)); setItems(f); setIds([]); };
  const save = useMutation({
    mutationFn: async () => {
      if (!allowed || !editing || busyRef.current) return false;
      busyRef.current = true;
      try {
        const writes = planWrites(before.current, current.current);
        if ([...writes.insert, ...writes.update].some((i) => !i.label.trim() || i.min < 1 || i.min > i.seats || i.seats > i.max)) throw new Error("Verifique o nome e os lugares das mesas.");
        for (const t of writes.insert) {
          // UUIDs stay stable on a retry if an earlier write succeeded.
          const { error } = await supabase.from("dining_tables").upsert({ ...tableRow(t), id: t.id.slice(NEW_PREFIX.length), restaurant_id: restaurantId });
          if (error) throw error;
        }
        for (const t of writes.update) {
          const { error } = await supabase.from("dining_tables").update(tableRow(t)).eq("id", t.id).eq("restaurant_id", restaurantId);
          if (error) throw error;
        }
        for (const [id, decor] of Object.entries(writes.decor)) {
          const { error } = await supabase.from("zones").update({ decor }).eq("id", id).eq("restaurant_id", restaurantId);
          if (error) throw error;
        }
        if (writes.remove.length) {
          const { error } = await supabase.from("dining_tables").delete().in("id", writes.remove).eq("restaurant_id", restaurantId);
          if (error) throw error;
        }
        const saved = current.current.map((i) => i.id.startsWith(NEW_PREFIX) ? { ...i, id: i.id.slice(NEW_PREFIX.length) } : i);
        before.current = saved; setItems(saved); setIds([]); setPast([]); setFuture([]);
        await Promise.all([qc.invalidateQueries({ queryKey: ["tables", restaurantId] }), qc.invalidateQueries({ queryKey: ["zones", restaurantId] })]);
        return true;
      } finally { busyRef.current = false; }
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Não foi possível guardar a sala."),
  });
  useEffect(() => { if (leave.status === "blocked") setPendingExit(() => () => leave.proceed()); }, [leave.status]);
  const cancelExit = () => { setPendingExit(null); if (leave.status === "blocked") leave.reset(); };
  const requestExit = (after: () => void) => { if (save.isPending) return; if (dirty) setPendingExit(() => after); else { setEditing(false); after(); } };
  const discardExit = () => { exitApproved.current = true; setItems(before.current); setEditing(false); setPendingExit(null); pendingExit?.(); };
  const saveExit = async () => { if (await save.mutateAsync().catch(() => false)) { exitApproved.current = true; setEditing(false); setPendingExit(null); pendingExit?.(); } };

  const down = (e: PointerEvent<SVGElement>, target: PlanItem, point: { x: number; y: number }, mode: "move" | "resize" | "rotate") => {
    if (!editing || !allowed || busyRef.current) return;
    e.stopPropagation(); e.preventDefault();
    const picked = mode !== "move" ? [target.id] : e.shiftKey ? (ids.includes(target.id) ? ids : [...ids, target.id]) : ids.includes(target.id) ? ids : [target.id];
    setIds(picked);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { mode, start: point, orig: items, ids: picked, target };
  };
  const move = (point: { x: number; y: number }) => {
    const d = drag.current; if (!d || busyRef.current) return;
    const dx = point.x - d.start.x, dy = point.y - d.start.y;
    if (d.mode === "move") setItems(moved(d.orig, d.ids, dx, dy, snap));
    else if (d.mode === "resize") setItems(d.orig.map((i) => i.id === d.target.id ? resized(i, dx, dy, snap) : i));
    else {
      const t = d.target, cx = t.x + t.w / 2, cy = t.y + t.h / 2;
      const a = Math.atan2(point.y - cy, point.x - cx) - Math.atan2(d.start.y - cy, d.start.x - cx);
      setItems(d.orig.map((i) => i.id === t.id ? { ...i, rotation: turned(t.rotation + a * 180 / Math.PI, snap) } : i));
    }
  };
  const up = () => { const d = drag.current; drag.current = null; if (d && JSON.stringify(d.orig) !== JSON.stringify(current.current)) { setPast((p) => [...p.slice(-49), d.orig]); setFuture([]); } };
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return { editing, items, ids, setIds, selected, dirty, snap, setSnap, past, future, begin, commit, update, updateOne, add, duplicate, remove, undo, redo, save, requestExit, pendingExit, setPendingExit, cancelExit, discardExit, saveExit, down, move, up };
}
export type RoomEditorState = ReturnType<typeof useRoomEditor>;
