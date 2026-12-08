import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FONTS } from "@/lib/menu";
import { useVisualDesignCopy } from "@/lib/i18n";

export function FontPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const c = useVisualDesignCopy();
  return <label className="editor-field"><span>{c.font}</span><Select value={value} onValueChange={onChange}><SelectTrigger aria-label={c.font}><SelectValue /></SelectTrigger><SelectContent>{FONTS.map((font) => <SelectItem key={font.id} value={font.id}><span style={{ fontFamily: font.css }}>{font.label}</span></SelectItem>)}</SelectContent></Select></label>;
}
export function Colour({ label, value, onChange, clear }: { label: string; value: string; onChange: (s: string) => void; clear?: () => void }) {
  const c = useVisualDesignCopy();
  const [hex, setHex] = useState(value);
  useEffect(() => setHex(value), [value]);
  const commit = () => { if (/^#[\da-f]{6}$/i.test(hex)) onChange(hex); else setHex(value); };
  return <div className="editor-colour"><label><span>{label}</span><span className="editor-swatch" style={{ background: value }}><input type="color" aria-label={label} value={/^#[\da-f]{6}$/i.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)} /></span></label><input aria-label={`${label} HEX`} value={hex} maxLength={7} onChange={(e) => setHex(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") commit(); }} onFocus={(e) => e.target.select()} />{clear && <Button variant="ghost" size="icon" title={c.clear} aria-label={c.clear} onClick={clear}><X size={12} /></Button>}</div>;
}
export function Range({ label, value, min = 0, max, step = 1, unit = "", onChange }: { label: string; value: number; min?: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  return <div className="editor-range"><div><label>{label}</label><span><input aria-label={`${label} ${unit}`} type="number" min={min} max={max} step={step} value={Number(value.toFixed(1))} onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, n))); }} />{unit}</span></div><Slider aria-label={label} min={min} max={max} step={step} value={[Math.min(max, Math.max(min, value))]} onValueChange={([n]) => { if (n !== undefined) onChange(n); }} /></div>;
}