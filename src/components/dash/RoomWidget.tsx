import { useEffect, useId, useState, type ReactNode } from "react";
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

export function RoomWidget({ now, expanded = false, date = todayStr(), page = false, roomMode }: { now: number; expanded?: boolean; date?: string; page?: boolean; roomMode?: RoomModeMenu }) {
  const c = useWorkspaceCopy();
  const pc = useRoomPageCopy();
  const { r, zones, tables, res } = useResData(date);
  const pendingOrderTables = useTablesWithUndeliveredOrders(r.id);
  const qc = useQueryClient();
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
    setMode(false);
    onExit?.();
  }
  useEffect(() => {
    if (!mode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // A dialog or list that is open takes the Escape for itself.
      if (document.querySelector('[role="dialog"], [role="listbox"], [role="menu"]')) return;
      setMode(false);
      onExit?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mode, onExit]);
  const [showOrders, setShowOrders] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [operation, setOperation] = useState<{ action: DockActionId; tableId: string } | null>(
    null,
  );
  const zone = zoneId === "all" ? undefined : zones.find((z) => z.id === zoneId) ?? zones[0];
  const active = tables.filter((t) => t.active && (!zone || t.zone_id === zone.id));
  const samePosition =
    active.length > 1 && active.every((t) => t.x === active[0]?.x && t.y === active[0]?.y);
  const positioned = active.map((t, i) =>
    samePosition ? { ...t, x: 50 + (i % 4) * 150, y: 50 + Math.floor(i / 4) * 140 } : t,
  );
  const minX = Math.min(...positioned.map((t) => t.x - 35)),
    minY = Math.min(...positioned.map((t) => t.y - 35));
  const width = Math.max(160, ...positioned.map((t) => t.x + t.w + 35)) - minX,
    height = Math.max(120, ...positioned.map((t) => t.y + t.h + 35)) - minY;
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
        {active.length ? (
          <svg
            className="h-full w-full"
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
                patternTransform={`translate(${cx} ${cy}) scale(${zoom}) translate(${-cx} ${-cy})`}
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
              transform={`translate(${cx} ${cy}) scale(${zoom}) translate(${-cx} ${-cy})`}
            >
              {positioned.map((t) => {
                const ts = tableState(t.id, res, r.late_tolerance_minutes, now),
                  s = ts.state === "late" ? "reserved" : ts.state;
                if (page && filter !== 'all' && filter !== s) return null;
                return (
                  <g
                    key={t.id}
                    transform={`translate(${t.x} ${t.y}) rotate(${t.rotation} ${t.w / 2} ${t.h / 2})`}
                    className={`room-table room-table-${s}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${c.table} ${t.label} · ${c[s]} · ${t.seats} ${c.party.toLowerCase()}`}
                    onClick={() => {
                      setSelected(t.id);
                      setShowOrders(false);
                      setShowNext(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelected(t.id);
                      }
                    }}
                  >
                    <title>{`${c.table} ${t.label} · ${c[s]}${ts.seated ? ` · ${ts.seated.name} · ${hhmm(ts.seated.ends_at)}` : ts.next ? ` · ${hhmm(ts.next.starts_at)}` : ""}`}</title>
                    <Chairs table={t} />
                    <rect
                      width={t.w}
                      height={t.h}
                      rx={t.shape === "round" ? Math.min(t.w, t.h) / 2 : 12}
                      fill={`url(#${s}-${uid})`}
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
                    {(s !== "free" || pendingOrderTables.has(t.id)) && (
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
          open={!!pick && !!state}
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
              setZoom(1);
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
                setZoom(1);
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
          {roomMode.actions.map((a) => (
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
                onClick={() => setZoom((z) => Math.max(0.5, z / 1.25))}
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
                onClick={() => setZoom((z) => Math.min(4, z * 1.25))}
              >
                <Plus />
              </button>
            </div>
            <ModeItem icon={<Minimize2 />} label={pc.modeExit} onClick={exitMode} />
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
        </div>
        {operationEl}
      </div>,
      document.body,
    );
  }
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
          {page && <Button role="tab" aria-selected={zoneId === "all"} variant="ghost" className="!h-7 shrink-0 px-2 text-[11px]" onClick={() => { setZoneId("all"); setZoom(1); }}>{pc.all}</Button>}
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
                setZoom(1);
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
            onClick={() => setZoom((z) => Math.max(0.5, z / 1.25))}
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
            onClick={() => setZoom((z) => Math.min(4, z * 1.25))}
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
