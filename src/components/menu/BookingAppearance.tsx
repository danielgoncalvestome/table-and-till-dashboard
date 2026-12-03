import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Clock, Loader2, Minus, Plus, Users, UtensilsCrossed, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FONTS } from "@/lib/menu";
import { useI18n, useBookingVisualCopy } from "@/lib/i18n";
import type { MenuDesign } from "@/lib/menu-design";
import { bookingAppearance } from "@/lib/booking-design";
import { availableTimes, shiftedWeek } from "@/lib/booking-picker";

export function BookingAppearance({ f, name, logoUrl, children, onClose, step = 1 }: { f: MenuDesign; name: string; logoUrl?: string | null; step?: number; simple?: boolean; children: ReactNode; onClose?: () => void }) {
  const c = useBookingVisualCopy(); const d = bookingAppearance(f);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el || el.closest('.booking-design-document')) return;
    const html = document.documentElement;
    const previousBg = html.style.getPropertyValue('--booking-page-bg');
    html.classList.add('booking-page');
    html.style.setProperty('--booking-page-bg', d.background_color);
    const resize = () => {
      const height = window.visualViewport?.height ?? window.innerHeight;
      el.style.setProperty('--booking-viewport', `${height}px`);
      el.dataset['compact'] = height < 500 ? 'true' : 'false';
      window.scrollTo(0, 0);
    };
    resize(); window.visualViewport?.addEventListener('resize', resize);
    window.addEventListener('resize', resize);
    return () => {
      html.classList.remove('booking-page');
      if (previousBg) html.style.setProperty('--booking-page-bg', previousBg);
      else html.style.removeProperty('--booking-page-bg');
      window.visualViewport?.removeEventListener('resize', resize); window.removeEventListener('resize', resize);
    };
  }, [d.background_color]);
  return <div ref={root} className="public-booking booking-reference" data-step={step} data-card-style={d.booking_card_style} style={{ "--booking-bg": d.background_color, "--booking-ink": d.primary_color, fontFamily: FONTS.find((font) => font.id === d.font)?.css, backgroundImage: d.booking_background_url ? `url(${d.booking_background_url})` : undefined } as React.CSSProperties}>
    <div className="booking-reference-content">
      <header className="booking-surface booking-reference-header">
        <span className="booking-icon">{logoUrl ? <img src={logoUrl} alt={name} /> : <UtensilsCrossed size={18} />}</span>
        <div className="min-w-0"><h1>{c.title}</h1><p className="truncate">{name}</p></div>
        {onClose && <Button size="icon" variant="ghost" aria-label={c.close} title={c.close} onClick={onClose}><X /></Button>}
      </header>
      {children}
    </div>
  </div>;
}

function TimePicker({ times, selected, onChange }: { times: string[]; selected: string; onChange: (time: string) => void }) {
  const c = useBookingVisualCopy();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const active = times.includes(selected) ? selected : times[0] ?? '';
  const suggestions = times.slice(0, 6);
  const pages = Math.ceil(times.length / 6);
  const currentPage = Math.min(page, Math.max(0, pages - 1));
  useEffect(() => { if (active && active !== selected) onChange(active); }, [active, selected, onChange]);
  return <div className="booking-compact-time" aria-label={c.selectTime}>
    <div className="booking-time-suggestions">{suggestions.map(time => <Button key={time} variant="ghost" aria-pressed={active === time} onClick={() => onChange(time)}>{time.slice(0, 5)}</Button>)}</div>
    <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><Button variant="ghost" className="booking-time-trigger" aria-label={c.selectTime}><Clock size={13} /><span>{active.slice(0, 5)}</span><ChevronDown size={12} /></Button></PopoverTrigger><PopoverContent className="booking-time-menu" align="end"><div className="booking-time-menu-grid">{times.slice(currentPage * 6, currentPage * 6 + 6).map(t => <Button key={t} variant="ghost" aria-pressed={active === t} onClick={() => { onChange(t); setOpen(false); }}>{t.slice(0, 5)}</Button>)}</div>{pages > 1 && <nav><Button variant="ghost" size="icon" aria-label={c.previousTimes} disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}><ChevronLeft /></Button><span>{currentPage + 1} / {pages}</span><Button variant="ghost" size="icon" aria-label={c.nextTimes} disabled={currentPage >= pages - 1} onClick={() => setPage(currentPage + 1)}><ChevronRight /></Button></nav>}</PopoverContent></Popover>
  </div>;
}

export function BookingFirstStep({ party, date, minDate, maxDate, partyMax, onParty, onDate, onNext, slots = [], loading = false, selectedTime = "", onTime = () => {}, manual = true, preview = false, timeStyle = 'picker' }: {
  styles?: unknown; party: number; date: string; minDate: string; maxDate?: string; partyMax?: number;
  onParty: (n: number) => void; onDate: (d: string) => void; onNext: () => void;
  slots?: string[]; loading?: boolean; selectedTime?: string; onTime?: (s: string) => void; manual?: boolean; preview?: boolean; timeStyle?: 'picker' | 'slots';
}) {
  const { lang } = useI18n(); const c = useBookingVisualCopy();
  const [week, setWeek] = useState(date);
  const [customParty, setCustomParty] = useState(party > 4);
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState(1);
  const wheel = useRef({ distance: 0, at: 0 });
  const touch = useRef<{ x: number; y: number } | null>(null);
  const start = new Date(`${week}T12:00:00`);
  const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const lastDay = days.at(-1);
  const moveWeek = (amount: number) => { setDirection(amount > 0 ? 1 : -1); setWeek(shiftedWeek(week, amount, minDate, maxDate)); };
  const times = availableTimes(slots);
  const pageCount = Math.max(1, Math.ceil(times.length / 6));
  const currentPage = Math.min(page, pageCount - 1);
  const visibleTimes = times.slice(currentPage * 6, currentPage * 6 + 6);
  useEffect(() => { setPage(0); }, [date, party]);
  return <>
    <section className="booking-surface booking-date-card" onWheel={e => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      const now = Date.now();
      if (now - wheel.current.at < 350) return;
      wheel.current.distance += e.deltaX;
      if (Math.abs(wheel.current.distance) > 35) { moveWeek(wheel.current.distance > 0 ? 7 : -7); wheel.current = { distance: 0, at: now }; }
    }} onTouchStart={(e) => { const t = e.touches[0]; if (t) touch.current = { x: t.clientX, y: t.clientY }; }} onTouchEnd={(e) => {
      const t = e.changedTouches[0]; const origin = touch.current; touch.current = null;
      if (!t || !origin) return;
      const dx = t.clientX - origin.x; const dy = t.clientY - origin.y;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) moveWeek(dx < 0 ? 7 : -7);
    }} onTouchCancel={() => { touch.current = null; }}>
      <div className="booking-month"><Button variant="ghost" size="icon" aria-label={c.previous} title={c.previous} disabled={week <= minDate} onClick={() => moveWeek(-7)}><ChevronLeft /></Button><h2>{start.toLocaleDateString(lang === "pt" ? "pt-PT" : "en-GB", { month: "long", year: "numeric" })}</h2><Button variant="ghost" size="icon" aria-label={c.next} title={c.next} disabled={!!maxDate && !!lastDay && fmt(lastDay) >= maxDate} onClick={() => moveWeek(7)}><ChevronRight /></Button></div>
      <div className="booking-days" data-direction={direction} key={week}>{days.map((d) => { const value = fmt(d); return <div key={value}><span>{d.toLocaleDateString(lang === "pt" ? "pt-PT" : "en-GB", { weekday: "short" }).slice(0, 1).toUpperCase()}</span><Button variant="ghost" aria-label={d.toLocaleDateString(lang === "pt" ? "pt-PT" : "en-GB")} aria-pressed={date === value} disabled={value < minDate || (!!maxDate && value > maxDate)} onClick={() => onDate(value)}>{d.getDate()}</Button><i aria-hidden="true" /></div>; })}</div>

    </section>
    <section className="booking-surface booking-party-card">
      <h2><Users size={16} />{c.people}</h2>
      {!customParty ? <div className="booking-parties">{[1, 2, 3, 4].map((n) => <Button key={n} variant="ghost" disabled={partyMax != null && n > partyMax} aria-label={`${n} ${c.people}`} aria-pressed={party === n} onClick={() => { onParty(n); setCustomParty(false); }}><span>{n}</span></Button>)}<Button variant="ghost" aria-label={c.more} title={c.more} onClick={() => setCustomParty(true)}>•••</Button></div>
      : <div className="booking-party-custom"><Button variant="ghost" size="icon" aria-label={c.fewer} disabled={party <= 1} onClick={() => onParty(Math.max(1, party - 1))}><Minus /></Button><Input aria-label={c.people} type="number" min={1} max={partyMax} value={party} onChange={(e) => onParty(Math.max(1, Math.min(partyMax ?? Infinity, Number(e.target.value) || 1)))} /><Button variant="ghost" size="icon" aria-label={c.more} disabled={partyMax != null && party >= partyMax} onClick={() => onParty(Math.min(partyMax ?? Infinity, party + 1))}><Plus /></Button><Button variant="ghost" size="icon" aria-label={c.close} onClick={() => setCustomParty(false)}><X /></Button></div>}
    </section>
    <section className="booking-surface booking-time-card">
      <h2><Clock size={16} />{c.time}</h2>
      {loading ? <div className="booking-slot-state"><Loader2 className="animate-spin" size={18} />{c.loading}</div> : times.length ? timeStyle === 'picker' ? <TimePicker times={times} selected={selectedTime} onChange={onTime} /> : <div className="booking-slot-pages" key={`${date}-${currentPage}`}><div className="booking-slots">{visibleTimes.map((s) => <Button key={s} variant="ghost" aria-pressed={selectedTime === s} onClick={() => onTime(s)}>{s.slice(0, 5)}</Button>)}</div>{pageCount > 1 && <nav className="booking-slot-pagination"><Button variant="ghost" size="icon" aria-label={c.previousTimes} disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}><ChevronLeft /></Button><span aria-live="polite">{currentPage + 1} / {pageCount}</span><Button variant="ghost" size="icon" aria-label={c.nextTimes} disabled={currentPage === pageCount - 1} onClick={() => setPage(currentPage + 1)}><ChevronRight /></Button></nav>}</div> : <p className="booking-slot-state">{c.noSlots}</p>}
    </section>
    <Button variant="ghost" className="booking-submit" onClick={onNext} disabled={!preview && (!times.includes(selectedTime) || loading || party < 1)}>{manual ? c.request : c.title}<ArrowRight size={17} /></Button>
  </>;
}
