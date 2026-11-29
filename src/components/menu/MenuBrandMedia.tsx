import { MenuElement } from "./MenuElement";
import { mediaStyle } from "@/lib/text-styles";

/** Shared brand imagery; editor and published menus use identical geometry. */
export function MenuBrandMedia({ r, height = 160 }: { r: { logo_url?: string; cover_url?: string; cover_color?: string; name?: string; text_styles?: unknown }; height?: number }) {
  if (!r.logo_url && !r.cover_url && !r.cover_color) return null;
  return <MenuElement key={"cover"} id={"cover"} styles={r.text_styles}><div data-menu-edit="cover" className="relative flex w-full items-center justify-center overflow-hidden bg-cover bg-center" style={{ height, backgroundImage: r.cover_url ? `url(${r.cover_url})` : undefined, backgroundColor: r.cover_color || "var(--m-bg)", ...mediaStyle(r.text_styles, "cover") }}>
    {r.logo_url && <MenuElement key={"logo"} id={"logo"} styles={r.text_styles}><img data-menu-edit="logo" src={r.logo_url} alt={r.name ?? ""} className="max-w-[80%] object-contain" style={{ height: height - 24, ...mediaStyle(r.text_styles, "logo") }} /></MenuElement>}
  </div></MenuElement>;
}