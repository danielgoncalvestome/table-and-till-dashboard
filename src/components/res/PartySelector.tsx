import { Minus, Plus, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useReservationFormCopy } from '@/lib/i18n';

export function PartySelector({ value, onChange, max }: { value: number; onChange: (value: number) => void; max?: number }) {
  const c = useReservationFormCopy();
  return <div role="group" aria-label={c.party} className="mt-1 flex items-center justify-between rounded-xl border bg-card px-2 py-1.5">
    <Button type="button" variant="outline" size="icon" aria-label={c.fewer} disabled={value <= 1} onClick={() => onChange(Math.max(1, value - 1))} className="h-9 w-9 shrink-0 rounded-full bg-background shadow-none"><Minus /></Button>
    <div className="flex min-w-0 items-center gap-2">
      <Users className="size-4 shrink-0 text-muted-foreground" />
      <span aria-live="polite" className="min-w-8 text-center text-xl font-bold tabular-nums">{value}</span>
    </div>
    <Button type="button" variant="outline" size="icon" aria-label={c.more} disabled={max !== undefined && value >= max} onClick={() => onChange(max === undefined ? value + 1 : Math.min(max, value + 1))} className="h-9 w-9 shrink-0 rounded-full bg-background shadow-none"><Plus /></Button>
  </div>;
}