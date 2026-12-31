import { planWidget } from "@/lib/billing-rules";
import { WidgetFit } from "@/components/dash/WidgetFit";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import GridLayout, { type Layout } from "react-grid-layout";
import { Grip, Square, SquareDashed, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDashboardCustomization } from "@/components/dash/DashboardCustomization";
import { OverviewWidget } from "@/components/dash/OverviewWidgets";
import { useNotifications } from "@/components/dash/NotificationProvider";
import { OVERVIEW_COLUMNS, OVERVIEW_ROWS, WIDGET_MIN_SIZE, isFramed, type SectionId } from "@/lib/overview-layout";
import { WidgetCatalogue } from "@/components/dash/WidgetCatalogue";
import { useWorkspaceCopy } from "@/lib/i18n";
import { bookingWidgetVisible } from '@/lib/booking-rules';

export const Route = createFileRoute("/_authenticated/dashboard/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Crumb" },
      {
        name: "description",
        content:
          "Sala interativa, reservas, pedidos e indicadores do espaço numa vista personalizável.",
      },
      { property: "og:title", content: "Dashboard — Crumb" },
      {
        property: "og:description",
        content: "Sala interativa, reservas, pedidos e indicadores em direto.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Overview,
});
function Overview() {
  const { layout, editing, setEditing, catalogueOpen, saveLayout, patchWidget, addWidget, draggingWidget, setDraggingWidget } = useDashboardCustomization();
  const c = useWorkspaceCopy();
  const { overview: data, log: notifications, togglePin, clearHistory } = useNotifications();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [mobilePage, setMobilePage] = useState(0);
  const [mobile, setMobile] = useState(false);
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
      setMobile(window.innerWidth < 768);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const visible = layout.filter((x) => !x.hidden && bookingWidgetVisible(x.id, data.r.booking_simple_mode) && planWidget(data.venuePlan, x.id));
  const capsuleIds: SectionId[] = ["occupancy", "reservations", "people", "clock", "peak"];
  const mobileCards = visible.filter((item) => !capsuleIds.includes(item.id));
  const commit = (next: Layout[], _old: Layout, moved: Layout) =>
    saveLayout(
      [...layout]
        .sort((a, b) => (a.id === moved.i ? -1 : b.id === moved.i ? 1 : 0))
        .map((item) => {
          const updated = next.find((x) => x.i === item.id);
          return updated
            ? { ...item, x: updated.x, y: updated.y, w: updated.w, h: updated.h }
            : item;
        }),
    );
  const render = (id: SectionId) => {
    const item = layout.find((x) => x.id === id);
    const framed = item ? isFramed(item) : true;
    return (
    <div className={`workspace-widget workspace-widget-${id} ${framed ? "" : "widget-unframed"} ${editing ? "widget-editing" : ""}`}>
      {editing && (
        <div className="widget-editor">
          <Button
            variant="ghost"
            size="icon"
            data-selection="plain"
            className={`!h-6 !w-6 ${framed ? "" : "opacity-50"}`}
            title={c.widgetBackground}
            aria-label={`${c.widgetBackground} ${c[id]}`}
            aria-pressed={framed}
            onClick={() => patchWidget(id, { framed: !framed })}
          >
            {framed ? <Square className="h-3.5 w-3.5 fill-current opacity-60" /> : <SquareDashed className="h-3.5 w-3.5" />}
          </Button>
          <span className="widget-move" title={c.move}>
            <Grip className="h-3.5 w-3.5" />
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="!h-6 !w-6"
            title={c.remove}
            aria-label={`${c.remove} ${c[id]}`}
            onClick={() => patchWidget(id, { hidden: true })}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      )}
      <WidgetFit><OverviewWidget id={id} data={data} notifications={notifications} onPin={togglePin} onClearHistory={clearHistory} /></WidgetFit>
    </div>
    );
  };
  return (
    <div
      ref={box}
      className={`overview-desktop relative h-full min-h-0 ${editing && catalogueOpen ? "catalogue-open" : ""}`}
      aria-label="Widgets do dashboard"
    >
      {editing && (
        <div className="dock-mini absolute -top-7 left-1/2 z-20 -translate-x-1/2 rounded-full">
          <Button
            variant="ghost"
            size="icon"
            data-selection="plain"
            className="!h-9 !w-9 rounded-full"
            title={c.done}
            aria-label={c.done}
            onClick={() => setEditing(false)}
          >
            <X className="h-[18px] w-[18px]" />
          </Button>
        </div>
      )}
      {size.width > 0 &&
        (mobile ? (
          <>
            <div className="mobile-kpis">
              {visible
                .filter((item) => capsuleIds.includes(item.id))
                .map((item) => (
                  <div key={item.id}>{render(item.id)}</div>
                ))}
            </div>
            <div
              ref={rail}
              className="mobile-widget-rail"
              onScroll={() => {
                const el = rail.current;
                if (el) setMobilePage(Math.round(el.scrollLeft / el.clientWidth));
              }}
            >
              {mobileCards.map((item) => (
                <div className="mobile-widget-page" key={item.id}>
                  {render(item.id)}
                </div>
              ))}
            </div>
            <div className="mobile-widget-pages" aria-label={c.widgets}>
              {mobileCards.map((item, i) => (
                <Button
                  key={item.id}
                  variant="ghost"
                  size="icon"
                  className="!h-6 !w-6"
                  aria-label={c[item.id]}
                  aria-pressed={mobilePage === i}
                  onClick={() =>
                    rail.current?.scrollTo({
                      left: i * rail.current.clientWidth,
                      behavior: "smooth",
                    })
                  }
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${mobilePage === i ? "bg-foreground" : "bg-muted-foreground/30"}`}
                  />
                </Button>
              ))}
            </div>
          </>
        ) : (
          <GridLayout
            className="workspace-grid"
            width={size.width}
            cols={OVERVIEW_COLUMNS}
            rowHeight={Math.max(1, (size.height - 7 * 12) / OVERVIEW_ROWS)}
            margin={[12, 12]}
            containerPadding={[0, 0]}
            maxRows={OVERVIEW_ROWS}
            autoSize={false}
            layout={visible.map((item) => ({
              i: item.id,
              x: item.x,
              y: item.y,
              w: item.w,
              h: item.h,
              minW: Math.min(item.w, WIDGET_MIN_SIZE[item.id].w),
              minH: Math.min(item.h, WIDGET_MIN_SIZE[item.id].h),
              maxH: OVERVIEW_ROWS - item.y,
            }))}
            isDraggable={editing}
            isResizable={editing}
            draggableHandle=".widget-drag-handle, .widget-move"
            draggableCancel="button,a,input,[role=tab],.room-canvas"
            compactType="vertical"
            preventCollision={false}
            isBounded
            useCSSTransforms
            onDragStop={commit}
            onResizeStop={commit}
            isDroppable={editing && draggingWidget !== null}
            droppingItem={{ i: "catalogue-drop", ...(draggingWidget ? WIDGET_MIN_SIZE[draggingWidget] : { w: 3, h: 2 }) }}
            onDropDragOver={() => draggingWidget ? WIDGET_MIN_SIZE[draggingWidget] : false}
            onDrop={(_next, dropped) => {
              if (draggingWidget && dropped) addWidget(draggingWidget, { x: dropped.x, y: dropped.y });
              setDraggingWidget(null);
            }}
          >
            {visible.map((item) => (
              <div key={item.id}>{render(item.id)}</div>
            ))}
          </GridLayout>
        ))}
      <WidgetCatalogue data={data} />
    </div>
  );
}
