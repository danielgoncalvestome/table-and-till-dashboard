/** A dish keeps its main photo in `image_url` and the rest in `gallery`; the editor shows them as one ordered list whose first image is the main one. */
export function dishImages(imageUrl: string | null | undefined, gallery: readonly string[] | null | undefined): string[] {
  const seen = new Set<string>();
  return [imageUrl ?? "", ...(gallery ?? [])].filter((url) => {
    if (!url || seen.has(url)) return false;
    seen.add(url);
    return true;
  });
}

export function splitImages(images: readonly string[]): { image_url: string | null; gallery: string[] } {
  const [first, ...rest] = images;
  return { image_url: first ?? null, gallery: rest };
}

export function moveImage(images: readonly string[], from: number, to: number): string[] {
  const next = [...images];
  if (from === to || from < 0 || to < 0 || from >= next.length || to >= next.length) return next;
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}
