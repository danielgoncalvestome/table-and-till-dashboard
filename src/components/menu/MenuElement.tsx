import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { canHideMenuElement, resolvedStyle, textStyle } from "@/lib/text-styles";
import { useVisualDesignCopy } from "@/lib/i18n";

function contentText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(contentText).join(" ");
  if (node && typeof node === "object" && "props" in node) return contentText((node.props as { children?: ReactNode }).children);
  return "";
}

/** Visibility never changes dish availability; hidden elements remain recoverable in the editor. */
export function MenuElement({ id, styles, children }: { id: string; styles: unknown; children: ReactNode }) {
  const c = useVisualDesignCopy(); const s = resolvedStyle(styles, id);
  if (!canHideMenuElement(id)) return <>{children}</>;
  if (s.hidden) return <div data-menu-edit={id} hidden>{children}</div>;
  if (s.collapsed) {
    const names: Record<string, string> = { logo: c.logo, cover: c.cover, image: c.photo, contacts: c.contacts, languages: c.languages, search: c.search, footer: c.footer, navigation: c.nav };
    return <details data-menu-edit={id} className="public-menu-collapse" style={textStyle(styles, id)}><summary><span>{contentText(children).trim().slice(0, 60) || names[id.split(":")[0] ?? ""] || c.details}</span><ChevronDown size={14} /></summary><div>{children}</div></details>;
  }
  return <>{children}</>;
}