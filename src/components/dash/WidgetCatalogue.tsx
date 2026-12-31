import { planWidget } from "@/lib/billing-rules";
import { WidgetFit } from "@/components/dash/WidgetFit";
import { useEffect } from "react";
import { Plus, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDashboardCustomization } from "./DashboardCustomization";
import { OverviewWidget, type useOverviewData } from "./OverviewWidgets";
import { useWorkspaceCopy } from "@/lib/i18n";
import { useNotifications } from "./NotificationProvider";
import { bookingWidgetVisible } from '@/lib/booking-rules';

export function WidgetCatalogue({ data }: { data: ReturnType<typeof useOverviewData> }) {
  const { layout, editing, setEditing, catalogueOpen, setCatalogueOpen, addWidget, setDraggingWidget, resetLayout } = useDashboardCustomization();
  const c = useWorkspaceCopy();
  const { log: notifications } = useNotifications();
  useEffect(() => {
    if (!editing) return;
    const close = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (catalogueOpen) setCatalogueOpen(false);
      else setEditing(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [editing, setEditing, catalogueOpen, setCatalogueOpen]);
  if (!editing || !catalogueOpen) return null;
  const available = layout.filter((item) => item.hidden && bookingWidgetVisible(item.id, data.r.booking_simple_mode) && planWidget(data.venuePlan, item.id));
  return (
    <aside className="widget-catalogue" aria-label={c.widgets}>
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b px-4 py-3">
        <h2 className="min-w-0 text-sm font-semibold">{c.widgets}</h2>
        <div className="flex shrink-0 gap-1">
          <Button size="icon" variant="ghost" title={c.reset} aria-label={c.reset} onClick={resetLayout}>
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" title={c.close} aria-label={c.close} onClick={() => setCatalogueOpen(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {!available.length && <p className="py-6 text-center text-xs text-muted-foreground">{c.allWidgetsAdded}</p>}
        {available.map((item) => (
          <div key={item.id} className="widget-catalogue-item mb-4" draggable
            aria-label={c[item.id]}
            onDragStart={(event) => {
              event.dataTransfer.setData("text/plain", item.id);
              event.dataTransfer.effectAllowed = "copy";
              setDraggingWidget(item.id);
            }}
            onDragEnd={() => setDraggingWidget(null)}>
            <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <span className="min-w-0 text-xs font-medium">{c[item.id]}</span>
              <Button size="icon" variant="ghost" title={c.addWidget} aria-label={`${c.addWidget} ${c[item.id]}`} onClick={() => addWidget(item.id)}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="widget-catalogue-preview" onClick={() => addWidget(item.id)}>
              <div className={`workspace-widget workspace-widget-${item.id} pointer-events-none`} inert>
                <WidgetFit><OverviewWidget id={item.id} data={data} notifications={notifications} /></WidgetFit>
              </div>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}