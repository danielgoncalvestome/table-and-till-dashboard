import type { jsPDF } from "jspdf";

/** One block of the printed analytics report. `half` blocks sit two per row. */
export type ReportSection =
  | { kind: "notes"; title: string; lines: string[] }
  | { kind: "table"; title: string; rows: [string, number | string][]; empty: string; bars?: boolean; half?: boolean }
  | { kind: "columns"; title: string; data: { label: string; value: number }[]; empty: string; format?: (n: number) => string; half?: boolean };

export type Report = {
  eyebrow: string;
  title: string;
  venue: string;
  period: string;
  generated: string;
  page: (p: number, n: number) => string;
  stats: { label: string; value: string; sub?: string }[];
  sections: ReportSection[];
};

type RGB = [number, number, number];
const INK: RGB = [36, 38, 44];
const MUTED: RGB = [112, 116, 124];
const HAIR: RGB = [224, 226, 230];
const TRACK: RGB = [236, 237, 240];

const W = 210, H = 297, M = 18, CW = W - 2 * M, GAP = 10, BOTTOM = H - 24;
const ROW = 7.6, HEAD = 9, CHART = 40;

/** The built-in PDF fonts only cover Western European text. */
const clean = (s: string) => s.replace(/[\u202f\u2009]/g, " ").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[^\u0020-\u00ff€–—…•]/g, "").trim();

export async function buildReportPdf(r: Report): Promise<jsPDF> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const ink = (c: RGB) => doc.setTextColor(c[0], c[1], c[2]);
  const font = (size: number, bold = false) => { doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(size); };
  const rule = (x: number, y: number, w: number, c: RGB = HAIR, t = 0.2) => { doc.setDrawColor(c[0], c[1], c[2]); doc.setLineWidth(t); doc.line(x, y, x + w, y); };
  const box = (x: number, y: number, w: number, h: number, c: RGB) => { doc.setFillColor(c[0], c[1], c[2]); doc.rect(x, y, w, h, "F"); };
  const caps = (s: string, x: number, y: number, align: "left" | "right" = "left") => {
    const text = clean(s).toUpperCase();
    font(6.8, true); ink(MUTED);
    // jsPDF ignores letter spacing when aligning, so right-aligned text is placed by hand.
    const width = doc.getTextWidth(text) + 0.35 * Math.max(text.length - 1, 0);
    doc.text(text, align === "right" ? x - width : x, y, { charSpace: 0.35 });
  };
  const fit = (s: string, w: number) => {
    let out = clean(s);
    if (doc.getTextWidth(out) <= w) return out;
    while (out.length > 1 && doc.getTextWidth(`${out}…`) > w) out = out.slice(0, -1);
    return `${out.trimEnd()}…`;
  };

  const height = (s: ReportSection, w: number): number => {
    if (s.kind === "notes") { font(9.5); return HEAD + s.lines.reduce((a, l) => a + doc.splitTextToSize(clean(l), w - 5).length * 4.6 + 2, 0); }
    if (s.kind === "table") return HEAD + Math.max(s.rows.length, 1) * ROW;
    return HEAD + (s.data.some((d) => d.value > 0) ? CHART : ROW);
  };

  const draw = (s: ReportSection, x: number, y: number, w: number) => {
    caps(s.title, x, y + 3);
    rule(x, y + 5.4, w, INK, 0.3);
    let cy = y + HEAD;
    const none = (text: string) => { font(9); ink(MUTED); doc.text(clean(text), x, cy + 4); };
    if (s.kind === "notes") {
      for (const l of s.lines) {
        font(9.5); ink(MUTED); doc.text("–", x, cy + 3.6);
        ink(INK); const lines = doc.splitTextToSize(clean(l), w - 5) as string[];
        doc.text(lines, x + 5, cy + 3.6, { lineHeightFactor: 1.3 });
        cy += lines.length * 4.6 + 2;
      }
      return;
    }
    if (s.kind === "table") {
      if (!s.rows.length) return none(s.empty);
      const nums = s.rows.map(([, v]) => (typeof v === "number" ? v : 0));
      const max = Math.max(...nums, 1);
      s.rows.forEach(([k, v], i) => {
        const val = clean(String(v));
        font(9, true); ink(INK); doc.text(val, x + w, cy + 4, { align: "right" });
        const vw = doc.getTextWidth(val);
        font(9); doc.text(fit(k, w - vw - 4), x, cy + 4);
        if (s.bars) { box(x, cy + 5.6, w, 0.5, TRACK); box(x, cy + 5.6, (w * (nums[i] ?? 0)) / max, 0.5, INK); }
        else rule(x, cy + 6, w);
        cy += ROW;
      });
      return;
    }
    const max = Math.max(...s.data.map((d) => d.value), 0);
    if (max <= 0) return none(s.empty);
    const fmt = s.format ?? ((n: number) => String(Math.round(n)));
    const n = s.data.length, top = cy + 5, base = cy + CHART - 7, slot = w / n, bw = Math.min(slot * 0.62, 7);
    font(6.5); ink(MUTED); doc.text(fmt(max), x + w, top - 1.2, { align: "right" });
    rule(x, top, w); rule(x, (top + base) / 2, w); rule(x, base, w, MUTED, 0.2);
    const every = Math.ceil(n / (w > 100 ? 16 : 12));
    s.data.forEach((d, i) => {
      const cx = x + slot * i + slot / 2, h = ((base - top) * d.value) / max;
      if (d.value > 0) box(cx - bw / 2, base - Math.max(h, 0.4), bw, Math.max(h, 0.4), INK);
      if (i % every === 0) { font(6.5); ink(MUTED); const lw = doc.getTextWidth(clean(d.label)) / 2; doc.text(clean(d.label), Math.min(Math.max(cx, x + lw), x + w - lw), base + 3.6, { align: "center" }); }
    });
  };

  // First page header
  caps(r.eyebrow, M, 20);
  caps(r.generated, W - M, 20, "right");
  font(24, true); ink(INK); doc.text(clean(r.title), M, 32);
  font(10); ink(MUTED); doc.text(fit(`${r.venue}  ·  ${r.period}`, CW), M, 39);
  rule(M, 44, CW, INK, 0.5);

  // Key figures
  let y = 44;
  if (r.stats.length) {
    const cw = CW / r.stats.length;
    r.stats.forEach((k, i) => {
      const x = M + i * cw + (i ? 5 : 0);
      if (i) { doc.setDrawColor(HAIR[0], HAIR[1], HAIR[2]); doc.setLineWidth(0.2); doc.line(M + i * cw, y + 5, M + i * cw, y + 23); }
      caps(k.label, x, y + 8.5);
      font(17, true); ink(INK); doc.text(fit(k.value, cw - 8), x, y + 17.5);
      if (k.sub) { font(7.5); ink(MUTED); doc.text(fit(k.sub, cw - 8), x, y + 22); }
    });
    y += 28; rule(M, y, CW);
  }
  y += 9;

  // Body: full-width blocks, and half-width blocks paired side by side
  const half = (CW - GAP) / 2;
  const rows: ReportSection[][] = [];
  for (const s of r.sections) {
    const last = rows[rows.length - 1];
    const isHalf = s.kind !== "notes" && !!s.half;
    const first = last?.[0];
    if (isHalf && last && last.length === 1 && first && first.kind !== "notes" && first.half) last.push(s);
    else rows.push([s]);
  }
  for (const row of rows) {
    const wide = row.length === 1 && (row[0]?.kind === "notes" || !(row[0] as { half?: boolean } | undefined)?.half);
    const w = wide ? CW : half;
    const h = Math.max(...row.map((s) => height(s, w)));
    if (y + h > BOTTOM) {
      doc.addPage();
      caps(`${r.venue}  ·  ${r.title}`, M, 16); caps(r.period, W - M, 16, "right");
      rule(M, 19, CW, INK, 0.3);
      y = 28;
    }
    row.forEach((s, i) => draw(s, M + i * (half + GAP), y, w));
    y += h + 8;
  }

  // Footer on every page
  const n = doc.getNumberOfPages();
  for (let p = 1; p <= n; p++) {
    doc.setPage(p);
    rule(M, H - 15, CW);
    font(7.5); ink(MUTED);
    doc.text(clean(`Crumb  ·  ${r.venue}`), M, H - 10.5);
    doc.text(clean(r.page(p, n)), W - M, H - 10.5, { align: "right" });
  }
  return doc;
}
