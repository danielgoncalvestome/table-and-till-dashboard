import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { BookingFlow, bookingInfoQuery } from "./BookingFlow";
import { BOOKING_FAB, bookingFabStyle } from "@/lib/menu-design";

export const BOOKING_FAB_COPY = {
  pt: { label: "Reservar mesa", option: "Botão de reservas", hint: "Botão flutuante no fundo do menu que abre as reservas", colour: "Cor do botão", ink: "Cor do texto" },
  en: { label: "Book a table", option: "Booking button", hint: "Floating button at the bottom of the menu that opens bookings", colour: "Button colour", ink: "Text colour" },
} as const;

/** The pill itself; the surface sits on the wrapper so the panel's transparent-button rule cannot hide it. */
function Pill({ lang, styles, preview, onClick }: { lang: Lang; styles: unknown; preview?: boolean; onClick?: () => void }) {
  return <div className="menu-booking-fab" data-preview={preview === true}>
    <span className="menu-booking-fab-pill" data-menu-edit={BOOKING_FAB} style={bookingFabStyle(styles) as CSSProperties}><button type="button" onClick={onClick}><CalendarDays size={16} aria-hidden="true" />{BOOKING_FAB_COPY[lang].label}</button></span>
  </div>;
}

export function MenuBookingFabPreview({ lang, styles }: { lang: Lang; styles: unknown }) {
  return <Pill lang={lang} styles={styles} preview />;
}

/** Floating button on the public menu: opens the booking form as a sheet over the menu, without leaving the page. */
export function MenuBookingFab({ slug, lang, styles }: { slug: string; lang: Lang; styles: unknown }) {
  const [state, setState] = useState<"closed" | "open" | "closing">("closed");
  // Loaded up front so the sheet opens at once, and so the button only shows when bookings really are available.
  const { data: info } = useQuery(bookingInfoQuery(slug));
  const close = () => { setState("closing"); window.setTimeout(() => setState("closed"), 260); };
  useEffect(() => {
    if (state !== "open") return;
    const keydown = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [state]);
  if (!info) return null;
  return <>
    <Pill lang={lang} styles={styles} onClick={() => setState("open")} />
    {state !== "closed" && createPortal(<BookingFlow slug={slug} overlay={state} onClose={close} />, document.body)}
  </>;
}
