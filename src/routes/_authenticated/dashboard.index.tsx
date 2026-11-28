import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import GridLayout, { type Layout } from "react-grid-layout";
import { Check, Grip, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDashboardCustomization } from "@/components/dash/DashboardCustomization";
import { OverviewWidget, useOverviewData } from "@/components/dash/OverviewWidgets";
import { OVERVIEW_COLUMNS, OVERVIEW_ROWS, type SectionId } from "@/lib/overview-layout";
import { useWorkspaceCopy } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Crumb" },
      {
        name: "description",
        content:
          "Sala interativa, reservas, pedidos e indicadores do restaurante num espaço personalizável.",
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
  const { layout, editing, setEditing, saveLayout, patchWidget } = useDashboardCustomization();
  const c = useWorkspaceCopy();
  const data = useOverviewData();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [mobilePage, setMobilePage] = useState(0);
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const edit = () => setEditing(true);
    document.addEventListener("crumb-edit-widgets", edit);
    return () => document.removeEventListener("crumb-edit-widgets", edit);
  }, [setEditing]);
  const visible = layout.filter((x) => !x.hidden),
    mobile = size.width > 0 && size.width < 700;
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
  const render = (id: SectionId) => (
    <div className={`workspace-widget workspace-widget-${id} ${editing ? "widget-editing" : ""}`}>
      {editing && (
        <div className="widget-editor">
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
      <OverviewWidget id={id} data={data} />
    </div>
  );
  return (
    <div
      ref={box}
      className="overview-desktop relative h-full min-h-0"
      aria-label="Widgets do dashboard"
    >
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
              minW: 2,
              minH: 1,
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
          >
            {visible.map((item) => (
              <div key={item.id}>{render(item.id)}</div>
            ))}
          </GridLayout>
        ))}
      {!visible.length && (
        <div className="grid h-full place-items-center">
          <Button
            variant="ghost"
            onClick={() => document.dispatchEvent(new CustomEvent("crumb-edit-widgets"))}
          >
            <Pencil className="h-4 w-4" />
            {c.widgets}
          </Button>
        </div>
      )}
      {editing && (
        <div className="widget-edit-done">
          <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
            <Check className="h-4 w-4" />
            {c.done}
          </Button>
        </div>
      )}
    </div>
  );
}
