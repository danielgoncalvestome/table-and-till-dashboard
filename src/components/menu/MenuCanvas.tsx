import { useEffect, useRef, type ReactNode } from "react";
import { menuOffset, resolvedStyle } from "@/lib/text-styles";

/** Refit saved free positions to the current public canvas, including narrow phones. */
export function MenuCanvas({ styles, children }: { styles: unknown; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let frame = 0;
    function fit() {
      if (!root) return;
      const bounds = root.getBoundingClientRect();
      for (const node of root.querySelectorAll<HTMLElement>("[data-menu-edit]")) {
        const s = resolvedStyle(styles, node.dataset.menuEdit ?? "");
        if (!s.x && !s.y) { node.style.removeProperty("--menu-safe-x"); continue; }
        const box = node.getBoundingClientRect();
        const transform = getComputedStyle(node).transform;
        const currentX = transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m41;
        const origin = box.left - currentX;
        const min = bounds.left - origin;
        const max = Math.max(min, bounds.right - origin - box.width);
        const x = Math.max(min, Math.min(max, menuOffset(s.x)));
        node.style.setProperty("--menu-safe-x", `${x}px`);
      }
    }
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(fit); };
    const observer = new ResizeObserver(schedule); observer.observe(root);
    for (const node of root.querySelectorAll<HTMLElement>("[data-menu-edit]")) observer.observe(node);
    root.addEventListener("load", schedule, true); window.addEventListener("resize", schedule); schedule();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); root.removeEventListener("load", schedule, true); window.removeEventListener("resize", schedule); };
  }, [styles, children]);
  return <div ref={ref} className="menu-canvas">{children}</div>;
}