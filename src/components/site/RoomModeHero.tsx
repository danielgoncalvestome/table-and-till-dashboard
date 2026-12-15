import { useEffect, useRef, useState } from "react";
import { CalendarCheck, ChefHat, ChevronLeft, ChevronRight, Minus, Plus, Users } from "lucide-react";

type S = "free" | "reserved" | "seated";
const COLOR: Record<S, string> = { free: "var(--st-free)", reserved: "var(--st-reserved)", seated: "var(--st-seated)" };
const LABEL: Record<S, string> = { free: "Livre", reserved: "Reservada", seated: "Ocupada" };
const PLURAL: Record<S, string> = { free: "Livres", reserved: "Reservadas", seated: "Ocupadas" };
const NEXT: Record<S, S> = { free: "reserved", reserved: "seated", seated: "free" };
const STATES: S[] = ["free", "reserved", "seated"];

type Table = { id: number; zone: 0 | 1; x: number; y: number; w: number; h: number; round: boolean; seats: number; s: S; who: string; at: string; order?: boolean };
const TABLES: Table[] = [
  { id: 1, zone: 0, x: 6, y: 10, w: 17, h: 22, round: true, seats: 2, s: "seated", who: "Rui", at: "19:40", order: true },
  { id: 2, zone: 0, x: 30, y: 10, w: 17, h: 22, round: true, seats: 2, s: "free", who: "Inês", at: "21:00" },
  { id: 3, zone: 0, x: 56, y: 10, w: 36, h: 22, round: false, seats: 6, s: "reserved", who: "Ana", at: "20:30" },
  { id: 4, zone: 0, x: 6, y: 52, w: 24, h: 26, round: false, seats: 4, s: "free", who: "Tiago", at: "21:15" },
  { id: 5, zone: 0, x: 38, y: 52, w: 24, h: 26, round: false, seats: 4, s: "seated", who: "Marta", at: "20:05", order: true },
  { id: 6, zone: 0, x: 70, y: 52, w: 22, h: 26, round: true, seats: 4, s: "reserved", who: "João", at: "21:30" },
  { id: 7, zone: 1, x: 8, y: 14, w: 20, h: 26, round: true, seats: 2, s: "free", who: "Sofia", at: "20:45" },
  { id: 8, zone: 1, x: 40, y: 14, w: 20, h: 26, round: true, seats: 2, s: "seated", who: "Pedro", at: "20:10" },
  { id: 9, zone: 1, x: 70, y: 14, w: 20, h: 26, round: true, seats: 2, s: "reserved", who: "Clara", at: "21:00" },
  { id: 10, zone: 1, x: 20, y: 56, w: 58, h: 24, round: false, seats: 8, s: "reserved", who: "Grupo Lima", at: "20:30" },
];
const ZONES = ["Sala principal", "Esplanada"] as const;
const DAYS = ["Hoje", "Amanhã"] as const;
const today = (): Record<number, S> => Object.fromEntries(TABLES.map((t) => [t.id, t.s]));
const tomorrow = (): Record<number, S> => Object.fromEntries(TABLES.map((t) => [t.id, t.id % 3 === 0 || t.id === 10 ? "reserved" : "free"]));

/** Interactive illustration of Room Mode: zones, live table states, filters and one-tap actions. */
export function RoomModeHero() {
  const [days, setDays] = useState<[Record<number, S>, Record<number, S>]>(() => [today(), tomorrow()]);
  const [day, setDay] = useState<0 | 1>(0);
  const [zone, setZone] = useState<0 | 1>(0);
  const [filter, setFilter] = useState<S | null>(null);
  const [sel, setSel] = useState(3);
  const [zoom, setZoom] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const paused = useRef(false);
  const live = useRef(days[0]);
  live.current = days[0];
  const state = days[day];
  const set = (id: number, s: S, d: 0 | 1 = day) => setDays((all) => { const n: [Record<number, S>, Record<number, S>] = [{ ...all[0] }, { ...all[1] }]; n[d][id] = s; return n; });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let hide: ReturnType<typeof setTimeout> | undefined;
    const id = setInterval(() => {
      if (paused.current) return;
      const t = TABLES[Math.floor(Math.random() * TABLES.length)];
      if (!t) return;
      const next = NEXT[live.current[t.id] ?? "free"];
      setDays((all) => [{ ...all[0], [t.id]: next }, all[1]]);
      setToast(next === "reserved" ? `Nova reserva online · Mesa ${t.id} · ${t.at}` : next === "seated" ? `Mesa ${t.id} sentada · ${t.seats} pessoas` : `Mesa ${t.id} ficou livre`);
      clearTimeout(hide);
      hide = setTimeout(() => setToast(null), 2400);
    }, 3600);
    return () => { clearInterval(id); clearTimeout(hide); };
  }, []);

  const shown = TABLES.filter((t) => t.zone === zone);
  const count = (s: S, z?: number) => TABLES.filter((t) => (z === undefined || t.zone === z) && state[t.id] === s).length;
  const table = shown.find((t) => t.id === sel) ?? shown[0];
  const ts: S = table ? state[table.id] ?? "free" : "free";
  const item = "flex w-full items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-left text-[11px] transition-colors hover:bg-foreground/5";

  return (
    <div
      className="relative flex h-[380px] overflow-hidden rounded-2xl border bg-background shadow-xl sm:h-[420px]"
      role="group"
      aria-label="Demonstração interativa do Modo Sala"
      onPointerEnter={() => (paused.current = true)}
      onPointerLeave={() => (paused.current = false)}
    >
      <aside className="z-10 m-2 flex w-[112px] shrink-0 flex-col rounded-2xl border bg-card/70 p-2 shadow-sm backdrop-blur-xl sm:w-[144px]">
        <div className="flex items-center justify-between px-1.5 py-1">
          <strong className="text-xs">Modo Sala</strong>
          <span className="relative flex h-2 w-2" title="Ao vivo"><span className="absolute inline-flex h-full w-full rounded-full bg-st-free opacity-60 motion-safe:animate-ping" /><span className="relative inline-flex h-2 w-2 rounded-full bg-st-free" /></span>
        </div>
        <div className="mt-1 flex items-center justify-between rounded-lg bg-foreground/5 text-[11px]">
          <button type="button" aria-label="Dia anterior" disabled={day === 0} onClick={() => setDay(0)} className="grid h-7 w-7 place-items-center rounded-lg hover:bg-foreground/10 disabled:opacity-30"><ChevronLeft className="h-3.5 w-3.5" /></button>
          <span key={day} className="font-medium motion-safe:animate-in motion-safe:fade-in">{DAYS[day]}</span>
          <button type="button" aria-label="Dia seguinte" disabled={day === 1} onClick={() => setDay(1)} className="grid h-7 w-7 place-items-center rounded-lg hover:bg-foreground/10 disabled:opacity-30"><ChevronRight className="h-3.5 w-3.5" /></button>
        </div>

        <p className="mt-3 px-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Salas</p>
        {ZONES.map((z, i) => (
          <button key={z} type="button" aria-pressed={zone === i} onClick={() => setZone(i as 0 | 1)} className={`${item} ${zone === i ? "bg-foreground/8 font-medium" : ""}`}>
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-foreground/10 text-[10px] font-semibold">{z.charAt(0)}</span>
            <span className="min-w-0 flex-1 truncate">{z}</span>
            <span className="tabular-nums text-muted-foreground">{TABLES.filter((t) => t.zone === i).length}</span>
          </button>
        ))}

        <p className="mt-3 px-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Estado</p>
        {STATES.map((s) => (
          <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(filter === s ? null : s)} className={`${item} ${filter === s ? "bg-foreground/8 font-medium" : ""}`}>
            <span className="grid h-5 w-5 shrink-0 place-items-center"><span className="h-2.5 w-2.5 rounded-full" style={{ background: COLOR[s] }} /></span>
            <span className="min-w-0 flex-1 truncate">{PLURAL[s]}</span>
            <span key={count(s)} className="tabular-nums text-muted-foreground motion-safe:animate-in motion-safe:zoom-in-50">{count(s)}</span>
          </button>
        ))}

        <div className="mt-auto flex items-center justify-between text-[11px] text-muted-foreground">
          <button type="button" aria-label="Reduzir" disabled={zoom <= 0.85} onClick={() => setZoom((z) => Math.max(0.85, +(z - 0.15).toFixed(2)))} className="grid h-7 w-7 place-items-center rounded-lg hover:bg-foreground/10 disabled:opacity-30"><Minus className="h-3.5 w-3.5" /></button>
          <span className="tabular-nums">{Math.round(zoom * 100)}%</span>
          <button type="button" aria-label="Ampliar" disabled={zoom >= 1.15} onClick={() => setZoom((z) => Math.min(1.15, +(z + 0.15).toFixed(2)))} className="grid h-7 w-7 place-items-center rounded-lg hover:bg-foreground/10 disabled:opacity-30"><Plus className="h-3.5 w-3.5" /></button>
        </div>
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col py-2 pr-2">
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl" style={{ backgroundImage: "radial-gradient(var(--border) 1px, transparent 1px)", backgroundSize: "14px 14px" }}>
          <div key={`${zone}-${day}`} className="absolute inset-0 transition-transform duration-500 ease-out motion-safe:animate-in motion-safe:fade-in" style={{ transform: `scale(${zoom})` }}>
            {shown.map((t) => {
              const s = state[t.id] ?? "free";
              const dim = filter !== null && filter !== s;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSel(t.id)}
                  aria-pressed={table?.id === t.id}
                  aria-label={`Mesa ${t.id}, ${t.seats} lugares, ${LABEL[s]}`}
                  className={`absolute grid place-items-center border-2 transition-all duration-500 hover:scale-105 ${t.round ? "rounded-full" : "rounded-xl"} ${table?.id === t.id ? "shadow-lg ring-2 ring-foreground/70 ring-offset-2 ring-offset-background" : ""} ${dim ? "opacity-20" : "opacity-100"}`}
                  style={{ left: `${t.x}%`, top: `${t.y}%`, width: `${t.w}%`, height: `${t.h}%`, borderColor: COLOR[s], background: `color-mix(in oklch, ${COLOR[s]} 16%, var(--card))` }}
                >
                  <span className="text-center leading-none">
                    <span className="block font-display text-lg">{t.id}</span>
                    <span className="mt-0.5 flex items-center justify-center gap-0.5 text-[9px] text-muted-foreground"><Users className="h-2.5 w-2.5" />{t.seats}</span>
                  </span>
                  {s === "seated" && t.order && day === 0 && (
                    <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-primary text-primary-foreground shadow" title="Pedido em curso"><ChefHat className="h-2.5 w-2.5" /></span>
                  )}
                </button>
              );
            })}
          </div>
          <div aria-live="polite" className={`pointer-events-none absolute left-1/2 top-2 flex max-w-[92%] -translate-x-1/2 items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-[11px] shadow-lg transition-all duration-500 ${toast && day === 0 ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"}`}>
            <CalendarCheck className="h-3.5 w-3.5 shrink-0 text-primary" /><span className="truncate">{toast ?? ""}</span>
          </div>
        </div>

        {table && (
          <div className="mt-2 flex items-center gap-2 rounded-xl border bg-card px-3 py-2 text-xs">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full transition-colors duration-500" style={{ background: COLOR[ts] }} />
            <p key={`${table.id}-${ts}`} className="min-w-0 flex-1 truncate motion-safe:animate-in motion-safe:fade-in">
              <b>Mesa {table.id}</b> · {table.seats} lugares · {ts === "free" ? "Livre" : ts === "reserved" ? `${table.who}, ${table.at}` : "Ocupada"}
            </p>
            <button
              type="button"
              onClick={() => set(table.id, ts === "seated" ? "free" : "seated")}
              className="shrink-0 rounded-full bg-primary px-3 py-1 text-[11px] font-medium text-primary-foreground transition-transform hover:-translate-y-0.5 active:scale-95"
            >
              {ts === "seated" ? "Libertar" : "Sentar"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
