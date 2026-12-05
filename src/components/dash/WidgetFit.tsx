import { useEffect, useRef, type ReactNode } from "react";

/** Fit the entire live widget, not a screenshot; pointer targets scale with it. */
export function WidgetFit({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = box.current;
    const body = content.current;
    if (!host || !body) return;
    let frame = 0;
    const measure = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (!width || !height) return;
      const kpi = !!body.querySelector(".kpi-capsule");
      let scale = host.closest(".mobile-kpis") ? 1 : Math.min(1, width / (kpi ? 140 : 240));
      for (let i = 0; i < 12; i++) {
        body.style.zoom = String(scale);
        body.style.width = `${width / scale}px`;
        body.style.height = `${height / scale}px`;
        const ratio = Math.min(1, (width / scale) / Math.max(1, body.scrollWidth), (height / scale) / Math.max(1, body.scrollHeight));
        if (ratio >= 0.995) break;
        scale *= ratio * 0.985;
      }
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const resize = new ResizeObserver(schedule);
    resize.observe(host);
    const mutation = new MutationObserver(schedule);
    mutation.observe(body, { childList: true, subtree: true, characterData: true });
    body.addEventListener("load", schedule, true);
    schedule();
    void document.fonts.ready.then(schedule);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutation.disconnect();
      body.removeEventListener("load", schedule, true);
    };
  }, []);
  return <div ref={box} className="widget-fit-box"><div ref={content} className="widget-fit">{children}</div></div>;
}