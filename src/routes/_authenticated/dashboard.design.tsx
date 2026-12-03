import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { CalendarDays, Check, Eye, Loader2, Pencil, Redo2, RotateCcw, Undo2, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MenuContacts, MenuLanguageSwitch, MenuTabs } from "@/components/menu/MenuPublicControls";
import { MenuLayoutView } from "@/components/menu/MenuLayouts";
import { PublicMenuBody, UI } from "@/components/menu/PublicMenuBody";
import { MenuVisualEditor } from "@/components/menu/MenuVisualEditor";
import { BookingAppearance, BookingFirstStep } from "@/components/menu/BookingAppearance";
import { BookingDesignEditor } from "@/components/menu/BookingDesignEditor";
import { bookingAppearance, bookingAppearancePatch } from "@/lib/booking-design";
import { normalizeHolidayHours, normalizeHoursEntries } from "@/lib/venue-hours";
import { supabase } from "@/integrations/supabase/client";
import { useI18n, useVisualDesignCopy, type Lang } from "@/lib/i18n";
import { useRestaurant } from "@/lib/restaurant";
import { isMenuActive, layoutOf, tr, uploadImage, type MenuLayout } from "@/lib/menu";
import { recordDesign, undoDesign, redoDesign, type DesignHistory, type MenuDesign } from "@/lib/menu-design";
import { todayStr } from "@/lib/reservations";

export const Route = createFileRoute("/_authenticated/dashboard/design")({ head: () => ({ meta: [{ title: "Editor visual do menu — Crumb" }, { name: "description", content: "Personalize o seu menu digital diretamente na pré-visualização." }, { property: "og:title", content: "Editor visual do menu — Crumb" }, { property: "og:description", content: "Edite cores, textos, imagens e disposição do seu menu digital." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }), component: Design });

function Design() {
  const { restaurant, refresh } = useRestaurant();
  return <DesignWorkspace key={restaurant.id} r={restaurant} refresh={refresh} />;
}

function DesignWorkspace({ r, refresh }: { r: Row; refresh: () => void }) {
  const { lang } = useI18n(); const c = useVisualDesignCopy();
  const [target, setTarget] = useState<"menu" | "reservas">("menu");
  const [editing, setEditing] = useState(true);
  const initial = useMemo(() => {
    const menu: MenuDesign = { primary_color: r.primary_color, background_color: r.background_color, accent_color: r.accent_color, font: r.font, template: r.template, logo_url: r.logo_url ?? "", cover_url: r.cover_url ?? "", cover_color: r.cover_color ?? "", text_styles: r.text_styles ?? {} };
    return { menu, reservas: bookingAppearance(r.booking_design) };
  }, []);
  const [baseline, setBaseline] = useState(initial);
  const [history, setHistory] = useState<DesignHistory>({ past: [], current: initial, future: [] });
  const lastEdit = useRef(0);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const f = history.current[target];
  const dirty = JSON.stringify(history.current) !== JSON.stringify(baseline);
  const { data: pv, isLoading, isError, refetch } = useQuery({
    queryKey: ["design-menu-preview", r.id],
    queryFn: async () => {
      const [menus, cats, dishes, ratings] = await Promise.all([
        supabase.from("menus").select("*").eq("restaurant_id", r.id).order("position"),
        supabase.from("categories").select("*").eq("restaurant_id", r.id).order("position"),
        supabase.from("dishes").select("*").eq("restaurant_id", r.id).eq("archived", false).order("position"),
        supabase.rpc("dish_rating_summary", { _restaurant_id: r.id }),
      ]);
      if (menus.error || cats.error || dishes.error) throw new Error("Menu unavailable");
      return { menus: (menus.data ?? []) as Row[], cats: (cats.data ?? []) as Row[], dishes: (dishes.data ?? []) as Row[], ratings: (ratings.data ?? []) as { dish_id: string; avg_stars: number }[] };
    },
  });
  const change = (next: MenuDesign) => {
    const now = Date.now(); const coalesce = now - lastEdit.current < 450; lastEdit.current = now;
    setHistory((h) => recordDesign(h, { ...h.current, [target]: next }, coalesce));
  };
  const undo = () => { lastEdit.current = 0; setHistory(undoDesign); };
  const redo = () => { lastEdit.current = 0; setHistory(redoDesign); };
  async function upload(file: File) {
    setUploading(true);
    try { return await uploadImage(r.id, file); }
    catch { toast.error(c.savedError); return ""; }
    finally { setUploading(false); }
  }
  async function save() {
    setBusy(true); const snapshot = history.current;
    try {
      const menuChanged = JSON.stringify(snapshot.menu) !== JSON.stringify(baseline.menu);
      const bookingChanged = JSON.stringify(snapshot.reservas) !== JSON.stringify(baseline.reservas);
      const { booking_background_url: _bookingBackground, booking_card_style: _bookingCard, booking_time_style: _bookingTime, ...menuPayload } = snapshot.menu;
      const payload = {
        ...(menuChanged ? { ...menuPayload, logo_url: snapshot.menu.logo_url || null, cover_url: snapshot.menu.cover_url || null, cover_color: snapshot.menu.cover_color || null, text_styles: snapshot.menu.text_styles as never } : {}),
        ...(bookingChanged ? { booking_design: { ...(r.booking_design ?? {}), ...bookingAppearancePatch(snapshot.reservas) } as never } : {}),
      };
      const { error } = await supabase.from("restaurants").update(payload).eq("id", r.id);
      if (error) throw error;
      setBaseline(snapshot); toast.success(c.saved); refresh();
    } catch { toast.error(c.savedError); }
    finally { setBusy(false); }
  }
  return <div className="design-workspace">
    <header className="design-toolbar">
      <div className="flex min-w-0 flex-wrap items-center gap-1">
        {([["menu", UtensilsCrossed, c.menu], ["reservas", CalendarDays, c.booking]] as const).map(([id, Icon, label]) => <Button key={id} variant="ghost" size="sm" aria-pressed={target === id} onClick={() => { setTarget(id); lastEdit.current = 0; }}><Icon /><span>{label}</span></Button>)}
        <span className="mx-1 h-4 border-l" />
        <Button variant="ghost" size="icon" title={editing ? c.preview : c.edit} aria-label={editing ? c.preview : c.edit} aria-pressed={!editing} onClick={() => setEditing(!editing)}>{editing ? <Eye /> : <Pencil />}</Button>
      </div>
      <div className="flex items-center gap-1">
        <span className="design-save-state" aria-live="polite">{dirty ? c.unsaved : c.saved}</span>
        <Button variant="ghost" size="icon" title={c.undo} aria-label={c.undo} disabled={!history.past.length || busy} onClick={undo}><Undo2 /></Button>
        <Button variant="ghost" size="icon" title={c.redo} aria-label={c.redo} disabled={!history.future.length || busy} onClick={redo}><Redo2 /></Button>
        <Button variant="ghost" size="icon" title={c.discard} aria-label={c.discard} disabled={!dirty || busy} onClick={() => { lastEdit.current = 0; setHistory((h) => recordDesign(h, baseline)); }}><RotateCcw /></Button>
        <Button size="sm" disabled={!dirty || busy || uploading} onClick={save}>{busy ? <Loader2 className="animate-spin" /> : <Check />}{busy ? c.saving : c.save}</Button>
      </div>
    </header>
    {target === "reservas" ? <BookingDesignEditor f={f} onChange={change} onUpload={upload} uploading={uploading} editing={editing}><BookingPreview f={f} name={r.name} simple={r.booking_simple_mode === true} /></BookingDesignEditor> : isError ? <div className="grid min-h-96 place-content-center gap-3 text-center"><p className="text-sm text-muted-foreground">{c.loadError}</p><Button variant="ghost" onClick={() => void refetch()}>{c.retry}</Button></div> : isLoading ? <div className="grid min-h-96 place-items-center"><Loader2 className="animate-spin text-muted-foreground" aria-label={c.loading} /></div> : <MenuVisualEditor key={target} f={f} onChange={change} editing={editing} onUpload={upload} uploading={uploading}><LivePreview f={f} r={r} pt={lang === "pt"} data={pv} /></MenuVisualEditor>}
  </div>;
}

type F = MenuDesign;
type Row = any;
type PreviewData = { menus: Row[]; cats: Row[]; dishes: Row[]; ratings: { dish_id: string; avg_stars: number }[] };

/** Sample content used only when the venue has no dishes yet, so the models stay visible. */
const SAMPLE_CATS: Row[] = [
  { id: "c1", name: "Entradas", name_i18n: { en: "Starters" } },
  { id: "c2", name: "Produtos", name_i18n: { en: "Mains" } },
  { id: "c3", name: "Sobremesas", name_i18n: { en: "Desserts" } },
];

const SAMPLE_DISHES: Row[] = [
  { id: "s1", category_id: "c1", name: "Bruschetta", name_i18n: { en: "Bruschetta" }, description: "Tomate, manjericão e azeite", description_i18n: { en: "Tomato, basil, olive oil" }, price: 7.5, available: true, image_url: "", featured: true },
  { id: "s2", category_id: "c1", name: "Burrata", name_i18n: { en: "Burrata" }, description: "Rúcula e pesto", description_i18n: { en: "Rocket and pesto" }, price: 11, promo_price: 9.5, available: true, image_url: "", featured: true },
  { id: "s3", category_id: "c2", name: "Polvo à Lagareiro", name_i18n: { en: "Octopus" }, description: "Batata a murro e grelos", description_i18n: { en: "Crushed potatoes and greens" }, price: 14.5, available: true, image_url: "", featured: true },
  { id: "s4", category_id: "c1", name: "Croquetes", name_i18n: { en: "Croquettes" }, description: "Com mostarda", description_i18n: { en: "With mustard" }, price: 5, available: false, image_url: "" },
  { id: "s5", category_id: "c2", name: "Arroz de marisco", name_i18n: { en: "Seafood rice" }, description: "Para duas pessoas", description_i18n: { en: "For two people" }, price: 16.5, available: true, image_url: "" },
  { id: "s6", category_id: "c3", name: "Pastel de nata", name_i18n: { en: "Custard tart" }, description: "Com canela", description_i18n: { en: "With cinnamon" }, price: 2.5, available: true, image_url: "" },
];

/**
 * The dashboard preview renders the same components the public menu renders,
 * with the venue's real categories and dishes and the unsaved design draft.
 */
function LivePreview({ f, r, pt, data }: { f: F; r: Row; pt: boolean; data?: PreviewData }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuId, setMenuId] = useState<string | null>(null);
  const lang: Lang = pt ? "pt" : "en";
  const u = UI[lang];
  const rr = { ...r, ...f } as Row;
  const src: PreviewData = data && data.dishes.length ? data : { menus: [], cats: SAMPLE_CATS, dishes: SAMPLE_DISHES, ratings: [] };
  const activeMenu = src.menus.find((m) => m.id === menuId) ?? src.menus.find((m) => isMenuActive(m)) ?? src.menus[0] ?? null;
  const cats = src.cats.filter((c) => c.menu_id === activeMenu?.id);
  const ql = q.trim().toLowerCase();
  const dishesOf = (cid: string) =>
    src.dishes.filter((d) => d.category_id === cid && (!ql || tr(d.name, d.name_i18n, lang).toLowerCase().includes(ql) || tr(d.description, d.description_i18n, lang).toLowerCase().includes(ql)));
  const featured = src.dishes.filter((d) => d.featured && cats.some((c) => c.id === d.category_id));
  const ratingOf = (id: string) => src.ratings.find((x) => x.dish_id === id);
  const layout = layoutOf(f.template);
  if (layout === "classic") {
    return (
      <PublicMenuBody
        r={rr} lang={lang} u={u}
        menus={src.menus} activeMenu={activeMenu} setMenuId={setMenuId}
        cats={cats} dishesOf={dishesOf} featured={featured}
        q={q} setQ={setQ} ql={ql}
        searchOpen={searchOpen} setSearchOpen={setSearchOpen}
        sel={sel} setSel={setSel}
        qtyOf={() => 0} addDish={() => {}} openDish={() => {}} ratingOf={ratingOf}
        hoursEntries={normalizeHoursEntries(rr.hours)} holiday={rr.holiday_hours != null ? normalizeHolidayHours(rr.holiday_hours) : null}
        heroH={140} changeLang={() => {}} onTrack={() => {}}
      />
    );
  }
  return (
    <MenuLayoutView
      layout={layout as Exclude<MenuLayout, "classic">}
      r={rr} lang={lang} cats={cats} featured={featured} dishesOf={dishesOf}
      q={q} setQ={setQ} qtyOf={() => 0} add={() => {}} remove={() => {}} open={() => {}} ratingOf={ratingOf}
      langSwitch={<MenuLanguageSwitch r={rr} lang={lang} onChange={() => {}} />} contacts={<MenuContacts r={rr} lang={lang} />} menuTabs={<MenuTabs r={rr} menus={src.menus} lang={lang} activeId={activeMenu?.id} onChange={setMenuId} />} u={u}
    />
  );
}

function BookingPreview({ f, name, simple }: { f: F; name: string; simple: boolean }) {
  const [party, setParty] = useState(2); const [date, setDate] = useState(todayStr()); const [time, setTime] = useState("20:00");
  return <BookingAppearance f={f} name={name} onClose={() => {}}><BookingFirstStep preview timeStyle={f.booking_time_style} party={party} date={date} minDate={todayStr()} partyMax={simple ? undefined : 30} onParty={setParty} onDate={setDate} onNext={() => {}} slots={["19:00", "19:30", "20:00", "20:30", "21:00", "21:30"]} selectedTime={time} onTime={setTime} /></BookingAppearance>;
}
