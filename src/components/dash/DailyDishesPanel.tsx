import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronDown, Loader2, History, MoreHorizontal, Pencil, Plus, Search, Sun, Trash2, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useI18n } from "@/lib/i18n";
import { formatPrice } from "@/lib/menu";
import { activeDailyIds, customDailyTitle, dailyCopy, dailyHistory, dailyTitle, isDaily, withDailyTitle, type DailyDay } from "@/lib/daily-dishes";
import { setDailyDay } from "@/lib/use-catalog";
import { useRestaurant } from "@/lib/restaurant";
import type { Json } from "@/integrations/supabase/types";

type Dish = Database["public"]["Tables"]["dishes"]["Row"];

/** Today's daily dishes with one-tap activation, plus the reusable history of past ones. */
export function DailyDishesPanel({ restaurantId, dishes, days, today, onEdit, onCreate }: { restaurantId: string; dishes: Dish[]; days: DailyDay[]; today: string; onEdit: (d: Dish) => void; onCreate: () => void }) {
  const { t, lang } = useI18n();
  const c = dailyCopy(lang);
  const qc = useQueryClient();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [q, setQ] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const { restaurant, refresh: refreshVenue } = useRestaurant();
  const title = dailyTitle(restaurant.text_styles, lang);
  const [rename, setRename] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => { setCollapsed(localStorage.getItem("crumb.dailyCollapsed") === "1"); }, []);
  const toggleCollapsed = () => { const next = !collapsed; setCollapsed(next); localStorage.setItem("crumb.dailyCollapsed", next ? "1" : "0"); };
  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    if (rename === null || saving) return;
    setSaving(true);
    const { error } = await supabase.from("restaurants").update({ text_styles: withDailyTitle(restaurant.text_styles, rename) as unknown as NonNullable<Json> }).eq("id", restaurantId).select("id").single();
    setSaving(false);
    if (error) { toast.error(t("common.error")); return; }
    refreshVenue(); setRename(null);
  }
  const daily = dishes.filter((d) => isDaily(d) && !d.archived);
  const activeIds = activeDailyIds(days, today);
  const active = daily.filter((d) => activeIds.has(d.id));
  const history = dailyHistory(daily, days, today);
  const found = history.filter((h) => !q.trim() || h.dish.name.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase()));
  const locale = lang === "pt" ? "pt-PT" : "en-GB";
  const dateLabel = (day: string, long = false) => new Intl.DateTimeFormat(locale, long ? { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" } : { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["daily-days", restaurantId] }), qc.invalidateQueries({ queryKey: ["catalog", restaurantId] })]);

  async function toggle(d: Dish, on: boolean) {
    setPending(d.id);
    try { await setDailyDay(restaurantId, d.id, today, on); await refresh(); }
    catch { toast.error(t("common.error")); }
    finally { setPending(null); }
  }
  async function remove(d: Dish) {
    if (!confirm(t("common.confirmDelete"))) return;
    const { error } = await supabase.from("dishes").delete().eq("id", d.id);
    if (error) toast.error(t("common.error"));
    await refresh();
  }
  const menu = (d: Dish) => <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="size-8" aria-label={`${t("common.edit")}: ${d.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
    <DropdownMenuItem onSelect={() => { setHistoryOpen(false); onEdit(d); }}><Pencil />{t("common.edit")}</DropdownMenuItem>
    <DropdownMenuSeparator /><DropdownMenuItem className="text-destructive" onSelect={() => void remove(d)}><Trash2 />{t("common.delete")}</DropdownMenuItem>
  </DropdownMenuContent></DropdownMenu>;
  const thumb = (d: Dish, cls: string) => d.image_url ? <img src={d.image_url} alt="" loading="lazy" className={`${cls} object-cover`} /> : <span className={`${cls} grid place-items-center bg-muted`}><Utensils className="size-5 text-muted-foreground" /></span>;

  return <section className="daily-panel" aria-label={title} data-collapsed={collapsed}>
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="daily-sun"><Button variant="ghost" size="icon" className="size-full" aria-expanded={!collapsed} aria-label={collapsed ? c.expand : c.collapse} title={collapsed ? c.expand : c.collapse} onClick={toggleCollapsed}><Sun className="size-5" /></Button><ChevronDown className={`daily-sun-chevron ${collapsed ? "-rotate-90" : ""}`} aria-hidden /></span>
        <div className="min-w-0"><div className="flex min-w-0 items-center gap-1"><h2 className="truncate text-base font-semibold">{title}</h2><Button variant="ghost" size="icon" className="size-7 shrink-0 text-muted-foreground" aria-label={c.rename} title={c.rename} onClick={() => setRename(customDailyTitle(restaurant.text_styles))}><Pencil className="size-3.5" /></Button></div><p className="truncate text-xs text-muted-foreground first-letter:uppercase">{dateLabel(today, true)}{active.length > 0 && <> · <span className="daily-live">{active.length} · {c.onMenu.toLocaleLowerCase()}</span></>}</p></div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button variant="ghost" size="sm" onClick={() => setHistoryOpen(true)}><History /><span className="hidden sm:inline">{c.history}</span>{history.length > 0 && <span className="text-xs tabular-nums text-muted-foreground">{history.length}</span>}</Button>
        <Button variant="ghost" size="sm" onClick={onCreate}><Plus /><span className="hidden sm:inline">{c.create}</span></Button>
      </div>
    </header>
    {collapsed ? null : active.length ? <ul className="daily-grid">{active.map((d) => <li key={d.id} className="daily-card menu-enter">
      <Button variant="ghost" className="daily-card-image h-auto p-0" aria-label={`${t("common.edit")}: ${d.name}`} onClick={() => onEdit(d)}>{thumb(d, "size-full")}</Button>
      <div className="min-w-0 px-1"><p className="truncate text-sm font-semibold">{d.name}</p><p className="text-xs tabular-nums text-muted-foreground">{formatPrice(d.promo_price ?? d.price, lang)}</p></div>
      <div className="flex items-center justify-between gap-2 border-t px-1 pt-1.5"><label className="flex items-center gap-2 text-xs text-muted-foreground"><Switch aria-label={`${c.active}: ${d.name}`} checked disabled={pending === d.id} onCheckedChange={(on) => void toggle(d, on)} />{c.active}</label>{menu(d)}</div>
    </li>)}</ul> : <div className="daily-empty menu-enter">
      <p className="text-sm font-medium">{c.emptyToday}</p><p className="max-w-md text-xs text-muted-foreground">{c.emptyHint}</p>
      {history.length > 0 && <div className="mt-1 flex flex-wrap justify-center gap-2">{history.slice(0, 4).map(({ dish }) => <span key={dish.id} className="daily-chip"><Button variant="ghost" size="sm" disabled={pending === dish.id} onClick={() => void toggle(dish, true)}><Plus />{dish.name}</Button></span>)}</div>}
    </div>}
    <Dialog open={rename !== null} onOpenChange={(o) => !o && !saving && setRename(null)}><DialogContent className="menu-name-dialog max-w-md" aria-describedby={undefined}>
      <DialogHeader><DialogTitle>{c.rename}</DialogTitle></DialogHeader>
      <form onSubmit={saveName} className="space-y-4">
        <div className="space-y-2"><Input autoFocus aria-label={c.rename} maxLength={40} placeholder={c.category} value={rename ?? ""} onChange={(e) => setRename(e.target.value)} /><p className="text-xs text-muted-foreground">{c.renameHint}</p></div>
        <footer className="flex justify-end gap-2"><Button type="button" variant="ghost" disabled={saving} onClick={() => setRename(null)}>{t("common.cancel")}</Button><Button type="submit" variant="ghost" disabled={saving}>{saving && <Loader2 className="size-4 animate-spin" />}{t("common.save")}</Button></footer>
      </form>
    </DialogContent></Dialog>
    <Dialog open={historyOpen} onOpenChange={(o) => { setHistoryOpen(o); if (!o) setQ(""); }}><DialogContent className="max-w-lg" aria-describedby={undefined}>
      <DialogHeader><DialogTitle>{c.historyTitle}</DialogTitle></DialogHeader>
      <div className="relative"><Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" /><Input aria-label={c.search} placeholder={c.search} value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" /></div>
      <ul className="-mx-1 max-h-[55dvh] divide-y overflow-y-auto px-1">{found.map(({ dish, last, times }) => <li key={dish.id} className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 py-2.5">
        {thumb(dish, "size-12 rounded-lg")}
        <div className="min-w-0"><p className="truncate text-sm font-medium">{dish.name}</p><p className="truncate text-xs text-muted-foreground">{formatPrice(dish.promo_price ?? dish.price, lang)} · {last ? `${c.lastServed} ${dateLabel(last)}${times > 1 ? ` · ${times} ${c.times}` : ""}` : c.never}</p></div>
        <div className="flex shrink-0 items-center"><Button variant="ghost" size="sm" disabled={pending === dish.id} onClick={() => void toggle(dish, true)}><Plus />{c.activate}</Button>{menu(dish)}</div>
      </li>)}</ul>
      {!found.length && <p className="py-8 text-center text-sm text-muted-foreground">{history.length ? c.noMatch : c.emptyHistory}</p>}
    </DialogContent></Dialog>
  </section>;
}
