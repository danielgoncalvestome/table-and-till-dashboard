import { useEffect, useState } from "react";
import { Check, Languages, Mail, Minus, Plus, ShoppingBag, Sparkles, Star, Sun, Tag } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useI18n } from "@/lib/i18n";

const money = (n: number) => `${n.toFixed(2).replace(".", ",")} €`;

const LANGS = [
  ["PT", "Polvo à lagareiro", "Polvo assado, batata a murro, alho e azeite."],
  ["EN", "Octopus lagareiro style", "Roasted octopus, punched potatoes, garlic and olive oil."],
  ["ES", "Pulpo a la lagareiro", "Pulpo asado, patatas aplastadas, ajo y aceite de oliva."],
  ["FR", "Poulpe à la lagareiro", "Poulpe rôti, pommes de terre écrasées, ail et huile d'olive."],
  ["DE", "Oktopus nach Lagareiro-Art", "Gebratener Oktopus, Quetschkartoffeln, Knoblauch und Olivenöl."],
  ["IT", "Polpo alla lagareiro", "Polpo arrosto, patate schiacciate, aglio e olio d'oliva."],
] as const;

/** Six menu languages, translated automatically from the Portuguese text. */
export function LangDemo() {
  const pt = useI18n().lang !== "en";
  const [i, setI] = useState(0);
  const cur = LANGS[i] ?? LANGS[0];
  return (
    <div className="h-full rounded-xl border bg-background p-5">
      <div className="flex items-center gap-2 text-sm font-semibold"><Languages className="h-4 w-4 text-primary" />{pt ? "6 idiomas" : "6 languages"}
        <span className="ml-auto flex items-center gap-1 text-xs font-normal text-muted-foreground"><Sparkles className="h-3 w-3 text-primary" />{pt ? "automático" : "automatic"}</span>
      </div>
      <div className="mt-3 grid grid-cols-6 rounded-full border p-0.5 text-xs" role="group" aria-label={pt ? "Idioma do menu" : "Menu language"}>
        {LANGS.map(([code], j) => <button key={code} type="button" aria-pressed={i === j} onClick={() => setI(j)} className={`rounded-full py-1 transition-colors ${i === j ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>{code}</button>)}
      </div>
      <div key={i} className="mt-4 rounded-md border bg-card p-3 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95">
        <p className="font-medium">{cur[1]}</p>
        <p className="mt-1 text-xs text-muted-foreground">{cur[2]}</p>
        <p className="mt-2 text-sm">18,50 €</p>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{pt ? "Escreve em português. O resto traduz-se sozinho." : "Write in Portuguese. The rest translates itself."}</p>
    </div>
  );
}

const DAILY = [["Arroz de pato", 11.5], ["Cabrito assado", 16], ["Sopa de peixe", 6.5], ["Feijoada à transmontana", 10]] as const;

/** Daily specials: switched on each day from a kept history, shown at the top of the menu. */
export function DailyDemo() {
  const pt = useI18n().lang !== "en";
  const [on, setOn] = useState([true, false, true, false]);
  const active = DAILY.filter((_, i) => on[i]);
  return (
    <div className="h-full rounded-xl border bg-background p-5">
      <div className="flex items-center gap-2 text-sm font-semibold"><Sun className="h-4 w-4 text-primary" />{pt ? "Especiais do dia" : "Daily specials"} <span className="ml-auto text-xs font-normal text-muted-foreground">{pt ? "experimente" : "try it"}</span></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{pt ? "Histórico · ativar hoje" : "History · switch on today"}</p>
          <ul className="mt-2 space-y-2">
            {DAILY.map(([n], i) => (
              <li key={n} className="flex items-center justify-between gap-3 text-sm">
                <span className={`transition-colors ${on[i] ? "" : "text-muted-foreground"}`}>{n}</span>
                <Switch aria-label={n} checked={on[i] ?? false} onCheckedChange={(c) => setOn(on.map((x, j) => (j === i ? c : x)))} />
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{pt ? "No topo do menu" : "Top of the menu"}</p>
          <p className="mt-2 font-display text-lg text-primary">{pt ? "Especiais do dia" : "Daily specials"}</p>
          <ul className="mt-1 min-h-[4.5rem] space-y-1">
            {active.map(([n, p]) => <li key={n} className="flex justify-between text-sm motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-left-2"><span>{n}</span><span className="text-muted-foreground">{money(p)}</span></li>)}
            {!active.length && <li className="text-xs text-muted-foreground">{pt ? "Sem especiais hoje — a secção não aparece." : "No specials today — the section is hidden."}</li>}
          </ul>
          <p className="mt-2 border-t pt-2 text-xs text-muted-foreground/70">{pt ? "Entradas · Peixe · Sobremesas" : "Starters · Fish · Desserts"}</p>
        </div>
      </div>
    </div>
  );
}

/** Promotional price and highlight, applied in one tap. */
export function PromoDemo() {
  const pt = useI18n().lang !== "en";
  const [off, setOff] = useState(20);
  const [star, setStar] = useState(true);
  const price = 11.5;
  return (
    <div className="h-full rounded-xl border bg-background p-5">
      <div className="flex items-center gap-2 text-sm font-semibold"><Tag className="h-4 w-4 text-primary" />{pt ? "Promoções e destaques" : "Promotions and highlights"}</div>
      <div className="mt-3 inline-flex rounded-full border p-0.5 text-xs" role="group" aria-label={pt ? "Desconto" : "Discount"}>
        {[0, 10, 20, 30].map((v) => <button key={v} type="button" aria-pressed={off === v} onClick={() => setOff(v)} className={`rounded-full px-2.5 py-0.5 transition-colors ${off === v ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>{v ? `−${v}%` : pt ? "Sem" : "None"}</button>)}
      </div>
      <div className="mt-4 rounded-md border bg-card p-3">
        <div className="flex items-start justify-between gap-2">
          <p className="font-medium">Francesinha</p>
          <button type="button" aria-pressed={star} aria-label={pt ? "Destacar" : "Highlight"} onClick={() => setStar(!star)} className="rounded-full p-1 transition-transform hover:bg-muted active:scale-90"><Star className={`h-4 w-4 transition-colors ${star ? "fill-primary text-primary" : "text-muted-foreground"}`} /></button>
        </div>
        <p key={off} className="mt-2 flex flex-wrap items-baseline gap-2 text-sm motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1">
          {off > 0 && <span className="text-muted-foreground line-through">{money(price)}</span>}
          <span className="font-display text-xl text-primary">{money(price * (1 - off / 100))}</span>
          {off > 0 && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">−{off}%</span>}
        </p>
        <p className={`mt-2 inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[11px] transition-opacity duration-300 ${star ? "opacity-100" : "opacity-0"}`}><Star className="h-3 w-3" />{pt ? "Recomendado" : "Recommended"}</p>
      </div>
    </div>
  );
}

const TK_ITEMS = [["Bacalhau à Brás", 14.5], ["Francesinha", 11.5], ["Pastel de nata", 1.6]] as const;

/** Take-away: the guest orders from the menu, the venue moves it through its states. */
export function TakeawayDemo() {
  const pt = useI18n().lang !== "en";
  const [qty, setQty] = useState([1, 0, 2]);
  const [sent, setSent] = useState(false);
  const [step, setStep] = useState(0);
  const total = TK_ITEMS.reduce((s, [, p], i) => s + p * (qty[i] ?? 0), 0);
  const steps = pt ? ["Recebido", "Em preparação", "Pronto para recolha"] : ["Received", "Preparing", "Ready for pickup"];
  useEffect(() => {
    if (!sent || step >= 2) return;
    const id = setTimeout(() => setStep((s) => s + 1), 2200);
    return () => clearTimeout(id);
  }, [sent, step]);
  const change = (i: number, d: number) => setQty(qty.map((q, j) => (j === i ? Math.max(0, Math.min(9, q + d)) : q)));
  return (
    <div className="grid gap-4 rounded-2xl border bg-card p-4 shadow-sm sm:grid-cols-2">
      <div className="rounded-xl border bg-background p-4">
        <p className="flex items-center gap-2 text-sm font-semibold"><ShoppingBag className="h-4 w-4 text-primary" />{pt ? "No menu do cliente" : "On the guest's menu"}</p>
        <ul className="mt-3 space-y-2">
          {TK_ITEMS.map(([n, p], i) => (
            <li key={n} className="flex items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{n}<span className="ml-1.5 text-xs text-muted-foreground">{money(p)}</span></span>
              <button type="button" disabled={sent || !qty[i]} aria-label={`${pt ? "Remover" : "Remove"} ${n}`} onClick={() => change(i, -1)} className="grid h-6 w-6 place-items-center rounded-full border transition-colors hover:bg-muted disabled:opacity-30"><Minus className="h-3 w-3" /></button>
              <span key={qty[i]} className="w-4 text-center tabular-nums motion-safe:animate-in motion-safe:zoom-in-75">{qty[i]}</span>
              <button type="button" disabled={sent} aria-label={`${pt ? "Adicionar" : "Add"} ${n}`} onClick={() => change(i, 1)} className="grid h-6 w-6 place-items-center rounded-full border transition-colors hover:bg-muted disabled:opacity-30"><Plus className="h-3 w-3" /></button>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex items-baseline justify-between border-t pt-3 text-sm"><span className="text-muted-foreground">Total</span><span className="font-display text-xl text-primary">{money(total)}</span></p>
        <p className="mt-1 text-[11px] text-muted-foreground">{pt ? "Recolha no espaço · Pagamento na recolha" : "Pickup at the venue · Pay on pickup"}</p>
        <button
          type="button"
          disabled={!sent && total === 0}
          onClick={() => { setSent(!sent); setStep(0); }}
          className={`mt-3 w-full rounded-full px-4 py-2 text-sm font-medium transition-all active:scale-[0.98] disabled:opacity-40 ${sent ? "border hover:bg-muted" : "bg-primary text-primary-foreground hover:-translate-y-0.5"}`}
        >
          {sent ? (pt ? "Novo pedido" : "New order") : pt ? "Enviar pedido take-away" : "Send take-away order"}
        </button>
      </div>

      <div className="rounded-xl border bg-background p-4">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-50 motion-safe:animate-ping" /><span className="relative inline-flex h-2 w-2 rounded-full bg-primary" /></span>
          {pt ? "No painel do espaço" : "On the venue dashboard"}
        </p>
        {!sent ? (
          <p className="mt-10 text-center text-sm text-muted-foreground">{pt ? "À espera de pedidos…" : "Waiting for orders…"}</p>
        ) : (
          <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
            <div className="mt-3 rounded-lg border bg-card p-3">
              <p className="flex items-center justify-between text-xs"><b>Take-away · Marta</b><span className="font-mono text-muted-foreground">#A27</span></p>
              <p className="mt-1 text-xs text-muted-foreground">{TK_ITEMS.flatMap(([n], i) => (qty[i] ? [`${qty[i]}× ${n}`] : [])).join(" · ")}</p>
            </div>
            <ol className="mt-4 space-y-2.5">
              {steps.map((s, i) => (
                <li key={s}>
                  <button type="button" onClick={() => setStep(i)} className={`flex w-full items-center gap-2.5 text-left text-sm transition-opacity duration-500 ${i <= step ? "opacity-100" : "opacity-40"}`}>
                    <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-all duration-500 ${i < step ? "border-primary bg-primary text-primary-foreground" : i === step ? "border-primary text-primary" : "border-muted-foreground/40"}`}>{i < step || (i === 2 && step === 2) ? <Check className="h-3 w-3" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}</span>
                    <span className={i === step ? "font-medium" : ""}>{s}</span>
                  </button>
                </li>
              ))}
            </ol>
            <p key={step === 2 ? "ready" : "received"} className="mt-4 flex items-center gap-1.5 rounded-md bg-primary/5 px-2.5 py-1.5 text-[11px] text-muted-foreground motion-safe:animate-in motion-safe:fade-in">
              <Mail className="h-3.5 w-3.5 shrink-0 text-primary" />{step === 2 ? (pt ? "Email enviado: o pedido está pronto." : "Email sent: your order is ready.") : pt ? "Email enviado: pedido recebido." : "Email sent: order received."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
