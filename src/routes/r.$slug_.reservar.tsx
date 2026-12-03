import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BookingAppearance, BookingFirstStep } from "@/components/menu/BookingAppearance";
import { bookingAppearance } from "@/lib/booking-design";
import { useBookingCopy, useBookingVisualCopy } from "@/lib/i18n";
import { validBookingParty } from '@/lib/booking-rules';
import { resError, todayStr } from "@/lib/reservations";

export const Route = createFileRoute("/r/$slug_/reservar")({
  head: () => ({ meta: [{ title: "Reservas online — Crumb" }, { name: "description", content: "Faça a sua reserva online em poucos passos." }, { property: "og:title", content: "Reservas online — Crumb" }, { property: "og:description", content: "Faça a sua reserva online em poucos passos." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Book,
});

function Book() {
  const { slug } = Route.useParams();
  const c = useBookingCopy();
  const visual = useBookingVisualCopy();
  const { data: info, isLoading } = useQuery({ queryKey: ["book-info", slug], queryFn: async () => (await supabase.rpc("public_booking_info", { _slug: slug })).data?.[0] ?? null });
  const [step, setStep] = useState(1);
  const [party, setParty] = useState(2);
  const [date, setDate] = useState(todayStr());
  const [time, setTime] = useState("");
  const [f, setF] = useState({ name: "", phone: "", email: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const { data: slots, isFetching } = useQuery({ queryKey: ["slots", slug, date, party], enabled: !!info, refetchInterval: 15000, queryFn: async () => (await supabase.rpc("public_slots", { _slug: slug, _date: date, _party: party })).data?.map((s) => s.slot) ?? [] });

  if (isLoading) return <div className="grid min-h-screen place-items-center text-muted-foreground">A carregar…</div>;
  if (!info) return <div className="grid min-h-screen place-items-center p-6 text-center text-muted-foreground">As reservas online não estão disponíveis para este espaço.</div>;
  const d = bookingAppearance(info.booking_design);
  const max = new Date();
  if (info.max_days_ahead != null) max.setDate(max.getDate() + info.max_days_ahead);
  const simple = (info.booking_design as Record<string, unknown> | null)?.["simple_mode"] === true;
  const manual = (info.booking_design as Record<string, unknown> | null)?.["require_confirmation"] !== false;

  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (!validBookingParty(party, simple, 30)) return setErr(c.invalid); setBusy(true); setErr("");
    const { error } = await supabase.rpc("public_book", { _slug: slug, _date: date, _time: time, _party: party, _name: f.name, _phone: f.phone, _email: f.email, _notes: f.notes });
    setBusy(false);
    if (error) return setErr(resError(error.message));
    setStep(4);
  }

  return (
    <BookingAppearance step={step} f={d} name={info.name} logoUrl={info.logo_url} onClose={() => { window.location.href = `/r/${slug}`; }}>
          {step < 3 && <BookingFirstStep suggestedTimes={d.booking_suggested_times} timeStyle={d.booking_time_style} party={party} date={date} minDate={todayStr()} maxDate={info.max_days_ahead != null ? todayStr(max) : undefined} partyMax={simple ? undefined : 30} onParty={(n) => { setParty(n); setTime(""); }} onDate={(value) => { setDate(value); setTime(""); }} slots={slots ?? []} loading={isFetching} selectedTime={time} onTime={setTime} manual={manual} onNext={() => { if (!validBookingParty(party, simple, 30) || !time || !slots?.includes(time)) return; setStep(3); }} />}
          {(step === 3 || step === 5) && (
            <form key={step} onSubmit={submit} className="booking-surface booking-details-form">
              <p className="booking-summary">{party} {visual.people.toLowerCase()} · {new Date(`${date}T12:00:00`).toLocaleDateString("pt-PT")} · {time.slice(0, 5)}</p>
              {step === 3 ? <>
                <label>{visual.name}<Input aria-label={visual.name} autoComplete="name" required maxLength={100} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
                <label>{visual.phone}<Input aria-label={visual.phone} autoComplete="tel" type="tel" maxLength={30} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
                <Button type="button" variant="ghost" className="booking-optional-details" onClick={() => setStep(5)}>{visual.optionalDetails} →</Button>
              </> : <>
                <label>{visual.email}<Input aria-label={visual.email} autoComplete="email" type="email" maxLength={200} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
                <label>{visual.notes}<Textarea aria-label={visual.notes} rows={2} maxLength={500} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
              </>}
              {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
              <div className="booking-form-actions"><Button type="button" variant="ghost" onClick={() => setStep(step === 5 ? 3 : 1)}>← {visual.back}</Button>{step === 5 ? <Button type="button" className="booking-submit" onClick={() => setStep(3)}>{visual.continue}</Button> : <Button disabled={busy} className="booking-submit">{busy ? <span className="animate-pulse">{visual.loading}</span> : manual ? c.request : c.confirm}</Button>}</div>
            </form>
          )}
          {step === 4 && (
            <div className="booking-surface booking-details-form py-6 text-center">
              <CalendarCheck className="mx-auto h-12 w-12" />
              <h2 className="mt-4">{manual ? c.submitted : c.confirmed}</h2>
              {manual && <p className="mt-2 text-sm text-muted-foreground">{c.waiting}</p>}
              <p className="mt-2 text-sm text-muted-foreground">{party} pessoas · {new Date(date).toLocaleDateString("pt-PT")} · {time}</p>
              <a href={`/r/${slug}`} className="mt-6 inline-block text-sm underline">Ver o menu</a>
            </div>
          )}
    </BookingAppearance>
  );
}
