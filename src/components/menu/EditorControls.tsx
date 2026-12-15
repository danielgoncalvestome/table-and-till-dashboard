import { createContext, useCallback, useContext, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DEFAULT_COLOURS, colourSuggestions, recordColour, type ColourHistory } from "@/lib/colour-suggestions";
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
/** `rendered` is how the text looks before any choice (a model may already draw it bold or in capitals), so the buttons show and toggle the real state. */
export function TextControls({ value, font, color, size, onChange, children, rendered }: { value: TextStyle; font: string; color: string; size: number; onChange: (patch: Partial<TextStyle>) => void; children?: ReactNode; rendered?: { bold?: boolean; upper?: boolean } }) {
  const c = useVisualDesignCopy(), g = useEditorGroupCopy();
  const bold = value.weight !== undefined ? value.weight >= 600 : rendered?.bold === true;
  const upper = !value.lower && (value.upper !== undefined ? value.upper : rendered?.upper === true);
  return <InspectorGroup title={c.text}>
    {children}
    <FontPicker value={value.font ?? font} onChange={(font) => onChange({ font })} />
    <Range label={g.fontSize} value={value.size ?? size} min={8} max={48} unit="px" onChange={(size) => onChange({ size })} />
    <Colour text label={c.colour} value={value.color || color} onChange={(color) => onChange({ color })} clear={() => onChange({ color: "" })} />
    <div role="group" aria-label={g.formatting} className="editor-text-toolbar">{[
      { Icon: Bold, label: c.bold, active: bold, action: () => onChange({ weight: bold ? 400 : 700 }) },
      { Icon: Italic, label: c.italic, active: value.italic === true, action: () => onChange({ italic: !value.italic }) },
      { Icon: CaseUpper, label: c.upper, active: upper, action: () => onChange({ upper: !upper, lower: false }) },
      { Icon: CaseLower, label: g.lower, active: value.lower === true, action: () => onChange({ lower: !value.lower, upper: false }) },
    ].map(({ Icon, label, active, action }) => <Button key={label} variant="ghost" size="icon" aria-label={label} title={label} aria-pressed={active} onClick={action}><Icon size={16} /></Button>)}</div>
    <div role="group" aria-label={g.alignment} className="editor-text-toolbar">{([ ["left", AlignLeft, c.left], ["center", AlignCenter, c.center], ["right", AlignRight, c.right] ] as const).map(([align, Icon, label]) => <Button key={align} variant="ghost" size="icon" aria-label={label} title={label} aria-pressed={value.align === align} onClick={() => onChange({ align })}><Icon size={16} /></Button>)}</div>
  </InspectorGroup>;
}

export function FontPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const c = useVisualDesignCopy();
  return <label className="editor-field"><span>{c.font}</span><Select value={value} onValueChange={onChange}><SelectTrigger aria-label={c.font}><SelectValue /></SelectTrigger><SelectContent>{FONTS.map((font) => <SelectItem key={font.id} value={font.id}><span style={{ fontFamily: font.css }}>{font.label}</span></SelectItem>)}</SelectContent></Select></label>;
}
const HISTORY_KEY = "crumb-colour-history";
const ColourContext = createContext<{ colours: string[]; record: (colour: string) => void }>({ colours: [...DEFAULT_COLOURS], record: () => {} });
/** Gives every colour control below the same suggestions: the design's colours, then the most used ones. */
export function ColourSuggestions({ design, children }: { design: Parameters<typeof colourSuggestions>[0]; children: ReactNode }) {
  const [history, setHistory] = useState<ColourHistory>({});
  useEffect(() => { try { setHistory(JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "{}") as ColourHistory); } catch { /* optional history */ } }, []);
  const record = useCallback((colour: string) => setHistory((h) => { const next = recordColour(h, colour); try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch { /* optional history */ } return next; }), []);
  const colours = useMemo(() => colourSuggestions(design, history), [design, history]);
  return <ColourContext.Provider value={useMemo(() => ({ colours, record }), [colours, record])}>{children}</ColourContext.Provider>;
}
/** A compact colour button; suggestions and free picking open in a small window. `text` draws the "A" with the colour underneath. */
export function Colour({ label, value, onChange, clear, text }: { label: string; value: string; onChange: (s: string) => void; clear?: () => void; text?: boolean }) {
  const c = useVisualDesignCopy(), g = useEditorGroupCopy();
  const shared = useContext(ColourContext);
  const [hex, setHex] = useState(value);
  // The list is frozen while the window is open so swatches do not move under the pointer.
  const [open, setOpen] = useState<{ colours: string[]; from: string } | null>(null);
  useEffect(() => setHex(value), [value]);
  const commit = () => { if (/^#[\da-f]{6}$/i.test(hex)) onChange(hex); else setHex(value); };
  const toggle = (on: boolean) => { if (on) setOpen({ colours: shared.colours, from: value }); else { if (open && open.from.toLowerCase() !== value.toLowerCase()) shared.record(value); setOpen(null); } };
  return <div className="editor-colour-row" role="group" aria-label={label}>
    <span>{label}</span>
    {clear && <Button variant="ghost" size="icon" title={c.clear} aria-label={c.clear} onClick={clear}><X size={12} /></Button>}
    <Popover open={open !== null} onOpenChange={toggle}>
      <span className="editor-colour-trigger" data-text={text === true} style={{ "--colour": value } as CSSProperties}><PopoverTrigger asChild><Button variant="ghost" size="icon" aria-label={label} title={label}>{text ? <><b aria-hidden="true">A</b><i aria-hidden="true" /></> : <i aria-hidden="true" />}</Button></PopoverTrigger></span>
      <PopoverContent align="end" className="editor-colour-window" aria-label={label}>
        <div className="editor-colour-palette" role="group" aria-label={g.commonColours}>{(open?.colours ?? shared.colours).map((color) => <span key={color} style={{ background: color }} data-selected={value.toLowerCase() === color}><Button variant="ghost" size="icon" aria-label={`${label} ${color.toUpperCase()}`} title={color.toUpperCase()} aria-pressed={value.toLowerCase() === color} onClick={() => onChange(color)} /></span>)}</div>
        <div className="editor-colour"><label><span>{g.customColour}</span><span className="editor-swatch" style={{ background: value }}><input type="color" aria-label={label} value={/^#[\da-f]{6}$/i.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)} /></span></label><input aria-label={`${label} HEX`} placeholder="#000000" value={hex} maxLength={7} onChange={(e) => setHex(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") commit(); }} onFocus={(e) => e.target.select()} /></div>
      </PopoverContent>
    </Popover>
  </div>;
}
export function Range({ label, value, min = 0, max, step = 1, unit = "", onChange }: { label: string; value: number; min?: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  return <div className="editor-range"><div><label>{label}</label><span><input aria-label={`${label} ${unit}`} type="number" min={min} max={max} step={step} value={Number(value.toFixed(1))} onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, n))); }} />{unit}</span></div><Slider aria-label={label} min={min} max={max} step={step} value={[Math.min(max, Math.max(min, value))]} onValueChange={([n]) => { if (n !== undefined) onChange(n); }} /></div>;
}