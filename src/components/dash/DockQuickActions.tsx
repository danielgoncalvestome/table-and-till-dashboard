import { useVenuePlan } from "@/lib/use-plans";
import { planFeature } from "@/lib/billing-rules";
import {
  Check,
  Plus,
  Settings2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { DOCK_ACTIONS, type DockAction, type DockActionId } from "@/lib/dock-actions";
import { useDashboardCustomization } from "./DashboardCustomization";
import { WorkspaceOperation } from "./WorkspaceOperations";
import { useRestaurant } from "@/lib/restaurant";
import { canAccess } from "@/lib/team-rules";
import { useNavigate } from "@tanstack/react-router";
import { useWorkspaceCopy, useRoomPageCopy } from "@/lib/i18n";
import { bookingActionVisible } from '@/lib/booking-rules';

export function QuickActionIcon({
  action,
  className = "",
}: {
  action: DockAction;
  className?: string;
}) {
  const Icon = action.icon;
  return (
    <span
      className={`dock-action-icon ${className}`}
      style={{ color: action.color }}
      aria-hidden="true"
    >
      {action.id === "new-order" ? (
        <svg
          viewBox="0 0 48 48"
          className="quick-action-art"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M8 34h32v4H8z" fill="currentColor" fillOpacity=".15" />
          <path d="M11 33c0-18 26-18 26 0H11Z" fill="currentColor" fillOpacity=".22" />
          <path d="M24 16v-4m-3 0h6M16 29c0-5 3-8 6-9" strokeLinecap="round" />
          <path d="M8 38h32" strokeLinecap="round" />
        </svg>
      ) : action.id === "new-reservation" ? (
        <svg
          viewBox="0 0 48 48"
          className="quick-action-art"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <rect x="9" y="10" width="30" height="30" rx="6" fill="currentColor" fillOpacity=".08" />
          <path d="M9 20h30M16 7v8M32 7v8" strokeLinecap="round" />
          <path d="M10 15h28v5H10z" fill="currentColor" fillOpacity=".7" stroke="none" />
          {[16, 24, 32].map((x) => (
            <g key={x}>
              <rect
                x={x - 2}
                y="25"
                width="4"
                height="4"
                rx="1"
                fill="currentColor"
                stroke="none"
              />
              <rect
                x={x - 2}
                y="33"
                width="4"
                height="4"
                rx="1"
                fill="currentColor"
                fillOpacity=".45"
                stroke="none"
              />
            </g>
          ))}
        </svg>
      ) : action.id === "seat" ? (
        <svg
          viewBox="0 0 48 48"
          className="quick-action-art"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <ellipse cx="24" cy="18" rx="16" ry="7" fill="currentColor" fillOpacity=".24" />
          <path
            d="M14 22v15m20-15v15M10 34h7m14 0h7M6 22v9h8m-8-9h6M42 22v9h-8m8-9h-6M8 31v7m32-7v7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx="24" cy="17" rx="12" ry="4" strokeOpacity=".5" />
        </svg>
      ) : action.id === "new-dish" ? (
        <svg
          viewBox="0 0 48 48"
          className="quick-action-art"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="24" cy="25" r="12" fill="currentColor" fillOpacity=".08" />
          <circle cx="24" cy="25" r="8" strokeOpacity=".45" />
          <path
            d="M6 11v9m4-9v9M4 16h8v5l-4 3v14M41 11c-6 5-6 13 0 13v14M41 11v13"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : (
        <Icon className={action.id === "waitlist" ? "h-[56%] w-[56%]" : "h-[68%] w-[68%]"} strokeWidth={1.8} />
      )}
      {action.plus && (
        <span className="dock-action-plus" style={{ backgroundColor: action.color }}>
          <Plus className="dock-action-plus-icon h-3 w-3" strokeWidth={3} />
        </span>
      )}
    </span>
  );
}
export function DockQuickActions() {
  const { actions } = useDashboardCustomization();
  const { restaurant: r } = useRestaurant();
  const { data: venuePlan } = useVenuePlan(r.id);
  const [open, setOpen] = useState<DockActionId | null>(null);
  const c = useWorkspaceCopy();
  const pc = useRoomPageCopy();
  const navigate = useNavigate();
  const labels = {
    "new-order": c.newOrder,
    "new-reservation": c.newReservation,
    seat: c.seat,
    release: c.release,
    "new-dish": c.newDish,
    waitlist: c.waitlist,
    "block-table": c.blockTable,
    "pause-room": c.pauseRoom,
    "room-mode": pc.modeTitle,
  };
  return (
    <>
      {actions.map((id) => {
        const action = DOCK_ACTIONS.find((a) => a.id === id);
        if (!action || !bookingActionVisible(id, r.booking_simple_mode) || (!canAccess(r.role, r.permissions, action.permission) || !planFeature(venuePlan ?? null, action.permission))) return null;
        return (
          <Button
            key={id}
            variant="ghost"
            className="dock-item !h-auto !p-0 flex-col"
            onClick={() => (id === "room-mode" ? void navigate({ to: "/dashboard/room", search: { full: 1 } }) : setOpen(id))}
            title={labels[id]}
            aria-label={labels[id]}
          >
            <QuickActionIcon action={action} className="h-12 w-12" />
            <span className="mt-0.5 h-1 w-1 rounded-full bg-transparent" />
          </Button>
        );
      })}
      {open && <WorkspaceOperation key={open} action={open} onClose={() => setOpen(null)} />}
    </>
  );
}
/** Only this selected button opens the second Dock. */
export function DockMiniConfigurator() {
  const { configOpen, setConfigOpen } = useDashboardCustomization();
  const c = useWorkspaceCopy();
  return (
    <Button
      variant="ghost"
      size="icon"
      className="!h-7 !w-7"
      aria-label={c.customize}
      title={c.customize}
      aria-pressed={configOpen}
      aria-expanded={configOpen}
      onClick={() => setConfigOpen(!configOpen)}
    >
      <Settings2 className="h-3.5 w-3.5" />
    </Button>
  );
}
export function DockConfigurator() {
  const {
    configOpen,
    setConfigOpen,
    actions,
    toggleAction,
  } = useDashboardCustomization();
  const { restaurant: r } = useRestaurant();
  const { data: venuePlan } = useVenuePlan(r.id);
  const c = useWorkspaceCopy();
  const pc = useRoomPageCopy();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!configOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setConfigOpen(false);
    };
    const outside = (e: PointerEvent) => {
      if (e.target instanceof Element && !e.target.closest(".dock-wrap")) setConfigOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", outside);
    };
  }, [configOpen, setConfigOpen]);
  if (!configOpen) return null;
  const labels = {
    "new-order": c.newOrder,
    "new-reservation": c.newReservation,
    seat: c.seat,
    release: c.release,
    "new-dish": c.newDish,
    waitlist: c.waitlist,
    "block-table": c.blockTable,
    "pause-room": c.pauseRoom,
    "room-mode": pc.modeTitle,
  };
  return (
    <div ref={panel} className="dock-config-panel dock-mini" role="dialog" aria-label={c.customize}>
      <div className="flex items-center gap-1 border-b pb-2">
        <span className="text-xs font-medium">{c.actions}</span>
        <Button
          size="icon"
          variant="ghost"
          className="ml-auto !h-7 !w-7"
          aria-label={c.close}
          onClick={() => setConfigOpen(false)}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
        <div className="grid grid-cols-3 gap-2 py-3">
          {DOCK_ACTIONS.filter((a) => bookingActionVisible(a.id, r.booking_simple_mode) && canAccess(r.role, r.permissions, a.permission) && planFeature(venuePlan ?? null, a.permission)).map(
            (action) => (
              <Button
                key={action.id}
                variant="ghost"
                className="!h-auto min-w-0 flex-col !justify-start gap-2 !px-1 !py-2"
                data-selection="plain"
                aria-pressed={actions.includes(action.id)}
                aria-label={labels[action.id]}
                onClick={() => toggleAction(action.id)}
              >
                <span className="relative">
                  <QuickActionIcon action={action} className="h-10 w-10" />
                  {actions.includes(action.id) && (
                    <span className="absolute -bottom-1 -right-1 grid h-4 w-4 place-items-center rounded-full bg-st-free text-background">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </span>
                <span className="w-full whitespace-normal text-center text-[11px] leading-tight">{labels[action.id]}</span>
              </Button>
            ),
          )}
        </div>

    </div>
  );
}

export function AddWidgetsButton({ floating = false }: { floating?: boolean } = {}) {
  const { editing, catalogueOpen, setCatalogueOpen } = useDashboardCustomization();
  const c = useWorkspaceCopy();
  if (!editing) return null;
  const pill = (
    <div
      className={`dock-mini dock-add-widgets rounded-full ${
        floating ? "" : "absolute bottom-full left-1/2 mb-2 -translate-x-1/2"
      }`}
    >
      <Button
        variant="ghost"
        data-selection="plain"
        className="dock-add-widgets-button"
        aria-expanded={catalogueOpen}
        onClick={() => setCatalogueOpen(!catalogueOpen)}
      >
        <Plus className="h-3.5 w-3.5" />
        {c.addWidgets}
      </Button>
    </div>
  );
  if (!floating) return pill;
  return (
    <div className="dock-wrap pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center">
      <div className="pointer-events-auto">{pill}</div>
    </div>
  );
}

export function DashboardEditControl() {
  const { editing, setEditing } = useDashboardCustomization();
  const c = useWorkspaceCopy();
  return (
    <Button
      variant="ghost"
      className="menubar-word shrink-0"
      data-selection="plain"
      aria-label={c.widgets}
      title={editing ? c.done : c.edit}
      aria-pressed={editing}
      aria-expanded={editing}
      onClick={() => setEditing(!editing)}
    >
      {c.widgets}
    </Button>
  );
}
