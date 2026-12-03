import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRestaurant } from "@/lib/restaurant";
import { canAccess } from "@/lib/team-rules";
import { NewReservation } from "@/components/res/RoomShared";
import { Customers, ResStats, Waitlist } from "@/components/res/Panels";
import { PendingReservations } from "@/components/res/PendingReservations";
import { ReservationCalendar } from "@/components/res/ReservationCalendar";
import { todayStr } from "@/lib/reservations";
import { isResSection, type ResSection } from "@/lib/reservation-sections";

export const Route = createFileRoute("/_authenticated/dashboard/reservations")({
  head: () => ({ meta: [{ title: "Reservas e mesas — Crumb" }, { name: "description", content: "Gira reservas, mesas e zonas do espaço." }, { property: "og:title", content: "Reservas e mesas — Crumb" }, { property: "og:description", content: "Gira reservas, mesas e zonas do espaço." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  validateSearch: (s: Record<string, unknown>): { nova?: 1; tab?: ResSection | "settings" } => ({ ...(s.nova ? { nova: 1 as const } : {}), ...(s.tab === "settings" ? { tab: "settings" as const } : isResSection(s.tab) ? { tab: s.tab } : {}) }),
  beforeLoad: ({ search }) => { if (search.tab === "tables") throw redirect({ to: "/dashboard/room", search: { manage: 1 }, replace: true }); if (search.tab === "settings") throw redirect({ to: "/dashboard/manage", search: { s: "reservations", checkout: undefined }, replace: true }); },
  component: Reservations,
});

function Reservations() {
  const search = Route.useSearch();
  const tab: ResSection = isResSection(search.tab) ? search.tab : "list";
  const [date] = useState(todayStr());
  const [open, setOpen] = useState<{ tableId?: string } | null>(search.nova ? {} : null);
  const { restaurant: r } = useRestaurant();
  const canEditRoom = canAccess(r.role, r.permissions, "room_edit");
  const calendar = tab === "list" || tab === "agenda" || (r.booking_simple_mode && tab === "tables");
  if (calendar) return (
    <ReservationCalendar key={tab} initialView={r.booking_simple_mode || tab === "agenda" ? "agenda" : "day"} initialNew={!!search.nova} canEditRoom={canEditRoom} sidebarFooter={r.booking_enabled ? <Button asChild variant="outline" size="sm" className="justify-start rounded-xl"><a href={`https://crumb.pt/r/${r.slug}/reservar`} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" />Página pública</a></Button> : undefined} />
  );
  return (
    <div>

      {tab === "wait" && <Waitlist />}
      {tab === "clients" && <Customers />}
      {tab === "stats" && <ResStats />}
      {tab === "confirmations" && <PendingReservations />}
      {open && <NewReservation date={date} tableId={open.tableId} onClose={() => setOpen(null)} />}
    </div>
  );
}

