import { useState, type ReactNode } from "react";
import { BarChart3, Clock, Eye, Flame, Globe, LayoutDashboard, Star, TrendingDown, TrendingUp, Utensils } from "lucide-react";
import { dailyViews, peakIndex, ratingOverview, shares, trendPct } from "@/lib/menu-stats";
import { useDishRatings } from "@/lib/use-catalog";
import type { useOverviewData } from "./OverviewWidgets";

export const MENU_STAT_WIDGETS = ["menuOverview", "menuViews", "menuHours", "menuTop", "menuAudience", "menuRatings"] as const;
export type MenuStatId = (typeof MENU_STAT_WIDGETS)[number];
type Data = ReturnType<typeof useOverviewData>;

const COPY = {
  pt: {
    visits: "visitas", lastDays: (n: number) => `nos últimos ${n} dias`, days: (n: number) => `${n} dias`, versus: "face ao período anterior",
    hour: "Hora", weekday: "Dia", peakHour: "hora de maior procura", peakDay: "dia de maior procura", weekdays: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"],
    dishes: "Pratos", categories: "Categorias", views: "visualizações", unnamed: "Sem nome",
    language: "Idioma", source: "Origem", ofVisits: "das visitas", other: "Outros", direct: "Direto",
    tileVisits: "Visitas · 7 dias", tilePeak: "Hora de pico", tileTop: "Mais visto", tileRating: "Avaliação", tileLang: "Idioma principal", tileDishes: "Pratos",
    available: "Disponíveis", unavailable: "Indisponíveis", featured: "Em destaque", last14: "Visitas por dia · últimos 14 dias", byHour: "Visitas por hora do dia",
    best: "Melhores", worst: "Piores", ratings: "avaliações", noRatings: "Ainda sem avaliações", empty: "Ainda sem dados",
  },
  en: {
    visits: "visits", lastDays: (n: number) => `in the last ${n} days`, days: (n: number) => `${n} days`, versus: "vs. the previous period",
    hour: "Hour", weekday: "Day", peakHour: "busiest hour", peakDay: "busiest day", weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    dishes: "Dishes", categories: "Categories", views: "views", unnamed: "Unnamed",
    language: "Language", source: "Source", ofVisits: "of visits", other: "Other", direct: "Direct",
    tileVisits: "Visits · 7 days", tilePeak: "Peak hour", tileTop: "Most viewed", tileRating: "Rating", tileLang: "Main language", tileDishes: "Dishes",
    available: "Available", unavailable: "Unavailable", featured: "Featured", last14: "Visits per day · last 14 days", byHour: "Visits by hour of the day",
    best: "Best", worst: "Lowest", ratings: "ratings", noRatings: "No ratings yet", empty: "No data yet",
  },
} as const;
const LANGUAGES: Record<string, string> = { pt: "Português", en: "English", es: "Español", fr: "Français", de: "Deutsch", it: "Italiano" };
const SOURCES: Record<string, string> = { qr: "QR", nfc: "NFC" };

/** Small segmented switch. The surface is on the wrapper: panel buttons are transparent. */
function Seg<T extends string | number>({ value, options, onChange }: { value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return <div className="stat-seg" role="group">{options.map(([id, label]) => <span key={id} data-active={value === id}><button type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{label}</button></span>)}</div>;
}
function Shell({ icon: Icon, title, action, children }: { icon: typeof Eye; title: string; action?: ReactNode; children: ReactNode }) {
  return <div className="flex h-full min-h-0 flex-col">
    <header className="widget-drag-handle widget-title mb-3 flex shrink-0 items-center gap-2"><Icon className="h-4 w-4 shrink-0 text-muted-foreground" /><h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</h2>{action}</header>
    {children}
  </div>;
}
function Headline({ value, label, extra }: { value: ReactNode; label: string; extra?: ReactNode }) {
  return <div className="stat-headline"><strong>{value}</strong><span>{label}</span>{extra}</div>;
}
/** Vertical bars; hovering or focusing one reports its index so the headline can show that slot. */
function Bars({ values, labels, peak, active, onActive }: { values: number[]; labels: string[]; peak: number | null; active: number | null; onActive: (i: number | null) => void }) {
  const max = Math.max(1, ...values);
  return <div className="stat-bars" onMouseLeave={() => onActive(null)}>
    {values.map((v, i) => <div key={i} className="stat-bar" tabIndex={0} aria-label={`${labels[i] ?? ""}: ${v}`} data-active={active === i} data-peak={peak === i} onMouseEnter={() => onActive(i)} onFocus={() => onActive(i)} onBlur={() => onActive(null)}><i style={{ height: `${v ? Math.max(8, (v / max) * 100) : 3}%` }} /></div>)}
  </div>;
}
const Empty = ({ children }: { children: ReactNode }) => <div className="widget-empty"><BarChart3 className="h-7 w-7 opacity-40" /><p>{children}</p></div>;

function Views({ d, title }: { d: Data; title: string }) {
  const t = COPY[d.lang];
  const [days, setDays] = useState(7);
  const [active, setActive] = useState<number | null>(null);
  const stats = dailyViews(d.menuEvents, days, d.now);
  const trend = trendPct(stats.total, stats.previous);
  const day = active === null ? undefined : stats.days[active];
  const label = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString(d.lang === "pt" ? "pt-PT" : "en-GB", { weekday: "short", day: "numeric", month: "short" });
  return <Shell icon={Eye} title={title} action={<Seg value={days} options={[[7, t.days(7)], [14, t.days(14)], [30, t.days(30)]] as const} onChange={(v) => { setDays(v); setActive(null); }} />}>
    <Headline value={day ? day.views : stats.total} label={day ? `${t.visits} · ${label(day.date)}` : `${t.visits} ${t.lastDays(days)}`}
      extra={!day && trend !== null ? <em className="stat-trend" data-up={trend >= 0} title={t.versus}>{trend >= 0 ? <TrendingUp /> : <TrendingDown />}{trend > 0 ? "+" : ""}{trend}%</em> : undefined} />
    <Bars values={stats.days.map((x) => x.views)} labels={stats.days.map((x) => label(x.date))} peak={peakIndex(stats.days.map((x) => x.views))} active={active} onActive={setActive} />
  </Shell>;
}

function Hours({ d, title }: { d: Data; title: string }) {
  const t = COPY[d.lang];
  const [mode, setMode] = useState<"hour" | "day">("hour");
  const [active, setActive] = useState<number | null>(null);
  const s = d.menuSummary;
  // Weekdays arrive Sunday-first; show them Monday-first.
  const values = mode === "hour" ? s?.hours ?? [] : s ? [...s.days.slice(1), s.days[0] ?? 0] : [];
  const labels = mode === "hour" ? values.map((_, i) => `${i}h`) : [...t.weekdays];
  const peak = peakIndex(values);
  const shown = active ?? peak;
  return <Shell icon={Clock} title={title} action={<Seg value={mode} options={[["hour", t.hour], ["day", t.weekday]] as const} onChange={(v) => { setMode(v); setActive(null); }} />}>
    {peak === null || shown === null ? <Empty>{t.empty}</Empty> : <>
      <Headline value={labels[shown]} label={active === null ? (mode === "hour" ? t.peakHour : t.peakDay) : `${values[shown] ?? 0} ${t.visits}`} />
      <Bars values={values} labels={labels} peak={peak} active={active} onActive={setActive} />
      <div className="stat-axis">{(mode === "hour" ? ["0h", "6h", "12h", "18h", "23h"] : labels).map((x) => <span key={x}>{x}</span>)}</div>
    </>}
  </Shell>;
}

function Top({ d, title }: { d: Data; title: string }) {
  const t = COPY[d.lang];
  const [mode, setMode] = useState<"dish" | "cat">("dish");
  const rows = (mode === "dish" ? d.menuSummary?.topDishes ?? [] : d.menuSummary?.topCats ?? [])
    .map(([id, count]) => ({ id, count, name: mode === "dish" ? d.dishes.find((x) => x.id === id)?.name : d.cat?.cats.find((x) => x.id === id)?.name }))
    .filter((row) => row.name !== undefined).slice(0, 5);
  const max = rows[0]?.count ?? 1;
  return <Shell icon={Flame} title={title} action={<Seg value={mode} options={[["dish", t.dishes], ["cat", t.categories]] as const} onChange={setMode} />}>
    {rows.length ? <ol className="stat-rank">{rows.map((row, i) => <li key={row.id} data-first={i === 0} title={`${row.count} ${t.views}`}>
      <span className="stat-rank-bar" style={{ width: `${(row.count / max) * 100}%` }} />
      <span className="stat-rank-pos">{i + 1}</span><span className="min-w-0 flex-1 truncate">{row.name || t.unnamed}</span><strong>{row.count}</strong>
    </li>)}</ol> : <Empty>{t.empty}</Empty>}
  </Shell>;
}

function Audience({ d, title }: { d: Data; title: string }) {
  const t = COPY[d.lang];
  const [mode, setMode] = useState<"lang" | "source">("lang");
  const [active, setActive] = useState<string | null>(null);
  const parts = shares(mode === "lang" ? d.menuSummary?.langs ?? [] : d.menuSummary?.sources ?? []);
  const name = (key: string) => key === "other" ? t.other : mode === "lang" ? LANGUAGES[key] ?? key.toUpperCase() : key === "direct" ? t.direct : SOURCES[key] ?? key.charAt(0).toUpperCase() + key.slice(1);
  const shown = parts.find((x) => x.key === active) ?? parts[0];
  return <Shell icon={Globe} title={title} action={<Seg value={mode} options={[["lang", t.language], ["source", t.source]] as const} onChange={(v) => { setMode(v); setActive(null); }} />}>
    {shown ? <>
      <Headline value={`${shown.pct}%`} label={`${t.ofVisits} · ${name(shown.key)}`} />
      <div className="stat-split" onMouseLeave={() => setActive(null)}>{parts.map((part, i) => <i key={part.key} data-step={i} data-active={shown.key === part.key} style={{ flexGrow: part.count }} onMouseEnter={() => setActive(part.key)} />)}</div>
      <ul className="stat-legend" onMouseLeave={() => setActive(null)}>{parts.map((part, i) => <li key={part.key} tabIndex={0} data-active={shown.key === part.key} onMouseEnter={() => setActive(part.key)} onFocus={() => setActive(part.key)}><i data-step={i} /><span className="min-w-0 flex-1 truncate">{name(part.key)}</span><strong>{part.pct}%</strong></li>)}</ul>
    </> : <Empty>{t.empty}</Empty>}
  </Shell>;
}

function Ratings({ d, title }: { d: Data; title: string }) {
  const t = COPY[d.lang];
  const [mode, setMode] = useState<"best" | "worst">("best");
  const { data: ratings = [] } = useDishRatings(d.r.id);
  const overview = ratingOverview(ratings);
  const rows = ratings.map((x) => ({ ...x, name: d.dishes.find((dish) => dish.id === x.dish_id)?.name })).filter((x) => x.name)
    .sort((a, b) => (mode === "best" ? b.avg_stars - a.avg_stars : a.avg_stars - b.avg_stars) || b.total - a.total).slice(0, 4);
  return <Shell icon={Star} title={title} action={<Seg value={mode} options={[["best", t.best], ["worst", t.worst]] as const} onChange={setMode} />}>
    {overview.avg === null ? <Empty>{t.noRatings}</Empty> : <>
      <Headline value={overview.avg.toFixed(1)} label={`${overview.total} ${t.ratings}`} extra={<span className="stat-stars" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <Star key={n} data-on={n <= Math.round(overview.avg ?? 0)} />)}</span>} />
      <ol className="stat-rank">{rows.map((row) => <li key={row.dish_id} title={`${row.total} ${t.ratings}`}>
        <span className="stat-rank-bar" style={{ width: `${(Number(row.avg_stars) / 5) * 100}%` }} />
        <span className="min-w-0 flex-1 truncate">{row.name}</span><strong>{Number(row.avg_stars).toFixed(1)}</strong>
      </li>)}</ol>
    </>}
  </Shell>;
}

/** Every quick menu figure as a tile; picking a tile opens its chart underneath. */
function Overview({ d, title }: { d: Data; title: string }) {
  const t = COPY[d.lang];
  type Tile = "visits" | "peak" | "top" | "rating" | "lang" | "dishes";
  const [tile, setTile] = useState<Tile>("visits");
  const [active, setActive] = useState<number | null>(null);
  const { data: ratings = [] } = useDishRatings(d.r.id);
  const s = d.menuSummary;
  const week = dailyViews(d.menuEvents, 7, d.now);
  const fortnight = dailyViews(d.menuEvents, 14, d.now).days;
  const trend = trendPct(week.total, week.previous);
  const hours = s?.hours ?? [];
  const peak = peakIndex(hours);
  const top = (s?.topDishes ?? []).map(([id, count]) => ({ id, count, name: d.dishes.find((x) => x.id === id)?.name })).filter((x) => x.name);
  const rating = ratingOverview(ratings);
  const rated = ratings.map((x) => ({ ...x, name: d.dishes.find((dish) => dish.id === x.dish_id)?.name })).filter((x) => x.name).sort((a, b) => b.avg_stars - a.avg_stars || b.total - a.total);
  const langs = shares(s?.langs ?? []);
  const lang = (key: string) => key === "other" ? t.other : LANGUAGES[key] ?? key.toUpperCase();
  const state = [[t.available, d.dishes.length - d.unavailable.length], [t.unavailable, d.unavailable.length], [t.featured, d.dishes.filter((x) => x.featured).length]] as const;
  const tiles: [Tile, typeof Eye, string, string][] = [
    ["visits", Eye, t.tileVisits, String(week.total)], ["peak", Clock, t.tilePeak, peak === null ? "—" : `${peak}h`], ["top", Flame, t.tileTop, top[0]?.name ?? "—"],
    ["rating", Star, t.tileRating, rating.avg === null ? "—" : rating.avg.toFixed(1)], ["lang", Globe, t.tileLang, langs[0] ? `${langs[0].pct}%` : "—"], ["dishes", Utensils, t.tileDishes, String(d.dishes.length)],
  ];
  const dayLabel = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString(d.lang === "pt" ? "pt-PT" : "en-GB", { day: "numeric", month: "short" });
  const note = (text: string) => <p className="stat-note">{text}</p>;
  return <Shell icon={LayoutDashboard} title={title} action={trend !== null ? <em className="stat-trend" data-up={trend >= 0} title={t.versus}>{trend >= 0 ? <TrendingUp /> : <TrendingDown />}{trend > 0 ? "+" : ""}{trend}%</em> : undefined}>
    <div className="stat-tiles">{tiles.map(([id, Icon, label, value]) => <span key={id} className="stat-tile" data-active={tile === id}><button type="button" aria-pressed={tile === id} onClick={() => { setTile(id); setActive(null); }}><span><Icon aria-hidden="true" />{label}</span><strong title={value}>{value}</strong></button></span>)}</div>
    <div className="stat-detail" key={tile}>
      {tile === "visits" && <>{note(active === null ? t.last14 : `${fortnight[active]?.views ?? 0} ${t.visits} · ${dayLabel(fortnight[active]?.date ?? "")}`)}<Bars values={fortnight.map((x) => x.views)} labels={fortnight.map((x) => dayLabel(x.date))} peak={peakIndex(fortnight.map((x) => x.views))} active={active} onActive={setActive} /></>}
      {tile === "peak" && (peak === null ? <Empty>{t.empty}</Empty> : <>{note(active === null ? t.byHour : `${hours[active] ?? 0} ${t.visits} · ${active}h`)}<Bars values={hours} labels={hours.map((_, i) => `${i}h`)} peak={peak} active={active} onActive={setActive} /><div className="stat-axis">{["0h", "6h", "12h", "18h", "23h"].map((x) => <span key={x}>{x}</span>)}</div></>)}
      {tile === "top" && (top.length ? <ol className="stat-rank">{top.slice(0, 4).map((row, i) => <li key={row.id} data-first={i === 0} title={`${row.count} ${t.views}`}><span className="stat-rank-bar" style={{ width: `${(row.count / (top[0]?.count ?? 1)) * 100}%` }} /><span className="stat-rank-pos">{i + 1}</span><span className="min-w-0 flex-1 truncate">{row.name}</span><strong>{row.count}</strong></li>)}</ol> : <Empty>{t.empty}</Empty>)}
      {tile === "rating" && (rated.length ? <>{note(`${rating.total} ${t.ratings}`)}<ol className="stat-rank">{rated.slice(0, 3).map((row) => <li key={row.dish_id} title={`${row.total} ${t.ratings}`}><span className="stat-rank-bar" style={{ width: `${(Number(row.avg_stars) / 5) * 100}%` }} /><span className="min-w-0 flex-1 truncate">{row.name}</span><strong>{Number(row.avg_stars).toFixed(1)}</strong></li>)}</ol></> : <Empty>{t.noRatings}</Empty>)}
      {tile === "lang" && (langs.length ? <><div className="stat-split">{langs.map((part, i) => <i key={part.key} data-step={i} data-active="true" style={{ flexGrow: part.count }} />)}</div><ul className="stat-legend">{langs.map((part, i) => <li key={part.key}><i data-step={i} /><span className="min-w-0 flex-1 truncate">{lang(part.key)}</span><strong>{part.pct}%</strong></li>)}</ul></> : <Empty>{t.empty}</Empty>)}
      {tile === "dishes" && <ol className="stat-rank">{state.map(([label, count], i) => <li key={label} data-first={i === 0}><span className="stat-rank-bar" style={{ width: `${d.dishes.length ? (count / d.dishes.length) * 100 : 0}%` }} /><span className="min-w-0 flex-1 truncate">{label}</span><strong>{count}</strong></li>)}</ol>}
    </div>
  </Shell>;
}

export function MenuStatsWidget({ id, data, title }: { id: MenuStatId; data: Data; title: string }) {
  const Widget = { menuOverview: Overview, menuViews: Views, menuHours: Hours, menuTop: Top, menuAudience: Audience, menuRatings: Ratings }[id];
  return <Widget d={data} title={title} />;
}
