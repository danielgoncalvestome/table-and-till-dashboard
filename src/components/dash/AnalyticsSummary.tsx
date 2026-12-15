import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

export type SummaryRow = { day: string } & Record<string, number | string>;
/** One figure of the summary: with `series` it can be picked to drive the trend; with `ratio` (0–1) it draws a ring. */
export type SummaryMetric = { id: string; label: string; value: string; sub?: string; icon: LucideIcon; series?: string; ratio?: number; format?: (n: number) => string };

/** The analysis summary: every key figure in one card, with the trend of the figure the user picks. */
export function AnalyticsSummary({ title, metrics, data, empty }: { title: string; metrics: SummaryMetric[]; data: SummaryRow[]; empty: string }) {
  const [picked, setPicked] = useState(() => metrics.find((m) => m.series)?.id);
  const active = metrics.find((m) => m.id === picked && m.series) ?? metrics.find((m) => m.series);
  const key = active?.series;
  const hasData = !!key && data.some((x) => Number(x[key]) > 0);
  const fmt = active?.format ?? ((n: number) => String(n));
  return (
    <section className="an-summary dash-card" aria-label={title}>
      <div className="an-summary-metrics" role="group" aria-label={title}>
        {metrics.map((m) => {
          const body = <>
            <span className="an-metric-top"><m.icon className="h-3.5 w-3.5" aria-hidden="true" /><span className="an-metric-label">{m.label}</span></span>
            <span className="an-metric-row">
              <span className="min-w-0"><span className="an-metric-value">{m.value}</span>{m.sub && <span className="an-metric-sub">{m.sub}</span>}</span>
              {m.ratio != null ? <Ring ratio={m.ratio} /> : m.series ? <Spark data={data} series={m.series} /> : null}
            </span>
          </>;
          return m.series
            ? <button key={m.id} type="button" className="an-metric" aria-pressed={active?.id === m.id} onClick={() => setPicked(m.id)}>{body}</button>
            : <div key={m.id} className="an-metric" data-static="true">{body}</div>;
        })}
      </div>
      <div className="an-summary-trend">
        <p className="an-trend-title">{active?.label}<span>{data[0]?.day} – {data[data.length - 1]?.day}</span></p>
        {hasData && key ? (
          <ResponsiveContainer width="100%" height={168}>
            <AreaChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 4 }}>
              <defs><linearGradient id="an-trend-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.28} /><stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} /></linearGradient></defs>
              <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={10} tickLine={false} axisLine={false} minTickGap={28} />
              <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12 }} cursor={{ stroke: "var(--border)" }} formatter={(v) => [fmt(Number(v)), active?.label ?? ""]} />
              <Area type="monotone" dataKey={key} stroke="var(--chart-1)" strokeWidth={2} fill="url(#an-trend-fill)" dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        ) : <p className="an-trend-empty">{empty}</p>}
      </div>
    </section>
  );
}

function Ring({ ratio }: { ratio: number }) {
  const r = 13, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, ratio));
  return <svg className="an-ring" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r={r} fill="none" stroke="var(--muted)" strokeWidth="4" />{v > 0 && <circle cx="16" cy="16" r={r} fill="none" stroke="var(--chart-1)" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${c * v} ${c}`} transform="rotate(-90 16 16)" />}</svg>;
}

function Spark({ data, series }: { data: SummaryRow[]; series: string }) {
  const values = data.map((x) => Number(x[series]) || 0), max = Math.max(...values, 1), n = Math.max(values.length - 1, 1);
  const points = values.map((v, i) => `${(i / n) * 64},${22 - (v / max) * 20}`).join(" ");
  return <svg className="an-spark" viewBox="0 0 64 24" preserveAspectRatio="none" aria-hidden="true"><polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}
