import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, Copy, ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEditorGroupCopy, useMenuAreaCopy, useMenuBlockCopy, useProductDetailCopy, useVisualDesignCopy } from "@/lib/i18n";
import { coverGeometry, itemAlign, LOGO_POSITIONS, scalesAsText, type MenuArea } from "@/lib/menu-sections";
import type { MenuDesign } from "@/lib/menu-design";
import type { TextStyle } from "@/lib/text-styles";
import { layoutOf } from "@/lib/menu";
import { Colour, InspectorGroup, Range, TextControls } from "./EditorControls";
import { safeMenuHref } from "./MenuExtraElements";

/** A section stays selected; individual controls are chosen here, never by dragging pixels in the preview. */
export function MenuSectionInspector({ area, f, onChange, onUpload, uploading, item, setItem }: { area: Exclude<MenuArea, "products">; f: MenuDesign; onChange: (f: MenuDesign) => void; onUpload: (file: File) => Promise<string>; uploading: boolean; item: string | null; setItem: (item: string | null) => void }) {
  const g = useEditorGroupCopy();
  const c = useMenuAreaCopy(), v = useVisualDesignCopy();
  const file = useRef<HTMLInputElement>(null);
  const [media, setMedia] = useState<"cover" | "logo">("cover");
  const styles = f.text_styles;
  const set = (key: string, patch: Partial<TextStyle>) => onChange({ ...f, text_styles: { ...styles, [key]: { ...styles[key], ...patch } } });
  const upload = async (fl: File) => {
    const url = await onUpload(fl);
    if (!url) return;
    if (area === "cover") onChange({ ...f, [media === "cover" ? "cover_url" : "logo_url"]: url });
  };
  const pick = (kind: "cover" | "logo") => { setMedia(kind); file.current?.click(); };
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
      </InspectorGroup>
      <InspectorGroup title={v.logo}>
        {f.logo_url && <div className="editor-image-preview"><img src={f.logo_url} alt="" /></div>}
        <Button variant="outline" size="sm" disabled={uploading} onClick={() => pick("logo")}><Upload />{c.replaceLogo}</Button>
        {f.logo_url && <Button variant="ghost" size="sm" onClick={() => onChange({ ...f, logo_url: "" })}><Trash2 />{c.remove}</Button>}
      {f.logo_url && <><Range label={c.logoSize} value={coverGeometry(styles).logoSize} min={10} max={80} unit="%" onChange={(width) => set("logo", { width })} />
      <div><span className="editor-group-title">{c.logoPosition}</span><div className="editor-anchor-grid">{LOGO_POSITIONS.map((anchor) => {
        const row = anchor.startsWith("top") ? c.top : anchor.startsWith("bottom") ? c.bottom : c.center;
        const col = anchor.endsWith("left") ? c.left : anchor.endsWith("right") ? c.right : c.center;
        return <div key={anchor} className="editor-anchor-cell" data-active={coverGeometry(styles).logoPosition === anchor}><Button variant="ghost" aria-label={`${c.logoPosition}: ${row}, ${col}`} title={`${row}, ${col}`} aria-pressed={coverGeometry(styles).logoPosition === anchor} onClick={() => set("logo", { anchor })} style={{ justifyContent: anchor.endsWith("left") ? "flex-start" : anchor.endsWith("right") ? "flex-end" : "center", alignItems: anchor.startsWith("top") ? "flex-start" : anchor.startsWith("bottom") ? "flex-end" : "center" }}><i /></Button></div>;
      })}</div></div></>}
      </InspectorGroup>
      {(f.cover_url || f.logo_url) && <details className="editor-detail"><summary>{c.advanced}<ChevronDown size={13} /></summary><div className="space-y-4 pt-3">
        {f.cover_url && <><Range label={v.focalX} value={styles["cover"]?.focalX ?? 50} max={100} unit="%" onChange={(focalX) => set("cover", { focalX })} />
        <Range label={v.focalY} value={styles["cover"]?.focalY ?? 50} max={100} unit="%" onChange={(focalY) => set("cover", { focalY })} /></>}
        {f.logo_url && <label className="editor-switch-row"><span>{v.logo}</span><Switch aria-label={v.logo} checked={!styles["logo"]?.hidden} onCheckedChange={(on) => set("logo", { hidden: !on })} /></label>}
      </div></details>}
    </> : <>
      <p className="editor-products-hint">{c.guided}</p>
      {item ? <SectionItemControls area={area} item={item} setItem={setItem} f={f} onChange={onChange} onUpload={onUpload} uploading={uploading} move>
        {item === "nav" && layoutOf(f.template) === "classic" && <InspectorGroup title={c.navMode}>
          <div className="editor-layout-options" data-columns="2"><div>{(["all", "single"] as const).map((mode) => <Button key={mode} variant="ghost" aria-label={`${c.navMode}: ${mode === "all" ? c.navAll : c.navSingle}`} aria-pressed={(styles["nav"]?.navMode ?? "all") === mode} onClick={() => set("nav", { navMode: mode })}><span>{mode === "all" ? c.navAll : c.navSingle}</span></Button>)}</div></div>
          <p className="editor-products-hint">{c.navHint}</p>
        </InspectorGroup>}
      </SectionItemControls>
      : <>
        <TextControls value={styles[area] ?? {}} font={f.font} color={f.primary_color} size={14} onChange={(patch) => set(area, patch)} />
        <p className="editor-products-hint">{c.empty}</p>
      </>}
    </>}
  </div>;
}

/** How the element is drawn in the preview right now, so untouched controls start from what is on screen. */
function useRendered(item: string, styles: unknown): { size?: number; bold?: boolean; upper?: boolean; empty: boolean } {
  const [state, setState] = useState<{ size?: number; bold?: boolean; upper?: boolean; empty: boolean }>({ empty: false });
  useEffect(() => {
    const wrap = document.querySelector<HTMLElement>(`.editor-document [data-menu-item="${CSS.escape(item)}"]`);
    if (!wrap) { setState({ empty: false }); return; }
    const node = [...wrap.querySelectorAll<HTMLElement>("[data-menu-edit]")].find((n) => n.textContent?.trim()) ?? wrap;
    const cs = getComputedStyle(node);
    setState({ size: Math.round(parseFloat(cs.fontSize)), bold: Number(cs.fontWeight) >= 600, upper: cs.textTransform === "uppercase", empty: wrap.offsetParent === null });
  }, [item, styles]);
  return state;
}

/** Settings of one orderable element, shared by the menu sections and the product page header. */
export function SectionItemControls({ area, item, setItem, f, onChange, onUpload, uploading, move = false, ink, ground, sectionGround, children }: { children?: ReactNode; sectionGround?: string; area: string; item: string; setItem: (item: string | null) => void; f: MenuDesign; onChange: (f: MenuDesign) => void; onUpload: (file: File) => Promise<string>; uploading: boolean; move?: boolean; ink?: string; ground?: string }) {
  const g = useEditorGroupCopy(), c = useMenuAreaCopy(), b = useMenuBlockCopy(), v = useVisualDesignCopy(), d = useProductDetailCopy();
  const file = useRef<HTMLInputElement>(null);
  const styles = f.text_styles;
  const set = (key: string, patch: Partial<TextStyle>) => onChange({ ...f, text_styles: { ...styles, [key]: { ...styles[key], ...patch } } });
  const value = styles[item] ?? {};
  const custom = item.startsWith("custom:");
  const rendered = useRendered(item, styles);
  // Icons and the brand mark have no text to format: icons only take a colour, the mark none.
  const iconOnly = item === "search" || item === "contacts", textless = iconOnly || item === "footer_brand";
  const align = itemAlign(item, value) ?? "left";
  // Where a section owns the background, only boxes with a fill of their own (notice, button) keep theirs.
  const fill = sectionGround && !["notice", "button"].includes(value.element ?? "") ? sectionGround : item;
  const title = item in c ? c[item as keyof typeof c] : item in d ? d[item as keyof typeof d] : value.text || (value.element ? b[value.element] : v.text);
  return <>
    <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { const fl = e.target.files?.[0]; if (fl) void onUpload(fl).then((url) => { if (url) set(item, { imageUrl: url }); }); e.target.value = ""; }} />
    <span className="editor-group-title">{title}</span>
    {rendered.empty && !value.hidden && <p className="editor-products-hint">{c.nothing}</p>}
    <InspectorGroup title={g.layout}>
      <div className="editor-anchor-grid">{(["left", "center", "right"] as const).map((side) => <div key={side} className="editor-anchor-cell" data-active={align === side}><Button variant="ghost" aria-label={`${c.position}: ${c[side]}`} aria-pressed={align === side} onClick={() => set(item, { align: side })}>{c[side]}</Button></div>)}</div>
      {scalesAsText(value) ? <Range label={c.size} value={value.scale ?? 100} min={50} max={200} step={5} unit="%" onChange={(scale) => set(item, { scale })} /> : <Range label={c.size} value={value.width ?? 100} min={20} max={100} unit="%" onChange={(width) => set(item, { width })} />}
      <label className="editor-switch-row"><span>{c.show}</span><Switch aria-label={c.show} checked={!value.hidden} onCheckedChange={(on) => set(item, { hidden: !on })} /></label>
    </InspectorGroup>
    {children}
    {custom && value.element === "image" && <InspectorGroup title={g.images}><div className="editor-image-preview">{value.imageUrl ? <img src={value.imageUrl} alt="" /> : <ImageIcon />}</div><Button variant="outline" size="sm" disabled={uploading} onClick={() => file.current?.click()}><Upload />{v.replace}</Button></InspectorGroup>}
    {custom && value.element === "button" && <label className="editor-field"><span>{c.href}</span><input aria-label={c.href} value={value.href ?? ""} aria-invalid={!!value.href && !safeMenuHref(value.href)} onChange={(e) => set(item, { href: e.target.value })} />{!!value.href && !safeMenuHref(value.href) && <small className="text-destructive">{b.invalidLink}</small>}</label>}
    {value.element !== "image" && value.element !== "divider" && !textless && <TextControls value={value} font={styles[area]?.font ?? f.font} color={styles[area]?.color || ink || f.primary_color} size={rendered.size ?? 14} rendered={rendered} onChange={(patch) => set(item, patch)}>
      {custom && ["text", "notice", "button", "booking"].includes(value.element ?? "") && <label className="editor-field"><span>{c.text}</span><textarea aria-label={c.text} rows={3} value={value.text ?? ""} onChange={(e) => set(item, { text: e.target.value })} /></label>}
    </TextControls>}
    <InspectorGroup title={g.appearance}>{iconOnly && <Colour text label={v.colour} value={value.color || styles[area]?.color || ink || f.primary_color} onChange={(color) => set(item, { color })} clear={() => set(item, { color: "" })} />}<Colour label={c.background} value={styles[fill]?.background || ground || f.background_color} onChange={(background) => set(fill, { background })} clear={() => set(fill, { background: "" })} /></InspectorGroup>
    <details className="editor-detail"><summary>{c.advanced}<ChevronDown size={13} /></summary><div className="space-y-4 pt-3">
      {!textless && <Range label={v.lineHeight} value={value.lineHeight ?? 1.3} min={0.9} max={2.5} step={0.1} onChange={(lineHeight) => set(item, { lineHeight })} />}
      <Range label={v.spacing} value={value.spacing ?? 0} max={40} unit="px" onChange={(spacing) => set(item, { spacing })} />
      <Range label={v.radius} value={value.radius ?? 8} max={32} unit="px" onChange={(radius) => set(item, { radius })} />
      {value.element === "image" && <Range label={v.height} value={value.height ?? 180} min={40} max={400} unit="px" onChange={(height) => set(item, { height })} />}
      {move && <Select value={area} onValueChange={(section) => { set(item, { section: section as "header" | "footer", placement: section === "header" ? "top" : "bottom" }); setItem(null); }} disabled={!custom}><SelectTrigger aria-label={b.destination}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="header">{c.header}</SelectItem><SelectItem value="footer">{c.footer}</SelectItem></SelectContent></Select>}
    </div></details>
    {custom && <div className="flex gap-2"><Button variant="ghost" size="sm" onClick={() => { const key = `custom:${crypto.randomUUID()}`; onChange({ ...f, text_styles: { ...styles, [key]: { ...value, order: (value.order ?? 100) + .5 } } }); setItem(key); }}><Copy />{c.duplicate}</Button><Button variant="ghost" size="sm" onClick={() => { const next = { ...styles }; delete next[item]; onChange({ ...f, text_styles: next }); setItem(null); }}><Trash2 />{c.delete}</Button></div>}
  </>;
}
