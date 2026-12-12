import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Check, Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { sendVenueNotice, sendVenueNoticeTest } from "@/lib/venue-emails.functions";

type R = { id: string; name: string };
const card = "rounded-2xl border bg-card p-4 shadow-[var(--shadow-card)] sm:p-5";
const when = (iso: string) => new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

/** Service notices by email from the administration to the venues' own addresses, with the history of what went out. */
export function VenueEmailNoticesAdmin({ restaurants }: { restaurants: R[] }) {
  const qc = useQueryClient();
  const send = useServerFn(sendVenueNotice);
  const sendTest = useServerFn(sendVenueNoticeTest);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [all, setAll] = useState(true);
  const [sel, setSel] = useState<string[]>([]);
  const [panel, setPanel] = useState(false);
  const [busy, setBusy] = useState<"test" | "send" | null>(null);
  const { data: list } = useQuery({ queryKey: ["admin-email-notices"], queryFn: async () => (await supabase.from("venue_email_notices").select("*").order("created_at", { ascending: false }).limit(50)).data ?? [] });
  const ready = () => {
    if (!title.trim() || !body.trim()) { toast.error("Escreva o título e a mensagem."); return false; }
    return true;
  };

  async function test() {
    if (busy || !ready()) return;
    setBusy("test");
    try {
      const result = await sendTest({ data: { title, body } });
      if (result.sent && result.to) toast.success(`Teste enviado para ${result.to}`);
      else toast.error(result.to ? "Não foi possível enviar o teste." : "A sua conta não tem um email para onde enviar o teste.");
    } catch { toast.error("Não foi possível enviar o teste."); }
    finally { setBusy(null); }
  }
  async function submit() {
    if (busy || !ready()) return;
    if (!all && !sel.length) { toast.error("Escolha pelo menos um espaço."); return; }
    const count = all ? restaurants.length : sel.length;
    if (!confirm(`Enviar este aviso por email a ${all ? "todos os espaços" : `${count} espaço(s)`}?`)) return;
    setBusy("send");
    try {
      const result = await send({ data: { title, body, all, ids: all ? [] : sel, panel } });
      if (!result.ok) {
        toast.error(result.error === "no_venues" ? "Não há espaços para onde enviar." : result.error === "too_many" ? "São demasiados espaços para um só envio (máximo 300)." : "Não foi possível enviar o aviso.");
        return;
      }
      const skipped = [result.disabled ? `${result.disabled} sem estes avisos ligados` : "", result.noEmail ? `${result.noEmail} sem email` : "", result.failed ? `${result.failed} falharam` : ""].filter(Boolean).join(", ");
      const summary = `Enviado a ${result.sent} de ${result.venues} espaço(s)${skipped ? ` — ${skipped}` : ""}.`;
      if (result.limited) toast.warning(`${summary} O limite de envio foi atingido; tente mais tarde para os restantes.`);
      else if (result.sent) toast.success(summary);
      else toast.error(summary);
      if (result.sent) { setTitle(""); setBody(""); setSel([]); setAll(true); setPanel(false); }
      qc.invalidateQueries({ queryKey: ["admin-email-notices"] });
      if (panel) qc.invalidateQueries({ queryKey: ["admin-announcements"] });
    } catch { toast.error("Não foi possível enviar o aviso."); }
    finally { setBusy(null); }
  }
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className={`${card} space-y-4`}>
        <div className="space-y-1.5"><Label htmlFor="notice-title">Título</Label><Input id="notice-title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Manutenção programada" /></div>
        <div className="space-y-1.5"><Label htmlFor="notice-body">Mensagem</Label><Textarea id="notice-body" rows={7} value={body} maxLength={4000} onChange={(e) => setBody(e.target.value)} placeholder="O que os espaços precisam de saber" /></div>
        <div className="space-y-2">
          <Label>Enviar para</Label>
          <div className="inline-flex rounded-xl border bg-muted/40 p-1 text-sm">
            {[true, false].map((v) => <button key={String(v)} type="button" aria-pressed={all === v} onClick={() => setAll(v)} className={`rounded-lg px-3 py-1 ${all === v ? "bg-card font-medium shadow-sm" : "text-muted-foreground"}`}>{v ? "Todos os espaços" : "Escolher"}</button>)}
          </div>
          {!all && <div className="flex max-h-52 flex-wrap gap-1.5 overflow-auto rounded-xl border p-2">
            {restaurants.map((r) => { const on = sel.includes(r.id); return <button key={r.id} type="button" aria-pressed={on} onClick={() => toggle(r.id)} className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs ${on ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground"}`}>{on && <Check className="h-3 w-3" />}{r.name}</button>; })}
          </div>}
        </div>
        <label className="flex items-center justify-between gap-4 rounded-xl border p-3">
          <span className="min-w-0"><span className="block text-sm font-medium">Mostrar também no painel</span><span className="block text-xs text-muted-foreground">Aparece uma vez a cada utilizador, ao entrar no painel.</span></span>
          <Switch aria-label="Mostrar também no painel" checked={panel} onCheckedChange={setPanel} />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void submit()} disabled={!!busy}><Send />{busy === "send" ? "A enviar…" : "Enviar por email"}</Button>
          <Button variant="ghost" onClick={() => void test()} disabled={!!busy}><Mail />{busy === "test" ? "A enviar…" : "Enviar teste para mim"}</Button>
        </div>
        <p className="text-xs text-muted-foreground">Vai para o email de cada espaço (ou o que ele indicou nas Definições). Quem desligou «Avisos da Crumb» não recebe. Use apenas para avisos de serviço, não para promoções.</p>
      </div>
      <div className={card}>
        <p className="mb-3 text-sm font-semibold">Enviados</p>
        {list?.length ? <ul className="space-y-2">{list.map((n) => <li key={n.id} className="flex items-start gap-2 rounded-xl border p-2.5">
          <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{n.title}</p><p className="text-xs text-muted-foreground">{when(n.created_at)} · {n.target_all ? "Todos" : `${n.restaurant_ids.length} espaço(s)`} · {n.sent_count} enviado(s){n.skipped_count ? `, ${n.skipped_count} não` : ""}</p></div>
        </li>)}</ul> : <p className="text-sm text-muted-foreground">Nenhum aviso enviado por email.</p>}
      </div>
    </div>
  );
}
