import { useEffect, useRef, type ReactNode, type CSSProperties } from "react";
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
      const scale = root.offsetWidth ? bounds.width / root.offsetWidth : 1;
      for (const node of root.querySelectorAll<HTMLElement>("[data-menu-edit]")) {
        const s = resolvedStyle(styles, node.dataset["menuEdit"] ?? "");
        if (!s.x && !s.y) { node.style.removeProperty("--menu-safe-x"); continue; }
        const box = node.getBoundingClientRect();
        const transform = getComputedStyle(node).transform;
        const currentX = transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m41;
        const origin = box.left - currentX * scale;
        const min = (bounds.left - origin) / scale;
        const max = Math.max(min, (bounds.right - origin - box.width) / scale);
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
  const page = resolvedStyle(styles, "page");
  return <div ref={ref} className="menu-canvas" data-product-layout={page.productLayout} style={{ "--product-gap": `${page.gap ?? 16}px` } as CSSProperties}>{children}</div>;
}