import { MenuSectionElements } from "./MenuSectionElements";
import { MenuSectionInspector } from "./MenuSectionInspector";
import { DETAIL_AREAS, DETAIL_ELEMENTS, MENU_AREAS, areaForItem, reorderAreaItems, type DetailArea, type MenuArea } from "@/lib/menu-sections";
import { DetailInspector } from "./DetailInspector";
import { MenuBlockInspector } from "./MenuBlockInspector";
import { MenuProductsInspector } from "./MenuProductsInspector";
import { Colour, ColourSuggestions, FontPicker, Range, TextControls, InspectorGroup } from "./EditorControls";
import { extraElements } from "./MenuExtraElements";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Rnd } from "react-rnd";
import { TransformWrapper, TransformComponent, type ReactZoomPanPinchRef } from "react-zoom-pan-pinch";
import { BOOKING_FAB_COPY } from "./MenuBookingFab";
import { FAB_COPY } from "./MenuFabs";
import { MenuFabInspector } from "./MenuFabInspector";
import { MenuContentInspector, type EditorContentActions } from "./MenuContentInspector";
import { Check, ChevronDown, ChevronsDownUp, Eye, EyeOff, GripHorizontal, ImageIcon, LayoutTemplate, Loader2, Maximize2, Monitor, Move, Palette, Pencil, RotateCcw, Smartphone, Type, Upload, X, Grid2X2, Layers, PanelRightClose, PanelRightOpen, Minus, Plus, Scan, Hand, Copy, Trash2, Columns2, Columns3, List, Rows2, RectangleHorizontal, CalendarDays, ShoppingBag, Clock, Contact, Megaphone, SeparatorHorizontal, SquareMousePointer, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FONTS, LAYOUT_LABEL, TEMPLATES, layoutOf } from "@/lib/menu";
import { useBookingVisualCopy, useI18n, useVisualDesignCopy, useCreativeEditorCopy, useMenuBlockCopy, useProductDetailCopy, useProductsBlockCopy, useMenuAreaCopy, useDetailEditorCopy } from "@/lib/i18n";
import { MenuFeaturedInspector, FEATURED_COPY } from "./MenuFeaturedInspector";
import { PRODUCTS, canHideMenuElement, isProductPart, menuOffset, resolvedStyle, type TextStyle } from "@/lib/text-styles";
import { ADD_FAB, BOOKING_FAB, CART_FAB, applyMenuTemplate, bookingFabOn, isFab, revealMenuItems, withBookingFab, type MenuDesign } from "@/lib/menu-design";

type Tool = "models" | "colours" | "type" | "images" | "page" | "selection" | "add";
type Selection = { id: string; text: string; node: HTMLElement | null };
type Rect = { x: number; y: number; width: number; height: number };

export function MenuVisualEditor(props: Parameters<typeof VisualEditor>[0]) {
  return <ColourSuggestions design={props.f}><VisualEditor {...props} /></ColourSuggestions>;
}
function VisualEditor({ f, onChange, editing, children, onUpload, uploading, mode = "design", content, surface = "menu" }: {
  f: MenuDesign; onChange: (f: MenuDesign) => void; editing: boolean;
  surface?: "menu" | "detail"; mode?: "design" | "content"; content?: EditorContentActions;
  children: ReactNode; onUpload: (file: File) => Promise<string>; uploading: boolean;
}) {
  const dcopy = useDetailEditorCopy(); const acopy = useMenuAreaCopy(); const pcopy = useProductsBlockCopy(); const detailCopy = useProductDetailCopy(); const blocksCopy = useMenuBlockCopy(); const ecopy = useCreativeEditorCopy(); const c = useVisualDesignCopy(); const { lang } = useI18n(); const bc = useBookingVisualCopy();
  const [tool, setTool] = useState<Tool>("selection");
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [sectionItem, setSectionItem] = useState<string | null>(null);
  /** Inside the products area: the products block or the recommended strip, each with its own settings. */
  const [productsPart, setProductsPart] = useState<"products" | "featured">("products");
  const [layersOpen, setLayersOpen] = useState(false);
  const [grid, setGrid] = useState(false);
  const [gridSize, setGridSize] = useState(8);
  const [hand, setHand] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [guide, setGuide] = useState<{ x?: number | undefined; y?: number | undefined; distance?: number | undefined } | null>(null);
  const zoomRef = useRef<ReactZoomPanPinchRef>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const scaleRef = useRef(1);
  const dragLayer = useRef<string | null>(null);
  const [selected, setSelected] = useState<Selection | null>({ id: surface === "detail" ? "detail_header" : "cover", text: "", node: null });
  const [all, setAll] = useState(false);
  const [device, setDevice] = useState<"phone" | "desktop">("phone");
  const [rect, setRect] = useState<Rect | null>(null);
  const [elements, setElements] = useState<{ id: string; text: string }[]>([]);
  const [gesture, setGesture] = useState(false);
  const documentRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const suppressClick = useRef(false);
  const areas: readonly (MenuArea | DetailArea)[] = surface === "detail" ? DETAIL_AREAS : MENU_AREAS;
  const area: MenuArea | DetailArea = areas.find((key) => key === selected?.id) ?? (surface === "detail" ? "detail_header" : "header");
  const guided: boolean = mode === "design";
  const listArea = area === "header" || area === "footer" || area === "detail_header" ? area : null;
  const fabSelected = isFab(selected?.id ?? "");
  const showSectionElements = guided && editing && tool === "selection" && !!listArea && !fabSelected && inspectorOpen;
  const showPalettes = surface === "menu" && editing && tool === "models" && inspectorOpen;
  const showLeftWindow = showSectionElements || showPalettes;
  // A click on an element in the preview opens its settings, also when it changes the section.
  const pendingItem = useRef<string | null>(null);
  useEffect(() => { setSectionItem(pendingItem.current); pendingItem.current = null; }, [area]);
  const base = selected?.id.split(":")[0] ?? "page";
  const id = all ? base : selected?.id ?? "page";
  const value = resolvedStyle(f.text_styles, id);
  const custom = base === "custom";
  const image = ["logo", "cover", "image", "detail_image"].includes(base) || (custom && value.element === "image");
  const labelOf = (key: string) => {
    const b = key.split(":")[0];
    if ((MENU_AREAS as readonly string[]).includes(key)) return acopy[key as MenuArea];
    if ((DETAIL_AREAS as readonly string[]).includes(key)) return detailCopy[key as DetailArea];
    if (key === BOOKING_FAB) return BOOKING_FAB_COPY[lang].option;
    if (key === CART_FAB) return FAB_COPY[lang].cart;
    if (key === ADD_FAB) return FAB_COPY[lang].add;
    if (key === PRODUCTS) return pcopy.title;
    const element = f.text_styles[key]?.element;
    if (element) return blocksCopy[element];
    if (b && b in detailCopy) return detailCopy[b as keyof typeof detailCopy];
    const names: Record<string, string> = { name: c.name, intro: c.description, menus: c.menuTabs, nav: c.nav, category: c.category, dish: c.dish, description: c.text, price: c.price, featured: c.featured, logo: c.logo, cover: c.cover, image: c.photo, card: c.card, page: c.page, bk_title: c.bk_title, bk_label: c.bk_label, bk_button: c.bk_button, section: ecopy.section, contacts: c.contacts, languages: c.languages, search: c.search, footer: c.footer, navigation: c.nav };
    return names[b ?? ""] ?? c.text;
  };
  function select(key: string, node: HTMLElement | null = null) {
    const el = node ?? [...(documentRef.current?.querySelectorAll<HTMLElement>("[data-menu-edit]") ?? [])].find((n) => n.dataset["menuEdit"] === key) ?? null;
    setSelected({ id: key, text: el?.textContent?.trim() ?? "", node: el }); setAll(false); setTool("selection"); setInspectorOpen(true);
  }
  function selectArea(key: MenuArea | DetailArea) {
    select(key);
    const root = documentRef.current;
    const node = root?.querySelector<HTMLElement>(`[data-menu-section="${key}"]`);
    if (root && node) root.scrollTo({ top: key === "cover" ? 0 : root.scrollTop + (node.getBoundingClientRect().top - root.getBoundingClientRect().top) / scaleRef.current - (surface === "menu" && f.text_styles["cover"]?.sticky ? f.text_styles["cover"]?.height ?? 140 : 0), behavior: "smooth" });
  }
  useEffect(() => {
    const root = documentRef.current;
    if (!root) return;
    for (const node of root.querySelectorAll<HTMLElement>("[data-menu-section]")) node.dataset["active"] = String(guided && editing && tool === "selection" && node.dataset["menuSection"] === selected?.id);
    for (const node of root.querySelectorAll<HTMLElement>("[data-menu-item]")) node.draggable = editing && guided;
  }, [children, f, selected, editing, mode, tool]);
  /** In design the products are one block: anything inside it selects the block, edited in the side panel only. */
  const inProducts = (target: EventTarget | null) => {
    const el = target as HTMLElement | null;
    const key = el?.closest<HTMLElement>("[data-menu-edit]")?.dataset["menuEdit"];
    return surface === "menu" && (!!el?.closest("[data-menu-products]") || (!!key && isProductPart(key)));
  };
  useEffect(() => { if (mode === "design" && selected && isProductPart(selected.id)) select(PRODUCTS); }, [mode, selected]);
  const patch = (part: Partial<TextStyle>) => onChange({ ...f, text_styles: { ...f.text_styles, [id]: { ...f.text_styles[id], ...part } } });
  const reset = () => { const styles = { ...f.text_styles }; delete styles[id]; onChange({ ...f, text_styles: styles }); };

  useEffect(() => {
    const nodes = [...(documentRef.current?.querySelectorAll<HTMLElement>("[data-menu-edit]") ?? [])];
    const unique = new Map<string, string>();
    for (const n of nodes) { const key = n.dataset["menuEdit"]; if (key && !unique.has(key)) unique.set(key, n.textContent?.trim().slice(0, 42) ?? ""); }
    setElements([...unique].map(([key, text]) => ({ id: key, text })));
  }, [children, f]);
  useLayoutEffect(() => {
    const root = documentRef.current;
    if (!root || !selected || !editing) { setRect(null); return; }
    const node = guided ? [...root.querySelectorAll<HTMLElement>("[data-menu-section]")].find((n) => n.dataset["menuSection"] === selected.id) : [...root.querySelectorAll<HTMLElement>("[data-menu-edit]")].find((n) => n.dataset["menuEdit"] === selected.id);
    if (!node || node.hidden || node.closest("[hidden]")) { setRect(null); return; }
    function measure() {
      if (!root || !node || gesture) return;
      const a = root.getBoundingClientRect(), b = node.getBoundingClientRect();
      const scale = root.offsetWidth ? a.width / root.offsetWidth : scaleRef.current;
      setRect({ x: (b.left - a.left) / scale + root.scrollLeft, y: (b.top - a.top) / scale + root.scrollTop, width: b.width / scale, height: b.height / scale });
    }
    measure(); const ro = new ResizeObserver(measure); ro.observe(root); ro.observe(node);
    root.addEventListener("scroll", measure, true); window.addEventListener("resize", measure);
    return () => { ro.disconnect(); root.removeEventListener("scroll", measure, true); window.removeEventListener("resize", measure); };
  }, [selected, f, editing, device, gesture, children, zoom]);

  useEffect(() => {
    if (!editing || !selected) return;
    const keydown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, [contenteditable='true'], [role='dialog'], [role='combobox']")) return;
      const itemId = selected.id.split(":")[1];
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "d" && itemId && content?.products.some((p) => p.id === itemId)) { event.preventDefault(); content.onDuplicate(itemId); return; }
      if ((event.key === "Delete" || event.key === "Backspace") && itemId && content?.products.some((p) => p.id === itemId)) { event.preventDefault(); content.onArchive(itemId); return; }
      if ((event.key === "Delete" || event.key === "Backspace") && base === "custom") { event.preventDefault(); const styles = { ...f.text_styles }; delete styles[selected.id]; onChange({ ...f, text_styles: styles }); setSelected(null); return; }
      if (event.key === "Escape") { setSelected(null); return; }
      if (guided || surface === "menu" || mode !== "design" || isFab(base) || base === PRODUCTS || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
      event.preventDefault(); const step = event.shiftKey ? 10 : 1;
      patch({ x: menuOffset(value.x) + (event.key === "ArrowRight" ? step : event.key === "ArrowLeft" ? -step : 0), y: menuOffset(value.y) + (event.key === "ArrowDown" ? step : event.key === "ArrowUp" ? -step : 0) });
    };
    window.addEventListener("keydown", keydown); return () => window.removeEventListener("keydown", keydown);
  }, [editing, selected, f, mode, content]);

  const tools = [{ id: "models", icon: LayoutTemplate, label: c.models }, { id: "colours", icon: Palette, label: c.colours }, { id: "type", icon: Type, label: c.type }, { id: "images", icon: ImageIcon, label: c.images }, { id: "page", icon: Move, label: c.page }] as const;
  const updateImage = async (file: File) => {
    const url = await onUpload(file);
    if (!url) return;
    if (base === "logo" || base === "cover") onChange({ ...f, [base === "logo" ? "logo_url" : "cover_url"]: url });
    else patch({ imageUrl: url });
  };

  function fitCanvas() {
    const stage = stageRef.current;
    if (!stage) return;
    const width = device === "phone" ? 390 : 980;
    const height = device === "phone" ? 740 : 700;
    const scale = Math.min((stage.clientWidth - 48) / width, (stage.clientHeight - 48) / height, 1.25);
    zoomRef.current?.setTransform((stage.clientWidth - width * scale) / 2, (stage.clientHeight - height * scale) / 2, Math.max(.2, scale), 0);
  }
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(fitCanvas); observer.observe(stage); fitCanvas();
    return () => observer.disconnect();
  }, [device, guided ? false : inspectorOpen, guided ? false : layersOpen, editing, guided]);
  function reorder(source: string, target: string) {
    if (guided) { onChange({ ...f, text_styles: reorderAreaItems(f.text_styles, area, source, target) }); return; }
    if (!content) return;
    if (source.startsWith("custom:") && target.startsWith("custom:")) { const list = extraElements(f.text_styles).filter(([key]) => key !== source); const index = list.findIndex(([key]) => key === target); const sourceStyle = f.text_styles[source]; if (index >= 0 && sourceStyle) { list.splice(index, 0, [source, sourceStyle]); const styles = { ...f.text_styles }; list.forEach(([key, style], order) => { styles[key] = { ...style, order }; }); onChange({ ...f, text_styles: styles }); } return; }
    const sourceKind = source.split(":")[0], targetKind = target.split(":")[0];
    if (sourceKind === "card" && targetKind === "card") content.onReorder("product", source.split(":")[1] ?? "", target.split(":")[1] ?? "");
    if (sourceKind === "section" && targetKind === "section") content.onReorder("category", source.split(":")[1] ?? "", target.split(":")[1] ?? "");
  }
  useEffect(() => {
    if (window.innerWidth < 700) { setInspectorOpen(false); setLayersOpen(false); }
  }, []);
  const productId = selected?.id.split(":")[1];
  const productSelected = productId && content?.products.some((p) => p.id === productId);
  const pageStyle = resolvedStyle(f.text_styles, "page");
  function addBlock(element: NonNullable<TextStyle["element"]>) {
    const key = `custom:${crypto.randomUUID()}`;
    const existing = extraElements(f.text_styles);
    const targetArea = surface === "detail" ? "detail_header" : area === "footer" ? "footer" : "header";
    const style: TextStyle = { element, ...(targetArea === "detail_header" ? { section: "detail" as const, order: 1000 + existing.length } : { section: targetArea, placement: targetArea === "header" ? "top" as const : "bottom" as const, order: (existing.at(-1)?.[1].order ?? 0) + 1 }), size: 14, width: 100, radius: 8, spacing: element === "divider" ? 0 : 16,
      text: element === "text" ? blocksCopy.textDefault : element === "button" ? blocksCopy.buttonDefault : element === "notice" ? blocksCopy.noticeDefault : element === "booking" ? blocksCopy.bookingLabel : "",
      ...(element === "notice" ? { background: f.accent_color, color: f.background_color } : {}), ...(element === "image" ? { height: 180, fit: "cover" as const } : {}) };
    onChange({ ...f, text_styles: { ...f.text_styles, [key]: style } });
    setTool("selection"); setSelected({ id: guided ? targetArea : key, text: style.text ?? "", node: null }); setInspectorOpen(true);
    if (targetArea === "detail_header") setSectionItem(key);
    
  }
  function deleteBlock() { const styles = { ...f.text_styles }; delete styles[id]; onChange({ ...f, text_styles: styles }); setSelected(null); }
  function duplicateBlock() { const key = `custom:${crypto.randomUUID()}`; onChange({ ...f, text_styles: { ...f.text_styles, [key]: { ...value, order: (value.order ?? 0) + .5 } } }); select(key); }
  return <div data-surface={surface} data-mode={mode} data-products-selected={editing && mode === "design" && tool === "selection" && base === PRODUCTS && productsPart === "products"} data-featured-selected={editing && mode === "design" && tool === "selection" && base === PRODUCTS && productsPart === "featured"} data-fab-selected={editing && tool === "selection" && isFab(base) ? base : undefined} className={`visual-editor creative-editor ${editing ? "is-editing" : "is-preview"} ${inspectorOpen && editing ? "has-inspector" : ""} ${showLeftWindow ? "has-section-elements" : ""} ${layersOpen && !showLeftWindow && editing ? "has-layers" : ""}`}>
    <div className="creative-canvas-toolbar">
      <div className="flex min-w-0 items-center gap-1">
        {editing && <>
          {!guided && surface !== "menu" && <Button variant="ghost" size="icon" title={ecopy.layers} aria-label={ecopy.layers} aria-pressed={layersOpen} onClick={() => setLayersOpen(!layersOpen)}><Layers /></Button>}
          {tools.filter((t) => (surface === "detail" ? ["type"] : ["models"]).includes(t.id)).map((item) => <Button key={item.id} variant="ghost" size="sm" className="editor-tool-button" title={item.label} aria-label={item.label} aria-pressed={inspectorOpen && tool === item.id} onClick={() => { setTool(item.id); setInspectorOpen(!(inspectorOpen && tool === item.id)); }}><item.icon /><span>{item.label}</span></Button>)}
          <span className="editor-toolbar-colours" role="group" aria-label={c.colours}>{surface === "detail" ? <>
            <Colour text label={c.primary} value={resolvedStyle(f.text_styles, "detail_page").color ?? f.primary_color} onChange={(color) => onChange({ ...f, text_styles: { ...f.text_styles, detail_page: { ...f.text_styles["detail_page"], color } } })} />
            <Colour label={c.background} value={resolvedStyle(f.text_styles, "detail_page").background ?? f.background_color} onChange={(background) => onChange({ ...f, text_styles: { ...f.text_styles, detail_page: { ...f.text_styles["detail_page"], background } } })} />
          </> : <>
            <Colour text label={c.primary} value={f.primary_color} onChange={(v) => onChange({ ...f, primary_color: v })} />
            <Colour label={c.background} value={f.background_color} onChange={(v) => onChange({ ...f, background_color: v })} />
            <Colour label={c.accent} value={f.accent_color} onChange={(v) => onChange({ ...f, accent_color: v })} />
          </>}</span>
          <span className="creative-divider" />
          {!guided && <Button variant="ghost" size="icon" title={ecopy.grid} aria-label={ecopy.grid} aria-pressed={grid} onClick={() => setGrid(!grid)}><Grid2X2 /></Button>}
          {!guided && <Button variant="ghost" size="icon" title={ecopy.hand} aria-label={ecopy.hand} aria-pressed={hand} onClick={() => setHand(!hand)}><Hand /></Button>}
          {surface === "menu" && <span className="editor-fab-toggle" data-active={bookingFabOn(f.text_styles)}><Button variant="ghost" size="sm" role="switch" title={BOOKING_FAB_COPY[lang].hint} aria-checked={bookingFabOn(f.text_styles)} onClick={() => { const on = !bookingFabOn(f.text_styles); onChange({ ...f, text_styles: withBookingFab(f.text_styles, on) }); if (on) select(BOOKING_FAB); else if (base === BOOKING_FAB) setSelected(null); }}><CalendarDays /><span>{BOOKING_FAB_COPY[lang].option}</span><i aria-hidden="true" /></Button></span>}
          {surface === "detail" && guided && <span className="editor-fab-toggle" data-active={tool === "selection" && base === ADD_FAB}><Button variant="ghost" size="sm" title={FAB_COPY[lang].addHint} aria-pressed={tool === "selection" && base === ADD_FAB} onClick={() => select(ADD_FAB)}><Plus /><span>{FAB_COPY[lang].add}</span></Button></span>}
          {surface === "menu" && <span className="editor-fab-toggle" data-active={tool === "selection" && base === CART_FAB}><Button variant="ghost" size="sm" title={FAB_COPY[lang].cartHint} aria-pressed={tool === "selection" && base === CART_FAB} onClick={() => select(CART_FAB)}><ShoppingBag /><span>{FAB_COPY[lang].cart}</span></Button></span>}
        </>}
      </div>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" title={c.phone} aria-label={c.phone} aria-pressed={device === "phone"} onClick={() => setDevice("phone")}><Smartphone /></Button>
        <Button variant="ghost" size="icon" title={c.desktop} aria-label={c.desktop} aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}><Monitor /></Button>
        <span className="creative-divider" />
        <Button variant="ghost" size="icon" title={ecopy.zoomOut} aria-label={ecopy.zoomOut} onClick={() => zoomRef.current?.zoomOut(.15)}><Minus /></Button>
        <span className="creative-zoom">{Math.round(zoom * 100)}%</span>
        <Button variant="ghost" size="icon" title={ecopy.zoomIn} aria-label={ecopy.zoomIn} onClick={() => zoomRef.current?.zoomIn(.15)}><Plus /></Button>
        <Button variant="ghost" size="icon" title={ecopy.fitScreen} aria-label={ecopy.fitScreen} onClick={fitCanvas}><Scan /></Button>
        {editing && <Button variant="ghost" size="icon" title={ecopy.inspector} aria-label={ecopy.inspector} aria-pressed={inspectorOpen} onClick={() => setInspectorOpen(!inspectorOpen)}>{inspectorOpen ? <PanelRightClose /> : <PanelRightOpen />}</Button>}
      </div>
    </div>
    {showSectionElements && <aside className="editor-layers editor-section-elements" aria-label={c.elements}>{listArea && <MenuSectionElements key={listArea} area={listArea} f={f} onChange={onChange} item={sectionItem} setItem={setSectionItem} onAdd={addBlock} {...(surface === "detail" ? { elements: DETAIL_ELEMENTS } : {})} />}</aside>}
    {showPalettes && <aside className="editor-layers editor-section-elements editor-palettes-window" aria-label={c.palette}><div className="editor-elements-body"><InspectorGroup title={c.models}><div className="grid grid-cols-2 gap-2">{TEMPLATES.filter((tp) => tp.id === "minimalist" || layoutOf(tp.id) !== "classic").map((tp) => <Button key={tp.id} variant="ghost" className="editor-model" aria-label={LAYOUT_LABEL[layoutOf(tp.id)][lang]} aria-pressed={layoutOf(f.template) === layoutOf(tp.id)} onClick={() => onChange(applyMenuTemplate(f, tp.id))}><span className="editor-model-art" style={{ "--model-bg": tp.bg, "--model-ink": tp.primary, "--model-accent": tp.accent, fontFamily: FONTS.find((font) => font.id === tp.font)?.css } as React.CSSProperties} data-layout={layoutOf(tp.id)}><span>Aa</span><i /><i /><i /></span><span className="editor-palette-name">{LAYOUT_LABEL[layoutOf(tp.id)][lang]}</span></Button>)}</div></InspectorGroup><InspectorGroup title={c.palette}><div className="editor-palette-grid">{TEMPLATES.filter((tp) => layoutOf(tp.id) === "classic").map((tp) => <Button key={tp.id} variant="ghost" className="editor-palette-option" aria-label={tp[lang]} aria-pressed={f.primary_color === tp.primary && f.background_color === tp.bg && f.accent_color === tp.accent && f.font === tp.font} onClick={() => onChange({ ...f, primary_color: tp.primary, background_color: tp.bg, accent_color: tp.accent, font: tp.font })}><span className="editor-palette-art" style={{ background: tp.bg, color: tp.primary, fontFamily: FONTS.find((font) => font.id === tp.font)?.css }}><span>Aa</span><i style={{ background: tp.accent }} /></span><span className="editor-palette-name">{tp[lang]}</span></Button>)}</div></InspectorGroup></div></aside>}
    {editing && layersOpen && !showLeftWindow && <aside className="editor-layers" aria-label={ecopy.layers}>
      <header><Layers size={15} /><span>{ecopy.layers}</span><Button variant="ghost" size="icon" aria-label={c.close} onClick={() => setLayersOpen(false)}><X /></Button></header>
      <div className="editor-layer-list">
        {guided && areas.map((key) => <div key={key} className="editor-layer" data-selected={area === key}><Button variant="ghost" onClick={() => selectArea(key)}><LayoutGrid size={12} /><span>{labelOf(key)}</span></Button></div>)}
        {!guided && mode === "design" && surface === "menu" && elements.some((el) => el.id.startsWith("card:")) && <div className="editor-layer" data-kind="card" data-selected={base === PRODUCTS}><Button variant="ghost" size="sm" onClick={() => { select(PRODUCTS); documentRef.current?.querySelector("[data-menu-products]")?.scrollIntoView({ block: "start", behavior: "smooth" }); }}><LayoutGrid size={12} /><span>{pcopy.title}</span></Button></div>}
        {!guided && elements.filter((el) => !["dish", "description", "price", "image"].includes(el.id.split(":")[0] ?? "") && !(mode === "design" && surface === "menu" && el.id.startsWith("card:"))).map((el) => <div key={el.id} className="editor-layer" data-kind={el.id.split(":")[0]} data-selected={selected?.id === el.id} draggable={el.id.startsWith("custom:") || el.id.startsWith("card:") || el.id.startsWith("section:")} onDragStart={() => { dragLayer.current = el.id; }} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); if (dragLayer.current) reorder(dragLayer.current, el.id); dragLayer.current = null; }}>
          <Button variant="ghost" size="sm" onClick={() => { select(el.id); const root = documentRef.current; const node = [...(root?.querySelectorAll<HTMLElement>("[data-menu-edit]") ?? [])].find((n) => n.dataset["menuEdit"] === el.id); if (root && node) root.scrollTo({ top: root.scrollTop + (node.getBoundingClientRect().top - root.getBoundingClientRect().top) / scaleRef.current - 48, behavior: "smooth" }); }}><GripHorizontal size={12} /><span>{el.id.startsWith("custom:") ? f.text_styles[el.id]?.text || labelOf(el.id) : el.id.startsWith("card:") ? content?.products.find((p) => p.id === el.id.split(":")[1])?.name ?? labelOf(el.id) : el.id.startsWith("section:") ? content?.categories.find((p) => p.id === el.id.split(":")[1])?.name ?? labelOf(el.id) : labelOf(el.id)}</span></Button>
          {canHideMenuElement(el.id) && <Button variant="ghost" size="icon" aria-label={resolvedStyle(f.text_styles, el.id).hidden ? c.show : c.hide} onClick={() => onChange({ ...f, text_styles: { ...f.text_styles, [el.id]: { ...f.text_styles[el.id], hidden: !resolvedStyle(f.text_styles, el.id).hidden } } })}>{resolvedStyle(f.text_styles, el.id).hidden ? <EyeOff /> : <Eye />}</Button>}
        </div>)}
      </div>
      <Button variant="ghost" size="sm" disabled={!Object.values(f.text_styles).some((s) => s?.hidden)} onClick={() => onChange({ ...f, text_styles: revealMenuItems(f.text_styles) })}><Eye />{bc.showAll}</Button>
    </aside>}
    <div className="editor-stage">
      <div ref={stageRef} className="editor-scroll" data-hand={hand}>
        <TransformWrapper ref={zoomRef} minScale={.2} maxScale={2} limitToBounds={false} wheel={{ activationKeys: ["Control", "Meta"], step: .06 }} panning={{ excluded: hand ? [] : ["editor-document"] }} doubleClick={{ disabled: true }} onTransform={(_ref, state) => { scaleRef.current = state.scale; setZoom(state.scale); }}>
          <TransformComponent wrapperClass="creative-transform-viewport" contentClass="creative-transform-content">
        <div className={`editor-document-wrap ${device === "phone" ? "is-phone" : "is-desktop"}`} data-grid={grid && editing} style={{ "--editor-grid-size": `${gridSize}px` } as React.CSSProperties}>
          <div ref={documentRef} className="editor-document" onPointerDownCapture={(e) => {
            if (guided || surface === "menu" || !editing || hand || mode === "content" || e.button !== 0 || inProducts(e.target) || (e.target as HTMLElement).closest(".editor-selection")) return;
            const node = (e.target as HTMLElement).closest<HTMLElement>("[data-menu-edit]");
            const key = node?.dataset["menuEdit"];
            if (!node || !key || key === "page" || node.isContentEditable) return;
            select(key, node);
            if (isFab(key)) return;
            const startX = e.clientX, startY = e.clientY;
            const style = resolvedStyle(f.text_styles, key);
            const rootBounds = documentRef.current?.getBoundingClientRect();
            const initialBounds = node.getBoundingClientRect();
            const scale = scaleRef.current;
            const initialX = rootBounds ? (initialBounds.left - rootBounds.left) / scale : 0;
            const initialY = rootBounds ? (initialBounds.top - rootBounds.top) / scale + (documentRef.current?.scrollTop ?? 0) : 0;
            const width = initialBounds.width / scale, height = initialBounds.height / scale;
            const peers = [...(node.parentElement?.children ?? [])].filter((el) => el !== node).map((el) => { const b = el.getBoundingClientRect(); return { x: rootBounds ? (b.left - rootBounds.left) / scale : 0, y: rootBounds ? (b.top - rootBounds.top) / scale + (documentRef.current?.scrollTop ?? 0) : 0, width: b.width / scale, height: b.height / scale }; });
            let dx = 0, dy = 0, moved = false;
            const move = (event: PointerEvent) => {
              dx = (event.clientX - startX) / scaleRef.current; dy = (event.clientY - startY) / scaleRef.current;
              if (grid) {
                dx = Math.round(dx / gridSize) * gridSize; dy = Math.round(dy / gridSize) * gridSize;
                const xTargets = [0, (documentRef.current?.clientWidth ?? 390) / 2, documentRef.current?.clientWidth ?? 390, ...peers.flatMap((p) => [p.x, p.x + p.width / 2, p.x + p.width])];
                const yTargets = peers.flatMap((p) => [p.y, p.y + p.height / 2, p.y + p.height]);
                let gx: number | undefined, gy: number | undefined;
                outerX: for (const target of xTargets) for (const edge of [0, width / 2, width]) { if (Math.abs(initialX + dx + edge - target) < 5) { dx = target - initialX - edge; gx = target; break outerX; } }
                outerY: for (const target of yTargets) for (const edge of [0, height / 2, height]) { if (Math.abs(initialY + dy + edge - target) < 5) { dy = target - initialY - edge; gy = target; break outerY; } }
                setGuide({ x: gx, y: gy, distance: Math.round(Math.hypot(dx, dy)) });
              }
              if (!moved && Math.hypot(dx, dy) < 5) return;
              moved = true; suppressClick.current = true; setGesture(true); node.style.removeProperty("--menu-safe-x");
              event.preventDefault();
              node.style.transform = `translate(${menuOffset(style.x) + dx}px, ${menuOffset(style.y) + dy}px)`;
              node.style.position = "relative"; node.style.zIndex = "2";
            };
            const stop = () => {
              window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", stop); window.removeEventListener("pointercancel", cancel);
              if (moved && content && key.startsWith("card:")) {
                const target = document.elementFromPoint(startX + dx * scaleRef.current, startY + dy * scaleRef.current)?.closest<HTMLElement>("[data-menu-edit^='card:']")?.dataset["menuEdit"];
                if (target && target !== key) { node.style.removeProperty("transform"); node.style.removeProperty("position"); node.style.removeProperty("z-index"); reorder(key, target); setGesture(false); setGuide(null); return; }
              }
              if (moved) onChange({ ...f, text_styles: { ...f.text_styles, [key]: { ...f.text_styles[key], x: menuOffset(style.x) + dx, y: menuOffset(style.y) + dy } } });
              setGesture(false); setGuide(null);
            };
            const cancel = () => { node.style.transform = style.x || style.y ? `translate(${menuOffset(style.x)}px, ${menuOffset(style.y)}px)` : ""; window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", stop); window.removeEventListener("pointercancel", cancel); setGesture(false); };
            window.addEventListener("pointermove", move, { passive: false }); window.addEventListener("pointerup", stop, { once: true }); window.addEventListener("pointercancel", cancel, { once: true });
          }} onDoubleClickCapture={(event) => {
            if (!editing || hand) return;
            if (guided) { event.preventDefault(); event.stopPropagation(); return; }
            if (inProducts(event.target)) { event.preventDefault(); event.stopPropagation(); return; }
            const node = (event.target as HTMLElement).closest<HTMLElement>("[data-menu-edit]"); const key = node?.dataset["menuEdit"];
            if (!node || !key || !["detail_title", "detail_description", "custom", "name", "intro", "dish", "description", "category", "featured", "nav", "menus"].includes(key.split(":")[0] ?? "") || (key.startsWith("custom:") && !["text", "button", "notice"].includes(f.text_styles[key]?.element ?? ""))) return;
            event.preventDefault(); event.stopPropagation();
            const original = node.textContent ?? ""; node.contentEditable = "true"; node.focus();
            const range = document.createRange(); range.selectNodeContents(node); const selection = window.getSelection(); selection?.removeAllRanges(); selection?.addRange(range);
            const finish = () => { const next = node.textContent ?? ""; node.contentEditable = "false"; node.removeEventListener("blur", finish); node.removeEventListener("keydown", keydown);
              if (next === original) return;
              const itemId = key.split(":")[1]; const kind = key.split(":")[0];
              if (mode === "content" && content && itemId && ["dish", "description", "category"].includes(kind ?? "")) {
                const field = kind === "description" ? "description" : "name";
                const part = { [field]: next };
                if (kind === "category") content.onCategory(itemId, part); else content.onProduct(itemId, part);
              } else onChange({ ...f, text_styles: { ...f.text_styles, [key]: { ...f.text_styles[key], text: next } } });
            };
            const keydown = (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); node.blur(); } if (e.key === "Escape") { node.textContent = original; node.blur(); } };
            node.addEventListener("blur", finish, { once: true }); node.addEventListener("keydown", keydown);
          }} onDragStartCapture={(e) => {
            if (!editing) return;
            const target = (e.target as HTMLElement).closest<HTMLElement>("[data-menu-item]");
            const itemArea = target?.dataset["menuItemArea"];
            if (guided && target && (itemArea === "header" || itemArea === "footer" || itemArea === "detail_header")) { dragLayer.current = target.dataset["menuItem"] ?? null; e.dataTransfer.setData("text/plain", dragLayer.current ?? ""); e.dataTransfer.effectAllowed = "move"; select(itemArea); }
            else e.preventDefault();
          }} onDragOverCapture={(e) => { if (guided && dragLayer.current) e.preventDefault(); }} onDropCapture={(e) => {
            if (!guided || !dragLayer.current) return;
            e.preventDefault(); e.stopPropagation();
            const target = (e.target as HTMLElement).closest<HTMLElement>("[data-menu-item]");
            const key = target?.dataset["menuItem"], targetArea = target?.dataset["menuItemArea"];
            if (key && (targetArea === "header" || targetArea === "footer" || targetArea === "detail_header")) onChange({ ...f, text_styles: reorderAreaItems(f.text_styles, targetArea, dragLayer.current, key) });
            dragLayer.current = null;
          }} onClickCapture={(e) => {
            if (!e.isTrusted) return;
            if (suppressClick.current) { suppressClick.current = false; e.preventDefault(); e.stopPropagation(); return; }
            if (!editing || hand || (e.target as HTMLElement).isContentEditable || (e.target as HTMLElement).closest(".editor-selection")) return;
            const node = (e.target as HTMLElement).closest<HTMLElement>("[data-menu-edit]");
            if (!node) return;
            e.preventDefault(); e.stopPropagation();
            if (guided) {
              const target = e.target as HTMLElement;
              const section = target.closest<HTMLElement>("[data-menu-section]")?.dataset["menuSection"];
              const key = section ?? areaForItem(node.dataset["menuEdit"] ?? "", f.text_styles);
              if (key && (areas as readonly string[]).includes(key)) {
                const itemKey = target.closest<HTMLElement>("[data-menu-item]")?.dataset["menuItem"] ?? null;
                if (key === area) setSectionItem(itemKey); else pendingItem.current = itemKey;
                select(key); return;
              }
              const fabKey = node.dataset["menuEdit"] ?? "";
              if (isFab(fabKey)) { select(fabKey); return; }
              if (surface === "detail") return;
            }
            if (mode === "design" && surface === "menu" && (e.target as HTMLElement | null)?.closest("[data-menu-featured]")) { setProductsPart("featured"); select(PRODUCTS); return; }
            if (mode === "design" && inProducts(e.target)) { setProductsPart("products"); select(PRODUCTS); return; }
            select(node.dataset["menuEdit"] ?? "page", node);
          }}>
            <div className="menu-preview-box public-menu" style={{ background: f.background_color, color: f.primary_color, fontFamily: FONTS.find((x) => x.id === f.font)?.css, "--m-primary": f.primary_color, "--m-bg": f.background_color, "--m-accent": f.accent_color, "--m-font": FONTS.find((x) => x.id === f.font)?.css } as React.CSSProperties}>{children}</div>
            {editing && guided && tool === "selection" && selected && rect && (areas as readonly string[]).includes(selected.id) && <div className="editor-section-frame" data-testid="section-selection-frame" aria-hidden="true" style={{ top: rect.y, height: rect.height }} />}
            {guide?.x !== undefined && <span className="editor-align-guide" style={{ left: guide.x }} />}
            {guide?.y !== undefined && <span className="editor-align-guide horizontal" style={{ top: guide.y }} />}
            {guide?.distance !== undefined && <span className="editor-distance" style={{ left: rect?.x ?? 0, top: (rect?.y ?? 0) + (rect?.height ?? 0) + 8 }}>{guide.distance} px</span>}
            {editing && !guided && mode === "design" && !hand && selected && !["page", "detail_page", BOOKING_FAB, CART_FAB, PRODUCTS].includes(base) && rect && <Rnd key={selected.id} scale={zoom} {...(grid ? { dragGrid: [gridSize, gridSize] as [number, number], resizeGrid: [gridSize, gridSize] as [number, number] } : {})} className="editor-selection" size={{ width: Math.max(20, rect.width), height: Math.max(20, rect.height) }} position={{ x: rect.x, y: rect.y }} dragHandleClassName="editor-drag" enableResizing={{ bottomRight: base !== "page" }} minWidth={20} minHeight={20} resizeHandleComponent={{ bottomRight: <span className="editor-resize" aria-label={c.resize}><Maximize2 size={11} /></span> }} onDragStart={() => setGesture(true)} onDrag={(_e, d) => {
              const node = [...(documentRef.current?.querySelectorAll<HTMLElement>("[data-menu-edit]") ?? [])].find((n) => n.dataset["menuEdit"] === selected.id);
              if (node) { node.style.removeProperty("--menu-safe-x"); node.style.transform = `translate(${menuOffset(value.x) + d.x - rect.x}px, ${menuOffset(value.y) + d.y - rect.y}px)`; }
            }} onDragStop={(_e, d) => { patch({ x: menuOffset(value.x) + d.x - rect.x, y: menuOffset(value.y) + d.y - rect.y }); setGesture(false); }} onResizeStart={() => setGesture(true)} onResizeStop={(_e, _dir, el) => {
              const parent = (selected.node?.parentElement?.getBoundingClientRect().width ?? rect.width * zoom) / zoom;
              const width = Math.max(10, Math.min(100, parseFloat(el.style.width) / parent * 100));
              if (image) patch({ width, height: parseFloat(el.style.height) });
              else if (base === "card" || base === "section") patch({ width, height: parseFloat(el.style.height) });
              else patch({ width, size: Math.max(8, Math.min(120, (value.size ?? parseFloat(getComputedStyle(selected.node ?? el).fontSize)) * parseFloat(el.style.height) / rect.height)) });
              setGesture(false);
            }}>
              <div className="editor-selection-actions">
                <Button variant="ghost" size="icon" className="editor-drag" title={c.move} aria-label={c.move}><GripHorizontal /></Button>
                <span>{labelOf(selected.id)}</span>
                {custom && <><Button variant="ghost" size="icon" title={blocksCopy.duplicate} aria-label={blocksCopy.duplicate} onClick={duplicateBlock}><Copy /></Button><Button variant="ghost" size="icon" title={blocksCopy.delete} aria-label={blocksCopy.delete} onClick={deleteBlock}><Trash2 /></Button></>}
                <Button variant="ghost" size="icon" title={c.details} aria-label={c.details} onClick={() => { setTool("selection"); setInspectorOpen(true); }}><Pencil /></Button>
                {productSelected && content && productId && <><Button variant="ghost" size="icon" title={ecopy.duplicate} aria-label={ecopy.duplicate} onClick={() => content.onDuplicate(productId)}><Copy /></Button><Button variant="ghost" size="icon" title={ecopy.delete} aria-label={ecopy.delete} onClick={() => content.onArchive(productId)}><Trash2 /></Button></>}
                {canHideMenuElement(id) && <Button variant="ghost" size="icon" title={c.hide} aria-label={c.hide} onClick={() => patch({ hidden: true })}><EyeOff /></Button>}
              </div>
            </Rnd>}
          </div>
        </div>
          </TransformComponent>
        </TransformWrapper>
      </div>
      <div className="creative-canvas-status"><span>{device === "phone" ? "390 × 740" : "980 × 700"}</span><span>{LAYOUT_LABEL[layoutOf(f.template)][lang]}</span></div>
    </div>
    {editing && inspectorOpen && <aside className="editor-inspector" aria-label={c.details}>
      {(guided || surface === "menu") && <div className="editor-area-tabs" data-count={areas.length} role="group" aria-label={surface === "detail" ? dcopy.areas : acopy.areas}>{areas.map((key) => <div key={key} className="editor-area-tab" data-active={tool === "selection" && !fabSelected && area === key}><Button variant="ghost" aria-pressed={tool === "selection" && !fabSelected && area === key} onClick={() => selectArea(key)}>{key === "cover" || key === "detail_gallery" ? <ImageIcon /> : key === "header" || key === "detail_header" ? <Rows2 /> : key === "products" ? <LayoutGrid /> : key === "detail_info" ? <List /> : <Contact />}<span>{labelOf(key)}</span></Button></div>)}</div>}
      <header className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <h2 className="truncate text-sm font-medium">{tool === "add" ? blocksCopy.add : tool === "selection" && selected ? labelOf(selected.id) : tools.find((x) => x.id === tool)?.label ?? c.page}</h2>
        {tool === "selection" && <Button variant="ghost" size="icon" title={c.close} aria-label={c.close} onClick={() => setInspectorOpen(false)}><X /></Button>}
      </header>
      <div className="editor-inspector-body" key={tool + (selected?.id ?? "")}>
        {tool === "add" && <><p className="editor-products-hint">{acopy[area === "footer" ? "footer" : "header"]}</p><div className="editor-block-catalog">{([["text", Type], ["image", ImageIcon], ["button", SquareMousePointer], ["notice", Megaphone], ["hours", Clock], ["contacts", Contact], ["divider", SeparatorHorizontal], ["booking", CalendarDays]] as const).map(([element, Icon]) => <Button key={element} variant="ghost" onClick={() => addBlock(element)}><Icon /><span>{blocksCopy[element]}</span><Plus size={12} /></Button>)}</div></>}
        {tool === "models" && <div className="grid grid-cols-2 gap-2">
          {TEMPLATES.filter((tp) => tp.id === "minimalist" || layoutOf(tp.id) !== "classic").map((tp) => <Button key={tp.id} variant="ghost" className="editor-model" aria-label={LAYOUT_LABEL[layoutOf(tp.id)][lang]} aria-pressed={layoutOf(f.template) === layoutOf(tp.id)} onClick={() => onChange(applyMenuTemplate(f, tp.id))}>
            <span className="editor-model-art" style={{ "--model-bg": tp.bg, "--model-ink": tp.primary, "--model-accent": tp.accent, fontFamily: FONTS.find((x) => x.id === tp.font)?.css } as React.CSSProperties} data-layout={layoutOf(tp.id)}><span>Aa</span><i /><i /><i /></span>
            <span className="flex w-full items-center justify-between gap-1 text-[11px]">{LAYOUT_LABEL[layoutOf(tp.id)][lang]}{layoutOf(f.template) === layoutOf(tp.id) && <Check size={12} />}</span>
          </Button>)}
        </div>}
        {!guided && (tool === "models" || (tool === "selection" && ["page", "section"].includes(base))) && <>
          <div className="editor-layout-options"><span className="editor-group-title">{ecopy.layout}</span><div>{([ ["grid2", Columns2], ["grid3", Columns3], ["horizontal", List], ["large", RectangleHorizontal], ["compact", Rows2] ] as const).map(([layout, Icon]) => <Button key={layout} variant="ghost" aria-label={ecopy[layout]} aria-pressed={pageStyle.productLayout === layout} onClick={() => onChange({ ...f, text_styles: { ...f.text_styles, page: { ...f.text_styles["page"], productLayout: layout } } })}><Icon /><span>{ecopy[layout]}</span></Button>)}</div><Button variant="ghost" size="sm" className="editor-layout-reset" onClick={() => { const page = { ...f.text_styles["page"] }; delete page.productLayout; onChange({ ...f, text_styles: { ...f.text_styles, page } }); }}>{ecopy.original}</Button></div>
          <Range label={ecopy.gap} value={pageStyle.gap ?? 16} min={4} max={48} unit="px" onChange={(gap) => onChange({ ...f, text_styles: { ...f.text_styles, page: { ...f.text_styles["page"], gap } } })} />
        </>}
        {grid && <Range label={ecopy.gridSize} value={gridSize} min={2} max={32} step={2} unit="px" onChange={setGridSize} />}
        {tool === "type" && <FontPicker value={surface === "detail" ? f.text_styles["detail_page"]?.font ?? f.font : f.font} onChange={(font) => surface === "detail" ? onChange({ ...f, text_styles: { ...f.text_styles, detail_page: { ...f.text_styles["detail_page"], font } } }) : onChange({ ...f, font })} />}
        {tool === "images" && <div className="space-y-2">{["logo", "cover"].map((key) => <Button key={key} variant="ghost" className="h-auto w-full justify-start gap-3 py-3" onClick={() => select(key)}><ImageIcon /><span>{key === "logo" ? c.logo : c.cover}</span>{f[key === "logo" ? "logo_url" : "cover_url"] && <Check className="ml-auto" />}</Button>)}</div>}
        {tool === "selection" && mode === "content" && content && !custom && <MenuContentInspector selected={selected?.id ?? null} actions={content} />}
        {tool === "selection" && !selected && mode === "design" && <Button variant="ghost" size="sm" onClick={() => select(surface === "detail" ? "detail_header" : "page")}><Move />{surface === "detail" ? detailCopy.detail_header : c.page}</Button>}
        {tool === "selection" && isFab(base) && <MenuFabInspector key={base} id={base} f={f} onChange={onChange} label={base === BOOKING_FAB ? BOOKING_FAB_COPY[lang].label : base === ADD_FAB ? FAB_COPY[lang].addLabel : FAB_COPY[lang].cartLabel} />}
        {tool === "selection" && base === PRODUCTS && mode === "design" && surface === "menu" && <div className="editor-part-switch" role="tablist" aria-label={pcopy.title}>
          <Button variant="ghost" size="sm" role="tab" aria-selected={productsPart === "products"} onClick={() => setProductsPart("products")}>{pcopy.title}</Button>
          <Button variant="ghost" size="sm" role="tab" aria-selected={productsPart === "featured"} onClick={() => { setProductsPart("featured"); documentRef.current?.querySelector("[data-menu-featured]")?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }}>{FEATURED_COPY[lang].title}</Button>
        </div>}
        {tool === "selection" && base === PRODUCTS && mode === "design" && productsPart === "featured" && surface === "menu" && <MenuFeaturedInspector f={f} onChange={onChange} present={!!documentRef.current?.querySelector("[data-menu-featured]")} sizeOf={(part) => { const node = documentRef.current?.querySelector<HTMLElement>(`[data-menu-featured] [data-featured-part="${part}"]`); return node ? parseFloat(getComputedStyle(node).fontSize) : part === "title" ? 12 : 14; }} />}
        {tool === "selection" && base === PRODUCTS && mode === "design" && (productsPart === "products" || surface !== "menu") && <MenuProductsInspector f={f} onChange={onChange} sizeOf={(part) => { const node = documentRef.current?.querySelector<HTMLElement>(`[data-menu-products] [data-menu-edit^="${part}:"]`); return node ? parseFloat(getComputedStyle(node).fontSize) : 14; }} />}
        {tool === "selection" && guided && surface === "detail" && (DETAIL_AREAS as readonly string[]).includes(base) && <DetailInspector key={area} area={area as DetailArea} f={f} onChange={onChange} onUpload={onUpload} uploading={uploading} item={sectionItem} setItem={setSectionItem} />}
        {tool === "selection" && guided && ["cover", "header", "footer"].includes(base) && <MenuSectionInspector key={area} area={area as "cover" | "header" | "footer"} f={f} onChange={onChange} onUpload={onUpload} uploading={uploading} item={sectionItem} setItem={setSectionItem} />}
        {tool === "selection" && !guided && selected && !isFab(base) && base !== PRODUCTS && (mode === "design" || custom) && <>
          {custom && <MenuBlockInspector value={value} patch={patch} onDuplicate={duplicateBlock} onDelete={deleteBlock} />}
          {canHideMenuElement(id) && <div className="flex items-center gap-2"><Button variant="ghost" size="sm" aria-label={value.hidden ? c.show : c.hide} onClick={() => patch({ hidden: !value.hidden })}>{value.hidden ? <Eye /> : <EyeOff />}{value.hidden ? c.show : c.hide}</Button><Button variant="ghost" size="sm" aria-label={c.collapse} aria-pressed={value.collapsed === true} onClick={() => patch({ collapsed: !value.collapsed })}><ChevronsDownUp />{c.collapse}</Button></div>}
          {selected.id.includes(":") && <Select value={all ? "all" : "only"} onValueChange={(v) => setAll(v === "all")}><SelectTrigger aria-label={c.selection}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="only">{c.only}</SelectItem><SelectItem value="all">{c.all}</SelectItem></SelectContent></Select>}
          {!image && !["page", "card", "price", "section", "detail_page", "detail_header", "detail_info", "detail_rating", "detail_price"].includes(base) && (!all || !selected.id.includes(":")) && <label className="editor-field"><span>{c.text}</span><textarea aria-label={c.text} rows={3} value={value.text ?? selected.text} onChange={(e) => patch({ text: e.target.value })} /></label>}
          {image ? <>
            <div className="editor-image-preview">{(custom ? value.imageUrl : base === "logo" ? f.logo_url : base === "cover" ? f.cover_url : value.imageUrl ?? selected.node?.getAttribute("src")) ? <img src={custom ? value.imageUrl ?? "" : base === "logo" ? f.logo_url : base === "cover" ? f.cover_url : value.imageUrl ?? selected.node?.getAttribute("src") ?? ""} alt="" /> : <ImageIcon size={28} />}</div>
            <Button variant="outline" size="sm" className="w-full" disabled={uploading} onClick={() => fileRef.current?.click()}>{uploading ? <Loader2 className="animate-spin" /> : <Upload />}{c.replace}</Button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const fl = e.target.files?.[0]; if (fl) void updateImage(fl); e.target.value = ""; }} />
            <Button variant="ghost" size="sm" className="w-full text-muted-foreground" onClick={() => base === "logo" || base === "cover" ? onChange({ ...f, [base === "logo" ? "logo_url" : "cover_url"]: "" }) : patch({ imageUrl: "" })}><X />{c.remove}</Button>
            {base === "cover" && <Colour label={c.coverColour} value={f.cover_color || f.background_color} onChange={(cover_color) => onChange({ ...f, cover_color })} clear={() => onChange({ ...f, cover_color: "" })} />}
            <Select value={value.fit ?? (base === "logo" ? "contain" : "cover")} onValueChange={(fit) => patch({ fit: fit as NonNullable<TextStyle["fit"]> })}><SelectTrigger aria-label={c.fit}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="cover">{c.crop}</SelectItem><SelectItem value="contain">{c.contain}</SelectItem></SelectContent></Select>
            <label className="editor-field"><span>{ecopy.aspect}</span><Select value={value.aspect ?? "auto"} onValueChange={(aspect) => patch({ aspect: aspect as NonNullable<TextStyle["aspect"]> })}><SelectTrigger aria-label={ecopy.aspect}><SelectValue /></SelectTrigger><SelectContent>{(["auto", "square", "landscape", "portrait"] as const).map((x) => <SelectItem key={x} value={x}>{ecopy[x]}</SelectItem>)}</SelectContent></Select></label>
            <Range label={c.height} value={value.height ?? (base === "logo" ? 120 : 160)} min={24} max={700} unit="px" onChange={(height) => patch({ height })} />
            <Range label={c.focalX} value={value.focalX ?? 50} max={100} unit="%" onChange={(focalX) => patch({ focalX })} />
            <Range label={c.focalY} value={value.focalY ?? 50} max={100} unit="%" onChange={(focalY) => patch({ focalY })} />
          </> : <>
            {!['card', 'page', 'section', 'detail_page', 'detail_header', 'detail_info', 'detail_rating'].includes(base) && <>
              <TextControls value={value} font={f.font} color={f.primary_color} size={selected.node ? parseFloat(getComputedStyle(selected.node).fontSize) : 16} onChange={patch} />
              <Range label={c.lineHeight} value={value.lineHeight ?? 1.3} min={0.9} max={2.5} step={0.1} onChange={(lineHeight) => patch({ lineHeight })} />
            </>}
            <Colour label={c.background} value={value.background ?? f.background_color} onChange={(background) => patch({ background })} clear={() => patch({ background: "" })} />
          </>}
          {base === "card" && productSelected && content && productId && <>
            <Button variant="ghost" size="sm" className="editor-card-product" onClick={() => content.onEdit(productId)}>{content.products.find((p) => p.id === productId)?.image_url && <img src={content.products.find((p) => p.id === productId)?.image_url ?? ""} alt="" />}<span>{content.products.find((p) => p.id === productId)?.name}</span><Pencil size={14} /></Button>
            <Button variant="ghost" size="sm" onClick={() => select(`image:${productId}`)}><ImageIcon />{c.photo}</Button>
            <Button variant="ghost" size="sm" onClick={() => select(`dish:${productId}`)}><Type />{c.type}</Button>
            <Range label={c.height} value={value.height ?? selected.node?.offsetHeight ?? 220} min={24} max={700} unit="px" onChange={(height) => patch({ height })} />
            <Range label={c.radius} value={value.radius ?? 8} max={80} unit="px" onChange={(radius) => patch({ radius })} />
          </>}
          {base === "card" && <Button variant="ghost" size="sm" aria-pressed={!resolvedStyle(f.text_styles, `price:${productId}`).hidden} onClick={() => onChange({ ...f, text_styles: { ...f.text_styles, [`price:${productId}`]: { ...f.text_styles[`price:${productId}`], hidden: !resolvedStyle(f.text_styles, `price:${productId}`).hidden } } })}><Eye />{ecopy.priceVisible}</Button>}
          <details className="editor-detail"><summary>{c.position}<ChevronDown size={13} /></summary><div className="space-y-4 pt-3">
            <Range label={c.width} value={value.width ?? 100} min={10} max={100} unit="%" onChange={(width) => patch({ width })} />
            <Range label={c.horizontal} value={value.x ?? 0} min={Math.min(-2000, value.x ?? 0)} max={Math.max(2000, value.x ?? 0)} unit="px" onChange={(x) => patch({ x })} />
            <Range label={c.vertical} value={value.y ?? 0} min={Math.min(-2000, value.y ?? 0)} max={Math.max(2000, value.y ?? 0)} unit="px" onChange={(y) => patch({ y })} />
          </div></details>
          <details className="editor-detail"><summary>{c.details}<ChevronDown size={13} /></summary><div className="space-y-4 pt-3">
            <Range label={c.spacing} value={value.spacing ?? 0} max={64} unit="px" onChange={(spacing) => patch({ spacing })} />
            <Range label={c.radius} value={value.radius ?? 0} max={80} unit="px" onChange={(radius) => patch({ radius })} />
            <Range label={ecopy.border} value={value.borderWidth ?? 0} max={8} unit="px" onChange={(borderWidth) => patch({ borderWidth })} />
            <Colour label={ecopy.border} value={value.borderColor ?? f.primary_color} onChange={(borderColor) => patch({ borderColor })} />
            <Range label={c.opacity} value={(value.opacity ?? 1) * 100} min={10} max={100} unit="%" onChange={(opacity) => patch({ opacity: opacity / 100 })} />
          </div></details>
          <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground" onClick={reset}><RotateCcw />{c.reset}</Button>
        </>}

      </div>
    </aside>}
  </div>;
}
