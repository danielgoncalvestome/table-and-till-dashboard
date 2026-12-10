import type { CSSProperties, ReactNode } from "react";
import { Bell, CalendarCheck, CalendarDays, Clock, Heart, Phone, Plus, Receipt, ShoppingBag, ShoppingBasket, ShoppingCart, Star, Utensils, type LucideIcon } from "lucide-react";
import { FABS, fabSettings, fabSlots, fabStyle, type FabIcon, type FabId, type FabPosition } from "@/lib/menu-design";

export const FAB_ICON: Record<FabIcon, LucideIcon> = {
  calendar: CalendarDays, "calendar-check": CalendarCheck, clock: Clock, utensils: Utensils, bell: Bell, bag: ShoppingBag,
  cart: ShoppingCart, basket: ShoppingBasket, receipt: Receipt, star: Star, heart: Heart, phone: Phone, plus: Plus,
};

export const FAB_COPY = {
  pt: {
    booking: "Botão de reservas", cart: "Botão do carrinho", cartHint: "Editar o botão flutuante do carrinho", cartLabel: "Carrinho", add: "Botão de adicionar", addHint: "Editar o botão flutuante de adicionar o produto", addLabel: "Adicionar", showAdd: "Mostrar botão", showPrice: "Mostrar o preço", options: "Opções",
    content: "Conteúdo", both: "Ícone e texto", icon: "Só ícone", text: "Só texto", label: "Texto do botão", iconChoice: "Ícone",
    colours: "Cores", colour: "Cor do botão", ink: "Cor do texto e ícone", position: "Posição na página", top: "Topo", bottom: "Fundo", left: "esquerda", center: "centro", right: "direita",
    icons: { calendar: "Calendário", "calendar-check": "Calendário confirmado", clock: "Relógio", utensils: "Talheres", bell: "Campainha", bag: "Saco", cart: "Carrinho", basket: "Cesto", receipt: "Recibo", star: "Estrela", heart: "Coração", phone: "Telefone", plus: "Mais" },
  },
  en: {
    booking: "Booking button", cart: "Cart button", cartHint: "Edit the floating cart button", cartLabel: "Cart", add: "Add button", addHint: "Edit the floating button that adds the item", addLabel: "Add", showAdd: "Show button", showPrice: "Show the price", options: "Options",
    content: "Content", both: "Icon and text", icon: "Icon only", text: "Text only", label: "Button text", iconChoice: "Icon",
    colours: "Colours", colour: "Button colour", ink: "Text and icon colour", position: "Position on the page", top: "Top", bottom: "Bottom", left: "left", center: "centre", right: "right",
    icons: { calendar: "Calendar", "calendar-check": "Calendar check", clock: "Clock", utensils: "Cutlery", bell: "Bell", bag: "Bag", cart: "Cart", basket: "Basket", receipt: "Receipt", star: "Star", heart: "Heart", phone: "Phone", plus: "Plus" },
  },
} as const;

/** One floating button. The surface sits on the wrapper so the panel's transparent-button rule cannot hide it. */
export function FabPill({ id, styles, label, badge, extra, onClick }: { id: FabId; styles: unknown; label: string; badge?: ReactNode; extra?: ReactNode; onClick?: () => void }) {
  const s = fabSettings(styles, id);
  const Icon = FAB_ICON[s.icon];
  const text = s.text || label;
  return <span className="menu-fab-pill" data-menu-edit={id} data-content={s.content} style={fabStyle(styles, id) as CSSProperties}>
    <button type="button" aria-label={text} onClick={onClick}>{s.content !== "text" && <Icon size={16} aria-hidden="true" />}{s.content !== "icon" && <span>{text}</span>}{extra}{badge}</button>
  </span>;
}

/** Fixed bars at the top and bottom of the menu; buttons that share a place sit side by side instead of overlapping. */
export function FabDock({ styles, items, preview, edge }: { styles: unknown; items: Partial<Record<FabId, ReactNode>>; preview?: boolean; edge?: "top" | "bottom" }) {
  const slots = fabSlots(styles, FABS.filter((id) => items[id]));
  return <>{(["top", "bottom"] as const).filter((e) => !edge || e === edge).map((e) => {
    const cells = (["left", "center", "right"] as const).map((side) => [side, slots[`${e}-${side}` as FabPosition] ?? []] as const);
    if (cells.every(([, ids]) => ids.length === 0)) return null;
    return <div key={e} className="menu-fab-bar" data-edge={e} data-preview={preview === true}>
      {cells.map(([side, ids]) => <div key={side} data-side={side}>{ids.map((id) => <div key={id} className="contents">{items[id]}</div>)}</div>)}
    </div>;
  })}</>;
}
