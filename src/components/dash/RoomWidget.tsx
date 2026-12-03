import { useId, useState } from "react";
import {
  CalendarDays,
  CalendarPlus,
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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useResData } from "@/components/res/data";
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
export function RoomWidget({ now, expanded = false, date = todayStr(), page = false }: { now: number; expanded?: boolean; date?: string; page?: boolean }) {
  const c = useWorkspaceCopy();
  const pc = useRoomPageCopy();
  const { r, zones, tables, res } = useResData(date);
  const qc = useQueryClient();
  const uid = useId().replace(/:/g, "");
  const [zoneId, setZoneId] = useState(page ? "all" : "");
  const [filter, setFilter] = useState("all");
  const [zoom, setZoom] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const [full, setFull] = useState(false);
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
  const zf = page ? 1.6 / 0.64 : 1.35,
    worldW = width * zf,
    worldH = height * zf,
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
    if (error) return toast.error(error.message);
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
  return (
    <div className={`room-widget flex h-full min-h-0 flex-col ${page ? "room-page-widget" : ""}`}>
      <header className="widget-drag-handle flex shrink-0 items-center gap-1.5 pb-2">
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{zone?.name ?? (page ? c.allRooms : c.floor)}{page && <span className="ml-3 text-xs font-normal text-muted-foreground">{active.length} {pc.tables.toLowerCase()} · {active.reduce((sum, t) => sum + t.seats, 0)} {pc.capacity}</span>}</h2>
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
                    {s !== "free" && (
                      <g transform={`translate(${t.w / 2 - 9} -12)`}>
                        <rect width={18} height={18} rx={6} className="room-status-badge" />
                        {s === "seated" ? (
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
      {operation && (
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
      )}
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
