import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Rnd } from "react-rnd";
import { AlignCenter, AlignLeft, AlignRight, Bold, CaseUpper, Check, ChevronDown, ChevronsDownUp, Eye, EyeOff, GripHorizontal, ImageIcon, Italic, LayoutTemplate, Loader2, Maximize2, Monitor, Move, Palette, Pencil, RotateCcw, Smartphone, Type, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FONTS, LAYOUT_LABEL, TEMPLATES, layoutOf } from "@/lib/menu";
import { useBookingVisualCopy, useI18n, useVisualDesignCopy } from "@/lib/i18n";
import { canHideMenuElement, menuOffset, resolvedStyle, type TextStyle } from "@/lib/text-styles";
import { revealMenuItems, type MenuDesign } from "@/lib/menu-design";

type Tool = "models" | "colours" | "type" | "images" | "page" | "selection";
type Selection = { id: string; text: string; node: HTMLElement | null };
type Rect = { x: number; y: number; width: number; height: number };

export function MenuVisualEditor({ f, onChange, editing, children, onUpload, uploading }: {
  f: MenuDesign; onChange: (f: MenuDesign) => void; editing: boolean;
  children: ReactNode; onUpload: (file: File) => Promise<string>; uploading: boolean;
}) {
  const c = useVisualDesignCopy(); const { lang } = useI18n(); const bc = useBookingVisualCopy();
  const [tool, setTool] = useState<Tool>("models");
  const [selected, setSelected] = useState<Selection | null>(null);
  const [all, setAll] = useState(false);
  const [device, setDevice] = useState<"phone" | "desktop">("phone");
  const [rect, setRect] = useState<Rect | null>(null);
  const [elements, setElements] = useState<{ id: string; text: string }[]>([]);
  const [gesture, setGesture] = useState(false);
  const documentRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const suppressClick = useRef(false);
  const base = selected?.id.split(":")[0] ?? "page";
  const id = all ? base : selected?.id ?? "page";
  const value = resolvedStyle(f.text_styles, id);
  const image = ["logo", "cover", "image"].includes(base);
  const labelOf = (key: string) => {
    const b = key.split(":")[0];
    const names: Record<string, string> = { name: c.name, intro: c.description, menus: c.menuTabs, nav: c.nav, category: c.category, dish: c.dish, description: c.text, price: c.price, featured: c.featured, logo: c.logo, cover: c.cover, image: c.photo, card: c.card, page: c.page, bk_title: c.bk_title, bk_label: c.bk_label, bk_button: c.bk_button, contacts: c.contacts, languages: c.languages, search: c.search, footer: c.footer, navigation: c.nav };
    return names[b] ?? c.text;
  };
  function select(key: string, node: HTMLElement | null = null) {
    const el = node ?? [...(documentRef.current?.querySelectorAll<HTMLElement>("[data-menu-edit]") ?? [])].find((n) => n.dataset.menuEdit === key) ?? null;
    setSelected({ id: key, text: el?.textContent?.trim() ?? "", node: el }); setAll(false); setTool("selection");
  }
  const patch = (part: Partial<TextStyle>) => onChange({ ...f, text_styles: { ...f.text_styles, [id]: { ...f.text_styles[id], ...part } } });
  const reset = () => { const styles = { ...f.text_styles }; delete styles[id]; onChange({ ...f, text_styles: styles }); };

  useEffect(() => {
    const nodes = [...(documentRef.current?.querySelectorAll<HTMLElement>("[data-menu-edit]") ?? [])];
    const unique = new Map<string, string>();
    for (const n of nodes) { const key = n.dataset.menuEdit; if (key && !unique.has(key)) unique.set(key, n.textContent?.trim().slice(0, 42) ?? ""); }
    setElements([...unique].map(([key, text]) => ({ id: key, text })));
  }, [children, f.template]);
  useLayoutEffect(() => {
    const root = documentRef.current;
    if (!root || !selected || !editing) { setRect(null); return; }
    const node = [...root.querySelectorAll<HTMLElement>("[data-menu-edit]")].find((n) => n.dataset.menuEdit === selected.id);
    if (!node || node.hidden || node.closest("[hidden]")) { setRect(null); return; }
    function measure() {
      if (!root || !node || gesture) return;
      const a = root.getBoundingClientRect(), b = node.getBoundingClientRect();
      setRect({ x: b.left - a.left, y: b.top - a.top, width: b.width, height: b.height });
    }
    measure(); const ro = new ResizeObserver(measure); ro.observe(root); ro.observe(node);
    root.addEventListener("scroll", measure, true); window.addEventListener("resize", measure);
    return () => { ro.disconnect(); root.removeEventListener("scroll", measure, true); window.removeEventListener("resize", measure); };
  }, [selected, f, editing, device, gesture, children]);

  const tools = [{ id: "models", icon: LayoutTemplate, label: c.models }, { id: "colours", icon: Palette, label: c.colours }, { id: "type", icon: Type, label: c.type }, { id: "images", icon: ImageIcon, label: c.images }, { id: "page", icon: Move, label: c.page }] as const;
  const updateImage = async (file: File) => {
    const url = await onUpload(file);
    if (!url) return;
    if (base === "logo" || base === "cover") onChange({ ...f, [base === "logo" ? "logo_url" : "cover_url"]: url });
    else patch({ imageUrl: url });
  };

  return <div className={`visual-editor ${editing ? "is-editing" : "is-preview"}`}>
    {editing && <nav className="editor-tools" aria-label={c.details}>
      {tools.map((item) => <Button key={item.id} variant="ghost" size="icon" title={item.label} aria-label={item.label} aria-pressed={tool === item.id} onClick={() => { setTool(item.id); if (item.id === "page") select("page"); }}><item.icon /></Button>)}
    </nav>}
    <div className="editor-stage">
      <div className="editor-stage-toolbar">
        <Button variant="ghost" size="icon" title={bc.showAll} aria-label={bc.showAll} disabled={!Object.values(f.text_styles).some((s) => s?.hidden)} onClick={() => onChange({ ...f, text_styles: revealMenuItems(f.text_styles) })}><Eye /></Button>
        <span className="truncate text-xs text-muted-foreground">{LAYOUT_LABEL[layoutOf(f.template)][lang]}</span>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" title={c.phone} aria-label={c.phone} aria-pressed={device === "phone"} onClick={() => setDevice("phone")}><Smartphone /></Button>
          <Button variant="ghost" size="icon" title={c.desktop} aria-label={c.desktop} aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}><Monitor /></Button>
        </div>
      </div>
      <div className="editor-scroll">
        <div className={`editor-document-wrap ${device === "phone" ? "is-phone" : "is-desktop"}`}>
          <div ref={documentRef} className="editor-document" onPointerDownCapture={(e) => {
            if (!editing || e.button !== 0 || (e.target as HTMLElement).closest(".editor-selection")) return;
            const node = (e.target as HTMLElement).closest<HTMLElement>("[data-menu-edit]");
            const key = node?.dataset.menuEdit;
            if (!node || !key || key === "page") return;
            select(key, node);
            const startX = e.clientX, startY = e.clientY;
            const style = resolvedStyle(f.text_styles, key);
            let dx = 0, dy = 0, moved = false;
            const move = (event: PointerEvent) => {
              dx = event.clientX - startX; dy = event.clientY - startY;
              if (!moved && Math.hypot(dx, dy) < 5) return;
              moved = true; suppressClick.current = true; setGesture(true);
              event.preventDefault();
              node.style.transform = `translate(${menuOffset(style.x) + dx}px, ${menuOffset(style.y) + dy}px)`;
              node.style.position = "relative"; node.style.zIndex = "2";
            };
            const stop = () => {
              window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", stop); window.removeEventListener("pointercancel", cancel);
              if (moved) onChange({ ...f, text_styles: { ...f.text_styles, [key]: { ...f.text_styles[key], x: menuOffset(style.x) + dx, y: menuOffset(style.y) + dy } } });
              setGesture(false);
            };
            const cancel = () => { node.style.transform = style.x || style.y ? `translate(${menuOffset(style.x)}px, ${menuOffset(style.y)}px)` : ""; window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", stop); window.removeEventListener("pointercancel", cancel); setGesture(false); };
            window.addEventListener("pointermove", move, { passive: false }); window.addEventListener("pointerup", stop, { once: true }); window.addEventListener("pointercancel", cancel, { once: true });
          }} onDragStartCapture={(e) => { if (editing) e.preventDefault(); }} onClickCapture={(e) => {
            if (suppressClick.current) { suppressClick.current = false; e.preventDefault(); e.stopPropagation(); return; }
            if (!editing || (e.target as HTMLElement).closest(".editor-selection")) return;
            const node = (e.target as HTMLElement).closest<HTMLElement>("[data-menu-edit]");
            if (!node) return;
            e.preventDefault(); e.stopPropagation();
            select(node.dataset.menuEdit ?? "page", node);
          }}>
            <div className="menu-preview-box public-menu" style={{ background: f.background_color, color: f.primary_color, fontFamily: FONTS.find((x) => x.id === f.font)?.css, "--m-primary": f.primary_color, "--m-bg": f.background_color, "--m-accent": f.accent_color, "--m-font": FONTS.find((x) => x.id === f.font)?.css } as React.CSSProperties}>{children}</div>
            {editing && selected && rect && <Rnd key={selected.id} className="editor-selection" size={{ width: Math.max(20, rect.width), height: Math.max(20, rect.height) }} position={{ x: rect.x, y: rect.y }} dragHandleClassName="editor-drag" enableResizing={{ bottomRight: base !== "page" }} minWidth={20} minHeight={20} resizeHandleComponent={{ bottomRight: <span className="editor-resize" aria-label={c.resize}><Maximize2 size={11} /></span> }} onDragStart={() => setGesture(true)} onDrag={(_e, d) => {
              const node = [...(documentRef.current?.querySelectorAll<HTMLElement>("[data-menu-edit]") ?? [])].find((n) => n.dataset.menuEdit === selected.id);
              if (node) node.style.transform = `translate(${menuOffset(value.x) + d.x - rect.x}px, ${menuOffset(value.y) + d.y - rect.y}px)`;
            }} onDragStop={(_e, d) => { patch({ x: menuOffset(value.x) + d.x - rect.x, y: menuOffset(value.y) + d.y - rect.y }); setGesture(false); }} onResizeStart={() => setGesture(true)} onResizeStop={(_e, _dir, el) => {
              const parent = selected.node?.parentElement?.getBoundingClientRect().width ?? rect.width;
              const width = Math.max(10, Math.min(100, parseFloat(el.style.width) / parent * 100));
              if (image) patch({ width, height: parseFloat(el.style.height) });
              else if (base === "card") patch({ width });
              else patch({ width, size: Math.max(8, Math.min(120, (value.size ?? parseFloat(getComputedStyle(selected.node ?? el).fontSize)) * parseFloat(el.style.height) / rect.height)) });
              setGesture(false);
            }}>
              <div className="editor-selection-actions">
                <Button variant="ghost" size="icon" className="editor-drag" title={c.move} aria-label={c.move}><GripHorizontal /></Button>
                <span>{labelOf(selected.id)}</span>
                <Button variant="ghost" size="icon" title={c.details} aria-label={c.details} onClick={() => setTool("selection")}><Pencil /></Button>
                {canHideMenuElement(id) && <Button variant="ghost" size="icon" title={c.hide} aria-label={c.hide} onClick={() => patch({ hidden: true })}><EyeOff /></Button>}
              </div>
            </Rnd>}
          </div>
        </div>
      </div>
    </div>
    {editing && <aside className="editor-inspector" aria-label={c.details}>
      <header className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <h2 className="truncate text-sm font-medium">{tool === "selection" && selected ? labelOf(selected.id) : tools.find((x) => x.id === tool)?.label ?? c.page}</h2>
        {tool === "selection" && <Button variant="ghost" size="icon" title={c.close} aria-label={c.close} onClick={() => { setSelected(null); setTool("models"); }}><X /></Button>}
      </header>
      <div className="editor-inspector-body" key={tool + (selected?.id ?? "")}>
        {tool === "models" && <div className="grid grid-cols-2 gap-2">
          {TEMPLATES.filter((tp) => tp.id === "minimalist" || layoutOf(tp.id) !== "classic").map((tp) => <Button key={tp.id} variant="ghost" className="editor-model" aria-label={LAYOUT_LABEL[layoutOf(tp.id)][lang]} aria-pressed={layoutOf(f.template) === layoutOf(tp.id)} onClick={() => onChange({ ...f, template: tp.id, primary_color: tp.primary, background_color: tp.bg, accent_color: tp.accent, font: tp.font })}>
            <span className="editor-model-art" style={{ "--model-bg": tp.bg, "--model-ink": tp.primary, "--model-accent": tp.accent, fontFamily: FONTS.find((x) => x.id === tp.font)?.css } as React.CSSProperties} data-layout={layoutOf(tp.id)}><span>Aa</span><i /><i /><i /></span>
            <span className="flex w-full items-center justify-between gap-1 text-[11px]">{LAYOUT_LABEL[layoutOf(tp.id)][lang]}{layoutOf(f.template) === layoutOf(tp.id) && <Check size={12} />}</span>
          </Button>)}
        </div>}
        {tool === "colours" && <>
          <Colour label={c.primary} value={f.primary_color} onChange={(v) => onChange({ ...f, primary_color: v })} />
          <Colour label={c.background} value={f.background_color} onChange={(v) => onChange({ ...f, background_color: v })} />
          <Colour label={c.accent} value={f.accent_color} onChange={(v) => onChange({ ...f, accent_color: v })} />
          <details className="editor-detail"><summary>{c.palette}<ChevronDown size={13} /></summary><div className="grid grid-cols-2 gap-1 pt-2">{TEMPLATES.filter((tp) => layoutOf(tp.id) === "classic").map((tp) => <Button key={tp.id} variant="ghost" className="h-auto justify-start gap-2 px-1 py-2 text-[11px]" title={tp[lang]} onClick={() => onChange({ ...f, primary_color: tp.primary, background_color: tp.bg, accent_color: tp.accent, font: tp.font })}><span className="editor-swatch" style={{ background: tp.bg, borderColor: tp.primary }} /><span className="truncate">{tp[lang]}</span></Button>)}</div></details>
        </>}
        {tool === "type" && <FontPicker value={f.font} onChange={(font) => onChange({ ...f, font })} />}
        {tool === "images" && <div className="space-y-2">{["logo", "cover"].map((key) => <Button key={key} variant="ghost" className="h-auto w-full justify-start gap-3 py-3" onClick={() => select(key)}><ImageIcon /><span>{key === "logo" ? c.logo : c.cover}</span>{f[key === "logo" ? "logo_url" : "cover_url"] && <Check className="ml-auto" />}</Button>)}</div>}
        {tool === "selection" && selected && <>
          {canHideMenuElement(id) && <div className="flex items-center gap-2"><Button variant="ghost" size="sm" aria-label={value.hidden ? c.show : c.hide} onClick={() => patch({ hidden: !value.hidden })}>{value.hidden ? <Eye /> : <EyeOff />}{value.hidden ? c.show : c.hide}</Button><Button variant="ghost" size="sm" aria-label={c.collapse} aria-pressed={value.collapsed === true} onClick={() => patch({ collapsed: !value.collapsed })}><ChevronsDownUp />{c.collapse}</Button></div>}
          {selected.id.includes(":") && <Select value={all ? "all" : "only"} onValueChange={(v) => setAll(v === "all")}><SelectTrigger aria-label={c.selection}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="only">{c.only}</SelectItem><SelectItem value="all">{c.all}</SelectItem></SelectContent></Select>}
          {!image && !["page", "card", "price"].includes(base) && (!all || !selected.id.includes(":")) && <label className="editor-field"><span>{c.text}</span><textarea aria-label={c.text} rows={3} value={value.text ?? selected.text} onChange={(e) => patch({ text: e.target.value })} /></label>}
          {image ? <>
            <div className="editor-image-preview">{(base === "logo" ? f.logo_url : base === "cover" ? f.cover_url : value.imageUrl ?? selected.node?.getAttribute("src")) ? <img src={base === "logo" ? f.logo_url : base === "cover" ? f.cover_url : value.imageUrl ?? selected.node?.getAttribute("src") ?? ""} alt="" /> : <ImageIcon size={28} />}</div>
            <Button variant="outline" size="sm" className="w-full" disabled={uploading} onClick={() => fileRef.current?.click()}>{uploading ? <Loader2 className="animate-spin" /> : <Upload />}{c.replace}</Button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const fl = e.target.files?.[0]; if (fl) void updateImage(fl); e.target.value = ""; }} />
            <Button variant="ghost" size="sm" className="w-full text-muted-foreground" onClick={() => base === "logo" || base === "cover" ? onChange({ ...f, [base === "logo" ? "logo_url" : "cover_url"]: "" }) : patch({ imageUrl: "" })}><X />{c.remove}</Button>
            {base === "cover" && <Colour label={c.coverColour} value={f.cover_color || f.background_color} onChange={(cover_color) => onChange({ ...f, cover_color })} clear={() => onChange({ ...f, cover_color: "" })} />}
            <Select value={value.fit ?? (base === "logo" ? "contain" : "cover")} onValueChange={(fit) => patch({ fit: fit as TextStyle["fit"] })}><SelectTrigger aria-label={c.fit}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="cover">{c.crop}</SelectItem><SelectItem value="contain">{c.contain}</SelectItem></SelectContent></Select>
            <Range label={c.height} value={value.height ?? (base === "logo" ? 120 : 160)} min={24} max={700} unit="px" onChange={(height) => patch({ height })} />
            <Range label={c.focalX} value={value.focalX ?? 50} max={100} unit="%" onChange={(focalX) => patch({ focalX })} />
            <Range label={c.focalY} value={value.focalY ?? 50} max={100} unit="%" onChange={(focalY) => patch({ focalY })} />
          </> : <>
            {!['card', 'page'].includes(base) && <>
              <FontPicker value={value.font ?? f.font} onChange={(font) => patch({ font })} />
              <Range label={c.size} value={value.size ?? (selected.node ? parseFloat(getComputedStyle(selected.node).fontSize) : 16)} min={8} max={120} unit="px" onChange={(size) => patch({ size })} />
              <div className="flex justify-between gap-1">{[{ icon: Bold, name: c.bold, on: value.weight === 700, action: () => patch({ weight: value.weight === 700 ? 400 : 700 }) }, { icon: Italic, name: c.italic, on: value.italic === true, action: () => patch({ italic: !value.italic }) }, { icon: CaseUpper, name: c.upper, on: value.upper === true, action: () => patch({ upper: !value.upper }) }].map((b) => <Button key={b.name} variant="ghost" size="icon" aria-label={b.name} title={b.name} aria-pressed={b.on} onClick={b.action}><b.icon /></Button>)}<span className="mx-1 border-l" />{([["left", AlignLeft, c.left], ["center", AlignCenter, c.center], ["right", AlignRight, c.right]] as const).map(([align, Icon, label]) => <Button key={align} variant="ghost" size="icon" aria-label={label} title={label} aria-pressed={value.align === align} onClick={() => patch({ align })}><Icon /></Button>)}</div>
              <Colour label={c.colour} value={value.color ?? f.primary_color} onChange={(color) => patch({ color })} />
              <Range label={c.lineHeight} value={value.lineHeight ?? 1.3} min={0.9} max={2.5} step={0.1} onChange={(lineHeight) => patch({ lineHeight })} />
            </>}
            <Colour label={c.background} value={value.background ?? f.background_color} onChange={(background) => patch({ background })} clear={() => patch({ background: undefined })} />
          </>}
          <details className="editor-detail"><summary>{c.position}<ChevronDown size={13} /></summary><div className="space-y-4 pt-3">
            <Range label={c.width} value={value.width ?? 100} min={10} max={100} unit="%" onChange={(width) => patch({ width })} />
            <Range label={c.horizontal} value={value.x ?? 0} min={Math.min(-2000, value.x ?? 0)} max={Math.max(2000, value.x ?? 0)} unit="px" onChange={(x) => patch({ x })} />
            <Range label={c.vertical} value={value.y ?? 0} min={Math.min(-2000, value.y ?? 0)} max={Math.max(2000, value.y ?? 0)} unit="px" onChange={(y) => patch({ y })} />
          </div></details>
          <details className="editor-detail"><summary>{c.details}<ChevronDown size={13} /></summary><div className="space-y-4 pt-3">
            <Range label={c.spacing} value={value.spacing ?? 0} max={64} unit="px" onChange={(spacing) => patch({ spacing })} />
            <Range label={c.radius} value={value.radius ?? 0} max={80} unit="px" onChange={(radius) => patch({ radius })} />
            <Range label={c.opacity} value={(value.opacity ?? 1) * 100} min={10} max={100} unit="%" onChange={(opacity) => patch({ opacity: opacity / 100 })} />
          </div></details>
          <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground" onClick={reset}><RotateCcw />{c.reset}</Button>
        </>}
        <details className="editor-detail"><summary>{c.elements}<ChevronDown size={13} /></summary><div className="space-y-1 pt-2">{elements.map((el) => <Button key={el.id} variant="ghost" size="sm" className="w-full justify-start gap-2 overflow-hidden" onClick={() => { select(el.id); const node = [...(documentRef.current?.querySelectorAll<HTMLElement>("[data-menu-edit]") ?? [])].find((n) => n.dataset.menuEdit === el.id); node?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "nearest" }); }}>{resolvedStyle(f.text_styles, el.id).hidden ? <EyeOff size={12} /> : <Pencil size={12} />}<span className="truncate">{labelOf(el.id)}{el.text && !['page', 'card'].includes(el.id.split(':')[0]) ? ` · ${el.text}` : ''}</span></Button>)}</div></details>
      </div>
    </aside>}
  </div>;
}

function FontPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const c = useVisualDesignCopy();
  return <label className="editor-field"><span>{c.font}</span><Select value={value} onValueChange={onChange}><SelectTrigger aria-label={c.font}><SelectValue /></SelectTrigger><SelectContent>{FONTS.map((font) => <SelectItem key={font.id} value={font.id}><span style={{ fontFamily: font.css }}>{font.label}</span></SelectItem>)}</SelectContent></Select></label>;
}
function Colour({ label, value, onChange, clear }: { label: string; value: string; onChange: (s: string) => void; clear?: () => void }) {
  const c = useVisualDesignCopy();
  const [hex, setHex] = useState(value);
  useEffect(() => setHex(value), [value]);
  const commit = () => { if (/^#[\da-f]{6}$/i.test(hex)) onChange(hex); else setHex(value); };
  return <div className="editor-colour"><label><span>{label}</span><span className="editor-swatch" style={{ background: value }}><input type="color" aria-label={label} value={/^#[\da-f]{6}$/i.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)} /></span></label><input aria-label={`${label} HEX`} value={hex} maxLength={7} onChange={(e) => setHex(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") commit(); }} onFocus={(e) => e.target.select()} />{clear && <Button variant="ghost" size="icon" title={c.clear} aria-label={c.clear} onClick={clear}><X size={12} /></Button>}</div>;
}
function Range({ label, value, min = 0, max, step = 1, unit = "", onChange }: { label: string; value: number; min?: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  return <div className="editor-range"><div><label>{label}</label><span><input aria-label={`${label} ${unit}`} type="number" min={min} max={max} step={step} value={Number(value.toFixed(1))} onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, n))); }} />{unit}</span></div><Slider aria-label={label} min={min} max={max} step={step} value={[Math.min(max, Math.max(min, value))]} onValueChange={([n]) => onChange(n)} /></div>;
}