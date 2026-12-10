import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Colour, FontPicker, InspectorGroup } from "./EditorControls";
import { FAB_COPY, FAB_ICON } from "./MenuFabs";
import { ADD_FAB, FAB_ICONS, FAB_POSITIONS, addFab, fabSettings, type FabId, type MenuDesign } from "@/lib/menu-design";
import { Switch } from "@/components/ui/switch";
import type { TextStyle } from "@/lib/text-styles";
import { useI18n, useVisualDesignCopy } from "@/lib/i18n";

/** Independent settings of one floating button: what it shows, its colours and its fixed place on the page. */
export function MenuFabInspector({ id, f, onChange, label }: { id: FabId; f: MenuDesign; onChange: (f: MenuDesign) => void; label: string }) {
  const { lang } = useI18n();
  const c = FAB_COPY[lang], v = useVisualDesignCopy();
  const value = f.text_styles[id] ?? {};
  const s = fabSettings(f.text_styles, id);
  const patch = (part: Partial<TextStyle>) => onChange({ ...f, text_styles: { ...f.text_styles, [id]: { ...value, ...part } } });
  const reset = () => {
    const { [id]: _old, ...rest } = f.text_styles;
    onChange({ ...f, text_styles: value.element ? { ...rest, [id]: { element: value.element } } : rest });
  };
  return <>
    {id === ADD_FAB && <InspectorGroup title={c.options}>
      <label className="editor-switch-row"><span>{c.showAdd}</span><Switch aria-label={c.showAdd} checked={addFab(f.text_styles).on} onCheckedChange={(on) => patch({ hidden: !on })} /></label>
      <label className="editor-switch-row"><span>{c.showPrice}</span><Switch aria-label={c.showPrice} checked={addFab(f.text_styles).price} onCheckedChange={(fabPrice) => patch({ fabPrice })} /></label>
    </InspectorGroup>}
    <InspectorGroup title={c.content}>
      <div role="group" aria-label={c.content} className="editor-fab-content">{(["both", "icon", "text"] as const).map((k) => <Button key={k} variant="ghost" size="sm" aria-pressed={s.content === k} onClick={() => patch({ fabContent: k })}>{c[k]}</Button>)}</div>
      {s.content !== "icon" && <label className="editor-field"><span>{c.label}</span><Input aria-label={c.label} value={value.text ?? ""} maxLength={40} placeholder={label} onChange={(e) => patch({ text: e.target.value })} /></label>}
      {s.content !== "text" && <div><span className="editor-group-title">{c.iconChoice}</span><div role="group" aria-label={c.iconChoice} className="editor-fab-icons">{FAB_ICONS.map((k) => { const Icon = FAB_ICON[k]; return <Button key={k} variant="ghost" size="icon" aria-label={c.icons[k]} title={c.icons[k]} aria-pressed={s.icon === k} onClick={() => patch({ fabIcon: k })}><Icon size={16} /></Button>; })}</div></div>}
      <FontPicker value={value.font ?? f.font} onChange={(font) => patch({ font })} />
    </InspectorGroup>
    <InspectorGroup title={c.colours}>
      <Colour label={c.colour} value={value.background ?? f.primary_color} onChange={(background) => patch({ background })} />
      <Colour text label={c.ink} value={value.color ?? f.background_color} onChange={(color) => patch({ color })} />
    </InspectorGroup>
    <InspectorGroup title={c.position}>
      <div className="editor-anchor-grid">{FAB_POSITIONS.map((pos) => {
        const [edge, side] = pos.split("-") as ["top" | "bottom", "left" | "center" | "right"];
        const name = `${c[edge]}, ${c[side]}`;
        return <div key={pos} className="editor-anchor-cell" data-active={s.position === pos}><Button variant="ghost" aria-label={`${c.position}: ${name}`} title={name} aria-pressed={s.position === pos} onClick={() => patch({ fabPosition: pos })} style={{ justifyContent: side === "left" ? "flex-start" : side === "right" ? "flex-end" : "center", alignItems: edge === "top" ? "flex-start" : "flex-end" }}><i /></Button></div>;
      })}</div>
    </InspectorGroup>
    <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground" onClick={reset}><RotateCcw />{v.reset}</Button>
  </>;
}
