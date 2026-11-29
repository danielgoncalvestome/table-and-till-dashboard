import { CalendarDays, ChevronDown } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useI18n } from '@/lib/i18n';
import { DAY_NAMES, type HolidayMode, type WeekSchedule } from '@/lib/venue-hours';

const MODES: HolidayMode[] = ['closed', 'normal', 'custom'];

export function WeeklyHoursEditor({ value, onChange, open, onOpenChange }: { value: WeekSchedule; onChange: (w: WeekSchedule) => void; open: boolean; onOpenChange: (open: boolean) => void }) {
 const { t, lang } = useI18n();
 const names = DAY_NAMES[lang === 'en' ? 'en' : 'pt'];
 const setDay = (i: number, patch: Partial<WeekSchedule['days'][number]>) => onChange({ ...value, days: value.days.map((d, j) => j === i ? { ...d, ...patch } : d) });
 const setHol = (patch: Partial<WeekSchedule['holidays']>) => onChange({ ...value, holidays: { ...value.holidays, ...patch } });
 return (
  <details className="week-hours" open={open} onToggle={e => onOpenChange((e.currentTarget as HTMLDetailsElement).open)}>
   <summary><CalendarDays aria-hidden="true" /><span>{t('hours.perDay')}</span><ChevronDown className="venue-chevron" aria-hidden="true" /></summary>
   <div className="week-hours-body">
    {value.days.map((d, i) => (
     <div key={i} className="week-hours-row">
      <span className="week-hours-day">{names[i]}</span>
       <button type="button" className="venue-day-chip" data-selection="filled" aria-pressed={d.closed} onClick={() => setDay(i, { closed: !d.closed })}>{t('hours.closed')}</button>
      <Input type="time" aria-label={`${names[i]} ${t('hours.from')}`} disabled={d.closed} value={d.open} onChange={e => setDay(i, { open: e.target.value, closed: false })} />
      <Input type="time" aria-label={`${names[i]} ${t('hours.to')}`} disabled={d.closed} value={d.close} onChange={e => setDay(i, { close: e.target.value, closed: false })} />
     </div>
    ))}
    <div className="week-hours-holidays">
     <span className="week-hours-day">{t('hours.holidays')}</span>
     <div className="venue-day-chips" role="group" aria-label={t('hours.holidays')}>
      {MODES.map(m => <button key={m} type="button" className="venue-day-chip" aria-pressed={value.holidays.mode === m} onClick={() => setHol({ mode: m })}>{t(`hours.hol.${m}`)}</button>)}
     </div>
     {value.holidays.mode === 'custom' && <div className="week-hours-times">
      <Input type="time" aria-label={`${t('hours.holidays')} ${t('hours.from')}`} value={value.holidays.open} onChange={e => setHol({ open: e.target.value })} />
      <Input type="time" aria-label={`${t('hours.holidays')} ${t('hours.to')}`} value={value.holidays.close} onChange={e => setHol({ close: e.target.value })} />
     </div>}
    </div>
   </div>
  </details>
 );
}
