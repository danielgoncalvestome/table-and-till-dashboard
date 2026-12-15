import type { ReactNode } from "react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, CalendarDays, Clock, Loader2, Mail, MessageSquare, Minus, Phone, Plus, Store, User, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FONTS } from "@/lib/menu";
import { useI18n, useBookingVisualCopy } from "@/lib/i18n";
import type { MenuDesign } from "@/lib/menu-design";
import { bookingAppearance, bookingText, bookingTextStyle, type BookingTextId } from "@/lib/booking-design";
import { availableTimes, shiftedWeek, suggestedAvailableTimes } from "@/lib/booking-picker";
import { validBookingEmail } from "@/lib/booking-rules";

/** Where the open booking form draws its running summary: a row inside the "Reservar mesa" header. */
const SummarySlot = createContext<HTMLElement | null>(null);

export function BookingAppearance({ f, name, logoUrl, children, onClose, step = 1, overlay }: { f: MenuDesign; overlay?: "open" | "closing"; name: string; logoUrl?: string | null; step?: number; simple?: boolean; children: ReactNode; onClose?: () => void }) {
  const c = useBookingVisualCopy(); const d = bookingAppearance(f);
  const root = useRef<HTMLDivElement>(null);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const el = root.current;
    if (!el || el.closest('.booking-design-document')) return;
    const html = document.documentElement;
    const previousBg = html.style.getPropertyValue('--booking-page-bg');
    // As a sheet over the menu, the page underneath keeps its place and only stops scrolling.
    const sheet = el.dataset['overlay'] != null;
    const previousOverflow = document.body.style.overflow;
    if (sheet) document.body.style.overflow = 'hidden';
    else { html.classList.add('booking-page'); html.style.setProperty('--booking-page-bg', d.background_color); }
    const resize = () => {
      const height = window.visualViewport?.height ?? window.innerHeight;
      el.style.setProperty('--booking-viewport', `${height}px`);
      el.dataset['compact'] = height < 500 ? 'true' : 'false';
      if (!sheet) window.scrollTo(0, 0);
    };
    resize(); window.visualViewport?.addEventListener('resize', resize);
    window.addEventListener('resize', resize);
    return () => {
      window.visualViewport?.removeEventListener('resize', resize); window.removeEventListener('resize', resize);
      if (sheet) { document.body.style.overflow = previousOverflow; return; }
      html.classList.remove('booking-page');
      if (previousBg) html.style.setProperty('--booking-page-bg', previousBg);
      else html.style.removeProperty('--booking-page-bg');
    };
  }, [d.background_color]);
  return <div ref={root} className="public-booking booking-reference" data-overlay={overlay} data-step={step} data-card-style={d.booking_card_style} style={{ "--booking-bg": d.background_color, "--booking-ink": d.primary_color, fontFamily: FONTS.find((font) => font.id === d.font)?.css, backgroundImage: d.booking_background_url ? `url(${d.booking_background_url})` : undefined } as React.CSSProperties}>
    <div className="booking-reference-content">
      <header className="booking-surface booking-reference-header">
        <span className="booking-icon">{logoUrl ? <img src={logoUrl} alt={name} /> : <Store size={18} aria-label={name} />}</span>
        <div className="min-w-0"><h1 data-booking-edit="bk_title" style={bookingTextStyle(d.text_styles, "bk_title")}>{bookingText(d.text_styles, "bk_title", c.title)}</h1><p className="truncate">{name}</p></div>
        {onClose && <Button size="icon" variant="ghost" aria-label={c.close} title={c.close} onClick={onClose}><X /></Button>}
        {bookingText(d.text_styles, "bk_message") && <p className="booking-message" data-booking-edit="bk_message" style={bookingTextStyle(d.text_styles, "bk_message")}>{bookingText(d.text_styles, "bk_message")}</p>}
        <div ref={setSlot} className="booking-summary-slot" />
      </header>
      <SummarySlot.Provider value={slot}>{children}</SummarySlot.Provider>
    </div>
  </div>;
}

function TimePicker({ times, suggestedTimes, selected, onChange }: { times: string[]; suggestedTimes: string[]; selected: string; onChange: (time: string) => void }) {
  const c = useBookingVisualCopy();
  const [specific, setSpecific] = useState(selected.slice(0, 5));
  const [invalid, setInvalid] = useState(false);
  useEffect(() => { if (selected) setSpecific(selected.slice(0, 5)); }, [selected]);
  useEffect(() => {
    const match = times.find(t => t.slice(0, 5) === specific);
    setInvalid(specific.length === 5 && !match);
    if (selected && !times.includes(selected)) onChange("");
  }, [times, specific, selected, onChange]);
  const active = times.includes(selected) ? selected : '';
  const suggestions = suggestedTimes.slice(0, 6);

  return <div className="booking-compact-time" aria-label={c.selectTime}>
    <div className="booking-time-suggestions">{suggestions.map(time => <Button key={time} variant="ghost" aria-pressed={active === time} onClick={() => onChange(time)}>{time.slice(0, 5)}</Button>)}</div>
    <div className="booking-specific-time"><Clock size={14} /><Input type="text" inputMode="numeric" placeholder="HH:mm" maxLength={5} aria-label={c.specificTime} value={specific} aria-invalid={invalid} onChange={e => { const value = e.target.value; setSpecific(value); const match = times.find(t => t.slice(0, 5) === value); setInvalid(value.length === 5 && !match); if (match) onChange(match); else onChange(""); }} />{invalid && <span role="alert">{c.timeUnavailable}</span>}</div>

  </div>;
}

type Contact = { name: string; phone: string; email: string; notes: string };
type ContactField = keyof Contact;
type StepId = 'date' | 'party' | 'time' | 'contact';

function Step({ id, open, done, icon, label, value, onToggle, children, styles }: { id: StepId; open: boolean; done: boolean; icon: ReactNode; label: string; value: string; onToggle: () => void; children: ReactNode; styles: unknown }) {
  const key: BookingTextId = `bk_${id}`;
  return <section className="booking-surface booking-step" data-booking-edit={key} data-step={id} data-open={open} data-done={done}>
    <h2 className="booking-step-head"><button type="button" aria-expanded={open} aria-controls={`booking-step-${id}`} onClick={onToggle}>
      <span className="booking-step-icon">{icon}</span>
      <span className="booking-step-label" style={bookingTextStyle(styles, key)}>{bookingText(styles, key, label)}</span>
      <span className="booking-step-value">{value}</span>
      <ChevronDown size={15} className="booking-step-chevron" aria-hidden="true" />
    </button></h2>
    <div id={`booking-step-${id}`} className="booking-step-body" inert={!open}><div className="booking-step-inner"><div>{children}</div></div></div>
  </section>;
}

export function BookingFirstStep({ party, date, minDate, maxDate, partyMax, onParty, onDate, onNext, slots = [], loading = false, selectedTime = "", onTime = () => {}, manual = true, preview = false, timeStyle = 'picker', suggestedTimes = [], styles, contact, onContact, busy = false, error = "" }: {
  suggestedTimes?: string[]; styles?: unknown; party: number; date: string; minDate: string; maxDate?: string; partyMax?: number;
  onParty: (n: number) => void; onDate: (d: string) => void; onNext: () => void;
  slots?: string[]; loading?: boolean; selectedTime?: string; onTime?: (s: string) => void; manual?: boolean; preview?: boolean; timeStyle?: 'picker' | 'slots';
  contact?: Contact; onContact?: (field: ContactField, value: string) => void; busy?: boolean; error?: string;
}) {
  const { lang } = useI18n(); const c = useBookingVisualCopy();
  const locale = lang === "pt" ? "pt-PT" : "en-GB";
  const slot = useContext(SummarySlot);
  const [previewContact, setPreviewContact] = useState<Contact>({ name: '', phone: '', email: '', notes: '' });
  const details = contact ?? previewContact;
  const changeContact = (field: ContactField, value: string) => {
    if (onContact) onContact(field, value);
    else setPreviewContact(current => ({ ...current, [field]: value }));
  };
  // One step open at a time; choosing a value closes it and opens the next one.
  const [open, setOpen] = useState<StepId | null>('date');
  const [touched, setTouched] = useState({ date: false, party: false });
  const [tried, setTried] = useState(false);
  const [emailLeft, setEmailLeft] = useState(false);
  // Nothing is chosen in advance: a time needs a date and a party picked by the guest first.
  const toggle = (id: StepId) => setOpen(current => current === id ? null : id === 'time' && !touched.date ? 'date' : id === 'time' && !touched.party ? 'party' : id);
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

  const pickDate = (value: string) => { onDate(value); setTouched(t => ({ ...t, date: true })); setOpen(touched.party ? 'time' : 'party'); };
  const changeParty = (n: number) => { onParty(n); setTouched(t => ({ ...t, party: true })); };
  const pickParty = (n: number) => { changeParty(n); setOpen('time'); };
  const pickTime = (value: string) => { onTime(value); if (value) setOpen('contact'); };

  const name = details.name.trim();
  const nameMissing = tried && !name;
  const emailInvalid = (tried || emailLeft) && !validBookingEmail(details.email);
  const submit = () => {
    if (preview || busy) return;
    if (!touched.date) { setOpen('date'); return; }
    if (!touched.party) { setOpen('party'); return; }
    if (loading || !times.includes(selectedTime)) { setOpen('time'); return; }
    if (!name || !validBookingEmail(details.email)) { setTried(true); setOpen('contact'); return; }
    onNext();
  };
  const onEnter = (e: React.KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') submit(); };

  const showDate = touched.date;
  const showParty = touched.party;
  const dateLabel = new Date(`${date}T12:00:00`).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" });
  const partyLabel = `${party} ${(party === 1 ? c.person : c.people).toLowerCase()}`;
  const timeLabel = selectedTime.slice(0, 5);
  const chips = [
    showDate ? { id: 'date', icon: <CalendarDays size={12} />, text: dateLabel } : null,
    showParty ? { id: 'party', icon: <Users size={12} />, text: partyLabel } : null,
    timeLabel ? { id: 'time', icon: <Clock size={12} />, text: timeLabel } : null,
    name ? { id: 'name', icon: <User size={12} />, text: name } : null,
  ].filter(chip => chip !== null);

  return <>
    {slot && createPortal(<div className="booking-summary-row" data-filled={chips.length > 0} aria-label={c.summary}><div><div className="booking-chips">{chips.map(chip => <span key={chip.id} className="booking-chip">{chip.icon}<span>{chip.text}</span></span>)}</div></div></div>, slot)}
    <div className="booking-steps">
      <Step id="date" styles={styles} open={open === 'date'} done={showDate} icon={<CalendarDays size={15} />} label={c.date} value={showDate ? dateLabel : ''} onToggle={() => toggle('date')}>
        <div className="booking-date-swipe" onWheel={e => {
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
          <div className="booking-month"><Button variant="ghost" size="icon" aria-label={c.previous} title={c.previous} disabled={week <= minDate} onClick={() => moveWeek(-7)}><ChevronLeft /></Button><h3>{start.toLocaleDateString(locale, { month: "long", year: "numeric" })}</h3><Button variant="ghost" size="icon" aria-label={c.next} title={c.next} disabled={!!maxDate && !!lastDay && fmt(lastDay) >= maxDate} onClick={() => moveWeek(7)}><ChevronRight /></Button></div>
          <div className="booking-days" data-direction={direction} key={week}>{days.map((d) => { const value = fmt(d); return <div key={value}><span>{d.toLocaleDateString(locale, { weekday: "short" }).slice(0, 1).toUpperCase()}</span><Button variant="ghost" aria-label={d.toLocaleDateString(locale)} aria-pressed={touched.date && date === value} disabled={value < minDate || (!!maxDate && value > maxDate)} onClick={() => pickDate(value)}>{d.getDate()}</Button><i aria-hidden="true" /></div>; })}</div>
        </div>
      </Step>
      <Step id="party" styles={styles} open={open === 'party'} done={showParty} icon={<Users size={15} />} label={c.people} value={showParty ? partyLabel : ''} onToggle={() => toggle('party')}>
        {!customParty ? <div className="booking-parties">{[1, 2, 3, 4].map((n) => <Button key={n} variant="ghost" disabled={partyMax != null && n > partyMax} aria-label={`${n} ${c.people}`} aria-pressed={touched.party && party === n} onClick={() => pickParty(n)}><span>{n}</span></Button>)}<Button variant="ghost" aria-label={c.more} title={c.more} onClick={() => setCustomParty(true)}>•••</Button></div>
        : <div className="booking-party-custom"><Button variant="ghost" size="icon" aria-label={c.close} onClick={() => setCustomParty(false)}><X /></Button><Button variant="ghost" size="icon" aria-label={c.fewer} disabled={party <= 1} onClick={() => changeParty(Math.max(1, party - 1))}><Minus /></Button><Input aria-label={c.people} type="number" min={1} max={partyMax} value={party} onChange={(e) => changeParty(Math.max(1, Math.min(partyMax ?? Infinity, Number(e.target.value) || 1)))} /><Button variant="ghost" size="icon" aria-label={c.more} disabled={partyMax != null && party >= partyMax} onClick={() => changeParty(Math.min(partyMax ?? Infinity, party + 1))}><Plus /></Button><Button variant="ghost" size="icon" aria-pressed="true" aria-label={c.continue} title={c.continue} onClick={() => pickParty(party)}><Check /></Button></div>}
      </Step>
      <Step id="time" styles={styles} open={open === 'time'} done={!!timeLabel} icon={<Clock size={15} />} label={c.time} value={timeLabel} onToggle={() => toggle('time')}>
        {loading ? <div className="booking-slot-state"><Loader2 className="animate-spin" size={18} />{c.loading}</div> : times.length ? timeStyle === 'picker' ? <TimePicker times={times} suggestedTimes={suggestedAvailableTimes(times, suggestedTimes)} selected={selectedTime} onChange={pickTime} /> : <div className="booking-slot-pages" key={`${date}-${currentPage}`}><div className="booking-slots">{visibleTimes.map((s) => <Button key={s} variant="ghost" aria-pressed={selectedTime === s} onClick={() => pickTime(s)}>{s.slice(0, 5)}</Button>)}</div>{pageCount > 1 && <nav className="booking-slot-pagination"><Button variant="ghost" size="icon" aria-label={c.previousTimes} disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}><ChevronLeft /></Button><span aria-live="polite">{currentPage + 1} / {pageCount}</span><Button variant="ghost" size="icon" aria-label={c.nextTimes} disabled={currentPage === pageCount - 1} onClick={() => setPage(currentPage + 1)}><ChevronRight /></Button></nav>}</div> : <p className="booking-slot-state">{c.noSlots}</p>}
      </Step>
      <Step id="contact" styles={styles} open={open === 'contact'} done={!!name && validBookingEmail(details.email)} icon={<User size={15} />} label={c.contact} value={name} onToggle={() => toggle('contact')}>
        <div className="booking-fields">
          <div className="booking-field" style={{ "--i": 0 } as React.CSSProperties} data-invalid={nameMissing} data-ok={!!name}><User aria-hidden="true" /><Input aria-label={c.name} placeholder={c.name} autoComplete="name" required aria-invalid={nameMissing} maxLength={100} value={details.name} onChange={e => changeContact('name', e.target.value)} onKeyDown={onEnter} /><Check className="booking-field-ok" aria-hidden="true" /></div>
          {nameMissing && <p role="alert" className="booking-field-error">{c.nameRequired}</p>}
          <div className="booking-field" style={{ "--i": 1 } as React.CSSProperties} data-invalid={emailInvalid} data-ok={validBookingEmail(details.email)}><Mail aria-hidden="true" /><Input aria-label={c.email} placeholder={c.email} autoComplete="email" type="email" inputMode="email" required aria-invalid={emailInvalid} maxLength={200} value={details.email} onChange={e => changeContact('email', e.target.value)} onBlur={() => setEmailLeft(details.email.trim().length > 0)} onKeyDown={onEnter} /><Check className="booking-field-ok" aria-hidden="true" /></div>
          {emailInvalid && <p role="alert" className="booking-field-error">{c.emailInvalid}</p>}
          <div className="booking-field" style={{ "--i": 2 } as React.CSSProperties} data-ok={details.phone.trim().length > 0}><Phone aria-hidden="true" /><Input aria-label={c.mobile} placeholder={c.mobile} autoComplete="tel" type="tel" maxLength={30} value={details.phone} onChange={e => changeContact('phone', e.target.value)} onKeyDown={onEnter} /><Check className="booking-field-ok" aria-hidden="true" /></div>
          <div className="booking-field" style={{ "--i": 3 } as React.CSSProperties} data-ok={details.notes.trim().length > 0}><MessageSquare aria-hidden="true" /><Input aria-label={c.notes} placeholder={c.notes} maxLength={500} value={details.notes} onChange={e => changeContact('notes', e.target.value)} onKeyDown={onEnter} /><Check className="booking-field-ok" aria-hidden="true" /></div>
        </div>
      </Step>
    </div>
    {error && <p role="alert" className="booking-error">{error}</p>}
    <Button variant="ghost" className="booking-submit" onClick={submit} disabled={busy}>{busy ? <span className="animate-pulse">{c.loading}</span> : manual ? c.request : "Reservar"}<ArrowRight size={17} /></Button>
  </>;
}
