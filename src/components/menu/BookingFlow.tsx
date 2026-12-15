import { emailReservationConfirmed } from "@/lib/customer-email-notify";
import { emailVenueReservation } from "@/lib/venue-email-notify";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BookingAppearance, BookingFirstStep } from "@/components/menu/BookingAppearance";
import { bookingAppearance } from "@/lib/booking-design";
import { useBookingCopy } from "@/lib/i18n";
import { validBookingEmail, validBookingParty } from "@/lib/booking-rules";
import { resError, todayStr } from "@/lib/reservations";
import { useBookingRealtime } from "@/lib/booking-realtime";

export const bookingInfoQuery = (slug: string) => ({
  queryKey: ["book-info", slug] as const,
  queryFn: async () => (await supabase.rpc("public_booking_info", { _slug: slug })).data?.[0] ?? null,
});

/** The public booking form: a page of its own, or (with `overlay`) a sheet over the digital menu. */
export function BookingFlow({ slug, onClose, overlay }: { slug: string; onClose: () => void; overlay?: "open" | "closing" }) {
  const c = useBookingCopy();
  const { data: info, isLoading } = useQuery(bookingInfoQuery(slug));
  const [step, setStep] = useState(1);
  const [party, setParty] = useState(2);
  const [date, setDate] = useState(todayStr());
  const [time, setTime] = useState("");
  const [f, setF] = useState({ name: "", phone: "", email: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const { data: slots, isFetching } = useQuery({ queryKey: ["slots", slug, date, party], enabled: !!info, queryFn: async () => (await supabase.rpc("public_slots", { _slug: slug, _date: date, _party: party })).data?.map((s) => s.slot) ?? [] });
  useBookingRealtime(slug);

  if (isLoading) return overlay ? null : <div className="grid min-h-screen place-items-center text-muted-foreground">A carregar…</div>;
  if (!info) return overlay ? null : <div className="grid min-h-screen place-items-center p-6 text-center text-muted-foreground">As reservas online não estão disponíveis para este espaço.</div>;
  const d = bookingAppearance(info.booking_design);
  const max = new Date();
  if (info.max_days_ahead != null) max.setDate(max.getDate() + info.max_days_ahead);
  const simple = (info.booking_design as Record<string, unknown> | null)?.["simple_mode"] === true;
  const manual = (info.booking_design as Record<string, unknown> | null)?.["require_confirmation"] !== false;

  async function submit() {
    if (busy) return;
    if (!validBookingParty(party, simple, 30) || !time || !slots?.includes(time) || !f.name.trim() || !validBookingEmail(f.email)) return setErr(c.invalid);
    setBusy(true); setErr("");
    const { data: booked, error } = await supabase.rpc("public_book", { _slug: slug, _date: date, _time: time, _party: party, _name: f.name.trim(), _phone: f.phone.trim(), _email: f.email.trim(), _notes: f.notes });
    setBusy(false);
    if (error) { setErr(resError(error.message) ?? c.invalid); return; }
    emailVenueReservation(booked);
    emailReservationConfirmed(booked, document.documentElement.lang === "en" ? "en" : "pt");
    setStep(4);
  }

  return (
    <BookingAppearance step={step} f={d} name={info.name} logoUrl={info.logo_url} onClose={onClose} {...(overlay ? { overlay } : {})}>
      {step < 4 && <BookingFirstStep styles={d.text_styles} contact={f} onContact={(field, value) => setF(current => ({ ...current, [field]: value }))} {...(d.booking_suggested_times ? { suggestedTimes: d.booking_suggested_times } : {})} {...(d.booking_time_style ? { timeStyle: d.booking_time_style } : {})} party={party} date={date} minDate={todayStr()} {...(info.max_days_ahead != null ? { maxDate: todayStr(max) } : {})} {...(simple ? {} : { partyMax: 30 })} onParty={(n) => { setParty(n); setTime(""); }} onDate={(value) => { setDate(value); setTime(""); }} slots={slots ?? []} loading={isFetching} selectedTime={time} onTime={setTime} manual={manual} busy={busy} error={err} onNext={() => { void submit(); }} />}
      {step === 4 && (
        <div className="booking-surface booking-details-form py-6 text-center">
          <CalendarCheck className="mx-auto h-12 w-12" />
          <h2 className="mt-4">{manual ? c.submitted : c.confirmed}</h2>
          {manual && <p className="mt-2 text-sm text-muted-foreground">{c.waiting}</p>}
          <p className="mt-2 text-sm text-muted-foreground">{party} pessoas · {new Date(date).toLocaleDateString("pt-PT")} · {time}</p>
          <button type="button" className="mt-6 inline-block text-sm underline" onClick={onClose}>Ver o menu</button>
        </div>
      )}
    </BookingAppearance>
  );
}
