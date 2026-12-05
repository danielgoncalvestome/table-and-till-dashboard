export function widgetPage(total: number, capacity: number, requested: number) {
  const size = Math.max(1, Math.floor(capacity));
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.max(0, Math.min(pages - 1, Math.floor(requested)));
  const start = page * size;
  return { page, pages, start, end: Math.min(total, start + size) };
}