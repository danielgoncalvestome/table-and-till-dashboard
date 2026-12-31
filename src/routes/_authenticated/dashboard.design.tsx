import { useVenuePlan } from "@/lib/use-plans";
import { planFeature } from "@/lib/billing-rules";
import { withDetailDefaults } from "@/lib/menu-sections";
import { DesignDeviceGate } from "@/components/menu/DesignDeviceGate";
import { translateMenu } from '@/lib/menu-translate';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DishDetail } from "@/components/menu/DishDetail";
import { createFileRoute, useBlocker } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { CalendarDays, Check, Mail, Eye, Loader2, Pencil, Redo2, RotateCcw, Undo2, UtensilsCrossed, Globe, Palette, FileText, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MenuContacts, MenuLanguageSwitch, MenuTabs } from "@/components/menu/MenuPublicControls";
import { MenuLayoutView } from "@/components/menu/MenuLayouts";
import { DAILY, activeDaily, dailyCategory, venueToday, withDailyTitle } from "@/lib/daily-dishes";
import { PublicMenuBody, UI } from "@/components/menu/PublicMenuBody";
import { DishDialog } from "@/components/dash/DishDialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import type { EditorContentActions } from "@/components/menu/MenuContentInspector";
import { BOOKING_FAB_COPY } from "@/components/menu/MenuBookingFab";
import { FAB_COPY, FabDock, FabPill } from "@/components/menu/MenuFabs";
import { MenuVisualEditor } from "@/components/menu/MenuVisualEditor";
import { BookingAppearance, BookingFirstStep } from "@/components/menu/BookingAppearance";
import { BookingDesignEditor } from "@/components/menu/BookingDesignEditor";
import { EmailDesignEditor } from "@/components/menu/EmailDesignEditor";
import { emailDesign, type EmailDesign } from "@/lib/email-design";
import { bookingAppearance, bookingAppearancePatch } from "@/lib/booking-design";
import { normalizeHolidayHours, normalizeHoursEntries } from "@/lib/venue-hours";
import { supabase } from "@/integrations/supabase/client";
import { useI18n, useEmailEditorCopy, useVisualDesignCopy, useCreativeEditorCopy, useProductDetailCopy, type Lang } from "@/lib/i18n";
import { useRestaurant } from "@/lib/restaurant";
import { isMenuActive, layoutOf, tr, uploadImage, type MenuLayout } from "@/lib/menu";
import { bookingFabOn, recordDesign, undoDesign, redoDesign, type ContentPatch, type DesignContent, type DesignPair, type DesignHistory, type MenuDesign } from "@/lib/menu-design";
import { todayStr } from "@/lib/reservations";

export const Route = createFileRoute("/_authenticated/dashboard/design")({ head: () => ({ meta: [{ title: "Editor visual do menu — Crumb" }, { name: "description", content: "Personalize o seu menu digital diretamente na pré-visualização." }, { property: "og:title", content: "Editor visual do menu — Crumb" }, { property: "og:description", content: "Edite cores, textos, imagens e disposição do seu menu digital." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }), validateSearch: (s: Record<string, unknown>): { t?: Target } => (TARGETS.includes(s["t"] as Target) ? { t: s["t"] as Target } : {}), component: Design });

const TARGETS = ["menu", "reservas", "detail", "emails"] as const;
type Target = (typeof TARGETS)[number];

function Design() {
  const { restaurant, refresh } = useRestaurant();
  const { data: venuePlan } = useVenuePlan(restaurant.id);
  const { t } = Route.useSearch();
  const { lang } = useI18n();
  return <DesignDeviceGate lang={lang}><DesignWorkspace key={restaurant.id} r={restaurant} refresh={refresh} initialTarget={(t === "reservas" && !planFeature(venuePlan ?? null, "booking")) || (t === "emails" && !planFeature(venuePlan ?? null, "takeaway")) ? "menu" : t ?? "menu"} /></DesignDeviceGate>;
}

function DesignWorkspace({ r, refresh, initialTarget }: { r: Row; refresh: () => void; initialTarget: Target }) {
  const { lang } = useI18n(); const c = useVisualDesignCopy(); const ec = useCreativeEditorCopy(); const dc = useProductDetailCopy(); const mc = useEmailEditorCopy();
  const { data: venuePlan } = useVenuePlan(r.id);
  const [detailProduct, setDetailProduct] = useState<string>("");
  const workspaceRef = useRef<HTMLDivElement>(null);
  const initialCatalog = useRef<PreviewData | null>(null);
  const savingRef = useRef(false);
  const [saveError, setSaveError] = useState(false);
  const [mode, setMode] = useState<"design" | "content">("design");
  const [productDialog, setProductDialog] = useState<string | null | undefined>(undefined);
  const [archiveId, setArchiveId] = useState<string | null>(null);
  const [target, setTarget] = useState<Target>(initialTarget);
  const [editing, setEditing] = useState(true);
  const initial = useMemo<DesignPair>(() => {
    const menu: MenuDesign = { primary_color: r.primary_color, background_color: r.background_color, accent_color: r.accent_color, font: r.font, template: r.template, logo_url: r.logo_url ?? "", cover_url: r.cover_url ?? "", cover_color: r.cover_color ?? "", text_styles: r.text_styles ?? {} };
    return { menu, reservas: bookingAppearance(r.booking_design), content: { dishes: {}, categories: {} }, emails: emailDesign(r.email_design) };
  }, []);
  const [baseline, setBaseline] = useState(initial);
  const [history, setHistory] = useState<DesignHistory>({ past: [], current: initial, future: [] });
  const lastEdit = useRef(0);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const stored = history.current[target === "detail" || target === "emails" ? "menu" : target];
  const f = target === "detail" ? { ...stored, text_styles: withDetailDefaults(stored.text_styles) } : stored;
  const emails = history.current.emails ?? emailDesign(r.email_design);
  const dirty = JSON.stringify(history.current) !== JSON.stringify(baseline);
  // Automatic saving is the venue's choice on this device; read after mount so server and browser render the same.
  const [autoSave, setAutoSave] = useState(true);
  useEffect(() => { try { if (localStorage.getItem("crumb-design-autosave") === "off") setAutoSave(false); } catch { /* storage unavailable */ } }, []);
  const toggleAutoSave = () => setAutoSave((on) => { try { localStorage.setItem("crumb-design-autosave", on ? "off" : "on"); } catch { /* storage unavailable */ } return !on; });
  const leave = useBlocker({ shouldBlockFn: ({ current, next }) => dirty && current.pathname !== next.pathname, enableBeforeUnload: () => dirty, withResolver: true });
  const lc = lang === "pt"
    ? { auto: "Guardar automaticamente", title: "Sair sem guardar?", text: "Tem alterações ao design por guardar. Se sair agora, perdem-se.", stay: "Continuar a editar", saveLeave: "Guardar e sair", leave: "Sair sem guardar" }
    : { auto: "Save automatically", title: "Leave without saving?", text: "You have unsaved design changes. If you leave now, they are lost.", stay: "Keep editing", saveLeave: "Save and leave", leave: "Leave without saving" };
  const { data: pv, isLoading, isError, refetch } = useQuery({
    queryKey: ["design-menu-preview", r.id],
    queryFn: async () => {
      const [menus, cats, dishes, ratings, daily] = await Promise.all([
        supabase.from("menus").select("*").eq("restaurant_id", r.id).order("position"),
        supabase.from("categories").select("*").eq("restaurant_id", r.id).order("position"),
        supabase.from("dishes").select("*").eq("restaurant_id", r.id).eq("archived", false).order("position"),
        supabase.rpc("dish_rating_summary", { _restaurant_id: r.id }),
        supabase.from("daily_dish_days").select("dish_id").eq("restaurant_id", r.id).eq("day", venueToday(r.timezone)),
      ]);
      if (menus.error || cats.error || dishes.error) throw new Error("Menu unavailable");
      const result = { menus: (menus.data ?? []) as Row[], cats: (cats.data ?? []) as Row[], dishes: (dishes.data ?? []) as Row[], ratings: (ratings.data ?? []) as { dish_id: string; avg_stars: number }[], daily: (daily.data ?? []).map((x) => x.dish_id) };
      initialCatalog.current ??= result; return result;
    },
  });
  useEffect(() => { if (pv) initialCatalog.current ??= pv; }, [pv]);
  const change = (next: MenuDesign) => {
    const now = Date.now(); const coalesce = now - lastEdit.current < 450; lastEdit.current = now;
    setSaveError(false); setHistory((h) => recordDesign(h, { ...h.current, [target === "reservas" ? "reservas" : "menu"]: next }, coalesce));
  };
  const changeEmails = (next: EmailDesign) => {
    const now = Date.now(); const coalesce = now - lastEdit.current < 450; lastEdit.current = now;
    setSaveError(false); setHistory((h) => recordDesign(h, { ...h.current, emails: next }, coalesce));
  };
  const undo = () => { setSaveError(false); lastEdit.current = 0; setHistory(undoDesign); };
  const redo = () => { setSaveError(false); lastEdit.current = 0; setHistory(redoDesign); };
  async function upload(file: File) {
    setUploading(true);
    try { return await uploadImage(r.id, file); }
    catch { toast.error(c.savedError); return ""; }
    finally { setUploading(false); }
  }
  const content = history.current.content ?? { dishes: {}, categories: {} };
  const catalog: PreviewData = {
    menus: pv?.menus ?? [], ratings: pv?.ratings ?? [], daily: pv?.daily ?? [],
    cats: (pv?.cats ?? []).map((row) => ({ ...row, ...content.categories[row.id] })).sort((a, b) => a.position - b.position),
    dishes: [...(pv?.dishes ?? []).filter((row) => !content.created?.[row.id]), ...Object.values(content.created ?? {})].map((row) => ({ ...row, ...content.dishes[row.id] })).filter((row) => !row.archived).sort((a, b) => a.position - b.position),
  };
  function changeContent(kind: "dishes" | "categories", id: string, part: ContentPatch) {
    setSaveError(false); const now = Date.now(); const coalesce = now - lastEdit.current < 450; lastEdit.current = now;
    setHistory((h) => { const current = h.current.content ?? { dishes: {}, categories: {} }; return recordDesign(h, { ...h.current, content: { ...current, [kind]: { ...current[kind], [id]: { ...current[kind][id], ...part } } } }, coalesce); });
  }
  const actions: EditorContentActions = {
    products: catalog.dishes, categories: catalog.cats,
    onProduct: (id, part) => changeContent("dishes", id, part), onCategory: (id, part) => { if (id !== DAILY) changeContent("categories", id, part); else if (typeof part.name === "string" && target !== "reservas") change({ ...stored, text_styles: withDailyTitle(stored.text_styles, part.name) } as MenuDesign); },
    onEdit: (id) => { void save().then((ok) => { if (ok) setProductDialog(id ?? null); }); },
    onArchive: setArchiveId,
    onDuplicate: (id) => {
      const source = catalog.dishes.find((x) => x.id === id); if (!source) return;
      const { id: _id, created_at: _created, updated_at: _updated, ...row } = source;
      const uuid = crypto.randomUUID(); const clone = { ...row, id: uuid, restaurant_id: r.id, name: `${source.name} · ${ec.copied}`, position: source.position + .5, archived: false };
      lastEdit.current = 0; setSaveError(false);
      setHistory((h) => { const current = h.current.content ?? { dishes: {}, categories: {} }; return recordDesign(h, { ...h.current, content: { ...current, created: { ...current.created, [uuid]: clone } } }); });
    },
    onReorder: (kind, sourceId, targetId) => {
      const rows = kind === "product" ? catalog.dishes : catalog.cats; const source = rows.find((x) => x.id === sourceId), target = rows.find((x) => x.id === targetId);
      if (!source || !target || sourceId === targetId || (kind === "product" && (source.category_id == null || target.category_id == null))) return;
      const kindKey = kind === "product" ? "dishes" : "categories";
      const group = rows.filter((x) => kind === "product" ? x.category_id === target.category_id : x.menu_id === target.menu_id).filter((x) => x.id !== sourceId);
      group.splice(group.findIndex((x) => x.id === targetId), 0, source);
      lastEdit.current = 0; setSaveError(false);
      setHistory((h) => { const current = h.current.content ?? { dishes: {}, categories: {} }; const patches = { ...current[kindKey] };
        group.forEach((row, index) => { patches[row.id] = { ...patches[row.id], position: index, ...(kind === "product" && row.id === sourceId ? { category_id: target.category_id } : {}) }; });
        return recordDesign(h, { ...h.current, content: { ...current, [kindKey]: patches } });
      });
    },
  };
  async function save(notify = false): Promise<boolean> {
    if (savingRef.current) return false;
    if (!dirty) return true;
    savingRef.current = true; setBusy(true); const snapshot = history.current;
    try {
      const menuChanged = JSON.stringify(snapshot.menu) !== JSON.stringify(baseline.menu);
      const bookingChanged = JSON.stringify(snapshot.reservas) !== JSON.stringify(baseline.reservas);
      const emailsChanged = JSON.stringify(snapshot.emails) !== JSON.stringify(baseline.emails);
      const { booking_background_url: _bookingBackground, booking_card_style: _bookingCard, booking_time_style: _bookingTime, booking_suggested_times: _suggestedTimes, ...menuPayload } = snapshot.menu;
      const payload = {
        ...(menuChanged ? { ...menuPayload, logo_url: snapshot.menu.logo_url || null, cover_url: snapshot.menu.cover_url || null, cover_color: snapshot.menu.cover_color || null, text_styles: snapshot.menu.text_styles as never } : {}),
        ...(bookingChanged ? { booking_design: { ...(r.booking_design ?? {}), ...bookingAppearancePatch(snapshot.reservas) } as never } : {}),
        ...(emailsChanged && snapshot.emails ? { email_design: snapshot.emails as never } : {}),
      };
      const next: DesignContent = snapshot.content ?? { dishes: {}, categories: {} }, prev: DesignContent = baseline.content ?? { dishes: {}, categories: {} };
      for (const kind of ["categories", "dishes"] as const) {
        for (const id of new Set([...Object.keys(prev[kind]), ...Object.keys(next[kind])])) {
          if (next.created?.[id] || prev.created?.[id] || JSON.stringify(next[kind][id]) === JSON.stringify(prev[kind][id])) continue;
          const original = (kind === "dishes" ? initialCatalog.current?.dishes : initialCatalog.current?.cats)?.find((row) => row.id === id);
          if (!original) throw new Error("Missing original item");
          const values: Row = {};
          const nextPatch: ContentPatch = next[kind][id] ?? {};
          for (const key of new Set([...Object.keys(prev[kind][id] ?? {}), ...Object.keys(nextPatch)])) values[key] = key in nextPatch ? nextPatch[key as keyof ContentPatch] : original[key];
          if (values.name !== undefined && !values.name.trim()) throw new Error("Empty name");
          const result = await supabase.from(kind).update(values).eq("restaurant_id", r.id).eq("id", id).select("id").single();
          if (result.error) throw result.error;
        }
      }
      for (const id of new Set([...Object.keys(prev.created ?? {}), ...Object.keys(next.created ?? {})])) {
        const row = next.created?.[id];
        const before = prev.created?.[id];
        if (JSON.stringify(row) === JSON.stringify(before) && JSON.stringify(next.dishes[id]) === JSON.stringify(prev.dishes[id])) continue;
        const result = row
          ? await supabase.from("dishes").upsert({ ...row, ...next.dishes[id], archived: next.dishes[id]?.archived ?? false } as never).select("id").single()
          : await supabase.from("dishes").update({ archived: true }).eq("restaurant_id", r.id).eq("id", id).select("id").single();
        if (result.error) throw result.error;
      }
      if (menuChanged || bookingChanged || emailsChanged) {
        const { error } = await supabase.from("restaurants").update(payload).eq("id", r.id).select("id").single(); if (error) throw error;
      }
      setBaseline(snapshot); setSaveError(false);  refresh(); translateMenu(r.id);
      return true;
    } catch { setSaveError(true); if (notify) toast.error(c.savedError); return false; }
    finally { savingRef.current = false; setBusy(false); }
  }
  useEffect(() => {
    if (!autoSave || !dirty || busy || uploading || saveError) return;
    const timer = window.setTimeout(() => { void save(); }, 1400);
    return () => window.clearTimeout(timer);
  }, [history.current, baseline, busy, uploading, saveError, autoSave]);
  useEffect(() => {
    const node = workspaceRef.current; if (!node) return;
    const update = () => { const top = node.getBoundingClientRect().top; const dock = document.querySelector(".dock-bar")?.getBoundingClientRect(); const bottom = dock && dock.top > top ? window.innerHeight - dock.top + 12 : 20; node.style.setProperty("--design-height", `${Math.max(180, window.innerHeight - top - bottom)}px`); };
    const ro = new ResizeObserver(update); if (node.parentElement) ro.observe(node.parentElement); window.addEventListener("resize", update); update();
    return () => { ro.disconnect(); window.removeEventListener("resize", update); };
  }, []);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const node = event.target as HTMLElement; if (node.closest("input, textarea, [contenteditable='true']")) return;
      if (!(event.metaKey || event.ctrlKey)) return;
      if (event.key.toLowerCase() === "z") { event.preventDefault(); setSaveError(false); event.shiftKey ? redo() : undo(); }
      if (event.key.toLowerCase() === "s") { event.preventDefault(); void save(true); }
    }; window.addEventListener("keydown", keydown); return () => window.removeEventListener("keydown", keydown);
  }, [history.current, baseline]);
  /** Turning it on saves the design first; turning it off only takes the menu offline and keeps every change. */
  async function publishMenu(on: boolean) {
    if (busy || uploading || (on && !(await save(true)))) return;
    setBusy(true);
    try { const { error } = await supabase.from("restaurants").update({ published: on }).eq("id", r.id).select("id").single(); if (error) throw error; refresh(); toast.success(on ? ec.published : lang === "pt" ? "Menu não publicado" : "Menu not published"); }
    catch { toast.error(c.savedError); } finally { setBusy(false); }
  }
  return <div ref={workspaceRef} className="design-workspace creative-workspace">
    <header className="design-toolbar">
      <div className="flex min-w-0 flex-wrap items-center gap-1">
        {([["menu", UtensilsCrossed, c.menu], ["reservas", CalendarDays, c.booking], ["detail", ImageIcon, dc.detail], ["emails", Mail, mc.tab]] as const).filter(([id]) => planFeature(venuePlan ?? null, id === "reservas" ? "booking" : id === "emails" ? "takeaway" : "menus")).map(([id, Icon, label]) => <Button key={id} variant="ghost" size="sm" aria-pressed={target === id} onClick={() => { setTarget(id); lastEdit.current = 0; }}><Icon /><span>{label}</span></Button>)}
        <span className="mx-1 h-4 border-l" />
        <div className="creative-mode-switch">
          <Button variant="ghost" size="sm" aria-pressed={editing && mode === "design"} onClick={() => { setEditing(true); setMode("design"); }}><Palette /><span>{ec.design}</span></Button>
          {target !== "reservas" && target !== "emails" && <Button variant="ghost" size="sm" aria-pressed={editing && mode === "content"} onClick={() => { setEditing(true); setMode("content"); }}><FileText /><span>{ec.content}</span></Button>}
          <Button variant="ghost" size="sm" aria-pressed={!editing} onClick={() => setEditing(false)}><Eye /><span>{ec.preview}</span></Button>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <span className="editor-fab-toggle creative-publish-switch" data-active={autoSave}><Button variant="ghost" size="sm" role="switch" aria-checked={autoSave} aria-label={lc.auto} title={lc.auto} onClick={toggleAutoSave}><span>{lc.auto}</span><i aria-hidden="true" /></Button></span>
        <span className="design-save-state" aria-live="polite">{busy ? ec.saving : saveError ? ec.failed : dirty ? ec.unsaved : ec.saved}</span>
        <Button variant="ghost" size="icon" title={c.undo} aria-label={c.undo} disabled={!history.past.length || busy} onClick={undo}><Undo2 /></Button>
        <Button variant="ghost" size="icon" title={c.redo} aria-label={c.redo} disabled={!history.future.length || busy} onClick={redo}><Redo2 /></Button>
        <Button variant="ghost" size="icon" title={c.discard} aria-label={c.discard} disabled={!dirty || busy} onClick={() => { lastEdit.current = 0; setHistory((h) => recordDesign(h, baseline)); }}><RotateCcw /></Button>
        <Button size="sm" disabled={!dirty || busy || uploading} onClick={() => void save(true)}>{busy ? <Loader2 className="animate-spin" /> : <Check />}{saveError ? ec.retry : c.save}</Button>
        <span className="editor-fab-toggle creative-publish-switch" data-active={r.published === true}><Button variant="ghost" size="sm" role="switch" aria-checked={r.published === true} aria-label={ec.publish} disabled={busy || uploading} onClick={() => void publishMenu(!r.published)}><Globe /><span>{r.published ? ec.published : lang === "pt" ? "Não publicado" : "Not published"}</span><i aria-hidden="true" /></Button></span>
      </div>
    </header>
    {target === "emails" ? <EmailDesignEditor venue={r} menu={history.current.menu} value={emails} onChange={changeEmails} editing={editing} /> : target === "reservas" ? <BookingDesignEditor f={f} onChange={change} onUpload={upload} uploading={uploading} editing={editing}><BookingPreview f={f} name={r.name} logoUrl={history.current.menu.logo_url} simple={r.booking_simple_mode === true} /></BookingDesignEditor> : isError ? <div className="grid min-h-96 place-content-center gap-3 text-center"><p className="text-sm text-muted-foreground">{c.loadError}</p><Button variant="ghost" onClick={() => void refetch()}>{c.retry}</Button></div> : isLoading ? <div className="grid min-h-96 place-items-center"><Loader2 className="animate-spin text-muted-foreground" aria-label={c.loading} /></div> : <MenuVisualEditor key={target} surface={target === "detail" ? "detail" : "menu"} f={f} onChange={change} editing={editing} onUpload={upload} uploading={uploading} mode={mode} content={actions}>{target === "detail" ? <DetailPreview f={f} r={r} lang={lang} data={catalog} selected={detailProduct} onSelect={setDetailProduct} /> : <LivePreview f={f} r={r} pt={lang === "pt"} data={catalog} />}</MenuVisualEditor>}
    <AlertDialog open={leave.status === "blocked"} onOpenChange={(open) => { if (!open) leave.reset?.(); }}>
      <AlertDialogContent className="design-leave-dialog">
        <AlertDialogHeader><AlertDialogTitle>{lc.title}</AlertDialogTitle><AlertDialogDescription>{lc.text}</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{lc.stay}</AlertDialogCancel>
          <Button variant="ghost" disabled={busy} onClick={() => { void save(true).then((ok) => { if (ok) leave.proceed?.(); }); }}>{lc.saveLeave}</Button>
          <AlertDialogAction onClick={() => leave.proceed?.()}>{lc.leave}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    {productDialog !== undefined && <DishDialog dish={productDialog ? catalog.dishes.find((row) => row.id === productDialog) ?? null : null} cats={catalog.cats} restaurantId={r.id} defaultCategoryId={catalog.cats[0]?.id ?? ""} open onClose={() => setProductDialog(undefined)} onSaved={() => { initialCatalog.current = null; const empty = { dishes: {}, categories: {} }; setHistory((h) => ({ past: [], current: { ...h.current, content: empty }, future: [] })); setBaseline((b) => ({ ...b, content: empty })); void refetch(); }} />}
    <AlertDialog open={archiveId !== null} onOpenChange={(open) => { if (!open) setArchiveId(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{ec.confirmArchive}</AlertDialogTitle><AlertDialogDescription>{ec.archiveNote}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>{ec.cancel}</AlertDialogCancel><AlertDialogAction onClick={() => { if (archiveId) changeContent("dishes", archiveId, { archived: true }); setArchiveId(null); }}>{ec.archive}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}

type F = MenuDesign;
type Row = any;
type PreviewData = { menus: Row[]; cats: Row[]; dishes: Row[]; ratings: { dish_id: string; avg_stars: number }[]; daily: string[] };

/**
 * The dashboard preview renders the same components the public menu renders,
 * with the venue's real categories and dishes and the unsaved design draft.
 */
function LivePreview({ f, r, pt, data }: { f: F; r: Row; pt: boolean; data?: PreviewData }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Row | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [sel, setSel] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuId, setMenuId] = useState<string | null>(null);
  const lang: Lang = pt ? "pt" : "en";
  const u = UI[lang];
  const rr = { ...r, ...f } as Row;
  const src: PreviewData = data ?? { menus: [], cats: [], dishes: [], ratings: [], daily: [] };
  const activeMenu = src.menus.find((m) => m.id === menuId) ?? src.menus.find((m) => isMenuActive(m)) ?? src.menus[0] ?? null;
  // Today's daily dishes come first, as on the customer menu.
  const dailyDishes = activeDaily(src.dishes, src.daily);
  const cats = [...(dailyDishes.length && activeMenu ? [dailyCategory(f.text_styles, r.id, activeMenu.id) as Row] : []), ...src.cats.filter((c) => !activeMenu || c.menu_id === activeMenu.id)];
  const ql = q.trim().toLowerCase();
  const dishesOf = (cid: string) =>
    src.dishes.filter((d) => (cid === DAILY ? dailyDishes.includes(d) : d.category_id === cid) && (!ql || tr(d.name, d.name_i18n, lang).toLowerCase().includes(ql) || tr(d.description, d.description_i18n, lang).toLowerCase().includes(ql)));
  const featured = src.dishes.filter((d) => d.featured && (dailyDishes.includes(d) || cats.some((c) => c.id === d.category_id)));
  const ratingOf = (id: string) => src.ratings.find((x) => x.dish_id === id);
  const layout = layoutOf(f.template);
  const qtyOf = (id: string) => quantities[id] ?? 0;
  const add = (dish: Row) => { if (dish.available) setQuantities((p) => ({ ...p, [dish.id]: (p[dish.id] ?? 0) + 1 })); };
  const remove = (dish: Row) => setQuantities((p) => ({ ...p, [dish.id]: Math.max(0, (p[dish.id] ?? 0) - 1) }));
  if (open) return <DishDetail key={open.id} dish={open} data={{ r: rr, dishes: src.dishes, ratings: src.ratings, recs: [] }} lang={lang} onClose={() => setOpen(null)} onOpen={setOpen} onRated={() => {}} onAdd={add} qty={qtyOf(open.id)} preview />;
  const fabs = (edge: "top" | "bottom") => <FabDock preview edge={edge} styles={f.text_styles} items={{
    booking_fab: bookingFabOn(f.text_styles) ? <FabPill id="booking_fab" styles={f.text_styles} label={BOOKING_FAB_COPY[lang].label} /> : null,
    cart_fab: <FabPill id="cart_fab" styles={f.text_styles} label={FAB_COPY[lang].cartLabel} />,
  }} />;
  if (layout === "classic") {
    return (<>
      {fabs("top")}
      <PublicMenuBody
        r={rr} lang={lang} u={u}
        menus={src.menus} activeMenu={activeMenu} setMenuId={setMenuId}
        cats={cats} dishesOf={dishesOf} featured={featured}
        q={q} setQ={setQ} ql={ql}
        searchOpen={searchOpen} setSearchOpen={setSearchOpen}
        sel={sel} setSel={setSel}
        qtyOf={qtyOf} addDish={add} openDish={setOpen} ratingOf={ratingOf}
        hoursEntries={normalizeHoursEntries(rr.hours)} holiday={rr.holiday_hours != null ? normalizeHolidayHours(rr.holiday_hours) : null}
        heroH={140} changeLang={() => {}} onTrack={() => {}}
      />
      {fabs("bottom")}
    </>);
  }
  return (<>
    {fabs("top")}
    <MenuLayoutView
      layout={layout as Exclude<MenuLayout, "classic">}
      r={rr} lang={lang} cats={cats} featured={featured} dishesOf={dishesOf}
      q={q} setQ={setQ} qtyOf={qtyOf} add={add} remove={remove} open={setOpen} ratingOf={ratingOf}
      langSwitch={<MenuLanguageSwitch r={rr} lang={lang} onChange={() => {}} />} contacts={<MenuContacts r={rr} lang={lang} />} menuTabs={<MenuTabs r={rr} menus={src.menus} lang={lang} activeId={activeMenu?.id} onChange={setMenuId} />} u={u}
    />
    {fabs("bottom")}
  </>);
}

function BookingPreview({ f, name, logoUrl, simple }: { f: F; name: string; logoUrl: string; simple: boolean }) {
  const [party, setParty] = useState(2); const [date, setDate] = useState(todayStr()); const [time, setTime] = useState("");
  return <BookingAppearance f={f} name={name} logoUrl={logoUrl} onClose={() => {}}><BookingFirstStep preview styles={f.text_styles} {...(f.booking_suggested_times ? { suggestedTimes: f.booking_suggested_times } : {})} {...(f.booking_time_style ? { timeStyle: f.booking_time_style } : {})} party={party} date={date} minDate={todayStr()} {...(simple ? {} : { partyMax: 30 })} onParty={setParty} onDate={setDate} onNext={() => {}} slots={["19:00", "19:30", "20:00", "20:30", "21:00", "21:30"]} selectedTime={time} onTime={setTime} /></BookingAppearance>;
}

function DetailPreview({ f, r, lang, data, selected, onSelect }: { f: F; r: Row; lang: Lang; data: PreviewData; selected: string; onSelect: (id: string) => void }) {
  const c = useProductDetailCopy();
  const product = data.dishes.find((p) => p.id === selected) ?? data.dishes[0];
  if (!product) return <p className="p-6 text-sm">{c.noProducts}</p>;
  return <><div className="detail-product-picker"><Select value={product.id} onValueChange={onSelect}><SelectTrigger aria-label={c.product}><SelectValue /></SelectTrigger><SelectContent>{data.dishes.map((p) => <SelectItem key={p.id} value={p.id}>{tr(p.name, p.name_i18n, lang)}</SelectItem>)}</SelectContent></Select></div><DishDetail key={product.id} dish={product} data={{ r: { ...r, ...f }, dishes: data.dishes, ratings: data.ratings, recs: [] }} lang={lang} preview onClose={() => {}} onOpen={(p) => onSelect(p.id)} onRated={() => {}} /></>;
}
