import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { venueToday } from "@/lib/daily-dishes";
import { useRestaurant } from "@/lib/restaurant";
import { MANUAL_QTY_MAX, manualSoldAt } from "@/lib/manual-units";
import { addManualUnits, fetchManualUnits, removeManualUnits } from "@/lib/manual-units-data";

type Item = { id: string; name: string; image_url: string | null };


/** Quick entry of units sold outside the app. Statistics only: no order is created. */
export function ManualUnitsDialog({ restaurantId, items, pt }: { restaurantId: string; items: Item[]; pt: boolean }) {
  const l = (a: string, b: string) => (pt ? a : b);
  const qc = useQueryClient();
  const { restaurant } = useRestaurant();
  const timezone = restaurant.timezone || "Europe/Lisbon";
  const today = () => venueToday(timezone);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [day, setDay] = useState(today);
  const [qty, setQty] = useState<Record<string, number>>({});
  const recent = useQuery({ queryKey: ["manual-units", restaurantId], queryFn: () => fetchManualUnits(restaurantId, 90), enabled: open });
  const refresh = () => { for (const key of ["manual-units", "intelligence-orders", "an-orders"]) void qc.invalidateQueries({ queryKey: [key, restaurantId] }); };
  const lines = Object.entries(qty).filter(([, n]) => n > 0).map(([dish_id, n]) => ({ dish_id, qty: n }));
  const total = lines.reduce((n, x) => n + x.qty, 0);
  const save = useMutation({
    mutationFn: () => addManualUnits(restaurantId, lines, manualSoldAt(day, new Date(), timezone)),
    onSuccess: () => { setQty({}); setQ(""); refresh(); },
    onError: () => toast.error(l("Não foi possível registar as unidades. Tente novamente.", "Could not record the units. Please try again.")),
  });
  const remove = useMutation({ mutationFn: removeManualUnits, onSuccess: refresh, onError: () => toast.error(l("Não foi possível remover o registo.", "Could not remove the entry.")) });
  const shown = useMemo(() => items.filter((i) => i.name.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase())), [items, q]);
  const set = (id: string, n: number) => setQty((prev) => ({ ...prev, [id]: Math.max(0, Math.min(MANUAL_QTY_MAX, Math.floor(n) || 0)) }));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="ghost" size="sm"><Plus size={15} />{l("Registar unidades", "Record units")}</Button></DialogTrigger>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>{l("Registar unidades pedidas", "Record units ordered")}</DialogTitle>
          <DialogDescription>{l("Para vendas feitas fora da app. Contam só para as estatísticas: não criam pedidos nem valor.", "For sales made outside the app. Statistics only: no orders or value are created.")}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <div className="relative min-w-0"><Search size={15} className="absolute left-3 top-3 text-muted-foreground" /><Input aria-label={l("Procurar produto", "Search items")} placeholder={l("Procurar produto…", "Search items…")} value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" /></div>
          <Input type="date" aria-label={l("Dia das unidades", "Day of the units")} value={day} max={today()} onChange={(e) => setDay(e.target.value || today())} className="w-[9.5rem]" />
        </div>
        <ul className="manual-units-list">
          {shown.map((i) => { const n = qty[i.id] ?? 0; return (
            <li key={i.id} className="manual-units-row">
              {i.image_url ? <img src={i.image_url} alt="" loading="lazy" /> : <span className="manual-units-thumb" aria-hidden="true" />}
              <span className="truncate text-sm">{i.name}</span>
              <span className="flex items-center gap-1">
                <Button variant="ghost" size="icon" className="h-8 w-8" disabled={n === 0} aria-label={l(`Menos uma unidade de ${i.name}`, `One fewer ${i.name}`)} onClick={() => set(i.id, n - 1)}><Minus size={14} /></Button>
                <Input inputMode="numeric" aria-label={l(`Unidades de ${i.name}`, `Units of ${i.name}`)} value={n === 0 ? "" : String(n)} placeholder="0" onChange={(e) => set(i.id, Number(e.target.value.replace(/\D/g, "")))} className="manual-units-qty" />
                <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={l(`Mais uma unidade de ${i.name}`, `One more ${i.name}`)} onClick={() => set(i.id, n + 1)}><Plus size={14} /></Button>
              </span>
            </li>
          ); })}
          {!shown.length && <li className="py-4 text-center text-xs text-muted-foreground">{items.length ? l("Nenhum produto corresponde à pesquisa.", "No items match your search.") : l("Ainda não há produtos no menu.", "There are no items in the menu yet.")}</li>}
        </ul>
        <Button disabled={!total || save.isPending} onClick={() => save.mutate()}>{save.isPending ? l("A registar…", "Recording…") : total ? l(`Registar ${total} ${total === 1 ? "unidade" : "unidades"}`, `Record ${total} ${total === 1 ? "unit" : "units"}`) : l("Registar unidades", "Record units")}</Button>
        {save.isSuccess && <p role="status" className="text-xs text-muted-foreground">{l("Unidades registadas nas estatísticas.", "Units recorded in the statistics.")}</p>}
        {recent.isError && <p role="alert" className="text-xs text-muted-foreground">{l("Não foi possível carregar os registos recentes.", "Could not load recent entries.")}</p>}
        {!!recent.data?.length && (
          <div>
            <p className="mb-1 text-xs font-semibold text-muted-foreground">{l("Registos recentes", "Recent entries")}</p>
            <ul>{recent.data.slice(0, 5).map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="min-w-0 truncate">{e.qty} × {e.dish?.name ?? "—"} <span className="text-muted-foreground">· {new Date(e.sold_at).toLocaleDateString(pt ? "pt-PT" : "en-GB", { day: "numeric", month: "short" })}</span></span>
                <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" disabled={remove.isPending} aria-label={l(`Remover registo de ${e.dish?.name ?? "produto"}`, `Remove entry for ${e.dish?.name ?? "item"}`)} onClick={() => remove.mutate(e.id)}><Trash2 size={13} /></Button>
              </li>
            ))}</ul>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
