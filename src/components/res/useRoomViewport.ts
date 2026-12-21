import { useEffect, useRef, useState, type PointerEvent } from "react";

/** SVG screen ↔ room coordinates, cursor-anchored wheel zoom and pointer pan/pinch. */
export function useRoomViewport(zoom: number, setZoom: (z: number) => void, cx: number, cy: number) {
  const [svg, setSvg] = useState<SVGSVGElement | null>(null);
  const group = useRef<SVGGElement | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const view = useRef({ zoom, pan, cx, cy }); view.current = { zoom, pan, cx, cy };
  const points = useRef(new Map<number, { x: number; y: number }>());
  const rootPoint = (x: number, y: number) => {
    const matrix = svg?.getScreenCTM();
    return matrix ? new DOMPoint(x, y).matrixTransform(matrix.inverse()) : { x, y };
  };
  const roomPoint = (x: number, y: number) => {
    const matrix = group.current?.getScreenCTM();
    return matrix ? new DOMPoint(x, y).matrixTransform(matrix.inverse()) : rootPoint(x, y);
  };
  const changeZoom = (next: number, anchor: { x: number; y: number }) => {
    const v = view.current, z = Math.min(4, Math.max(0.35, next)), ratio = z / v.zoom;
    const p = { x: anchor.x - v.cx - (anchor.x - v.cx - v.pan.x) * ratio, y: anchor.y - v.cy - (anchor.y - v.cy - v.pan.y) * ratio };
    view.current = { ...v, zoom: z, pan: p }; setZoom(z); setPan(p);
  };
  const wheelRef = useRef<(e: WheelEvent) => void>(() => {});
  wheelRef.current = (e) => {
    e.preventDefault();
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
    changeZoom(view.current.zoom * Math.exp(-Math.max(-400, Math.min(400, dy)) * 0.0015), rootPoint(e.clientX, e.clientY));
  };
  useEffect(() => {
    if (!svg) return;
    const wheel = (e: WheelEvent) => wheelRef.current(e);
    svg.addEventListener("wheel", wheel, { passive: false });
    return () => svg.removeEventListener("wheel", wheel);
  }, [svg]);
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest('[data-plan-item]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    points.current.set(e.pointerId, rootPoint(e.clientX, e.clientY));
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const old = points.current.get(e.pointerId); if (!old) return;
    const next = rootPoint(e.clientX, e.clientY);
    const others = [...points.current.entries()].filter(([id]) => id !== e.pointerId);
    const other = others[0]?.[1];
    if (other) {
      const dist = Math.hypot(old.x - other.x, old.y - other.y), nextDist = Math.hypot(next.x - other.x, next.y - other.y);
      if (dist > 0) changeZoom(view.current.zoom * nextDist / dist, { x: (next.x + other.x) / 2, y: (next.y + other.y) / 2 });
    } else { const p = { x: view.current.pan.x + next.x - old.x, y: view.current.pan.y + next.y - old.y }; view.current.pan = p; setPan(p); }
    points.current.set(e.pointerId, next);
  };
  const up = (e: PointerEvent<SVGSVGElement>) => { points.current.delete(e.pointerId); };
  const reset = () => { setPan({ x: 0, y: 0 }); setZoom(1); };
  return { setSvg, group, pan, roomPoint, down, move, up, reset, zoomBy: (factor: number) => changeZoom(view.current.zoom * factor, { x: cx, y: cy }), transform: `translate(${cx + pan.x} ${cy + pan.y}) scale(${zoom}) translate(${-cx} ${-cy})` };
}
