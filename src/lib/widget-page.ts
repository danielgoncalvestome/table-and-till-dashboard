export function widgetPage(total: number, capacity: number, requested: number) {
  const size = Math.max(1, Math.floor(capacity));
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.max(0, Math.min(pages - 1, Math.floor(requested)));
  const start = page * size;
  return { page, pages, start, end: Math.min(total, start + size) };
}

/** Page buttons for a selector: every page when few, otherwise first, last and the neighbours of the current one, with null for a gap. */
export function pageNumbers(pages: number, page: number, max = 5): (number | null)[] {
  const all = Array.from({ length: Math.max(1, pages) }, (_, i) => i);
  if (all.length <= max) return all;
  const last = all.length - 1;
  const from = Math.max(1, Math.min(page - 1, last - 3));
  const middle = [from, from + 1, from + 2].filter((n) => n > 0 && n < last);
  const out: (number | null)[] = [0];
  if ((middle[0] ?? 1) > 1) out.push(null);
  out.push(...middle);
  if ((middle[middle.length - 1] ?? last - 1) < last - 1) out.push(null);
  out.push(last);
  return out;
}
