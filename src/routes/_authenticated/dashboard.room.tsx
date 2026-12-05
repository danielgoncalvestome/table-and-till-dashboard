import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Armchair, LayoutList, Layers, Pencil, CalendarPlus, DoorOpen, ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RoomWidget, type RoomModeMenu } from "@/components/dash/RoomWidget";
import { WorkspaceOperation } from "@/components/dash/WorkspaceOperations";
import { FloorPlan } from "@/components/res/FloorPlan";
import { RoomSetupDialog } from "@/components/res/RoomSetupDialog";
import { ReservationCalendar } from "@/components/res/ReservationCalendar";
import { useRestaurant } from "@/lib/restaurant";
import { canAccess } from "@/lib/team-rules";
import { useRoomPageCopy } from "@/lib/i18n";
import { todayStr } from "@/lib/reservations";

export const Route = createFileRoute("/_authenticated/dashboard/room")({
  head: () => ({ meta: [{ title: "Salas — Crumb" }, { name: "description", content: "Controlo da sala em tempo real: planta, mesas e ações rápidas." }, { property: "og:title", content: "Salas — Crumb" }, { property: "og:description", content: "Controlo da sala em tempo real: planta, mesas e ações rápidas." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  validateSearch: (s: Record<string, unknown>): { full?: 1; manage?: 1 } => ({ ...(s["full"] ? { full: 1 as const } : {}), ...(s["manage"] ? { manage: 1 as const } : {}) }),
  component: Room,
});

function Room() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { restaurant: r } = useRestaurant();
  const c = useRoomPageCopy();
  const canEdit = canAccess(r.role, r.permissions, "room_edit");
  const canBook = canAccess(r.role, r.permissions, "reservations");
  const [date, setDate] = useState(todayStr());
  const [now, setNow] = useState(() => Date.now());
  const [setup, setSetup] = useState<"table" | "zone" | "manage" | null>(search.manage ? "manage" : null);
  const [editing, setEditing] = useState(false);
  const [operation, setOperation] = useState<"seat" | "new-reservation" | null>(null);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(timer); }, []);
  function shift(n: number) { const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() + n); setDate(todayStr(d)); }
  const roomMode: RoomModeMenu = {
    onShift: shift,
    onDate: setDate,
    open: !!search.full,
    onExit: () => { if (search.full) void navigate({ to: "/dashboard/room", search: {}, replace: true }); },
    actions: [
      ...(canBook ? [
        { id: "walkin", label: c.walkin, icon: <DoorOpen />, onClick: () => setOperation("seat") },
        { id: "new-reservation", label: c.newReservation, icon: <CalendarPlus />, onClick: () => setOperation("new-reservation") },
      ] : []),
      ...(canEdit ? [
        { id: "add-table", label: c.addTable, icon: <Armchair />, onClick: () => setSetup("table") },
        { id: "add-zone", label: c.addZone, icon: <Layers />, onClick: () => setSetup("zone") },
        { id: "manage", label: c.manage, icon: <LayoutList />, onClick: () => setSetup("manage") },
        { id: "edit-plan", label: c.editPlan, icon: <Pencil />, onClick: () => setEditing(true) },
      ] : []),
    ],
  };
  if (r.booking_simple_mode) return <ReservationCalendar initialView="agenda" canEditRoom={false} />;
  return <section className="room-page">
    <header className="room-page-toolbar">
      <div className="room-date-nav"><Button variant="ghost" size="icon" aria-label={c.previous} title={c.previous} onClick={() => shift(-1)}><ChevronLeft /></Button><div className="relative flex items-center gap-2"><CalendarDays className="h-3.5 w-3.5 text-muted-foreground" /><Input type="date" aria-label={c.date} value={date} onChange={e => e.target.value && setDate(e.target.value)} className="!w-auto !border-0 !bg-transparent !px-0 !text-xs !shadow-none" /></div><Button variant="ghost" size="icon" aria-label={c.next} title={c.next} onClick={() => shift(1)}><ChevronRight /></Button>{date !== todayStr() && <Button variant="ghost" size="sm" onClick={() => setDate(todayStr())}>{c.today}</Button>}</div>
      <div className="room-page-actions">
        {canBook && <><Button variant="ghost" size="sm" title={c.walkin} aria-label={c.walkin} onClick={() => setOperation("seat")}><DoorOpen /><span>{c.walkin}</span></Button><Button variant="ghost" size="sm" title={c.newReservation} aria-label={c.newReservation} onClick={() => setOperation("new-reservation")}><CalendarPlus /><span>{c.newReservation}</span></Button></>}
        {canEdit && <><span className="room-toolbar-divider" /><Button variant="ghost" size="sm" title={c.addTable} aria-label={c.addTable} onClick={() => setSetup("table")}><Armchair /><span>{c.addTable}</span></Button><Button variant="ghost" size="sm" title={c.addZone} aria-label={c.addZone} onClick={() => setSetup("zone")}><Layers /><span>{c.addZone}</span></Button><Button variant="ghost" size="icon" title={c.manage} aria-label={c.manage} onClick={() => setSetup("manage")}><Layers /></Button><Button variant="ghost" size="icon" title={c.editPlan} aria-label={c.editPlan} onClick={() => setEditing(true)}><Pencil /></Button></>}
      </div>
    </header>
    <RoomWidget now={now} date={date} page roomMode={roomMode} />
    {setup && canEdit && <RoomSetupDialog initial={setup} onClose={() => { setSetup(null); if (search.manage) void navigate({ to: "/dashboard/room", search: {}, replace: true }); }} />}
    {operation && <WorkspaceOperation action={operation} date={date} onClose={() => setOperation(null)} />}
    <Dialog open={editing} onOpenChange={setEditing}><DialogContent className="room-plan-dialog !max-w-6xl"><DialogHeader><DialogTitle>{c.editPlan}</DialogTitle></DialogHeader>{editing && <FloorPlan date={date} live={false} fullscreen onBook={() => {}} />}</DialogContent></Dialog>
  </section>;
}
