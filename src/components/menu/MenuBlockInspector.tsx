import { ArrowDown, ArrowUp, Copy, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMenuBlockCopy } from "@/lib/i18n";
import { safeMenuHref } from "./MenuExtraElements";
import type { TextStyle } from "@/lib/text-styles";

export function MenuBlockInspector({ value, patch, onDuplicate, onDelete }: { value: TextStyle; patch: (patch: Partial<TextStyle>) => void; onDuplicate: () => void; onDelete: () => void }) {
  const c = useMenuBlockCopy();
  return <>
    <label className="editor-field"><span>{c.position}</span><Select value={value.placement ?? "bottom"} onValueChange={(placement) => patch({ placement: placement as "top" | "bottom" })}><SelectTrigger aria-label={c.position}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="top">{c.top}</SelectItem><SelectItem value="bottom">{c.bottom}</SelectItem></SelectContent></Select></label>
    {(value.element === "button") && <>
      <label className="editor-field"><span>{c.href}</span><input type="text" aria-label={c.href} value={value.href ?? ""} onChange={(e) => patch({ href: e.target.value })} aria-invalid={!!value.href && !safeMenuHref(value.href)} />{!!value.href && !safeMenuHref(value.href) && <span className="text-xs text-destructive">{c.invalidLink}</span>}</label>
      <label className="editor-field"><span>{c.icon}</span><Select value={value.icon ?? "arrow"} onValueChange={(icon) => patch({ icon: icon as NonNullable<TextStyle["icon"]> })}><SelectTrigger aria-label={c.icon}><SelectValue /></SelectTrigger><SelectContent>{(["arrow", "phone", "instagram", "calendar"] as const).map((icon) => <SelectItem key={icon} value={icon}>{c[icon]}</SelectItem>)}</SelectContent></Select></label>
    </>}
    {value.element === "text" && <div className="editor-text-presets"><span className="editor-group-title">{c.styles}</span>{([{ label: c.heading, size: 32, weight: 700, lineHeight: 1.1 }, { label: c.subheading, size: 22, weight: 600, lineHeight: 1.2 }, { label: c.body, size: 14, weight: 400, lineHeight: 1.5 }, { label: c.caption, size: 11, weight: 400, lineHeight: 1.4 }, { label: c.quote, size: 24, weight: 400, lineHeight: 1.3, italic: true }] as const).map((preset) => <Button variant="ghost" size="sm" key={preset.label} onClick={() => { const { label: _label, ...style } = preset; patch({ italic: false, ...style }); }}>{preset.label}</Button>)}</div>}
    <div className="flex gap-1"><Button variant="ghost" size="icon" title={c.moveUp} aria-label={c.moveUp} onClick={() => patch({ order: (value.order ?? 0) - 1.5 })}><ArrowUp /></Button><Button variant="ghost" size="icon" title={c.moveDown} aria-label={c.moveDown} onClick={() => patch({ order: (value.order ?? 0) + 1.5 })}><ArrowDown /></Button><Button variant="ghost" size="icon" title={c.duplicate} aria-label={c.duplicate} onClick={onDuplicate}><Copy /></Button><Button variant="ghost" size="icon" title={c.delete} aria-label={c.delete} onClick={onDelete}><Trash2 /></Button></div>
  </>;
}