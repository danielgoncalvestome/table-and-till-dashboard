import { emailTakeawayPlaced } from "@/lib/customer-email-notify";
import { emailVenueOrder } from "@/lib/venue-email-notify";
import { validEmailAddress } from "@/lib/email-design";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ShoppingBag, X, Minus, Plus, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TAKEAWAY_COPY, type Lang } from "@/lib/i18n";
import { formatPrice } from "@/lib/menu";
import { ORDER_STATUS_LABEL, orderOptions, cartTotal, canUseTakeaway, showsOrdering, type CartLine } from "@/lib/orders";
import { Button } from "@/components/ui/button";
import { FabPill } from "@/components/menu/MenuFabs";
import { CART_FAB } from "@/lib/menu-design";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

const T = {
  pt: { title: "O meu pedido", order: "Pedir", note: "Nota (ex.: sem cebola)", emptyCart: "Ainda sem produtos", sent: "Pedido enviado!", table: "Mesa", sentTitle: "Já pedido", bill: "Conta", noTable: "Mostre esta lista ao empregado para fazer o pedido.", remove: "Remover" },
  en: { title: "My order", order: "Order", note: "Note (e.g. no onion)", emptyCart: "No items yet", sent: "Order sent!", table: "Table", sentTitle: "Already ordered", bill: "Bill", noTable: "Show this list to your waiter to order.", remove: "Remove" },
};

/** Whether this link shows the add and cart buttons; false until the link is read in the browser. Shares the cart's take-away query. */
export function useOrderingVisible(slug: string) {
  const [search, setSearch] = useState<string | null>(null);
  useEffect(() => { setSearch(window.location.search); }, [slug]);
  const tableLink = search !== null && new URLSearchParams(search).has("t");
  const { data } = useQuery({ queryKey: ["takeaway-info", slug], enabled: search !== null && !tableLink, refetchInterval: 15000, queryFn: async () => (await supabase.rpc("public_takeaway_info", { _slug: slug })).data === true });
  return search !== null && showsOrdering(search, data === true);
}

/** One cart, mutually exclusive channels: table token or general-menu take-away. */
export function TableOrdering({ slug, options, cart, setCart, lang, style, styles, askEmail = false }: { slug: string; askEmail?: boolean; options: unknown; cart: CartLine[]; setCart: React.Dispatch<React.SetStateAction<CartLine[]>>; lang: Lang; style: React.CSSProperties; styles?: unknown }) {
  const [search, setSearch] = useState<string | null>(null);
  const [tracking, setTracking] = useState<string | null>(null);
  const requestToken = useRef<string | null>(null);
  useEffect(() => {
    setSearch(window.location.search);
    try { setTracking(localStorage.getItem(`crumb-takeaway:${slug}`)); } catch { /* optional persistence */ }
  }, [slug]);
  const tableLink = search !== null && new URLSearchParams(search).has("t");
  const token = search !== null ? new URLSearchParams(search).get("t") : null;
  const { data: info } = useQuery({ queryKey: ["table-info", token], enabled: tableLink && !!token, queryFn: async () => token ? (await supabase.rpc("public_table_info", { _token: token })).data?.[0] ?? null : null });
  const { data: takeawayEnabled } = useQuery({ queryKey: ["takeaway-info", slug], enabled: search !== null && !tableLink, refetchInterval: 15000, queryFn: async () => (await supabase.rpc("public_takeaway_info", { _slug: slug })).data === true });
  const takeaway = search !== null && canUseTakeaway(search, takeawayEnabled === true);
  const on = !!info?.orders_on;
  const { data: orders, refetch } = useQuery({ queryKey: ["table-orders", token], enabled: on && !!token, refetchInterval: 8000, queryFn: async () => token ? (await supabase.rpc("public_table_orders", { _token: token })).data ?? [] : [] });
  const { data: tracked, refetch: refetchTracked } = useQuery({ queryKey: ["takeaway-status", slug, tracking], enabled: !!tracking && search !== null && !tableLink, refetchInterval: 8000, queryFn: async () => tracking ? (await supabase.rpc("public_takeaway_status", { _tracking: tracking })).data?.[0] ?? null : null });
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const u = T[lang], c = TAKEAWAY_COPY[lang];
  const opt = orderOptions(tableLink ? info?.options : options);
  const count = cart.reduce((a, l) => a + l.qty, 0);
  const list = orders ?? [];
  const bill = list.filter((o) => o.status !== "cancelled").reduce((a, o) => a + Number(o.total), 0);
  const title = takeaway ? c.title : u.title;

  async function send() {
    if (sending) return;
    if (!on && !takeaway) return setMsg(tableLink ? u.noTable : c.unavailable);
    if (takeaway && (name.trim().length < 2 || phone.trim().length < 6 || !/^[+0-9 ()-]+$/.test(phone))) return setMsg(c.invalid);
    if (takeaway && askEmail && email.trim() && !validEmailAddress(email)) return setMsg(c.invalidEmail);
    setSending(true); setMsg("");
    try {
      const items = cart.map(({ dish_id, qty, note }) => ({ dish_id, qty, note }));
      if (takeaway) {
        const key = requestToken.current ?? crypto.randomUUID();
        requestToken.current = key;
        const { data: placed, error } = await supabase.rpc("public_place_takeaway", { _slug: slug, _items: items, _name: name.trim(), _phone: phone.trim(), _tracking: key });
        if (error) { requestToken.current = null; setMsg(error.message); return; }
        setTracking(key);
        try { localStorage.setItem(`crumb-takeaway:${slug}`, key); } catch { /* optional persistence */ }
        requestToken.current = null;
        emailVenueOrder(placed);
        if (askEmail) emailTakeawayPlaced(key, email, lang);
        setCart([]); setName(""); setPhone(""); setEmail(""); setMsg(c.sent);
        void refetchTracked();
      } else if (token) {
        const { data: placed, error } = await supabase.rpc("public_place_order", { _token: token, _items: items });
        if (error) return setMsg(error.message);
        emailVenueOrder(placed);
        setCart([]); setMsg(u.sent); void refetch();
      }
    } catch { setMsg(c.retry); }
    finally { setSending(false); }
  }
  function changeQuantity(id: string, amount: number) {
    setCart((lines) => lines.flatMap((l) => l.dish_id !== id ? [l] : l.qty + amount <= 0 ? [] : [{ ...l, qty: Math.min(50, l.qty + amount) }]));
  }

  return <>
    <FabPill id={CART_FAB} styles={styles} label={title} onClick={() => { setMsg(""); setOpen(true); }} badge={count > 0 ? <span className="tabular-nums">{count}</span> : null} />
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent style={style} className="public-menu public-order-dialog flex max-h-[85dvh] max-w-lg flex-col gap-0 overflow-hidden p-0">
        <header className="border-b border-current/10 px-5 py-4 pr-12">
          <DialogTitle className="flex items-center gap-2 text-base"><ShoppingBag className="h-4 w-4" />{title}</DialogTitle>
          {info && <p className="mt-1 text-xs opacity-70">{u.table} {info.table_label}</p>}
          {takeaway && <p className="mt-1 text-xs opacity-70">{c.pickup}</p>}
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
          {cart.length === 0 && !tracked && <p className="py-6 text-center text-sm opacity-60">{u.emptyCart}</p>}
          {cart.map((l) => <div key={l.dish_id} className="border-b border-current/10 py-3">
            <div className="flex items-center gap-2">
              <p className="min-w-0 flex-1 text-sm">{l.name}</p>
              <span className="shrink-0 text-sm tabular-nums opacity-70">{formatPrice(l.price * l.qty, lang)}</span>
              <Button variant="ghost" size="icon" aria-label={`${u.remove} ${l.name}`} disabled={sending} onClick={() => setCart((lines) => lines.filter((x) => x.dish_id !== l.dish_id))} className="h-7 w-7"><X /></Button>
            </div>
            <div className="mt-2 inline-flex items-center gap-2">
              <Button variant="ghost" size="icon" className="h-7 w-7" disabled={sending} aria-label={`${c.decrease} ${l.name}`} onClick={() => changeQuantity(l.dish_id, -1)}><Minus /></Button>
              <span className="min-w-5 text-center text-xs tabular-nums">{l.qty}</span>
              <Button variant="ghost" size="icon" className="h-7 w-7" disabled={sending || l.qty >= 50} aria-label={`${c.increase} ${l.name}`} onClick={() => changeQuantity(l.dish_id, 1)}><Plus /></Button>
            </div>
            {(on || takeaway) && opt.notes && <Input aria-label={`${u.note} ${l.name}`} disabled={sending} value={l.note} maxLength={200} placeholder={u.note} onChange={(e) => setCart((lines) => lines.map((x) => x.dish_id === l.dish_id ? { ...x, note: e.target.value } : x))} className="public-order-input mt-2 h-8 text-xs" />}
          </div>)}
          {takeaway && cart.length > 0 && <div className="grid gap-3 py-4 sm:grid-cols-2">
            <label className="space-y-1 text-xs">{c.name}<Input className="public-order-input" autoComplete="name" value={name} disabled={sending} maxLength={100} onChange={(e) => setName(e.target.value)} /></label>
            <label className="space-y-1 text-xs">{c.phone}<Input className="public-order-input" type="tel" autoComplete="tel" value={phone} disabled={sending} maxLength={30} onChange={(e) => setPhone(e.target.value)} /></label>
            {askEmail && <label className="space-y-1 text-xs sm:col-span-2">{c.email}<Input className="public-order-input" type="email" inputMode="email" autoComplete="email" value={email} disabled={sending} maxLength={254} placeholder={c.emailHint} onChange={(e) => setEmail(e.target.value)} /></label>}
          </div>}
          {!tableLink && tracked && <section className="my-3 rounded-lg border border-current/15 p-3" aria-label={c.track}>
            <p className="flex items-center gap-2 text-sm font-semibold"><Check className="h-4 w-4" />{c.track}</p>
            <div className="mt-2 flex justify-between gap-2 text-xs"><span>{c.reference} · {tracked.id.slice(0, 8).toUpperCase()}</span><strong>{ORDER_STATUS_LABEL[lang][tracked.status as keyof typeof ORDER_STATUS_LABEL.pt] ?? tracked.status}</strong></div>
            <p className="mt-2 text-sm tabular-nums">{formatPrice(Number(tracked.total), lang)}</p>
          </section>}
          {on && list.length > 0 && <div className="mt-5 space-y-2">
            <p className="text-xs font-semibold opacity-60">{u.sentTitle}</p>
            {list.map((o) => <div key={o.id} className="rounded-lg border border-current/15 p-3 text-sm">
              <div className="mb-1 flex justify-between text-xs opacity-70"><span>{new Date(o.created_at).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" })}</span>{opt.statuses && <strong>{ORDER_STATUS_LABEL[lang][o.status as keyof typeof ORDER_STATUS_LABEL.pt] ?? o.status}</strong>}</div>
              {(o.items as CartLine[]).map((x, i) => <p key={i}>{x.qty}× {x.name}{x.note && <span className="opacity-60"> — {x.note}</span>}</p>)}
            </div>)}
            {opt.bill && <div className="flex justify-between border-t border-current/20 pt-3 font-semibold"><span>{u.bill}</span><span>{formatPrice(bill, lang)}</span></div>}
          </div>}
        </div>
        <footer className="border-t border-current/10 p-4">
          {msg && <p role="status" className="mb-2 text-center text-xs">{msg}</p>}
          <Button variant="ghost" disabled={sending || cart.length === 0} onClick={send} className="public-order-submit h-11 w-full rounded-lg">
            {sending ? c.sending : takeaway ? c.submit : u.order}{cart.length > 0 && ` · ${formatPrice(cartTotal(cart), lang)}`}
          </Button>
        </footer>
      </DialogContent>
    </Dialog>
  </>;
}
