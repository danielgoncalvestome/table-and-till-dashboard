import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Clock, Loader2, Minus, Plus, UserRound, Users, UtensilsCrossed, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FONTS } from "@/lib/menu";
import { useI18n, useBookingVisualCopy } from "@/lib/i18n";
import type { MenuDesign } from "@/lib/menu-design";
import { bookingAppearance } from "@/lib/booking-design";

export function BookingAppearance({ f, name, children, onClose }: { f: MenuDesign; name: string; step?: number; simple?: boolean; children: ReactNode; onClose?: () => void }) {
  const c = useBookingVisualCopy(); const d = bookingAppearance(f);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el || el.closest('.booking-design-document')) return;
    const resize = () => el.style.setProperty('--booking-viewport', `${window.visualViewport?.height ?? window.innerHeight}px`);
    resize(); window.visualViewport?.addEventListener('resize', resize);
    window.addEventListener('resize', resize);
    return () => { window.visualViewport?.removeEventListener('resize', resize); window.removeEventListener('resize', resize); };
  }, []);
  return <div ref={root} className="public-booking booking-reference" data-card-style={d.booking_card_style} style={{ "--booking-bg": d.background_color, "--booking-ink": d.primary_color, fontFamily: FONTS.find((font) => font.id === d.font)?.css, backgroundImage: d.booking_background_url ? `url(${d.booking_background_url})` : undefined } as React.CSSProperties}>
    <div className="booking-reference-content">
      <header className="booking-surface booking-reference-header">
        <span className="booking-icon"><UtensilsCrossed size={20} /></span>
        <div className="min-w-0"><h1>{c.title}</h1><p className="truncate">{name}</p></div>
        {onClose && <Button size="icon" variant="ghost" aria-label={c.close} title={c.close} onClick={onClose}><X /></Button>}
      </header>
      {children}
    </div>
  </div>;
}

export function BookingFirstStep({ party, date, minDate, maxDate, partyMax, onParty, onDate, onNext, slots = [], loading = false, selectedTime = "", onTime = () => {}, manual = true, preview = false }: {
  styles?: unknown; party: number; date: string; minDate: string; maxDate?: string; partyMax?: number;
  onParty: (n: number) => void; onDate: (d: string) => void; onNext: () => void;
  slots?: string[]; loading?: boolean; selectedTime?: string; onTime?: (s: string) => void; manual?: boolean; preview?: boolean;
}) {
  const { lang } = useI18n(); const c = useBookingVisualCopy();
  const [week, setWeek] = useState(date); const [period, setPeriod] = useState<"lunch" | "dinner">("dinner");
  const [customParty, setCustomParty] = useState(party > 4);
  const [page, setPage] = useState(0);
  const start = new Date(`${week}T12:00:00`);
  const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const moveWeek = (amount: number) => { const d = new Date(start); d.setDate(d.getDate() + amount); setWeek(fmt(d)); };
  const filtered = slots.filter((s) => period === "lunch" ? Number(s.slice(0, 2)) < 17 : Number(s.slice(0, 2)) >= 17);
  const times = filtered.length ? filtered : slots;
  const pageCount = Math.max(1, Math.ceil(times.length / 6));
  const currentPage = Math.min(page, pageCount - 1);
  const visibleTimes = times.slice(currentPage * 6, currentPage * 6 + 6);
  useEffect(() => { setPage(0); }, [date, party, period]);
  return <>
    <section className="booking-surface booking-date-card">
      <div className="booking-month"><Button variant="ghost" size="icon" aria-label={c.previous} title={c.previous} disabled={week <= minDate} onClick={() => moveWeek(-7)}><ChevronLeft /></Button><h2>{start.toLocaleDateString(lang === "pt" ? "pt-PT" : "en-GB", { month: "long", year: "numeric" })}</h2><Button variant="ghost" size="icon" aria-label={c.next} title={c.next} disabled={!!maxDate && fmt(days[6]) >= maxDate} onClick={() => moveWeek(7)}><ChevronRight /></Button></div>
      <div className="booking-days">{days.map((d) => { const value = fmt(d); return <div key={value}><span>{d.toLocaleDateString(lang === "pt" ? "pt-PT" : "en-GB", { weekday: "short" }).slice(0, 1).toUpperCase()}</span><Button variant="ghost" aria-label={d.toLocaleDateString(lang === "pt" ? "pt-PT" : "en-GB")} aria-pressed={date === value} disabled={value < minDate || (!!maxDate && value > maxDate)} onClick={() => onDate(value)}>{d.getDate()}</Button><i aria-hidden="true" /></div>; })}</div>
      <details className="booking-other-date"><summary>{c.otherDate}</summary><Input aria-label={c.date} type="date" value={date} min={minDate} max={maxDate} onChange={(e) => { onDate(e.target.value); setWeek(e.target.value); }} /></details>
    </section>
    <section className="booking-surface booking-party-card">
      <h2><Users size={19} />{c.people}</h2>
      {!customParty ? <div className="booking-parties">{[1, 2, 3, 4].map((n) => <Button key={n} variant="ghost" aria-label={`${n} ${c.people}`} aria-pressed={party === n} onClick={() => { onParty(n); setCustomParty(false); }}>{n < 3 ? <UserRound size={16} /> : <Users size={16} />}{n}</Button>)}<Button variant="ghost" aria-label={c.more} title={c.more} onClick={() => setCustomParty(true)}>•••</Button></div>
      : <div className="booking-party-custom"><Button variant="ghost" size="icon" aria-label={c.fewer} onClick={() => onParty(Math.max(1, party - 1))}><Minus /></Button><Input aria-label={c.people} type="number" min={1} max={partyMax} value={party} onChange={(e) => onParty(Number(e.target.value))} /><Button variant="ghost" size="icon" aria-label={c.more} onClick={() => onParty(Math.min(partyMax ?? Infinity, party + 1))}><Plus /></Button><Button variant="ghost" size="icon" aria-label={c.close} onClick={() => setCustomParty(false)}><X /></Button></div>}
    </section>
    <section className="booking-surface booking-time-card">
      <h2><Clock size={19} />{c.time}</h2>
      <div className="booking-periods">{([['lunch', c.lunch], ['dinner', c.dinner]] as const).map(([id, title]) => <Button key={id} variant="ghost" aria-pressed={period === id} onClick={() => setPeriod(id)}>{title}</Button>)}</div>
      {loading ? <div className="booking-slot-state"><Loader2 className="animate-spin" size={18} />{c.loading}</div> : times.length ? <div className="booking-slot-pages" key={`${date}-${period}-${currentPage}`}><div className="booking-slots">{visibleTimes.map((s) => <Button key={s} variant="ghost" aria-pressed={selectedTime === s} onClick={() => onTime(s)}>{s.slice(0, 5)}</Button>)}</div>{pageCount > 1 && <nav className="booking-slot-pagination"><Button variant="ghost" size="icon" aria-label={c.previous} disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}><ChevronLeft /></Button><span aria-live="polite">{currentPage + 1} / {pageCount}</span><Button variant="ghost" size="icon" aria-label={c.next} disabled={currentPage === pageCount - 1} onClick={() => setPage(currentPage + 1)}><ChevronRight /></Button></nav>}</div> : <p className="booking-slot-state">{c.noSlots}</p>}
    </section>
    <Button className="booking-submit" onClick={onNext} disabled={!preview && (!selectedTime || loading || party < 1)}>{manual ? c.request : c.title}<ArrowRight size={19} /></Button>
  </>;
}
