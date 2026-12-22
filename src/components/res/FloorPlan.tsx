import { useEffect, useState } from "react";
import { RoomWidget, type RoomModeMenu } from "@/components/dash/RoomWidget";
import { useRoomPageCopy } from "@/lib/i18n";
import { todayStr } from "@/lib/reservations";

/** Legacy callers now use the same room canvas and its integrated editor. */
export function FloorPlan({ date, live, onBook, fullscreen = false }: { date: string; live: boolean; onBook: (tableId: string) => void; fullscreen?: boolean }) {
  const c = useRoomPageCopy();
  const [day, setDay] = useState(date);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => setDay(date), [date]);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(timer); }, []);
  const roomMode: RoomModeMenu = {
    editRequest: live ? 0 : 1,
    onDate: setDay,
    onShift: (n) => { const d = new Date(`${day}T12:00:00`); d.setDate(d.getDate() + n); setDay(todayStr(d)); },
    actions: [{ id: "new-reservation", label: c.newReservation, icon: null, onClick: () => onBook("") }],
  };
  return <div className={fullscreen ? "h-full min-h-0" : "h-[500px]"}><RoomWidget now={now} date={day} expanded page roomMode={roomMode} /></div>;
}
