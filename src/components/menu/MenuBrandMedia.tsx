import { MenuElement } from "./MenuElement";

import { coverGeometry } from "@/lib/menu-sections";
import type { TextStyles } from "@/lib/text-styles";
import { MenuSection } from "./MenuSections";

/** Shared cover: bounded height and logo placement, identical in preview and public menus. */
export function MenuBrandMedia({ r, height = 140 }: { r: { logo_url?: string; cover_url?: string; cover_color?: string; name?: string; text_styles?: unknown }; height?: number }) {
  const styles = (r.text_styles ?? {}) as TextStyles;
  const g = coverGeometry(styles, height);
  return <MenuSection area="cover" styles={styles} className={`${g.sticky ? "menu-cover-pinned" : ""} ${!r.logo_url && !r.cover_url && !r.cover_color ? "menu-cover-empty" : ""}`}>
    <MenuElement id="cover" styles={styles}><div className="menu-cover-media" style={{ height: g.height, backgroundColor: r.cover_color || "var(--m-bg)" }}>
      {r.cover_url && <img src={r.cover_url} alt="" width={1200} height={600} fetchPriority="high" className="menu-cover-photo" style={{ objectFit: styles["cover"]?.fit ?? "cover", objectPosition: `${styles["cover"]?.focalX ?? 50}% ${styles["cover"]?.focalY ?? 50}%` }} />}
      {r.logo_url && <div className="menu-logo-slot" data-anchor={g.logoPosition}><MenuElement id="logo" styles={styles}><img data-menu-edit="logo" src={r.logo_url} alt={r.name ?? ""} width={256} height={256} className="menu-cover-logo" style={{ width: `${g.logoSize}%`, maxHeight: g.height - 24, objectFit: "contain" }} /></MenuElement></div>}
    </div></MenuElement>
  </MenuSection>;
}
