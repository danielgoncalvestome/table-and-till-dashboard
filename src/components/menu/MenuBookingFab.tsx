import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import type { Lang } from "@/lib/i18n";
import { BookingFlow, bookingInfoQuery } from "./BookingFlow";
import { BOOKING_FAB } from "@/lib/menu-design";
import { FabPill } from "./MenuFabs";

export const BOOKING_FAB_COPY = {
  pt: { label: "Reservar mesa", option: "Botão de reservas", hint: "Botão flutuante no fundo do menu que abre as reservas", colour: "Cor do botão", ink: "Cor do texto" },
  en: { label: "Book a table", option: "Booking button", hint: "Floating button at the bottom of the menu that opens bookings", colour: "Button colour", ink: "Text colour" },
} as const;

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
    <FabPill id={BOOKING_FAB} styles={styles} label={BOOKING_FAB_COPY[lang].label} onClick={() => setState("open")} />
    {state !== "closed" && createPortal(<BookingFlow slug={slug} overlay={state} onClose={close} />, document.body)}
  </>;
}
