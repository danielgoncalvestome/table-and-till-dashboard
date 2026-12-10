import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Copy, GripVertical, ImageIcon, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEditorGroupCopy, useMenuAreaCopy, useMenuBlockCopy, useVisualDesignCopy } from "@/lib/i18n";
import { areaItems, coverGeometry, LOGO_POSITIONS, reorderAreaItems, type MenuArea } from "@/lib/menu-sections";
import type { MenuDesign } from "@/lib/menu-design";
import type { TextStyle } from "@/lib/text-styles";
import { Colour, InspectorGroup, Range, TextControls } from "./EditorControls";
import { safeMenuHref } from "./MenuExtraElements";

/** A section stays selected; individual controls are chosen here, never by dragging pixels in the preview. */
export function MenuSectionInspector({ area, f, onChange, onUpload, uploading, onAdd }: { area: Exclude<MenuArea, "products">; f: MenuDesign; onChange: (f: MenuDesign) => void; onUpload: (file: File) => Promise<string>; uploading: boolean; onAdd: () => void }) {
  const g = useEditorGroupCopy();
  const c = useMenuAreaCopy(), b = useMenuBlockCopy(), v = useVisualDesignCopy();
  const [item, setItem] = useState<string | null>(null);
  const drag = useRef<string | null>(null), file = useRef<HTMLInputElement>(null);
  const [media, setMedia] = useState<"cover" | "logo">("cover");
  const styles = f.text_styles;
  const set = (key: string, patch: Partial<TextStyle>) => onChange({ ...f, text_styles: { ...styles, [key]: { ...styles[key], ...patch } } });
  const value = item ? styles[item] ?? {} : styles[area] ?? {};
  const custom = item?.startsWith("custom:") === true;
  const title = (key: string) => key in c ? c[key as keyof typeof c] : styles[key]?.text || (styles[key]?.element ? b[styles[key]!.element!] : v.text);
  const move = (source: string, target: string) => onChange({ ...f, text_styles: reorderAreaItems(styles, area, source, target) });
  const items = area === "cover" ? [] : areaItems(styles, area);
  const upload = async (fl: File) => {
    const url = await onUpload(fl);
    if (!url) return;
    if (area === "cover") onChange({ ...f, [media === "cover" ? "cover_url" : "logo_url"]: url });
    else if (item) set(item, { imageUrl: url });
  };
  const pick = (kind: "cover" | "logo") => { setMedia(kind); file.current?.click(); };
  const chooseItem = (key: string) => setItem(item === key ? null : key);
  return <div className="editor-area-controls">
    <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { const fl = e.target.files?.[0]; if (fl) void upload(fl); e.target.value = ""; }} />
    {area === "cover" ? <>
      <p className="editor-products-hint">{c.coverHint}</p>
      <InspectorGroup title={c.cover}>
        {f.cover_url && <div className="editor-image-preview"><img src={f.cover_url} alt="" /></div>}
        <Button variant="outline" size="sm" disabled={uploading} onClick={() => pick("cover")}><Upload />{c.replaceCover}</Button>
        {f.cover_url && <Button variant="ghost" size="sm" onClick={() => onChange({ ...f, cover_url: "" })}><Trash2 />{c.remove}</Button>}
      <Range label={c.height} value={coverGeometry(styles).height} min={64} max={400} unit="px" onChange={(height) => set("cover", { height })} />
      <label className="editor-switch-row"><span>{c.sticky}</span><Switch aria-label={c.sticky} checked={styles["cover"]?.sticky === true} onCheckedChange={(sticky) => set("cover", { sticky })} /></label>
      <p className="editor-products-hint">{c.stickyHint}</p>
      <Colour label={c.background} value={f.cover_color || f.background_color} onChange={(cover_color) => onChange({ ...f, cover_color })} clear={() => onChange({ ...f, cover_color: "" })} />
      </InspectorGroup>
      <InspectorGroup title={v.logo}>
        {f.logo_url && <div className="editor-image-preview"><img src={f.logo_url} alt="" /></div>}
        <Button variant="outline" size="sm" disabled={uploading} onClick={() => pick("logo")}><Upload />{c.replaceLogo}</Button>
        {f.logo_url && <Button variant="ghost" size="sm" onClick={() => onChange({ ...f, logo_url: "" })}><Trash2 />{c.remove}</Button>}
      <Range label={c.logoSize} value={coverGeometry(styles).logoSize} min={10} max={80} unit="%" onChange={(width) => set("logo", { width })} />
      <div><span className="editor-group-title">{c.logoPosition}</span><div className="editor-anchor-grid">{LOGO_POSITIONS.map((anchor) => {
        const row = anchor.startsWith("top") ? c.top : anchor.startsWith("bottom") ? c.bottom : c.center;
        const col = anchor.endsWith("left") ? c.left : anchor.endsWith("right") ? c.right : c.center;
        return <div key={anchor} className="editor-anchor-cell" data-active={coverGeometry(styles).logoPosition === anchor}><Button variant="ghost" aria-label={`${c.logoPosition}: ${row}, ${col}`} title={`${row}, ${col}`} aria-pressed={coverGeometry(styles).logoPosition === anchor} onClick={() => set("logo", { anchor })} style={{ justifyContent: anchor.endsWith("left") ? "flex-start" : anchor.endsWith("right") ? "flex-end" : "center", alignItems: anchor.startsWith("top") ? "flex-start" : anchor.startsWith("bottom") ? "flex-end" : "center" }}><i /></Button></div>;
      })}</div></div>
      </InspectorGroup>
      <details className="editor-detail"><summary>{c.advanced}<ChevronDown size={13} /></summary><div className="space-y-4 pt-3">
        <Range label={v.focalX} value={styles["cover"]?.focalX ?? 50} max={100} unit="%" onChange={(focalX) => set("cover", { focalX })} />
        <Range label={v.focalY} value={styles["cover"]?.focalY ?? 50} max={100} unit="%" onChange={(focalY) => set("cover", { focalY })} />
        <label className="editor-switch-row"><span>{v.logo}</span><Switch aria-label={v.logo} checked={!styles["logo"]?.hidden} onCheckedChange={(on) => set("logo", { hidden: !on })} /></label>
      </div></details>
    </> : <>
      <p className="editor-products-hint">{c.guided}</p>
      <InspectorGroup title={g.elements}>
      <div className="editor-area-list">{items.map((key, index) => <div key={key} className="editor-area-row" data-active={item === key} draggable onDragStart={() => { drag.current = key; }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (drag.current) move(drag.current, key); drag.current = null; }}>
        <Button variant="ghost" aria-pressed={item === key} onClick={() => chooseItem(key)}><GripVertical /><span>{title(key)}</span></Button>
        <Button variant="ghost" size="icon" disabled={index === 0} aria-label={`${c.up}: ${title(key)}`} onClick={() => { const target = items[index - 1]; if (target) move(key, target); }}><ArrowUp /></Button>
        <Button variant="ghost" size="icon" disabled={index === items.length - 1} aria-label={`${c.down}: ${title(key)}`} onClick={() => { const target = items[index + 1]; if (target) move(key, target); }}><ArrowDown /></Button>
      </div>)}</div>
      <div className="editor-area-add"><Button variant="ghost" onClick={onAdd}><Plus />{c.add}</Button></div>
      </InspectorGroup>
      {item ? <>
        <span className="editor-group-title">{title(item)}</span>
        <InspectorGroup title={g.layout}>
        <div className="editor-anchor-grid">{(["left", "center", "right"] as const).map((align) => <div key={align} className="editor-anchor-cell" data-active={(value.align ?? "left") === align}><Button variant="ghost" aria-label={`${c.position}: ${c[align]}`} aria-pressed={(value.align ?? "left") === align} onClick={() => set(item, { align })}>{c[align]}</Button></div>)}</div>
        <Range label={c.size} value={value.width ?? 100} min={20} max={100} unit="%" onChange={(width) => set(item, { width })} />
        <label className="editor-switch-row"><span>{c.show}</span><Switch aria-label={c.show} checked={!value.hidden} onCheckedChange={(on) => set(item, { hidden: !on })} /></label>
        </InspectorGroup>
        {custom && value.element === "image" && <InspectorGroup title={g.images}><div className="editor-image-preview">{value.imageUrl ? <img src={value.imageUrl} alt="" /> : <ImageIcon />}</div><Button variant="outline" size="sm" disabled={uploading} onClick={() => file.current?.click()}><Upload />{v.replace}</Button></InspectorGroup>}
        {custom && value.element === "button" && <label className="editor-field"><span>{c.href}</span><input aria-label={c.href} value={value.href ?? ""} aria-invalid={!!value.href && !safeMenuHref(value.href)} onChange={(e) => set(item, { href: e.target.value })} />{!!value.href && !safeMenuHref(value.href) && <small className="text-destructive">{b.invalidLink}</small>}</label>}
        {value.element !== "image" && value.element !== "divider" && <TextControls value={value} font={styles[area]?.font ?? f.font} color={styles[area]?.color || f.primary_color} size={14} onChange={(patch) => set(item, patch)}>
          {custom && ["text", "notice", "button", "booking"].includes(value.element ?? "") && <label className="editor-field"><span>{c.text}</span><textarea aria-label={c.text} rows={3} value={value.text ?? ""} onChange={(e) => set(item, { text: e.target.value })} /></label>}
        </TextControls>}
        <details className="editor-detail"><summary>{c.advanced}<ChevronDown size={13} /></summary><div className="space-y-4 pt-3">
          <Colour label={c.background} value={value.background || f.background_color} onChange={(background) => set(item, { background })} clear={() => set(item, { background: "" })} />
          <Range label={v.lineHeight} value={value.lineHeight ?? 1.3} min={0.9} max={2.5} step={0.1} onChange={(lineHeight) => set(item, { lineHeight })} />
          <Range label={v.spacing} value={value.spacing ?? 0} max={40} unit="px" onChange={(spacing) => set(item, { spacing })} />
          <Range label={v.radius} value={value.radius ?? 8} max={32} unit="px" onChange={(radius) => set(item, { radius })} />
          {value.element === "image" && <Range label={v.height} value={value.height ?? 180} min={40} max={400} unit="px" onChange={(height) => set(item, { height })} />}
          <Select value={area} onValueChange={(section) => { set(item, { section: section as "header" | "footer", placement: section === "header" ? "top" : "bottom" }); setItem(null); }} disabled={!custom}><SelectTrigger aria-label={b.destination}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="header">{c.header}</SelectItem><SelectItem value="footer">{c.footer}</SelectItem></SelectContent></Select>
        </div></details>
        {custom && <div className="flex gap-2"><Button variant="ghost" size="sm" onClick={() => { const key = `custom:${crypto.randomUUID()}`; onChange({ ...f, text_styles: { ...styles, [key]: { ...value, order: (value.order ?? 100) + .5 } } }); setItem(key); }}><Copy />{c.duplicate}</Button><Button variant="ghost" size="sm" onClick={() => { const next = { ...styles }; delete next[item]; onChange({ ...f, text_styles: next }); setItem(null); }}><Trash2 />{c.delete}</Button></div>}
      </> : <>
        <TextControls value={styles[area] ?? {}} font={f.font} color={f.primary_color} size={14} onChange={(patch) => set(area, patch)} />
        <InspectorGroup title={g.appearance}>
        <Colour label={c.background} value={styles[area]?.background || f.background_color} onChange={(background) => set(area, { background })} clear={() => set(area, { background: "" })} />
        </InspectorGroup>
        <p className="editor-products-hint">{c.empty}</p>
      </>}
    </>}
  </div>;
}
