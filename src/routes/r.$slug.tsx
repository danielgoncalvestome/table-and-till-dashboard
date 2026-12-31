import { pickMenuLang, uiLang, type MenuLang } from "@/lib/menu-langs";
import { takeawayEmailsOn } from "@/lib/email-design";
import { DAILY, activeDaily, dailyCategory, venueToday } from "@/lib/daily-dishes";
import { bookingRules } from "@/lib/booking-rules";
import { DishDetail } from "@/components/menu/DishDetail";
import { sanitizeGroups } from "@/lib/modifiers";
import { CalendarDays } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Phone, Instagram, Star, ChevronLeft } from "lucide-react";
import type { CartLine } from "@/lib/orders";
import { supabase } from "@/integrations/supabase/client";
import type { Lang } from "@/lib/i18n";
import { normalizeHoursEntries, normalizeHolidayHours, formatHoursEntry, DAY_NAMES } from "@/lib/venue-hours";
import { ALLERGENS, DIETARY, FONTS, layoutOf, formatPrice, getRaterId, isMenuActive, labelOf, track, tr } from "@/lib/menu";
import { TableOrdering, useOrderingVisible } from "@/components/orders/TableOrdering";
import { mediaUrl, menuText, textStyle } from "@/lib/text-styles";
import { MenuContacts, MenuLanguageSwitch, MenuTabs } from "@/components/menu/MenuPublicControls";
import { MenuLayoutView } from "@/components/menu/MenuLayouts";
import { MenuBookingFab } from "@/components/menu/MenuBookingFab";
import { FabDock } from "@/components/menu/MenuFabs";
import { bookingFabOn } from "@/lib/menu-design";
import { GoogleG, PublicMenuBody, UI, noEuro } from "@/components/menu/PublicMenuBody";

const HERO_H = 140;

export const Route = createFileRoute("/r/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `Menu — ${params.slug} · Crumb` },
      { name: "description", content: "Menu digital no Crumb." },
      { property: "og:title", content: `Menu digital · Crumb` },
      { property: "og:description", content: "Veja o menu, preços, alergénios e recomendações." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MenuRoute,
});

async function loadMenu(slug: string) {
  const { data: r } = await supabase.from("restaurants").select("*").eq("slug", slug).maybeSingle(); // RLS: anon sees published only; members can preview drafts
  if (!r) return null;
  const today = venueToday(bookingRules(r.booking_rules).timezone ?? r.timezone);
  const [menus, cats, dishes, recs, ratings, daily, booking] = await Promise.all([
    supabase.from("menus").select("*").eq("restaurant_id", r.id).eq("published", true).order("position"),
    supabase.from("categories").select("*").eq("restaurant_id", r.id).order("position"),
    supabase.from("dishes").select("*").eq("restaurant_id", r.id).eq("archived", false).order("position"),
    supabase.from("recommendations").select("*").eq("restaurant_id", r.id),
    supabase.rpc("dish_rating_summary", { _restaurant_id: r.id }),
    supabase.from("daily_dish_days").select("dish_id").eq("restaurant_id", r.id).eq("day", today),
    supabase.rpc("public_booking_info", { _slug: slug }),
  ]);
  return { r: { ...r, booking_enabled: r.booking_enabled && !!booking.data?.length }, menus: menus.data ?? [], cats: cats.data ?? [], dishes: dishes.data ?? [], recs: recs.data ?? [], ratings: ratings.data ?? [], daily: (daily.data ?? []).map((x) => x.dish_id) };
}
type Data = NonNullable<Awaited<ReturnType<typeof loadMenu>>>;
type Dish = Data["dishes"][number];

function MenuRoute() { const { slug } = Route.useParams(); return <PublicMenu slug={slug} />; }

export function PublicMenu({ slug }: { slug: string }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["public-menu", slug], queryFn: () => loadMenu(slug), refetchInterval: 60_000 });
  const [lang, setLang] = useState<MenuLang>("pt");
  const [menuId, setMenuId] = useState<string | null>(null);
  const heroH = HERO_H;
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [open, setOpen] = useState<Dish | null>(null);
  const tracked = useRef(false);

  useEffect(() => {
    if (!data) return;
    const pick = pickMenuLang(localStorage.getItem("mt-menu-lang"), navigator.language);
    setLang(pick);
    if (!tracked.current) {
      tracked.current = true;
      const src = new URLSearchParams(window.location.search).get("src") ?? undefined;
      track(data.r.id, "menu_view", { lang: pick, ...(src ? { source: src } : {}) });
    }
  }, [data]);

  useEffect(() => {
    const bg = data?.r.background_color;
    if (!bg) return;
    const html = document.documentElement, body = document.body;
    const prev = { h: html.style.backgroundColor, b: body.style.backgroundColor };
    html.style.backgroundColor = bg;
    body.style.backgroundColor = bg;
    let meta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
    const created = !meta;
    const prevMeta = meta?.content;
    if (!meta) { meta = document.createElement("meta"); meta.name = "theme-color"; document.head.appendChild(meta); }
    meta.content = bg;
    return () => {
      html.style.backgroundColor = prev.h;
      body.style.backgroundColor = prev.b;
      if (created) meta?.remove(); else if (meta && prevMeta != null) meta.content = prevMeta;
    };
  }, [data?.r.background_color]);

  const activeMenu = useMemo(() => {
    if (!data) return null;
    if (menuId) return data.menus.find((m) => m.id === menuId) ?? null;
    return data.menus.find((m) => isMenuActive(m)) ?? data.menus[0] ?? null;
  }, [data, menuId]);

  useEffect(() => {
    if (!q || !data) return;
    const h = setTimeout(() => track(data.r.id, "search", { query: q, lang }), 900);
    return () => clearTimeout(h);
  }, [q, data, lang]);

  const ordering = useOrderingVisible(slug);

  if (isLoading) return <div className="grid min-h-screen place-items-center text-muted-foreground">…</div>;
  if (!data) return <div className="grid min-h-screen place-items-center px-6 text-center text-muted-foreground">{UI.pt.notFound} / {UI.en.notFound}</div>;

  const { r } = data;
  const u = UI[lang];
  const hoursEntries = normalizeHoursEntries(r.hours); const holiday = r.holiday_hours != null ? normalizeHolidayHours(r.holiday_hours) : null;
  const font = FONTS.find((f) => f.id === r.font)?.css ?? FONTS[0].css;
  const style = { "--m-primary": r.primary_color, "--m-bg": r.background_color, "--m-accent": r.accent_color, "--m-font": font } as React.CSSProperties;
  const ratingOf = (id: string) => data.ratings.find((x) => x.dish_id === id);
  // Today's daily dishes sit in a stand-in category at the top of the menu.
  const dailyDishes = activeDaily(data.dishes, data.daily);
  const dailyCat = dailyDishes.length && activeMenu ? [dailyCategory(r.text_styles, r.id, activeMenu.id)] : [];
  const cats = [...dailyCat, ...data.cats.filter((c) => c.menu_id === activeMenu?.id)];
  const ql = q.trim().toLowerCase();
  const dishesOf = (cid: string) =>
    data.dishes.filter((d) => (cid === DAILY ? dailyDishes.includes(d) : d.category_id === cid) && (!ql || tr(d.name, d.name_i18n, lang).toLowerCase().includes(ql) || tr(d.description, d.description_i18n, lang).toLowerCase().includes(ql)));
  const featured = data.dishes.filter((d) => d.featured && (dailyDishes.includes(d) || cats.some((c) => c.id === d.category_id)));

  const qtyOf = (id: string) => cart.filter((l) => l.dish_id === id).reduce((a, l) => a + l.qty, 0);
  function addDish(d: Dish) {
    setCart((c) => {
      const i = c.findIndex((l) => l.dish_id === d.id);
      if (i < 0) return [...c, { dish_id: d.id, name: tr(d.name, d.name_i18n, lang), price: Number(d.promo_price ?? d.price), qty: 1, note: "" }];
      const n = [...c]; const current = n[i]; if (!current) return c; n[i] = { ...current, qty: current.qty + 1 }; return n;
    });
  }

  function removeDish(d: Dish) {
    setCart((c) => c.flatMap((l) => (l.dish_id !== d.id ? [l] : l.qty > 1 ? [{ ...l, qty: l.qty - 1 }] : [])));
  }

  function openDish(d: Dish) {
    setOpen(d);
    track(r.id, "dish_view", { dish_id: d.id, lang });
    data?.recs.filter((x) => x.dish_id === d.id).forEach((x) => track(r.id, "rec_impression", { dish_id: x.recommended_dish_id, lang }));
  }
  function changeLang(l: MenuLang) {
    setLang(l);
    localStorage.setItem("mt-menu-lang", l);
    track(r.id, "language_change", { lang: l });
  }

  const layout = layoutOf(r.template);
  const contacts = <MenuContacts r={r} lang={lang} onTrack={(event) => track(r.id, event, { lang })} />;
  const langSwitch = <MenuLanguageSwitch r={r} lang={lang} onChange={changeLang} />;
  const menuTabs = <MenuTabs r={r} menus={data.menus} lang={lang} {...(activeMenu?.id ? { activeId: activeMenu.id } : {})} onChange={setMenuId} />;

  return (
    <div style={style} data-ordering={ordering} className="public-menu min-h-screen bg-[var(--m-bg)] text-[var(--m-primary)] antialiased">
      {r.is_demo && <div className="bg-[var(--m-primary)] py-1.5 text-center text-xs text-[var(--m-bg)]">{u.demo}</div>}
      {layout !== "classic" ? (
        <MenuLayoutView layout={layout} r={r} lang={lang} cats={cats} featured={featured} dishesOf={dishesOf} q={q} setQ={setQ} qtyOf={qtyOf} add={addDish} remove={removeDish} open={openDish} ratingOf={ratingOf} langSwitch={langSwitch} contacts={contacts} menuTabs={menuTabs} u={u} />
      ) : (
        <PublicMenuBody
          r={r} lang={lang} u={u}
          menus={data.menus} activeMenu={activeMenu} setMenuId={setMenuId}
          cats={cats} dishesOf={dishesOf} featured={featured}
          q={q} setQ={setQ} ql={ql}
          searchOpen={searchOpen} setSearchOpen={setSearchOpen}
          sel={sel} setSel={setSel}
          qtyOf={qtyOf} addDish={addDish} openDish={openDish} ratingOf={ratingOf}
          hoursEntries={hoursEntries} holiday={holiday} heroH={heroH}
          changeLang={changeLang} onTrack={(e, x) => track(r.id, e, x)}
        />
      )}

      <FabDock styles={r.text_styles} items={{
        booking_fab: r.booking_enabled && bookingFabOn(r.text_styles) ? <MenuBookingFab slug={slug} lang={uiLang(lang)} styles={r.text_styles} /> : null,
        cart_fab: !ordering ? null : <TableOrdering slug={slug} options={r.order_options} cart={cart} setCart={setCart} lang={uiLang(lang)} style={style} styles={r.text_styles} askEmail={takeawayEmailsOn(r.email_design)} />,
      }} />
      {open && (
        <div style={style} className="fixed inset-0 z-50 overflow-y-auto bg-[var(--m-bg)] text-[var(--m-primary)]" role="dialog" aria-modal="true">
          <DishDetail key={open.id} dish={open} data={data} lang={lang} {...(ordering ? { onAdd: addDish } : {})} qty={qtyOf(open.id)} onClose={() => setOpen(null)} onOpen={(d) => { track(r.id, "rec_click", { dish_id: d.id, lang }); openDish(d); }} onRated={() => qc.invalidateQueries({ queryKey: ["public-menu", slug] })} />
        </div>
      )}
    </div>
  );
}

