import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/dashboard/subscription")({
  validateSearch: (search: Record<string, unknown>) => ({ ...(search["checkout"] === "success" ? { checkout: "success" as const } : {}) }),
  beforeLoad: ({ search }) => { throw redirect({ to: "/dashboard/manage", search: { s: "subscription", ...(search.checkout ? { checkout: search.checkout } : {}) }, replace: true }); },
});
