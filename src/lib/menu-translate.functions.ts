import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { needsTranslation, translationValue } from "./menu-langs";

/** Texts sent to the model in one call; the caller repeats while `remaining` is above zero. */
const BATCH = 30;
const FIELDS = {
  restaurants: ["description"], menus: ["name"], categories: ["name"],
  dishes: ["name", "description", "ingredients"], recommendations: ["label"],
} as const;
type Table = keyof typeof FIELDS;
type Row = Record<string, unknown> & { id: string };
type Loose = { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any

const LANG = { type: "string" } as const;
const SCHEMA = {
  type: "object", additionalProperties: false, required: ["items"],
  properties: { items: { type: "array", items: {
    type: "object", additionalProperties: false, required: ["i", "en", "es", "fr", "de", "it"],
    properties: { i: { type: "integer" }, en: LANG, es: LANG, fr: LANG, de: LANG, it: LANG },
  } } },
};
const PROMPT = `You translate the texts of a restaurant menu written in European Portuguese: menu and category names, dish names, descriptions, ingredient lists and short labels.
Translate every item into English (en), Spanish (es), French (fr), German (de) and Italian (it).
- Keep the meaning, tone and length; do not add explanations, quotation marks or notes.
- Translate dish names the way a good local menu would. Keep proper names, brands and traditional dishes with no established translation (for example "Francesinha", "Pastel de nata", "Bacalhau à Brás") in the original.
- Keep numbers, units, punctuation and line breaks.
- Return one result per item with the same index "i".`;

export const translatePending = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ restaurantId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = context.supabase as unknown as Loose;
    // Reads and writes go through the signed-in user's own access: someone outside the venue's team gets no rows.
    const targets = new Map<string, { table: Table; id: string; field: string }[]>();
    for (const table of Object.keys(FIELDS) as Table[]) {
      const fields = FIELDS[table];
      const cols = ["id", ...fields.flatMap((f) => [f, `${f}_i18n`])].join(",");
      const q = db.from(table).select(cols);
      const { data: rows, error } = await (table === "restaurants" ? q.eq("id", data.restaurantId) : q.eq("restaurant_id", data.restaurantId).limit(2000));
      if (error) { console.error("translate read", table, error.message); continue; }
      for (const row of (rows ?? []) as Row[]) for (const field of fields) {
        const text = row[field];
        if (typeof text !== "string" || !needsTranslation(text, row[`${field}_i18n`])) continue;
        targets.set(text, [...(targets.get(text) ?? []), { table, id: row.id, field }]);
      }
    }
    const texts = [...targets.keys()];
    if (!texts.length) return { done: 0, remaining: 0 };
    const batch = texts.slice(0, BATCH);

    const { streamResponse } = await import("@lovable.dev/ai-gateway");
    let out = "";
    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        instructions: PROMPT,
        input: [{ role: "user", content: JSON.stringify(batch.map((text, i) => ({ i, text }))) }],
        text: { format: { type: "json_schema", name: "translations", schema: SCHEMA, strict: true } },
      });
      for await (const ev of stream) if (ev.type === "response.output_text.delta") out += ev.delta;
    } catch (e) {
      console.error("translate AI error", e);
      return { done: 0, remaining: texts.length, failed: true };
    }
    let items: Array<Record<string, unknown>> = [];
    try { items = (JSON.parse(out) as { items?: Array<Record<string, unknown>> }).items ?? []; } catch { return { done: 0, remaining: texts.length, failed: true }; }

    let done = 0;
    for (const item of items) {
      const text = typeof item["i"] === "number" ? batch[item["i"]] : undefined;
      const value = text ? translationValue(text, item) : null;
      if (!text || !value) continue;
      for (const t of targets.get(text) ?? []) {
        // Only while the wording is still the one that was translated.
        const { error } = await db.from(t.table).update({ [`${t.field}_i18n`]: value }).eq("id", t.id).eq(t.field, text);
        if (error) console.error("translate write", t.table, error.message);
      }
      done++;
    }
    return { done, remaining: texts.length - done, ...(done ? {} : { failed: true }) };
  });
