import { useVenuePlan } from "@/lib/use-plans";
import { planFeature } from "@/lib/billing-rules";
import {
  IconDashboard,
  IconReservas,
  IconSalas,
  IconPedidos,
  IconMenus,
  IconDesign,
  IconAnalise,
  IconIntelligence,
  IconDefinicoes,
} from "@/components/dash/DockIcons";
import { AlertDot, useAdminAlerts } from "@/hooks/use-admin-alerts";
import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { HelpButton } from "@/components/dash/HelpButton";
import { useEffect, useState, type ComponentType } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BookOpen,
  BarChart3,
  Brain,
  ChefHat,
  Palette,
  Users,
  CreditCard,
  LifeBuoy,
  CalendarDays,
  CalendarPlus,
  ExternalLink,
  LogOut,
  Shield,
  Menu as MenuIcon,
  ClipboardList,
  UtensilsCrossed,
  LayoutGrid,
  ChevronsUpDown,
  PanelLeftClose,
  PanelLeftOpen,
  Gauge,
  Globe,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NewVenueWizard } from "@/components/dash/NewVenueWizard";
import { AnnouncementPopup } from "@/components/announce/AnnouncementPopup";
import { Logo } from "@/components/site/SiteLayout";
import crumbIcon from "@/assets/crumb-mark.png.asset.json";
import crumbIconLight from "@/assets/crumb-mark-light.png.asset.json";
import { LangSwitch, useI18n } from "@/lib/i18n";
import { RestaurantProvider, audit, useIsAdmin, useMyRestaurants } from "@/lib/restaurant";
import { supabase } from "@/integrations/supabase/client";
import { slugify } from "@/lib/menu";
import { ThemeToggle, usePanelTheme } from "@/lib/panel-theme";
import { canAccess, type Permission } from "@/lib/team-rules";
import { isResSection, resSectionsFor, type ResSection } from "@/lib/reservation-sections";
import { useBookingRealtime } from "@/lib/booking-realtime";
import { useLocation, useRouterState } from "@tanstack/react-router";
import { SystemControls } from "@/components/dash/SystemControls";
import { NotificationProvider } from "@/components/dash/NotificationProvider";
import { NotificationCenter } from "@/components/dash/NotificationCenter";
import { DashboardCustomizationProvider } from "@/components/dash/DashboardCustomization";
import {
  DashboardEditControl,
  DockConfigurator,
  DockMiniConfigurator,
  DockQuickActions,
  AddWidgetsButton,
} from "@/components/dash/DockQuickActions";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Painel — Crumb" },
      { name: "description", content: "Gira os espaços da sua conta Crumb." },
      { property: "og:title", content: "Painel — Crumb" },
      { property: "og:description", content: "Gira os espaços da sua conta Crumb." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardLayout,
});

function DashboardLayout() {
  const { t, lang } = useI18n();
  const { dark } = usePanelTheme();
  const [logoUnavailable, setLogoUnavailable] = useState(false);
  const { data: mine, isLoading } = useMyRestaurants();
  const { data: isAdmin } = useIsAdmin();
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [mobilePageActions, setMobilePageActions] = useState(false);
  const [collapsed, setCollapsed] = useState(true);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  useEffect(() => {
    setCollapsed(localStorage.getItem("crumb-nav-style") !== "sidebar");
  }, []);
  const toggleCollapsed = () =>
    setCollapsed((v) => {
      localStorage.setItem("crumb-nav-style", v ? "sidebar" : "dock");
      return !v;
    });
  const navigate = useNavigate();
  const path = useLocation({ select: (l) => l.pathname });
  // The page on screen. `path` already names the destination while it loads, so keying the
  // content on it would replay the current page's entrance before the new page arrives.
  const shownPath = useRouterState({ select: (s) => s.matches[s.matches.length - 1]?.pathname ?? s.location.pathname });
  const resSearch = useLocation({ select: (l) => l.search as Record<string, unknown> });
  const qc = useQueryClient();

  const { data: extra } = useQuery({
    queryKey: ["admin-managed", currentId],
    enabled: !!isAdmin && !!currentId && !!mine && !mine.some((r) => r.id === currentId),
    queryFn: async () =>
      currentId
        ? (await supabase.from("restaurants").select("*").eq("id", currentId).maybeSingle()).data
        : null,
  });
  const { data: pendingCount } = useQuery({ queryKey: ["pending-reservations-count", currentId], enabled: !!currentId, queryFn: async () => currentId ? (await supabase.from("reservations").select("id", { count: "exact", head: true }).eq("restaurant_id", currentId).eq("status", "pending")).count ?? 0 : 0 });
  const list = extra ? [...(mine ?? []), { role: "owner" as const, ...extra }] : mine;
  const current = list?.find((r) => r.id === currentId) ?? list?.[0];
  const venuePlan = useVenuePlan(current?.id);
  useBookingRealtime(current?.slug ?? "", current?.id);

  useEffect(() => {
    const saved = localStorage.getItem("mt-current-restaurant");
    if (saved) setCurrentId(saved);
  }, []);

  if (isLoading)
    return (
      <div className="grid min-h-screen place-items-center text-muted-foreground">
        {t("common.loading")}
      </div>
    );
  if (!list || list.length === 0) return <Onboarding />;
  if (!current) return <Onboarding />;

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const allNav = [
    {
      group: "Operação",
      to: "/dashboard/reservations",
      icon: CalendarDays,
      label: t("dash.reservations"),
      perm: "reservations",
    },
    {
      group: "Operação",
      to: "/dashboard/room",
      icon: LayoutGrid,
      label: "Salas",
      perm: "reservations",
    },
    {
      group: "Operação",
      to: "/dashboard/orders",
      icon: ChefHat,
      label: t("dash.orders"),
      perm: "orders",
    },
    {
      group: "Menu",
      to: "/dashboard/menus",
      icon: BookOpen,
      label: t("dash.menus"),
      perm: "menus",
    },
    {
      group: "Menu",
      to: "/dashboard/design",
      icon: Palette,
      label: t("dash.design"),
      perm: "design",
    },
    {
      group: "Análise",
      to: "/dashboard/analytics",
      icon: BarChart3,
      label: t("dash.analytics"),
      perm: "analytics",
    },
    {
      group: "Análise",
      to: "/dashboard/intelligence",
      icon: Brain,
      label: "Menu Intelligence",
      perm: "analytics",
    },
  ] as const;
  const perms = (current as { permissions?: Record<string, boolean> }).permissions;
  const allowed = (perm?: string) =>
    !perm || (canAccess(current.role, perms, perm as Permission | "team" | "subscription") && planFeature(venuePlan.data ?? null, perm));
  async function publish() {
    if (!current || publishing || !allowed("settings")) return;
    setPublishing(true);
    try {
      const { data, error } = await supabase.from("restaurants")
        .update({ published: true }).eq("id", current.id).select("id").single();
      if (error || !data) throw error ?? new Error("Publication failed");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["my-restaurants"] }),
        qc.invalidateQueries({ queryKey: ["admin-managed"] }),
      ]);
      setPublishOpen(false);
      toast.success(t("dash.published"));
      await audit("restaurant.publish", current.id);
    } catch {
      toast.error(t("common.error"));
    } finally {
      setPublishing(false);
    }
  }
  const nav = allNav.filter((n) => !(current.booking_simple_mode && n.to === '/dashboard/room') && allowed("perm" in n ? n.perm : undefined));
  const groups = [...new Set(nav.map((n) => n.group))];
  const topItem = {
    to: "/dashboard",
    icon: Gauge,
    label: t("dash.overview"),
    exact: true,
  } as const;
  const blocked = allNav.find(
    (n) => "perm" in n && !allowed(n.perm) && (path === n.to || path.startsWith(n.to + "/")),
  );
  const active = [...nav, topItem]
    .reverse()
    .find((n) =>
      "exact" in n
        ? path === n.to || path === n.to + "/"
        : path === n.to || path.startsWith(n.to + "/"),
    );
  const mini = collapsed;

  const imgOf: Record<string, ComponentType<{ className?: string }>> = {
    "/dashboard": IconDashboard,
    "/dashboard/reservations": IconReservas,
    "/dashboard/room": IconSalas,
    "/dashboard/orders": IconPedidos,
    "/dashboard/menus": IconMenus,
    "/dashboard/design": IconDesign,
    "/dashboard/analytics": IconAnalise,
    "/dashboard/intelligence": IconIntelligence,
    "/dashboard/manage": IconDefinicoes,
  };
  const DockImg = ({ to, className }: { to: string; className?: string | undefined }) => {
    const C = imgOf[to];
    return C ? <C className={className ?? ""} /> : null;
  };
  const settingsItem = { to: "/dashboard/manage", label: "Definições" } as const;
  const dockItems = [
    { to: topItem.to, label: topItem.label },
    ...nav.map((n) => ({ to: n.to, label: n.label })),
    settingsItem,
  ];
  const isActive = (to: string) =>
    to === "/dashboard"
      ? path === to || path === to + "/"
      : path === to || path.startsWith(to + "/");
  const rowCls =
    "flex w-full items-center gap-2.5 rounded-md px-2.5 py-[5px] text-[13px] text-sidebar-foreground/85 transition-colors hover:bg-foreground/[0.06]";
  const activeCls = "font-medium text-foreground";

  const sidebar = (isMobile: boolean) => (
    <aside className="panel-sidebar panel-sidebar-frost flex h-full flex-col">
      {list.length > 1 && (
        <div className="relative mx-3 mt-4">
          <select
            aria-label="Espaço"
            className="w-full cursor-pointer appearance-none truncate rounded-md bg-transparent py-1 pl-2 pr-6 text-[13px] font-semibold hover:bg-foreground/[0.06]"
            value={current.id}
            onChange={(e) => {
              localStorage.setItem("mt-current-restaurant", e.target.value);
              setCurrentId(e.target.value);
            }}
          >
            {list.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <ChevronsUpDown className="pointer-events-none absolute right-1.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        </div>
      )}
      <nav className="flex-1 overflow-y-auto px-3 pb-3 pt-5">
        <Link
          to={topItem.to}
          onClick={() => setMobileNav(false)}
          activeOptions={{ exact: true }}
          className={rowCls}
          activeProps={{ className: activeCls }}
        >
          <DockImg to={topItem.to} className="h-5 w-5 shrink-0" />
          <span className="truncate">{topItem.label}</span>
        </Link>
        {groups.map((g) => (
          <div key={g} className="mt-4">
            <p className="px-2.5 pb-1 text-[11px] font-semibold text-muted-foreground/80">{g}</p>
            {nav
              .filter((n) => n.group === g)
              .map((n) => (
                <Link
                  key={n.to}
                  to={n.to}
                  onClick={() => setMobileNav(false)}
                  className={rowCls}
                  activeProps={{ className: activeCls }}
                >
                  <DockImg to={n.to} className="h-5 w-5 shrink-0" />
                  <span className="truncate">{n.label}</span>
                </Link>
              ))}
          </div>
        ))}
        <div className="mt-4">
          <p className="px-2.5 pb-1 text-[11px] font-semibold text-muted-foreground/80">Conta</p>
          <Link
            to="/dashboard/manage"
            search={{}}
            onClick={() => setMobileNav(false)}
            className={rowCls}
            activeProps={{ className: activeCls }}
          >
            <IconDefinicoes className="h-5 w-5 shrink-0" />
            <span className="truncate">{settingsItem.label}</span>
          </Link>
          {isAdmin && (
            <Link to="/admin" className={rowCls}>
              <Shield className="h-5 w-5 shrink-0 p-0.5 text-muted-foreground" />
              <span className="truncate">{t("dash.admin")}</span>
              <AdminBadge />
            </Link>
          )}
        </div>
      </nav>
      <div className="flex items-center gap-0.5 border-t border-sidebar-border px-3 py-2">
        <SystemControls
          variant="list"
          onSignOut={signOut}
          dockActive={mini}
          onCollapse={() => {
            if (isMobile) setMobileNav(false);
            toggleCollapsed();
          }}
        />
      </div>
    </aside>
  );

  const dock = (
    <div className="dock-wrap group/dock fixed inset-x-0 bottom-3 z-40 flex justify-center pointer-events-none">
      <div className="relative pointer-events-auto">
        <div className="dock-mini dock-system-controls absolute -top-10 right-1 flex items-center gap-0.5 rounded-full px-1.5 py-1 opacity-0 transition-opacity duration-200 group-hover/dock:opacity-100 focus-within:opacity-100">
          <SystemControls variant="mini" onSignOut={signOut} onCollapse={toggleCollapsed} />
          <DockMiniConfigurator />
        </div>
        <nav
          aria-label="Navegação"
          className="dock-bar flex max-w-[calc(100vw-1.5rem)] items-center rounded-[22px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {dockItems.map((d) => (
            <Button
              variant="ghost"
              key={d.to}
              type="button"
              onClick={() => navigate({ to: d.to as "/dashboard" })}
              title={d.label}
              aria-label={d.label}
              className="dock-item relative !h-auto !p-0 flex flex-col items-center"
            >
              <DockImg to={d.to} className="h-12 w-12" />
              <span
                className={`mt-0.5 h-1 w-1 rounded-full ${isActive(d.to) ? "bg-foreground/70" : "bg-transparent"}`}
              />
            </Button>
          ))}
          <span className="dock-divider bg-foreground/15" />
          <DockQuickActions />
          {isAdmin && (
            <>
              <span className="dock-divider bg-foreground/15" />
              <Button asChild variant="ghost" className="dock-item dock-admin relative !h-auto !p-0 flex flex-col items-center">
                <Link to="/admin" title={t("dash.admin")} aria-label={t("dash.admin")}>
                  <span className="dock-admin-icon grid place-items-center rounded-xl bg-card">
                    <Shield className="h-6 w-6 text-muted-foreground" />
                  </span>
                  <span className="mt-0.5 h-1 w-1 rounded-full bg-transparent" />
                </Link>
              </Button>
            </>
          )}
        </nav>
        <DockConfigurator />
        <AddWidgetsButton />
      </div>
    </div>
  );

  const iconBtn =
    "grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground";
  const overview = shownPath === "/dashboard" || shownPath === "/dashboard/";
  const onRes = path === "/dashboard/reservations";
  const resTab: ResSection = isResSection(resSearch?.["tab"]) ? resSearch["tab"] : "list";
  const resSections = resSectionsFor(canAccess(current.role, perms, "room_edit"), current.booking_require_confirmation || (pendingCount ?? 0) > 0, current.booking_simple_mode);
  return (
    <RestaurantProvider restaurant={current}>
      <NotificationProvider key={current.id}>
        <NotificationCenter />
      <DashboardCustomizationProvider>
        <div
          className={`workspace-shell flex min-h-screen bg-background ${overview ? "workspace-overview" : ""}`}
        >
          {!mini && (
            <div className="workspace-sidebar sticky top-0 hidden h-dvh w-[236px] shrink-0 border-r border-sidebar-border md:block">
              {sidebar(false)}
            </div>
          )}
          {mini ? dock : <AddWidgetsButton floating />}
          {mobileNav && (
            <div className="fixed inset-0 z-50 flex md:hidden">
              <div className="panel-mobile-nav w-72 max-w-[85vw]">
                {sidebar(true)}
              </div>
              <Button
                variant="ghost"
                className="panel-mobile-scrim !h-full flex-1 !rounded-none"
                aria-label="Fechar menu"
                onClick={() => setMobileNav(false)}
              />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <header className="panel-menubar dashboard-menubar sticky top-0 z-40 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1 border-b px-2 sm:gap-2 sm:px-3">
              <div className="flex min-w-0 items-center gap-1.5">
                {!mini && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`${iconBtn} shrink-0 !h-7 !w-7 md:hidden`}
                    onClick={() => setMobileNav(true)}
                    aria-label="Menu"
                  >
                    <MenuIcon className="h-4 w-4" />
                  </Button>
                )}
                <div className="hidden min-w-0 items-center gap-2 md:flex">
                  <Link to="/dashboard" className="inline-flex shrink-0 items-center px-1" aria-label="Crumb">
                    <span role="img" aria-label="Crumb" className="grid h-[18px] w-[18px] shrink-0 place-items-center">
                      {logoUnavailable ? (
                        <span className="text-lg font-bold leading-none">C</span>
                      ) : (
                        <img src={crumbIconLight.url} alt="" className="h-[15px] w-[15px] object-contain" onError={() => setLogoUnavailable(true)} />
                      )}
                    </span>
                  </Link>
                </div>
                <div className="flex min-w-0 items-center gap-1 md:hidden">
                  <span className="menubar-word min-w-0 truncate">{onRes ? t("dash.reservations") : active?.label ?? (path === "/dashboard/manage" || path.startsWith("/dashboard/manage/") ? settingsItem.label : t("dash.overview"))}</span>
                  {(onRes || overview) && <Popover key={shownPath} open={mobilePageActions} onOpenChange={setMobilePageActions}>
                    <PopoverTrigger asChild>
                      <Button variant="ghost" size="icon" className="mobile-page-actions-trigger shrink-0" aria-label={lang === "pt" ? "Ações da página" : "Page actions"}>
                        <ChevronDown className="h-3.5 w-3.5" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="start" side="bottom" className="mobile-page-actions w-[220px] max-w-[calc(100vw-16px)] rounded-xl p-1.5 md:hidden">
                      {onRes ? <nav className="flex flex-col" aria-label={t("dash.reservations")}>
                        {resSections.filter(([k]) => k !== "tables").map(([k, l]) => <Link key={k} to="/dashboard/reservations" search={{ tab: k }} aria-current={resTab === k ? "page" : undefined} onClick={() => setMobilePageActions(false)} className="rounded-lg px-3 py-2 text-xs font-medium hover:bg-muted focus-visible:bg-muted aria-[current=page]:bg-muted">{l}</Link>)}
                      </nav> : <div className="flex flex-col" onClick={() => setMobilePageActions(false)}><DashboardEditControl /></div>}
                    </PopoverContent>
                  </Popover>}
                </div>
                {onRes ? (
                  <div className="hidden min-w-0 flex-wrap items-center gap-5 overflow-x-auto sm:flex-nowrap sm:ml-3 md:flex [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {resSections.filter(([k]) => k !== "tables").map(([k, l]) => (
                      <Link
                        key={k}
                        to="/dashboard/reservations"
                        search={{ tab: k }}
                        aria-current={resTab === k ? "page" : undefined}
                        className={`menubar-word shrink-0 ${resTab === k ? "" : "menubar-muted"}`}
                      >
                        {l}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="hidden min-w-0 items-center gap-5 sm:ml-3 md:flex">
                    <span className="menubar-word min-w-0 truncate">{active?.label ?? (path === "/dashboard/manage" || path.startsWith("/dashboard/manage/") ? settingsItem.label : t("dash.overview"))}</span>
                    {overview && <DashboardEditControl />}
                  </div>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-0.5">
                <HelpButton restaurantId={current.id} />
                {current.published ? (
                  <span className="mx-2 inline-flex items-center" role="status" aria-label={t("dash.published")} title={t("dash.published")}>
                    <span className="h-1.5 w-1.5 rounded-full bg-st-free" />
                  </span>
                ) : (
                  <Popover open={publishOpen} onOpenChange={setPublishOpen}>
                    <PopoverTrigger asChild>
                      <Button variant="ghost" disabled={!allowed("settings")} className="mr-1 !h-7 gap-1 !px-1 text-[11px] text-muted-foreground">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground" />
                        {t("dash.unpublished")}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-auto p-2">
                      <Button variant="ghost" onClick={publish} disabled={publishing}>
                        <Globe className="h-4 w-4" />
                        {publishing ? t("common.loading") : t("dash.publish")}
                      </Button>
                    </PopoverContent>
                  </Popover>
                )}
                <SystemControls variant="bar" onSignOut={signOut} />
              </div>
            </header>
            <main
              key={overview ? "overview" : "page"}
              className={
                overview
                  ? `overview-main ${mini ? "with-dock" : "without-dock"}`
                  : `workspace-content mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8 lg:px-10 ${mini ? "pb-28 md:pb-32" : ""}`
              }
            >
              {blocked ? (
                <p className="py-20 text-center text-muted-foreground">
                  {lang === "pt" ? "Esta página não está incluída no plano ou nas suas permissões. Consulte Definições → Subscrição." : "This page is not included in your plan or permissions. See Settings → Subscription."}
                </p>
              ) : (
                overview ? <Outlet /> : (
                  <div key={shownPath} className="page-fade">
                    <Outlet />
                  </div>
                )
              )}
            </main>
          </div>
        </div>
        <AnnouncementPopup />
      </DashboardCustomizationProvider>
      </NotificationProvider>
    </RestaurantProvider>
  );
}

function Onboarding() { return <NewVenueWizard />; }

function AdminBadge() {
  const { data } = useAdminAlerts(true);
  return <AlertDot n={(data?.messages ?? 0) + (data?.orders ?? 0)} />;
}
