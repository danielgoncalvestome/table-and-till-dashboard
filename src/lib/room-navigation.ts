/** Per-router navigation state; never shared between SSR requests or users. */
export function createRoomNavigation() {
  let returnTo = "/dashboard";
  return {
    get returnTo() { return returnTo; },
    remember(from: string | undefined, to: string) {
      const path = (href: string) => href.split(/[?#]/)[0];
      if (path(to) !== "/dashboard/room" || !from || path(from) === "/dashboard/room") return;
      returnTo = from === "/dashboard" || from.startsWith("/dashboard/") || from.startsWith("/dashboard?") || from.startsWith("/dashboard#") ? from : "/dashboard";
    },
  };
}