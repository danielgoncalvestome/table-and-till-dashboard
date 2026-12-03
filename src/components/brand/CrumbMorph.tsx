import { useEffect, useState } from "react";
import wordmark from "@/assets/crumb-wordmark.png.asset.json";
import wordmarkLight from "@/assets/crumb-wordmark-light.png.asset.json";
import mark from "@/assets/crumb-mark.png.asset.json";
import markLight from "@/assets/crumb-mark-light.png.asset.json";

/** Animated Crumb logo: the wordmark fades away and the mark takes its place. */
export function CrumbMorph({
  variant = "dark",
  heightPx = 48,
  collapsed,
  loop = false,
  className = "",
}: {
  variant?: "dark" | "light";
  heightPx?: number;
  collapsed?: boolean;
  loop?: boolean;
  className?: string;
}) {
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    if (!loop) return;
    const id = setInterval(() => setAuto((v) => !v), 2600);
    return () => clearInterval(id);
  }, [loop]);
  const isIcon = collapsed ?? auto;
  const h = heightPx;
  const wW = 3.554 * h;
  const mW = 1.084 * h;
  return (
    <span
      role="img"
      aria-label="Crumb"
      data-state={isIcon ? "icon" : "full"}
      className={`crumb-morph relative inline-flex items-center justify-center ${className}`}
      style={{ height: h, width: isIcon ? mW : wW }}
    >
      <img
        src={variant === "light" ? wordmarkLight.url : wordmark.url}
        alt=""
        className="crumb-morph-wordmark absolute left-0 top-0"
        style={{ height: h, width: wW }}
      />
      <img
        src={variant === "light" ? markLight.url : mark.url}
        alt=""
        className="crumb-morph-mark absolute left-1/2 top-0"
        style={{ height: h, width: mW, marginLeft: -mW / 2 }}
      />
    </span>
  );
}
