import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { widgetPage } from "@/lib/widget-page";
import { useI18n } from "@/lib/i18n";

/** Bounded pages instead of partially visible rows or an internal scroll area. */
export function WidgetList({ children, rowHeight = 56, columns = 1, className = "", previous, next }: {
  children: ReactNode; rowHeight?: number; columns?: number; className?: string; previous?: string; next?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const { lang } = useI18n();
  const labels = lang === "pt" ? { previous: "Anterior", next: "Seguinte", pages: "Páginas" } : { previous: "Previous", next: "Next", pages: "Pages" };
  const [capacity, setCapacity] = useState(columns);
  const [page, setPage] = useState(0);
  const rows = Children.toArray(children);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const resize = new ResizeObserver(() => {
      const widget = el.closest(".widget-fit-box");
      const available = Math.max(rowHeight, (widget?.clientHeight ?? el.clientHeight) - 64);
      setCapacity(Math.max(1, Math.floor(available / rowHeight)) * columns);
    });
    resize.observe(el);
    const widget = el.closest(".widget-fit-box");
    if (widget) resize.observe(widget);
    return () => resize.disconnect();
  }, [columns, rowHeight]);
  const range = widgetPage(rows.length, capacity, page);
  return <div ref={box} className="widget-list">
    <div className={`widget-list-items ${className}`}>{rows.slice(range.start, range.end)}</div>
    {range.pages > 1 && <nav className="widget-list-pages" aria-label={labels.pages}>
      <Button variant="ghost" size="icon" aria-label={previous ?? labels.previous} title={previous ?? labels.previous} disabled={range.page === 0} onClick={() => setPage(range.page - 1)}><ChevronLeft /></Button>
      <span aria-live="polite">{range.start + 1}–{range.end} / {rows.length}</span>
      <Button variant="ghost" size="icon" aria-label={next ?? labels.next} title={next ?? labels.next} disabled={range.page === range.pages - 1} onClick={() => setPage(range.page + 1)}><ChevronRight /></Button>
    </nav>}
  </div>;
}