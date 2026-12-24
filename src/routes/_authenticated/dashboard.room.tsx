import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Layers, CalendarPlus, DoorOpen } from "lucide-react";
import { RoomWidget, type RoomModeMenu } from "@/components/dash/RoomWidget";
import { WorkspaceOperation } from "@/components/dash/WorkspaceOperations";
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
  const router = useRouter();
  const { roomNavigation } = Route.useRouteContext();
  const { restaurant: r } = useRestaurant();
  const c = useRoomPageCopy();
  const canEdit = canAccess(r.role, r.permissions, "room_edit");
  const canBook = canAccess(r.role, r.permissions, "reservations");
  const [date, setDate] = useState(todayStr());
  const [now, setNow] = useState(() => Date.now());
  const [setup, setSetup] = useState<"zone" | null>(null);
  const [editRequest] = useState(search.manage ? 1 : 0);
  const [operation, setOperation] = useState<"seat" | "new-reservation" | null>(null);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(timer); }, []);
  function shift(n: number) { const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() + n); setDate(todayStr(d)); }
  const roomMode: RoomModeMenu = {
    editRequest,
    onAddZone: () => setSetup("zone"),
    onShift: shift,
    onDate: setDate,
    open: true,
    onExit: () => { void router.navigate({ href: roomNavigation.returnTo, replace: true }); },
    actions: [
      ...(canBook ? [
        { id: "walkin", label: c.walkin, icon: <DoorOpen />, onClick: () => setOperation("seat") },
        { id: "new-reservation", label: c.newReservation, icon: <CalendarPlus />, onClick: () => setOperation("new-reservation") },
      ] : []),
      ...(canEdit ? [
        { id: "add-zone", label: c.addZone, icon: <Layers />, onClick: () => setSetup("zone") },
      ] : []),
    ],
  };
  if (r.booking_simple_mode) return <ReservationCalendar initialView="agenda" canEditRoom={false} />;
  return <section className="room-page">
    <RoomWidget now={now} date={date} page roomMode={roomMode} />
    {setup && canEdit && <RoomSetupDialog initial={setup} onClose={() => setSetup(null)} />}
    {operation && <WorkspaceOperation action={operation} date={date} onClose={() => setOperation(null)} />}
  </section>;
}
