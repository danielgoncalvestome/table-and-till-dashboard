import { useId, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronDown, ImageOff, Lightbulb, Star, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatPrice } from "@/lib/menu";
import { intelligenceTipCopy, type IntelligenceRow, type IntelligenceTip, type IntelligenceGroup } from "@/lib/menu-intelligence";

export function IntelligenceSection({ title, description, icon: Icon, children, defaultOpen = true, action }: { title: string; description: string; icon: LucideIcon; children: ReactNode; defaultOpen?: boolean; action?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return <section className="intel-section">
    <header className="intel-section-header">
      <Button variant="ghost" className="intel-section-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <span className="intel-section-icon"><Icon size={18} strokeWidth={1.6} /></span>
        <span className="min-w-0"><span className="block text-sm font-semibold">{title}</span><span className="mt-1 block whitespace-normal text-xs font-normal text-muted-foreground">{description}</span></span>
        <ChevronDown size={16} className={`ml-auto shrink-0 transition-transform ${open ? "" : "-rotate-90"}`} />
      </Button>
      {action}
    </header>
    {open && <div id={id} className="intel-section-content">{children}</div>}
  </section>;
}

export function ProductPhoto({ item, large = false }: { item: IntelligenceRow; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  return <div className={`intel-photo ${large ? "intel-photo-large" : ""}`}>
    {item.image_url && !failed ? <img src={item.image_url} alt={item.name} width={large ? 480 : 96} height={large ? 320 : 96} loading="lazy" onError={() => setFailed(true)} /> : <span className="flex flex-col items-center gap-2 text-muted-foreground"><ImageOff size={large ? 28 : 20} strokeWidth={1.4} />{large && <span className="text-xs">Sem fotografia</span>}</span>}
  </div>;
}

export function IntelligenceTipCard({ tip, pt, onSelect }: { tip: IntelligenceTip; pt: boolean; onSelect: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const text = intelligenceTipCopy(tip, pt);
  const id = useId();
  return <article className="intel-tip" data-topic={tip.topic}>
    <div className="intel-tip-top">
      <Button variant="ghost" className="intel-photo-button" onClick={() => onSelect(tip.item.id)} aria-label={`${pt ? "Ver produto" : "View item"}: ${tip.item.name}`}><ProductPhoto item={tip.item} /></Button>
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-center gap-2"><span className="intel-eyebrow">{tip.item.name}</span><span className="intel-evidence">{tip.strength === "signal" ? pt ? "Sinal a acompanhar" : "Signal to monitor" : pt ? "Pista inicial" : "Early clue"}</span></div>
        <h3 className="text-sm font-semibold leading-snug">{text.title}</h3>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{text.why}</p>
      </div>
    </div>
    <div className="intel-tip-actions"><Button variant="ghost" size="sm" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}><Lightbulb size={14} />{open ? pt ? "Recolher passos" : "Hide steps" : pt ? "Ver plano de ação" : "See action plan"}<ChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} /></Button><Button variant="ghost" size="sm" onClick={() => onSelect(tip.item.id)} aria-label={`${pt ? "Analisar" : "Analyse"}: ${tip.item.name}`}><ArrowUpRight size={14} /></Button></div>
    {open && <div id={id} className="intel-tip-plan"><ol>{text.steps.map((step, index) => <li key={step}><span>{index + 1}</span><p>{step}</p></li>)}</ol><div className="intel-measure"><strong>{pt ? "Como acompanhar" : "What to monitor"}</strong><p>{text.measure}</p></div><Link to="/dashboard/menus" className="intel-text-link">{pt ? "Abrir produtos do menu" : "Open menu items"}<ArrowUpRight size={14} /></Link></div>}
  </article>;
}

export const intelligenceGroups: Record<IntelligenceGroup, { pt: string; en: string; color: string }> = {
  leaders: { pt: "Em destaque", en: "Leading items", color: "var(--chart-1)" },
  accessible: { pt: "Procura · preço acessível", en: "Demand · accessible price", color: "var(--chart-2)" },
  discovery: { pt: "A descobrir", en: "To discover", color: "var(--chart-3)" },
  review: { pt: "A explorar", en: "To explore", color: "var(--chart-4)" },
  waiting: { pt: "Sem procura registada", en: "No demand recorded", color: "var(--muted-foreground)" },
};

export function IntelligenceProductDialog({ item, tips, pt, onClose }: { item: IntelligenceRow | undefined; tips: IntelligenceTip[]; pt: boolean; onClose: () => void }) {
  return <Dialog open={!!item} onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="intel-product-dialog">
    {item && <><DialogHeader><DialogTitle>{item.name}</DialogTitle><DialogDescription>{item.category} · {formatPrice(item.price)}{!item.available && (pt ? " · Indisponível" : " · Unavailable")}</DialogDescription></DialogHeader>
      <ProductPhoto item={item} large />
      <span className="intel-group-label"><i style={{ background: intelligenceGroups[item.group].color }} />{intelligenceGroups[item.group][pt ? "pt" : "en"]}</span>
      <dl className="intel-detail-stats">{[[pt ? "Visualizações" : "Views", item.views], [pt ? "Unidades pedidas" : "Units ordered", item.orders], [pt ? "Cliques em destaque" : "Featured clicks", item.clicks], [pt ? "Avaliações (global)" : "Ratings (all time)", item.rating === null ? "—" : `${item.rating.toFixed(1)} / 5 · ${item.ratingCount}`]].map(([label, value]) => <div key={String(label)}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      {item.description && <p className="text-sm leading-relaxed text-muted-foreground">{item.description}</p>}
      <div className="space-y-3">{tips.filter(t => t.item.id === item.id).map(t => { const copy = intelligenceTipCopy(t, pt); return <div key={t.id} className="intel-measure"><strong>{copy.title}</strong><p>{copy.why}</p><ol className="mt-2 list-inside list-decimal space-y-1">{copy.steps.map(step => <li key={step}>{step}</li>)}</ol></div>; })}</div>
      {!tips.some(t => t.item.id === item.id) && <p className="text-xs text-muted-foreground">{pt ? "Sem recomendação específica neste período. Acompanhe a procura e mantenha a apresentação atualizada." : "No specific recommendation for this period. Monitor demand and keep presentation up to date."}</p>}
      <Link to="/dashboard/menus" className="intel-text-link">{pt ? "Gerir produtos no menu" : "Manage menu items"}<ArrowUpRight size={14} /></Link>
    </>}
  </DialogContent></Dialog>;
}

export function IntelligenceProductCard({ item, pt, onSelect }: { item: IntelligenceRow; pt: boolean; onSelect: (id: string) => void }) {
  return <Button variant="ghost" className="intel-product" onClick={() => onSelect(item.id)} aria-label={`${pt ? "Analisar" : "Analyse"}: ${item.name}`}>
    <ProductPhoto item={item} />
    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{item.name}</span><span className="mt-1 block truncate text-xs text-muted-foreground">{item.category} · {formatPrice(item.price)}</span><span className="intel-product-numbers"><span>{item.views} {pt ? "vistas" : "views"}</span><span>{item.orders} {pt ? "unidades" : "units"}</span>{item.rating !== null && <span><Star size={11} />{item.rating.toFixed(1)}</span>}</span></span><ArrowUpRight size={15} className="shrink-0 text-muted-foreground" />
  </Button>;
}
