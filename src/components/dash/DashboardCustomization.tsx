import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin, useRestaurant } from "@/lib/restaurant";
import {
  DEFAULT_LAYOUT,
  addWidgetToLayout,
  fitLayout,
  normalizeLayout,
  shrinkLegacyOccupancy,
  type LayoutItem,
  type SectionId,
} from "@/lib/overview-layout";
import { useWorkspaceCopy } from "@/lib/i18n";
import {
  DEFAULT_DOCK_ACTIONS,
  normalizeDockActions,
  toggleDockAction,
  type DockActionId,
} from "@/lib/dock-actions";

type DashboardCustomizationValue = {
  layout: LayoutItem[];
  editing: boolean;
  draggingWidget: SectionId | null;
  setDraggingWidget: (id: SectionId | null) => void;
  addWidget: (id: SectionId, position?: { x: number; y: number }) => void;
  setEditing: (v: boolean) => void;
  catalogueOpen: boolean;
  setCatalogueOpen: (v: boolean) => void;
  saveLayout: (layout: LayoutItem[]) => void;
  patchWidget: (id: SectionId, patch: Partial<Omit<LayoutItem, "id">>) => void;
  moveWidget: (from: SectionId, to: SectionId) => void;
  resetLayout: () => void;
  setAsDefault: () => Promise<void>;
  isAdmin: boolean;
  actions: DockActionId[];
  toggleAction: (id: DockActionId) => void;
  configOpen: boolean;
  setConfigOpen: (v: boolean) => void;
};

const Ctx = createContext<DashboardCustomizationValue | null>(null);

export function DashboardCustomizationProvider({ children }: { children: ReactNode }) {
  const copy = useWorkspaceCopy();
  const { restaurant: r } = useRestaurant();
  const { data: admin } = useIsAdmin();
  const isAdmin = !!admin;
  const storeKey = `crumb-workspace-v3-${r.id}`;
  const actionKey = `crumb-dock-actions-v3-${r.id}`;
  const [layout, setLayout] = useState<LayoutItem[]>(DEFAULT_LAYOUT);
  const [actions, setActions] = useState<DockActionId[]>(DEFAULT_DOCK_ACTIONS);
  const [editing, setEditingState] = useState(false);
  const [catalogueOpen, setCatalogueOpen] = useState(false);
  const setEditing = (v: boolean) => {
    setEditingState(v);
    if (!v) setCatalogueOpen(false);
  };
  const [draggingWidget, setDraggingWidget] = useState<SectionId | null>(null);
  const [configOpen, setConfigOpen] = useState(false);
  const { data: platformDefault, refetch } = useQuery({
    queryKey: ["default-overview-layout"],
    queryFn: async () => (await supabase.rpc("default_overview_layout")).data ?? null,
  });
  const baseLayout = useMemo(() => {
    const modern =
      Array.isArray(platformDefault) &&
      platformDefault.some((x) => x && typeof x === "object" && "id" in x && x["id"] === "occupancy");
    return modern ? normalizeLayout(platformDefault) : DEFAULT_LAYOUT;
  }, [platformDefault]);

  useEffect(() => {
    if (platformDefault === undefined) return;
    const raw = localStorage.getItem(storeKey);
    const occKey = `${storeKey}-occ2`;
    try {
      let saved = raw ? normalizeLayout(JSON.parse(raw)) : baseLayout;
      if (raw && !localStorage.getItem(occKey)) {
        saved = normalizeLayout(shrinkLegacyOccupancy(saved));
        localStorage.setItem(storeKey, JSON.stringify(saved));
      }
      localStorage.setItem(occKey, "1");
      setLayout(saved);
    } catch {
      setLayout(baseLayout);
    }
    setEditingState(false);
    setCatalogueOpen(false);
  }, [storeKey, platformDefault, baseLayout]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(actionKey);
      setActions(raw ? normalizeDockActions(JSON.parse(raw)) : [...DEFAULT_DOCK_ACTIONS]);
    } catch {
      setActions([...DEFAULT_DOCK_ACTIONS]);
    }
  }, [actionKey]);

  const saveLayout = (next: LayoutItem[]) => {
    const fitted = fitLayout(next);
    if (!fitted) {
      toast.info(copy.noSpace);
      setLayout((old) => [...old]);
      return;
    }
    const normalized = normalizeLayout(fitted);
    setLayout(normalized);
    localStorage.setItem(storeKey, JSON.stringify(normalized));
  };
  const patchWidget = (id: SectionId, patch: Partial<Omit<LayoutItem, "id">>) =>
    saveLayout(layout.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const addWidget = (id: SectionId, position?: { x: number; y: number }) => {
    const next = addWidgetToLayout(layout, id, position);
    if (!next) {
      toast.info(copy.noSpace);
      return;
    }
    saveLayout(next);
  };
  const moveWidget = (from: SectionId, to: SectionId) => {
    if (from === to) return;
    const next = [...layout];
    const a = next.findIndex((x) => x.id === from);
    const [item] = next.splice(a, 1);
    if (!item) return;
    const b = next.findIndex((x) => x.id === to);
    next.splice(a <= b ? b + 1 : b, 0, item);
    saveLayout(next);
  };
  const resetLayout = () => saveLayout(baseLayout.map((x) => ({ ...x })));
  const setAsDefault = async () => {
    const { error } = await supabase
      .from("platform_settings")
      .update({ overview_layout: layout as never, updated_at: new Date().toISOString() })
      .eq("id", 1);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Disposição definida como predefinida para todos os espaços");
    await refetch();
  };
  const toggleAction = (id: DockActionId) => {
    const next = toggleDockAction(actions, id);
    if (next === actions) {
      toast.info(`Pode escolher até 6 ações rápidas.`);
      return;
    }
    setActions(next);
    localStorage.setItem(actionKey, JSON.stringify(next));
  };

  return (
    <Ctx.Provider
      value={{
        layout,
        editing,
        draggingWidget,
        setDraggingWidget,
        addWidget,
        setEditing,
        catalogueOpen,
        setCatalogueOpen,
        saveLayout,
        patchWidget,
        moveWidget,
        resetLayout,
        setAsDefault,
        isAdmin,
        actions,
        toggleAction,
        configOpen,
        setConfigOpen,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useDashboardCustomization() {
  const value = useContext(Ctx);
  if (!value) throw new Error("useDashboardCustomization outside provider");
  return value;
}
