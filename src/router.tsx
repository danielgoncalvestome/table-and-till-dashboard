import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { createRoomNavigation } from "./lib/room-navigation";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();
  const roomNavigation = createRoomNavigation();

  const router = createRouter({
    routeTree,
    context: { queryClient, roomNavigation },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
    // Load a page's code and data while the pointer is on its link, so it opens without a stall.
    defaultPreload: "intent",
  });

  router.subscribe("onResolved", ({ fromLocation, toLocation }) => {
    roomNavigation.remember(fromLocation?.href, toLocation.href);
  });
  return router;
};
