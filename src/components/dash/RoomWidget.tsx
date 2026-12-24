import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  ListFilter,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  ChefHat,
  DoorOpen,
  Maximize2,
  Minus,
  MoreHorizontal,
  Plus,
  Users,
  Pencil,
  Check,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useResData, useTablesWithUndeliveredOrders } from "@/components/res/data";
import { TableOrdersList } from "@/components/res/TableOrderDialog";
import { TableNextReservations } from "@/components/res/TableNextReservations";
import { hhmm, tableState, todayStr } from "@/lib/reservations";
import { useWorkspaceCopy, useRoomPageCopy } from "@/lib/i18n";
import { canAccess } from "@/lib/team-rules";
import { supabase } from "@/integrations/supabase/client";
import { WorkspaceOperation } from "./WorkspaceOperations";
import type { DockActionId } from "@/lib/dock-actions";
import { planItems, planBounds, type PlanBounds, type PlanItem } from "@/lib/room-plan";
import { useRoomEditor } from "@/components/res/useRoomEditor";
import { RoomEditorPanel, RoomEditorExit, useRoomEditorCopy } from "@/components/res/RoomEditorPanel";
import { useRoomViewport } from "@/components/res/useRoomViewport";
import type { Database } from "@/integrations/supabase/types";
type Table = Database["public"]["Tables"]["dining_tables"]["Row"];

function Chairs({ table: t }: { table: Table }) {
  const n = Math.min(16, t.seats),
    round = t.shape === "round";
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        if (round) {
          const a = (i * 2 * Math.PI) / n - Math.PI / 2;
          return (
            <rect
              key={i}
              x={-10}
              y={-5}
              width={20}
              height={10}
              rx={4}
              transform={`translate(${t.w / 2 + (t.w / 2 + 7) * Math.cos(a)} ${t.h / 2 + (t.h / 2 + 7) * Math.sin(a)}) rotate(${(a * 180) / Math.PI + 90})`}
              className="room-chair"
            />
          );
        }
        const top = Math.ceil(n / 2),
          bottom = n - top,
          upper = i < top,
          count = upper ? top : bottom,
          index = upper ? i : i - top;
        return (
          <rect
            key={i}
            x={(t.w * (index + 1)) / (count + 1) - 10}
            y={upper ? -11 : t.h + 2}
            width={20}
            height={9}
            rx={4}
            className="room-chair"
          />
        );
      })}
    </>
  );
}
export type RoomModeMenu = {
  actions: { id: string; label: string; icon: ReactNode; onClick: () => void }[];
  onShift: (days: number) => void;
  onDate: (date: string) => void;
  /** Opens Room Mode from outside, e.g. the Dock quick action. */
  open?: boolean;
  onExit?: () => void;
  editRequest?: number;
  onAddZone?: () => void;
};
const MODE_COLLAPSED_KEY = "crumb-room-mode-collapsed";

// The surface lives on the wrapper: panel buttons are forced transparent.
function ModeItem({ icon, label, active = false, pressed, count, onClick }: { icon: ReactNode; label: string; active?: boolean; pressed?: boolean; count?: number; onClick: () => void }) {
  return (
    <span role="presentation" className="room-mode-item" data-active={active ? "true" : undefined}>
      <button type="button" title={label} aria-label={label} {...(pressed === undefined ? {} : { "aria-pressed": pressed })} onClick={onClick}>
        <span className="room-mode-icon">{icon}</span>
        <span className="room-mode-label">{label}</span>
        {count !== undefined && <span className="room-mode-count">{count}</span>}
      </button>
    </span>
  );
}

function EditHandles({ item: i, editor, viewport }: { item: PlanItem; editor: ReturnType<typeof useRoomEditor>; viewport: ReturnType<typeof useRoomViewport> }) {
  return <g className="room-edit-handles">
    <rect x={-4} y={-4} width={i.w + 8} height={i.h + 8} rx={8} fill="none" stroke="var(--primary)" strokeWidth={1.5} />
    <line x1={i.w / 2} y1={-4} x2={i.w / 2} y2={-25} stroke="var(--primary)" />
    <circle cx={i.w / 2} cy={-25} r={6} fill="var(--card)" stroke="var(--primary)" role="button" aria-label="Rodar elemento" onPointerDown={(e) => editor.down(e, i, viewport.roomPoint(e.clientX, e.clientY), "rotate")} />
    <rect x={i.w - 6} y={i.h - 6} width={12} height={12} rx={3} fill="var(--card)" stroke="var(--primary)" role="button" aria-label="Redimensionar elemento" onPointerDown={(e) => editor.down(e, i, viewport.roomPoint(e.clientX, e.clientY), "resize")} />
  </g>;
}

export function RoomWidget({ now, expanded = false, date = todayStr(), page = false, roomMode }: { now: number; expanded?: boolean; date?: string; page?: boolean; roomMode?: RoomModeMenu }) {
  const c = useWorkspaceCopy();
  const pc = useRoomPageCopy();
  const { r, zones, tables, res } = useResData(date);
  const pendingOrderTables = useTablesWithUndeliveredOrders(r.id);
  const qc = useQueryClient();
  const source = useMemo(() => planItems(tables, zones), [tables, zones]);
  const editor = useRoomEditor(source, r.id, canAccess(r.role, r.permissions, "room_edit"));
  const ec = useRoomEditorCopy();
  const [editBounds, setEditBounds] = useState<PlanBounds | null>(null);
  const editRequest = roomMode?.editRequest ?? 0;
  const seenRequest = useRef(0);
  function beginEditing() { setEditBounds(planBounds(source)); setSelected(null); setFilter("all"); setMode(true); editor.begin(); }
  useEffect(() => {
    if (editRequest && editRequest !== seenRequest.current && qc.getQueryState(["tables", r.id])?.status === "success" && qc.getQueryState(["zones", r.id])?.status === "success") { seenRequest.current = editRequest; beginEditing(); }
  }, [editRequest, source]);
  const uid = useId().replace(/:/g, "");
  const [zoneId, setZoneId] = useState(page ? "all" : "");
  const [filter, setFilter] = useState("all");
  const [zoom, setZoom] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const [mode, setMode] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem(MODE_COLLAPSED_KEY);
    setCollapsed(saved ? saved === "1" : window.innerWidth < 700);
  }, []);
  useEffect(() => {
    const phone = window.matchMedia("(max-width: 700px)");
    const fit = () => { if (phone.matches && editor.editing) setCollapsed(true); };
    fit(); phone.addEventListener("change", fit);
    return () => phone.removeEventListener("change", fit);
  }, [editor.editing]);
  function toggleCollapsed() {
    setCollapsed((v) => {
      localStorage.setItem(MODE_COLLAPSED_KEY, v ? "0" : "1");
      return !v;
    });
  }
  const wantOpen = !!roomMode?.open;
  useEffect(() => {
    if (wantOpen) setMode(true);
  }, [wantOpen]);
  const onExit = roomMode?.onExit;
  function exitMode() {
    editor.requestExit(() => { if (onExit) onExit(); else setMode(false); });
  }
  useEffect(() => {
    if (!mode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      // A dialog or list that is open takes the Escape for itself.
      if (document.querySelector('[role="dialog"], [role="alertdialog"], [role="listbox"], [role="menu"], [data-radix-popper-content-wrapper] [data-state="open"]')) return;
      editor.requestExit(() => { if (onExit) onExit(); else setMode(false); });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mode, onExit, editor.dirty, editor.save.isPending]);
  const [showOrders, setShowOrders] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [operation, setOperation] = useState<{ action: DockActionId; tableId: string } | null>(
    null,
  );
  const zone = zoneId === "all" ? undefined : zones.find((z) => z.id === zoneId) ?? zones[0];
  const active = tables.filter((t) => t.active && (!zone || t.zone_id === zone.id));
  const visibleItems = (editor.editing ? editor.items : source).filter((i) => (!zone || i.zoneId === zone.id) && (editor.editing || i.active));
  const positioned = visibleItems.filter((i) => i.kind === "table").map((i) => ({ ...tables.find((t) => t.id === i.id), ...i, shape: i.type, zone_id: i.zoneId } as Table));
  const objects = visibleItems.filter((i) => i.kind === "decor");
  const bounds = editor.editing && editBounds ? editBounds : planBounds(visibleItems);
  const { minX, minY, width, height } = bounds;
  // Na página Salas, o anterior 64% é o novo 100%; widget mantém a escala.
  // A grelha ultrapassa a vista para cobrir sempre todo o ecrã.
  // The page also keeps a minimum field of view, so a few tables never fill the screen.
  const zf = page ? 2.5 : 1.35,
    worldW = Math.max(width * zf, page ? 850 : 0),
    worldH = Math.max(height * zf, page ? 525 : 0),
    worldX = minX - (worldW - width) / 2,
    worldY = minY - (worldH - height) / 2,
    cx = minX + width / 2,
    cy = minY + height / 2,
    gridW = worldW * 4,
    gridH = worldH * 4,
    gridX = cx - gridW / 2,
    gridY = cy - gridH / 2;
  const viewport = useRoomViewport(zoom, setZoom, cx, cy);
  const editPanel = editor.editing && <RoomEditorPanel editor={editor} zones={zones} zoneId={zone?.id ?? null} x={Math.round(cx + editor.items.filter(i => i.id.startsWith("new-")).length * 20)} y={Math.round(cy)} {...(roomMode?.onAddZone ? { onAddZone: roomMode.onAddZone } : {})} onDone={() => editor.requestExit(() => {})} />;
  const pick = tables.find((t) => t.id === selected);
  const state = pick ? tableState(pick.id, res, r.late_tolerance_minutes, now) : null;
  const counts = { free: 0, seated: 0, reserved: 0 };
  active.forEach((t) => {
    const s = tableState(t.id, res, r.late_tolerance_minutes, now).state;
    counts[s === "late" ? "reserved" : s]++;
  });
  async function seatReservation() {
    if (!state?.next) return;
    const { error } = await supabase
      .from("reservations")
      .update({ status: "seated", updated_at: new Date().toISOString() })
      .eq("id", state.next.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    void qc.invalidateQueries({ queryKey: ["reservations", r.id] });
    setSelected(null);
  }
  const allowed = canAccess(r.role, r.permissions, "reservations");
  const tableStateValue = state ? (state.seated ? "seated" : state.next ? "reserved" : "free") : "free";
  function applyTableState(v: string) {
    if (!pick || !state || v === tableStateValue) return;
    const close = () => {
      setSelected(null);
      setShowOrders(false);
      setShowNext(false);
    };
    if (v === "free") {
      if (state.seated) {
        close();
        setOperation({ action: "release", tableId: pick.id });
      }
      return;
    }
    if (v === "seated") {
      if (state.next) {
        void seatReservation();
        return;
      }
      close();
      setOperation({ action: "seat", tableId: pick.id });
      return;
    }
    close();
    setOperation({ action: "new-reservation", tableId: pick.id });
  }
  const canvas = (
      <div className="room-canvas relative min-h-0 flex-1 overflow-hidden rounded-xl">
        {(visibleItems.length || page || editor.editing) ? (
          <svg
            ref={viewport.setSvg}
            className="h-full w-full touch-none"
            data-editing={editor.editing || undefined}
            onPointerDown={(e) => { viewport.down(e); if (editor.editing && !(e.target as Element).closest('[data-plan-item]')) editor.setIds([]); }}
            onPointerMove={(e) => { viewport.move(e); editor.move(viewport.roomPoint(e.clientX, e.clientY)); }}
            onPointerUp={(e) => { viewport.up(e); editor.up(); }}
            onPointerCancel={(e) => { viewport.up(e); editor.up(); }}
            viewBox={`${worldX} ${worldY} ${worldW} ${worldH}`}
            preserveAspectRatio="xMidYMid meet"
            aria-label={c.floor}
          >
            <defs>
              <pattern
                id={`grid-${uid}`}
                width={40}
                height={40}
                patternUnits="userSpaceOnUse"
                patternTransform={viewport.transform}
              >
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  className="room-grid-line"
                  strokeWidth={1}
                />
              </pattern>
              {(["free", "seated", "reserved"] as const).map((s) => (
                <linearGradient key={s} id={`${s}-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor={`var(--st-${s})`} stopOpacity=".48" />
                  <stop offset="1" stopColor={`var(--st-${s})`} stopOpacity=".2" />
                </linearGradient>
              ))}
            </defs>
            <rect x={gridX} y={gridY} width={gridW} height={gridH} fill={`url(#grid-${uid})`} />
            <g
              ref={viewport.group}
              transform={viewport.transform}
            >
              {objects.map((o) => <g key={o.id} data-plan-item={o.id} transform={`translate(${o.x} ${o.y}) rotate(${o.rotation} ${o.w / 2} ${o.h / 2})`} role={editor.editing ? "button" : undefined} tabIndex={editor.editing ? 0 : undefined} aria-label={editor.editing ? o.label : undefined} onPointerDown={(e) => editor.down(e, o, viewport.roomPoint(e.clientX, e.clientY), "move")}  onKeyDown={(e) => { if (editor.editing && (e.key === "Enter" || e.key === " ")) editor.setIds([o.id]); }} className={editor.editing ? "room-edit-object" : "pointer-events-none"}>
                <rect width={o.w} height={o.h} rx={o.type === "plant" || o.type === "pillar" ? Math.min(o.w, o.h) / 2 : 4} fill={o.type === "label" ? "transparent" : o.color ?? "var(--muted-foreground)"} fillOpacity={o.type === "area" ? 0.18 : 0.55} />
                {(o.type === "label" || o.type === "area" || o.type === "bar") && <text x={o.w / 2} y={o.h / 2 + 5} textAnchor="middle" fontSize={14} fill={o.type === "label" ? o.color ?? "var(--foreground)" : "var(--foreground)"}>{o.label}</text>}
                {editor.editing && editor.ids.includes(o.id) && <EditHandles item={o} editor={editor} viewport={viewport} />}
              </g>)}
              {positioned.map((t) => {
                const ts = tableState(t.id, res, r.late_tolerance_minutes, now),
                  s = ts.state === "late" ? "reserved" : ts.state;
                if (!editor.editing && page && filter !== 'all' && filter !== s) return null;
                return (
                  <g
                    key={t.id}
                    data-plan-item={t.id}
                    onPointerDown={(e) => { const i = editor.items.find(i => i.id === t.id); if (i) editor.down(e, i, viewport.roomPoint(e.clientX, e.clientY), "move"); }}
                    transform={`translate(${t.x} ${t.y}) rotate(${t.rotation} ${t.w / 2} ${t.h / 2})`}
                    className={`room-table room-table-${s} ${editor.editing ? "room-edit-object" : ""}`}
                    style={editor.editing || s === "free" ? { color: t.color ?? undefined, opacity: !t.active ? 0.4 : 1 } : undefined}
                    role="button"
                    tabIndex={0}
                    aria-label={editor.editing ? `${pc.editTable} ${t.label}` : `${c.table} ${t.label} · ${c[s]} · ${t.seats} ${c.party.toLowerCase()}`}
                    onClick={() => {
                      if (editor.editing) return;
                      setSelected(t.id);
                      setShowOrders(false);
                      setShowNext(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (editor.editing) editor.setIds([t.id]); else setSelected(t.id);
                      }
                    }}
                  >
                    <title>{`${c.table} ${t.label} · ${c[s]}${ts.seated ? ` · ${ts.seated.name} · ${hhmm(ts.seated.ends_at)}` : ts.next ? ` · ${hhmm(ts.next.starts_at)}` : ""}`}</title>
                    <Chairs table={t} />
                    <rect
                      width={t.w}
                      height={t.h}
                      rx={t.shape === "round" ? Math.min(t.w, t.h) / 2 : 12}
                      fill={editor.editing ? t.color ?? "var(--secondary)" : s === "free" && t.color ? t.color : `url(#${s}-${uid})`}
                      className="room-table-top"
                      strokeWidth={1.5}
                    />
                    <rect
                      x={3}
                      y={3}
                      width={Math.max(10, t.w - 6)}
                      height={Math.max(10, t.h - 6)}
                      rx={t.shape === "round" ? Math.min(t.w, t.h) / 2 : 10}
                      fill="none"
                      className="room-table-highlight"
                    />
                    <text
                      x={t.w / 2}
                      y={t.h / 2 + (page ? -2 : 6)}
                      textAnchor="middle"
                      className="room-table-number"
                      fontSize={20}
                      fontWeight={600}
                    >
                      {t.label}
                    </text>
                    {page && <text x={t.w / 2} y={t.h / 2 + 17} textAnchor="middle" className="room-table-number" fontSize={11}>{t.seats} {pc.capacity}</text>}
                    {!editor.editing && (s !== "free" || pendingOrderTables.has(t.id)) && (
                      <g transform={`translate(${t.w / 2 - 9} -12)`}>
                        <rect width={18} height={18} rx={6} className="room-status-badge" />
                        {s === "seated" || pendingOrderTables.has(t.id) ? (
                          <path
                            d="M4 12h10M5 10a4 4 0 0 1 8 0M9 4v2"
                            fill="none"
                            className="room-status-mark"
                            strokeWidth={1.2}
                          />
                        ) : (
                          <path
                            d="M5 5h8v8H5zM5 7h8M7 3v3M11 3v3"
                            fill="none"
                            className="room-status-mark"
                            strokeWidth={1.2}
                          />
                        )}
                        {pendingOrderTables.has(t.id) && <circle cx={17} cy={1} r={2.8} className="fill-destructive" aria-label="Pedidos por entregar"><title>Pedidos por entregar</title></circle>}
                      </g>
                    )}
                    {editor.editing && editor.ids.includes(t.id) && <EditHandles item={editor.items.find(i => i.id === t.id)!} editor={editor} viewport={viewport} />}
                  </g>
                );
              })}
            </g>
          </svg>
        ) : (
          <div className="grid h-full place-items-center p-4 text-center text-sm text-muted-foreground">
            {c.noTables}
          </div>
        )}
        <Dialog
          open={!editor.editing && !!pick && !!state}
          onOpenChange={(o) => {
            if (!o) {
              setSelected(null);
              setShowOrders(false);
              setShowNext(false);
            }
          }}
        >
          <DialogContent className="max-w-sm">
            {pick && state && (
              <>
                <DialogTitle className="flex items-center gap-2 pr-10">
                  <span
                    className={`status-dot status-${state.state === "late" ? "reserved" : state.state}`}
                  />
                  <span className="flex-1">
                    {c.table} {pick.label}
                  </span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {pick.seats} <Users className="inline h-3 w-3" />
                  </span>
                  {allowed && (
                    <span className="flex items-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="!h-6 !w-6"
                        title={c.seat}
                        aria-label={c.seat}
                        onClick={() => {
                          setSelected(null);
                          setShowOrders(false);
                          setShowNext(false);
                          setOperation({ action: "seat", tableId: pick.id });
                        }}
                      >
                        <DoorOpen className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="!h-6 !w-6"
                        title={c.newReservation}
                        aria-label={c.newReservation}
                        onClick={() => {
                          setSelected(null);
                          setShowOrders(false);
                          setShowNext(false);
                          setOperation({ action: "new-reservation", tableId: pick.id });
                        }}
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                      </Button>
                    </span>
                  )}
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  {state.seated
                    ? `${state.seated.name} · ${c.freeing} ${hhmm(state.seated.ends_at)}`
                    : state.next
                      ? `${state.next.name} · ${hhmm(state.next.starts_at)} · ${state.next.party} ${c.party.toLowerCase()}`
                      : c.free}
                </p>
                {allowed && (
                  <Select value={tableStateValue} onValueChange={applyTableState}>
                    <SelectTrigger className="h-8 w-44 text-xs" aria-label={c.tableStatus}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(["free", "seated", "reserved"] as const).map((s) => (
                        <SelectItem key={s} value={s} className="text-xs">
                          {c[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <div className="flex flex-wrap gap-2 border-t pt-3">
                  {canAccess(r.role, r.permissions, "orders") && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setSelected(null);
                        setShowOrders(false);
                        setOperation({ action: "new-order", tableId: pick.id });
                      }}
                    >
                      <Plus className="h-3 w-3" />
                      {c.orders}
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => setShowOrders(!showOrders)}>
                    <ChefHat className="h-3 w-3" />
                    {c.details}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setShowNext(!showNext)}>
                    <CalendarDays className="h-3 w-3" />
                    {c.reservations}
                  </Button>
                </div>
                {showOrders && <TableOrdersList restaurantId={r.id} tableId={pick.id} />}
                {showNext && <TableNextReservations tableId={pick.id} />}
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
  );
  const operationEl = operation && (
        <WorkspaceOperation
          key={`${operation.action}-${operation.tableId}`}
          action={operation.action}
          date={date}
          initialTableId={operation.tableId}
          onClose={() => {
            setOperation(null);
            setSelected(null);
          }}
        />
  );
  if (mode && roomMode) {
    return createPortal(
      <div className="room-mode" data-collapsed={collapsed ? "true" : "false"} role="region" aria-label={pc.modeTitle}>
        <aside className="room-mode-menu" aria-label={pc.modeTitle}>
          <div className="room-mode-head">
            <strong className="room-mode-label">{pc.modeTitle}</strong>
            <button
              type="button"
              className="room-mode-mini"
              title={collapsed ? pc.modeExpand : pc.modeCollapse}
              aria-label={collapsed ? pc.modeExpand : pc.modeCollapse}
              aria-expanded={!collapsed}
              onClick={toggleCollapsed}
            >
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </button>
          </div>
          {canAccess(r.role, r.permissions, "room_edit") && <ModeItem icon={editor.editing ? <Check /> : <Pencil />} label={editor.editing ? ec.done : ec.title} active={editor.editing} pressed={editor.editing} onClick={() => editor.editing ? editor.requestExit(() => {}) : beginEditing()} />}
          <ModeItem icon={<Minimize2 />} label={pc.modeExit} onClick={exitMode} />
          <div className="room-mode-date when-open">
            <button type="button" className="room-mode-mini" title={pc.previous} aria-label={pc.previous} onClick={() => roomMode.onShift(-1)}>
              <ChevronLeft />
            </button>
            <Input
              type="date"
              aria-label={pc.date}
              value={date}
              onChange={(e) => e.target.value && roomMode.onDate(e.target.value)}
              className="!w-auto !min-w-0 !flex-1 !border-0 !bg-transparent !px-0 !text-center !text-xs !shadow-none"
            />
            <button type="button" className="room-mode-mini" title={pc.next} aria-label={pc.next} onClick={() => roomMode.onShift(1)}>
              <ChevronRight />
            </button>
          </div>
          <div className="when-closed">
            <ModeItem icon={<CalendarDays />} label={`${pc.date} · ${date}`} onClick={toggleCollapsed} />
          </div>
          <p className="room-mode-section">{pc.title}</p>
          <ModeItem
            icon={<LayoutGrid />}
            label={pc.all}
            pressed={zoneId === "all"}
            active={zoneId === "all"}
            onClick={() => {
              setZoneId("all");
              viewport.reset();
            }}
          />
          {zones.map((z) => (
            <ModeItem
              key={z.id}
              icon={<span className="room-mode-initial">{z.name.trim().charAt(0).toUpperCase() || "·"}</span>}
              label={z.name}
              pressed={zone?.id === z.id}
              active={zone?.id === z.id}
              onClick={() => {
                setZoneId(z.id);
                setSelected(null);
                viewport.reset();
              }}
            />
          ))}
          <p className="room-mode-section">{pc.modeStatus}</p>
          {(["all", "free", "reserved", "seated"] as const).map((s) => (
            <ModeItem
              key={s}
              icon={s === "all" ? <ListFilter /> : <span className={`status-dot status-${s}`} />}
              label={pc[s]}
              count={s === "all" ? active.length : counts[s]}
              pressed={filter === s}
              active={filter === s}
              onClick={() => setFilter(s)}
            />
          ))}
          {roomMode.actions.length > 0 && <p className="room-mode-section">{pc.modeActions}</p>}
          {roomMode.actions.filter(a => !editor.editing || a.id === "add-zone").map((a) => (
            <ModeItem key={a.id} icon={a.icon} label={a.label} onClick={a.onClick} />
          ))}
          <div className="room-mode-foot">
            <div className="room-mode-zoom">
              <button
                type="button"
                className="room-mode-mini"
                title={c.zoomOut}
                aria-label={c.zoomOut}
                disabled={zoom <= 0.5}
                onClick={() => viewport.zoomBy(1 / 1.25)}
              >
                <Minus />
              </button>
              <span className="room-mode-zoom-value when-open">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                className="room-mode-mini"
                title={c.zoomIn}
                aria-label={c.zoomIn}
                disabled={zoom >= 4}
                onClick={() => viewport.zoomBy(1.25)}
              >
                <Plus />
              </button>
            </div>
          </div>
        </aside>
        <div className="room-mode-stage">
          <header>
            <h2>{zone?.name ?? c.allRooms}</h2>
            <span>
              {active.length} {pc.tables.toLowerCase()} · {active.reduce((sum, t) => sum + t.seats, 0)} {pc.capacity}
            </span>
          </header>
          {canvas}
          {editPanel}
        </div>
        <RoomEditorExit editor={editor} />
        {operationEl}
      </div>,
      document.body,
    );
  }
  if (wantOpen) return null;
  return (
    <div className={`room-widget flex h-full min-h-0 flex-col ${page ? "room-page-widget" : ""}`}>
      <header className="widget-drag-handle flex shrink-0 items-center gap-1.5 pb-2">
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{zone?.name ?? (page ? c.allRooms : c.floor)}{page && <span className="ml-3 text-xs font-normal text-muted-foreground">{active.length} {pc.tables.toLowerCase()} · {active.reduce((sum, t) => sum + t.seats, 0)} {pc.capacity}</span>}</h2>
        {roomMode ? (
          <span role="presentation" className="room-mode-cta">
            <button type="button" onClick={() => setMode(true)}>
              <Maximize2 />
              {pc.modeTitle}
            </button>
          </span>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            className="!h-7 !w-7"
            title={c.full}
            aria-label={c.full}
            onClick={() => setFull(true)}
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </Button>
        )}
        {!page && <Button
          variant="ghost"
          size="icon"
          className="!h-7 !w-7"
          aria-label={c.configureWidgets}
          title={c.configureWidgets}
          onClick={() => {
            document.dispatchEvent(new CustomEvent("crumb-edit-widgets"));
          }}
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>}
      </header>
      {(page || zones.length > 1) && (
        <div
          className="room-tabs mb-2 flex shrink-0 gap-0.5 overflow-x-auto"
          role="tablist"
          aria-label={c.floor}
        >
          {page && <Button role="tab" aria-selected={zoneId === "all"} variant="ghost" className="!h-7 shrink-0 px-2 text-[11px]" onClick={() => { setZoneId("all"); viewport.reset(); }}>{pc.all}</Button>}
          {zones.map((z) => (
            <Button
              key={z.id}
              role="tab"
              aria-selected={zone?.id === z.id}
              variant="ghost"
              className="!h-7 shrink-0 px-2 text-[11px]"
              onClick={() => {
                setZoneId(z.id);
                setSelected(null);
                viewport.reset();
              }}
            >
              {z.name}
            </Button>
          ))}
        </div>
      )}
      {page && <div className="room-status-filters" role="group" aria-label={c.tableStatus}>{(['all', 'free', 'reserved', 'seated'] as const).map(s => <Button key={s} variant="ghost" size="sm" aria-pressed={filter === s} onClick={() => setFilter(s)}>{s !== 'all' && <span className={`status-dot status-${s}`} />}{pc[s]}<span className="text-muted-foreground tabular-nums">{s === 'all' ? active.length : counts[s]}</span></Button>)}</div>}
      {canvas}
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-1 pt-2">
        <div className="flex gap-2 text-[10px]">
          {(["free", "seated", "reserved"] as const).map((s) => (
            <span key={s} className="inline-flex items-center gap-1 whitespace-nowrap">
              <span className={`status-dot status-${s}`} />
              {c[s]} ({counts[s]})
            </span>
          ))}
        </div>
        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            className="!h-6 !w-6"
            aria-label={c.zoomOut}
            disabled={zoom <= 0.5}
            onClick={() => viewport.zoomBy(1 / 1.25)}
          >
            <Minus className="h-3 w-3" />
          </Button>
          <span className="w-9 text-center text-[10px] tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="!h-6 !w-6"
            aria-label={c.zoomIn}
            disabled={zoom >= 4}
            onClick={() => viewport.zoomBy(1.25)}
          >
            <Plus className="h-3 w-3" />
          </Button>
        </div>
      </footer>
      {operationEl}
      {!expanded && (
        <Dialog open={full} onOpenChange={setFull}>
          <DialogContent className="!h-[85dvh] !w-[95vw] !max-w-6xl">
            <DialogHeader className="sr-only">
              <DialogTitle>{c.floor}</DialogTitle>
            </DialogHeader>
            <RoomWidget expanded now={now} date={date} />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
