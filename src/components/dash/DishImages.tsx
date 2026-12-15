import { useState } from "react";
import { X } from "lucide-react";
import { ImageUploadField } from "./ImageUploadField";
import { moveImage } from "@/lib/dish-images";
import { useI18n } from "@/lib/i18n";

const COPY = {
  pt: { label: "Imagens", hint: "\n", main: "Principal", image: "Imagem", remove: "Remover imagem" },
  en: { label: "Images", hint: "The first one is the main image. Drag to reorder.", main: "Main", image: "Image", remove: "Remove image" },
} as const;

/** Every image of a product in one ordered strip: the first is the main photo, tiles drag (or move with the arrow keys) to reorder. */
export function DishImages({ images, onChange, onFiles, disabled }: {
  images: string[]; onChange: (next: string[]) => void; onFiles: (files: FileList | null) => void; disabled?: boolean;
}) {
  const c = COPY[useI18n().lang];
  const [dragging, setDragging] = useState<number | null>(null);
  const move = (from: number, to: number) => { if (to >= 0 && to < images.length) onChange(moveImage(images, from, to)); };

  return <div className="min-w-0 space-y-2" role="group" aria-labelledby="dish-images-label">
    <div className="flex flex-wrap items-baseline justify-between gap-x-3"><span id="dish-images-label" className="dish-field-label">{c.label}</span><span className="text-[11px] text-muted-foreground">{c.hint}</span></div>
    <div className="dish-images">
      {images.map((url, i) => <div key={url} className="dish-image-tile group" data-testid="dish-image" data-dragging={dragging === i || undefined} tabIndex={0} draggable={!disabled}
        aria-label={`${c.image} ${i + 1}${i === 0 ? ` · ${c.main}` : ""}`}
        onDragStart={e => { setDragging(i); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i)); }}
        onDragOver={e => { if (dragging === null) return; e.preventDefault(); if (dragging !== i) { move(dragging, i); setDragging(i); } }}
        onDrop={e => e.preventDefault()}
        onDragEnd={() => setDragging(null)}
        onKeyDown={e => { if (e.target !== e.currentTarget) return; if (e.key === "ArrowLeft") { e.preventDefault(); move(i, i - 1); } if (e.key === "ArrowRight") { e.preventDefault(); move(i, i + 1); } }}>
        <img src={url} alt="" draggable={false} />
        {i === 0 && <span className="dish-image-main">{c.main}</span>}
        <button type="button" aria-label={`${c.remove} ${i + 1}`} disabled={disabled} onClick={() => onChange(images.filter((_, j) => j !== i))} className="dish-image-remove"><X className="size-3.5" /></button>
      </div>)}
      <ImageUploadField accept="image/jpeg,image/png,image/webp" multiple disabled={!!disabled} onFile={onFiles} hint="" />
    </div>
  </div>;
}
