import type { QueryClient } from "@tanstack/react-query";
import { translatePending } from "./menu-translate.functions";

const MAX_ROUNDS = 40;
const state = new Map<string, { running: boolean; again: boolean; timer?: ReturnType<typeof setTimeout> }>();

/**
 * Translates whatever menu text of the venue is new or changed, in the background.
 * Safe to call after every save: calls are grouped, one run per venue at a time, and it stops when nothing is left.
 */
export function translateMenu(restaurantId: string, qc?: QueryClient) {
  const s = state.get(restaurantId) ?? { running: false, again: false };
  state.set(restaurantId, s);
  if (s.running) { s.again = true; return; }
  clearTimeout(s.timer);
  s.timer = setTimeout(() => { void run(restaurantId, qc); }, 1200);
}

async function run(restaurantId: string, qc?: QueryClient) {
  const s = state.get(restaurantId);
  if (!s || s.running) return;
  s.running = true; s.again = false;
  let changed = false;
  try {
    for (let i = 0; i < MAX_ROUNDS; i++) {
      const res = await translatePending({ data: { restaurantId } });
      if (res.done) changed = true;
      if (!res.remaining || !res.done) break;
    }
  } catch (e) { console.error("menu translation", e); }
  s.running = false;
  if (changed) void qc?.invalidateQueries();
  if (s.again) translateMenu(restaurantId, qc);
}
