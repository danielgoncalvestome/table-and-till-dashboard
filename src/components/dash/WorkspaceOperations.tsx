import { useVenuePlan } from "@/lib/use-plans";
import { planFeature } from "@/lib/billing-rules";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { NewReservation } from "@/components/res/RoomShared";
import { TableOrderDialog } from "@/components/res/TableOrderDialog";
import { DishDialog } from "./DishDialog";
import { useRestaurant } from "@/lib/restaurant";
import { useWorkspaceCopy } from "@/lib/i18n";
import { useResData } from "@/components/res/data";
import { useCatalog } from "@/lib/use-catalog";
import { todayStr, tableState } from "@/lib/reservations";
import { supabase } from "@/integrations/supabase/client";
import type { DockActionId } from "@/lib/dock-actions";
import { ShoppingBag } from "lucide-react";

const TAKEAWAY = "takeaway";

export function WorkspaceOperation({
  action,
  initialTableId,
  onClose,
  date = todayStr(),
}: {
  action: DockActionId;
  initialTableId?: string;
  date?: string;
  onClose: () => void;
}) {
  const copy = useWorkspaceCopy();
  const { restaurant: r } = useRestaurant();
  const { data: venuePlan } = useVenuePlan(r.id);
  const { tables, res, zones } = useResData(date);
  const { data: catalog } = useCatalog(r.id);
  const qc = useQueryClient();
  // A new order starts as take-away, which needs no table; a table is the alternative.
  const [tableId, setTableId] = useState(initialTableId ?? (action === "new-order" ? TAKEAWAY : ""));
  const [confirmed, setConfirmed] = useState(!!initialTableId);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [party, setParty] = useState(2);
  const [busy, setBusy] = useState(false);
  const [confirmRelease, setConfirmRelease] = useState(false);
  const [zoneId, setZoneId] = useState("");
  const selected = tables.find((t) => t.id === tableId);
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["reservations", r.id] });
    void qc.invalidateQueries({ queryKey: ["orders"] });
  };
  if (action === "new-reservation" || action === "seat")
    return (
      <NewReservation
        date={date}
        {...(tableId ? { tableId } : {})}
        walkin={action === "seat"}
        onClose={onClose}
      />
    );
  if (action === "new-dish" && catalog?.cats.length)
    return (
      <DishDialog
        dish={null}
        cats={catalog.cats}
        restaurantId={r.id}
        defaultCategoryId={catalog.cats[0]?.id ?? ""}
        open
        onClose={onClose}
        onSaved={() => void qc.invalidateQueries({ queryKey: ["catalog", r.id] })}
      />
    );
  if (action === "new-order" && confirmed && (selected || tableId === TAKEAWAY))
    return <TableOrderDialog restaurantId={r.id} table={selected ?? null} takeaway={!selected} onClose={onClose} />;
  const title =
    action === "new-order"
      ? copy.newOrder
      : action === "release"
        ? copy.release
        : action === "new-dish"
          ? copy.newDish
          : copy.waitlist;
  const shown = (planFeature(venuePlan ?? null, "table") ? tables : []).filter(
    (t) =>
      t.active && (action !== "release" || tableState(t.id, res, r.late_tolerance_minutes).seated),
  );
  async function release() {
    if (!selected) return;
    const seated = tableState(selected.id, res, r.late_tolerance_minutes).seated;
    if (!seated) return;
    setBusy(true);
    // The existing completion trigger clears table orders together with the reservation.
    const { error } = await supabase
      .from("reservations")
      .update({ status: "completed", updated_at: new Date().toISOString() })
      .eq("id", seated.id);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    invalidate();

    onClose();
  }
  async function wait(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase
      .from("waitlist")
      .insert({ restaurant_id: r.id, name: name.trim(), phone, party });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    void qc.invalidateQueries({ queryKey: ["waitlist", r.id] });
    toast.success(copy.waitSaved);
    onClose();
  }
  const pause = action === "block-table" || action === "pause-room";
  const pickedRoom = zones.find((z) => z.id === zoneId);
  async function setOnline() {
    setBusy(true);
    const result =
      action === "pause-room" && pickedRoom
        ? await supabase
            .from("zones")
            .update({ online: !pickedRoom.online })
            .eq("id", pickedRoom.id)
        : selected
          ? await supabase
              .from("dining_tables")
              .update({ online: !selected.online })
              .eq("id", selected.id)
          : null;
    setBusy(false);
    if (!result) return;
    if (result.error) {
      toast.error(result.error.message);
      return;
    }
    void qc.invalidateQueries({ queryKey: ["tables", r.id] });
    void qc.invalidateQueries({ queryKey: ["zones", r.id] });

    onClose();
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {action === "block-table"
              ? copy.blockTable
              : action === "pause-room"
                ? copy.pauseRoom
                : title}
          </DialogTitle>
          <DialogDescription>
            {action === "new-dish"
              ? copy.noCats
              : action === "waitlist"
                ? r.name
                : confirmRelease
                  ? copy.confirmRelease
                  : action === "new-order"
                    ? copy.orderFor
                    : copy.selectTable}
          </DialogDescription>
        </DialogHeader>
        {action === "waitlist" ? (
          <form className="space-y-4" onSubmit={wait}>
            <div>
              <Label htmlFor="wait-name">{copy.name}</Label>
              <Input
                id="wait-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="wait-phone">{copy.phone}</Label>
                <Input id="wait-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="wait-party">{copy.party}</Label>
                <Input
                  id="wait-party"
                  type="number"
                  min={1}
                  max={50}
                  value={party}
                  onChange={(e) => setParty(Number(e.target.value))}
                />
              </div>
            </div>
            <Button disabled={busy || !name.trim()} type="submit">
              {copy.save}
            </Button>
          </form>
        ) : action === "new-dish" ? null : (
          <>
            {pause && <p className="text-xs text-muted-foreground">{copy.pauseNote}</p>}
            <div className="grid max-h-72 grid-cols-3 gap-2 overflow-y-auto">
              {action === "pause-room"
                ? zones
                    .filter((z) => z.active)
                    .map((z) => (
                      <Button
                        key={z.id}
                        variant="ghost"
                        aria-pressed={zoneId === z.id}
                        className="h-auto flex-col py-3"
                        onClick={() => setZoneId(z.id)}
                      >
                        <span>{z.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {z.online ? copy.active : copy.paused}
                        </span>
                      </Button>
                    ))
                : [...(action === "new-order" ? [null] : []), ...shown].map((t) => t === null ? (
                    <span key={TAKEAWAY} role="presentation" className="pick-tile" data-active={tableId === TAKEAWAY ? "true" : undefined}>
                      <Button
                        variant="ghost"
                        aria-pressed={tableId === TAKEAWAY}
                        className="h-auto w-full flex-col py-3"
                        onClick={() => setTableId(TAKEAWAY)}
                      >
                        <ShoppingBag className="h-4 w-4" />
                        <span>Take-away</span>
                      </Button>
                    </span>
                  ) : (
                    <span key={t.id} role="presentation" className="pick-tile" data-active={tableId === t.id ? "true" : undefined}>
                    <Button
                      variant="ghost"
                      aria-pressed={tableId === t.id}
                      className="h-auto w-full flex-col py-3"
                      onClick={() => {
                        setTableId(t.id);
                        setConfirmRelease(false);
                      }}
                    >
                      <span>
                        {copy.table} {t.label}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {t.seats} {copy.party.toLowerCase()}
                      </span>
                    </Button>
                    </span>
                  ))}
            </div>
            {action === "new-order" && (
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={onClose}>
                  {copy.cancel}
                </Button>
                <Button onClick={() => setConfirmed(true)}>{copy.proceed}</Button>
              </div>
            )}
            {pause && (selected || pickedRoom) && (
              <Button disabled={busy} onClick={() => void setOnline()}>
                {(action === "pause-room" ? pickedRoom?.online : selected?.online)
                  ? copy.pause
                  : copy.resume}
              </Button>
            )}
            {!shown.length && action !== "new-order" && (
              <p className="text-sm text-muted-foreground">
                {action === "release" ? copy.noSeated : copy.noTables}
              </p>
            )}
            {action === "release" && selected && (
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={onClose}>
                  {copy.cancel}
                </Button>
                <Button
                  disabled={busy}
                  onClick={() => (confirmRelease ? void release() : setConfirmRelease(true))}
                >
                  {confirmRelease ? copy.clear : copy.release}
                </Button>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
