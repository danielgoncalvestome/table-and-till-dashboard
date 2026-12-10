import { useEffect, useState, type ReactNode } from "react";
import { AlignCenter, AlignLeft, AlignRight, Bold, CaseLower, CaseUpper, Italic, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FONTS } from "@/lib/menu";
import { useEditorGroupCopy, useVisualDesignCopy } from "@/lib/i18n";
import type { TextStyle } from "@/lib/text-styles";

export function InspectorGroup({ title, children }: { title: string; children: ReactNode }) {
  return <section className="editor-settings-group" aria-label={title}><h3>{title}</h3><div>{children}</div></section>;
}

/** Shared essential typography controls; text content is never rewritten by case buttons. */
export function TextControls({ value, font, color, size, onChange, children }: { value: TextStyle; font: string; color: string; size: number; onChange: (patch: Partial<TextStyle>) => void; children?: ReactNode }) {
  const c = useVisualDesignCopy(), g = useEditorGroupCopy();
  return <InspectorGroup title={c.text}>
    {children}
    <FontPicker value={value.font ?? font} onChange={(font) => onChange({ font })} />
    <Range label={g.fontSize} value={value.size ?? size} min={8} max={48} unit="px" onChange={(size) => onChange({ size })} />
    <Colour label={c.colour} value={value.color || color} onChange={(color) => onChange({ color })} clear={() => onChange({ color: "" })} />
    <div role="group" aria-label={g.formatting} className="editor-text-toolbar">{[
      { Icon: Bold, label: c.bold, active: value.weight === 700, action: () => onChange({ weight: value.weight === 700 ? 400 : 700 }) },
      { Icon: Italic, label: c.italic, active: value.italic === true, action: () => onChange({ italic: !value.italic }) },
      { Icon: CaseUpper, label: c.upper, active: value.upper === true && !value.lower, action: () => onChange({ upper: !value.upper, lower: false }) },
      { Icon: CaseLower, label: g.lower, active: value.lower === true, action: () => onChange({ lower: !value.lower, upper: false }) },
    ].map(({ Icon, label, active, action }) => <Button key={label} variant="ghost" size="icon" aria-label={label} title={label} aria-pressed={active} onClick={action}><Icon size={16} /></Button>)}</div>
    <div role="group" aria-label={g.alignment} className="editor-text-toolbar">{([ ["left", AlignLeft, c.left], ["center", AlignCenter, c.center], ["right", AlignRight, c.right] ] as const).map(([align, Icon, label]) => <Button key={align} variant="ghost" size="icon" aria-label={label} title={label} aria-pressed={value.align === align} onClick={() => onChange({ align })}><Icon size={16} /></Button>)}</div>
  </InspectorGroup>;
}

export function FontPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const c = useVisualDesignCopy();
  return <label className="editor-field"><span>{c.font}</span><Select value={value} onValueChange={onChange}><SelectTrigger aria-label={c.font}><SelectValue /></SelectTrigger><SelectContent>{FONTS.map((font) => <SelectItem key={font.id} value={font.id}><span style={{ fontFamily: font.css }}>{font.label}</span></SelectItem>)}</SelectContent></Select></label>;
}
export function Colour({ label, value, onChange, clear }: { label: string; value: string; onChange: (s: string) => void; clear?: () => void }) {
  const c = useVisualDesignCopy(), g = useEditorGroupCopy();
  const [hex, setHex] = useState(value);
  useEffect(() => setHex(value), [value]);
  const commit = () => { if (/^#[\da-f]{6}$/i.test(hex)) onChange(hex); else setHex(value); };
  return <div className="editor-colour-picker" role="group" aria-label={label}>
    <div className="editor-colour-heading"><span>{label}</span><span className="editor-swatch" style={{ background: value }} />{clear && <Button variant="ghost" size="icon" title={c.clear} aria-label={c.clear} onClick={clear}><X size={12} /></Button>}</div>
    <div className="editor-colour-palette" role="group" aria-label={g.commonColours}>{["#000000", "#ffffff", "#6b7280", "#f6f3ec", "#18352b", "#8fa68e", "#a67c52", "#c9ac5c", "#dc2626", "#ea580c", "#2563eb", "#9333ea"].map((color) => <span key={color} style={{ background: color }} data-selected={value.toLowerCase() === color}><Button variant="ghost" size="icon" aria-label={`${label} ${color.toUpperCase()}`} title={color.toUpperCase()} aria-pressed={value.toLowerCase() === color} onClick={() => onChange(color)} /></span>)}</div>
    <details className="editor-colour-custom"><summary>{g.otherColour}</summary><div className="editor-colour"><label><span>{g.customColour}</span><span className="editor-swatch" style={{ background: value }}><input type="color" aria-label={label} value={/^#[\da-f]{6}$/i.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)} /></span></label><input aria-label={`${label} HEX`} placeholder="#000000" value={hex} maxLength={7} onChange={(e) => setHex(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") commit(); }} onFocus={(e) => e.target.select()} /></div></details>
  </div>;
}
export function Range({ label, value, min = 0, max, step = 1, unit = "", onChange }: { label: string; value: number; min?: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  return <div className="editor-range"><div><label>{label}</label><span><input aria-label={`${label} ${unit}`} type="number" min={min} max={max} step={step} value={Number(value.toFixed(1))} onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, n))); }} />{unit}</span></div><Slider aria-label={label} min={min} max={max} step={step} value={[Math.min(max, Math.max(min, value))]} onValueChange={([n]) => { if (n !== undefined) onChange(n); }} /></div>;
}