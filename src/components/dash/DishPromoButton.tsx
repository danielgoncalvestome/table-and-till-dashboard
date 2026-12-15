import { useState } from "react";
import { Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatPrice } from "@/lib/menu";
import type { Lang } from "@/lib/i18n";
import { parsePromo, promoPercent, quickCopy } from "@/lib/dish-quick";

type Props = { name: string; price: number; promo: number | null; lang: Lang; onSave: (promo: number | null) => void | Promise<void> };

/** Quick action on a product row: set, change or remove the promotional price. */
export function DishPromoButton({ name, price, promo, lang, onSave }: Props) {
  const c = quickCopy(lang);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const parsed = parsePromo(value, price);
  const percent = promoPercent(price, parsed);
  const label = promo == null ? c.createPromo : c.editPromo;
  const save = async (next: number | null) => { setOpen(false); await onSave(next); };
  return <Popover open={open} onOpenChange={o => { setOpen(o); if (o) setValue(promo == null ? "" : String(promo)); }}>
    <PopoverTrigger asChild><Button variant="ghost" size="icon" className="menu-promo" title={label} aria-label={`${label}: ${name}`} aria-pressed={promo != null}><Tag className={promo != null ? "text-st-free" : ""} /></Button></PopoverTrigger>
    <PopoverContent align="end" className="menu-promo-popover w-64">
      <form className="space-y-3" onSubmit={e => { e.preventDefault(); if (parsed != null) void save(parsed); }}>
        <div><p className="text-sm font-semibold">{c.promo}</p><p className="text-xs text-muted-foreground">{c.regular}: {formatPrice(price, lang)}</p></div>
        <div className="space-y-1.5"><Label htmlFor="quick-promo" className="text-xs">{c.promoPrice}</Label><Input id="quick-promo" autoFocus inputMode="decimal" value={value} onChange={e => setValue(e.target.value)} className="tabular-nums" />
          <p className="min-h-4 text-xs text-muted-foreground" role="status">{percent != null ? c.discount(percent) : value.trim() ? c.invalid : ""}</p></div>
        <div className="flex items-center justify-between gap-2">{promo != null ? <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => void save(null)}>{c.remove}</Button> : <span />}<Button type="submit" variant="ghost" size="sm" disabled={parsed == null}>{c.apply}</Button></div>
      </form>
    </PopoverContent>
  </Popover>;
}
