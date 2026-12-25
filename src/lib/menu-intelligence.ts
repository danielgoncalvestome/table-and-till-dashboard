import type { Event } from "./analytics";
import type { OrderRow } from "./insights";

export const INTELLIGENCE_TOPICS = ["all", "demand", "presentation", "ratings", "pricing"] as const;
export type IntelligenceTopic = (typeof INTELLIGENCE_TOPICS)[number];
export type IntelligenceGroup = "leaders" | "accessible" | "discovery" | "review" | "waiting";
export type IntelligenceItem = { id: string; name: string; description?: string | null; image_url: string | null; category_id: string | null; price: number; available: boolean; archived?: boolean; featured?: boolean };
export type IntelligenceRating = { dish_id: string; avg_stars: number; total: number };
export type IntelligenceRow = IntelligenceItem & { category: string; views: number; orders: number; clicks: number; rating: number | null; ratingCount: number; group: IntelligenceGroup };
export type IntelligenceTip = { id: string; item: IntelligenceRow; topic: Exclude<IntelligenceTopic, "all">; kind: "photo" | "description" | "interest" | "leader" | "rating" | "price"; strength: "signal" | "explore"; priority: number };

/** Prices describe positioning, not margins. Orders join by stable item ID, not display name. */
export function buildMenuIntelligence(items: IntelligenceItem[], categories: { id: string; name: string }[], events: Event[], orders: OrderRow[], ratings: IntelligenceRating[]) {
  const views = new Map<string, number>(), clicks = new Map<string, number>(), sold = new Map<string, number>();
  for (const e of events) {
    if (!e.dish_id) continue;
    const map = e.event_type === "dish_view" ? views : e.event_type === "rec_click" ? clicks : null;
    if (map) map.set(e.dish_id, (map.get(e.dish_id) ?? 0) + 1);
  }
  let unmatched = 0;
  for (const order of orders) {
    if (order.status === "cancelled" || !Array.isArray(order.items)) continue;
    for (const raw of order.items) {
      if (!raw || typeof raw !== "object") continue;
      const line = raw as Record<string, unknown>;
      const id = typeof line["dish_id"] === "string" ? line["dish_id"] : null;
      const qty = Number(line["qty"]);
      if (!Number.isFinite(qty) || qty <= 0) continue;
      if (!id || !items.some(i => i.id === id)) { unmatched += qty; continue; }
      sold.set(id, (sold.get(id) ?? 0) + qty);
    }
  }
  const active = items.filter(i => !i.archived);
  const prices = active.map(i => Number(i.price)).filter(Number.isFinite).sort((a, b) => a - b);
  const mid = Math.floor(prices.length / 2);
  const median = prices.length ? prices.length % 2 ? prices[mid] ?? 0 : ((prices[mid - 1] ?? 0) + (prices[mid] ?? 0)) / 2 : 0;
  const totalUnits = active.reduce((n, i) => n + (sold.get(i.id) ?? 0), 0);
  const totalViews = active.reduce((n, i) => n + (views.get(i.id) ?? 0), 0);
  const averageDemand = active.length ? (totalUnits || totalViews) / active.length : 0;
  const ratingMap = new Map(ratings.map(r => [r.dish_id, r]));
  const rows: IntelligenceRow[] = active.map(i => {
    const v = views.get(i.id) ?? 0, units = sold.get(i.id) ?? 0;
    const demand = totalUnits ? units : v;
    const group: IntelligenceGroup = !averageDemand ? "waiting" : demand >= averageDemand ? Number(i.price) >= median ? "leaders" : "accessible" : Number(i.price) >= median ? "discovery" : "review";
    const rating = ratingMap.get(i.id);
    return { ...i, category: categories.find(c => c.id === i.category_id)?.name ?? "Sem categoria", price: Number(i.price), views: v, orders: units, clicks: clicks.get(i.id) ?? 0, rating: rating && rating.total > 0 ? Number(rating.avg_stars) : null, ratingCount: Number(rating?.total ?? 0), group };
  });
  const tips: IntelligenceTip[] = [];
  for (const item of rows) {
    const add = (kind: IntelligenceTip["kind"], topic: IntelligenceTip["topic"], priority: number, strength: IntelligenceTip["strength"]) => tips.push({ id: `${kind}:${item.id}`, item, kind, topic, priority, strength });
    if (!item.image_url) add("photo", "presentation", 75 + Math.min(item.views, 20), item.views >= 10 ? "signal" : "explore");
    if (!item.description?.trim()) add("description", "presentation", 60 + Math.min(item.views, 20), "explore");
    if (item.views >= 5 && item.orders === 0) add("interest", "demand", 80 + Math.min(item.views, 20), item.views >= 20 ? "signal" : "explore");
    if (item.orders >= 3 && item.group === "leaders") add("leader", "demand", 70 + Math.min(item.orders, 20), item.orders >= 10 ? "signal" : "explore");
    if (item.rating !== null && item.rating < 3.5) add("rating", "ratings", 90, item.ratingCount >= 5 ? "signal" : "explore");
    if (item.orders >= 3 && item.group === "accessible") add("price", "pricing", 65 + Math.min(item.orders, 20), "explore");
  }
  tips.sort((a, b) => b.priority - a.priority || a.item.name.localeCompare(b.item.name));
  const ratingCount = rows.reduce((n, i) => n + i.ratingCount, 0);
  const averageRating = ratingCount ? rows.reduce((n, i) => n + (i.rating ?? 0) * i.ratingCount, 0) / ratingCount : null;
  const categoryRows = categories.map(c => {
    const list = rows.filter(i => i.category_id === c.id);
    return { name: c.name, views: list.reduce((n, i) => n + i.views, 0), orders: list.reduce((n, i) => n + i.orders, 0), items: list.length };
  }).filter(c => c.items > 0);
  return { rows, tips, totalUnits, totalViews, median, averageDemand, demandIsOrders: totalUnits > 0, ratingCount, averageRating, unmatched, categories: categoryRows };
}

export function intelligenceTipCopy(tip: IntelligenceTip, pt: boolean) {
  const i = tip.item;
  const copy = {
    photo: pt ? { title: "Dê uma imagem à curiosidade", why: `${i.name} tem ${i.views} visualizações e ainda não tem fotografia. Uma imagem real ajuda a perceber o produto antes de decidir.`, steps: ["Use luz natural e mostre a porção real.", "Adicione a fotografia no menu e confirme o enquadramento.", "Compare a procura num período semelhante, sem mudar o preço ao mesmo tempo."], measure: "Acompanhe visualizações e unidades pedidas; uma fotografia não garante mais pedidos." } : { title: "Give curiosity a picture", why: `${i.name} has ${i.views} views but no photo. A real image helps customers understand the item before deciding.`, steps: ["Use natural light and show the actual portion.", "Add the photo and check its crop in the menu.", "Compare similar periods without changing the price at the same time."], measure: "Monitor views and units ordered; a photo does not guarantee more orders." },
    description: pt ? { title: "Torne a escolha mais clara", why: `${i.name} não tem descrição. Os clientes podem precisar de saber ingredientes, tamanho e o que torna este produto diferente.`, steps: ["Escreva uma frase curta com os ingredientes principais.", "Explique a porção e o que está incluído.", "Verifique alergénios e evite promessas difíceis de comprovar."], measure: "Reveja a procura depois da alteração e mantenha a informação atualizada." } : { title: "Make the choice clearer", why: `${i.name} has no description. Customers may need ingredients, portion size and what makes it different.`, steps: ["Write one short sentence with the main ingredients.", "Explain the portion and what is included.", "Check allergens and avoid claims you cannot support."], measure: "Review demand after the change and keep the information up to date." },
    interest: pt ? { title: "Explore o interesse que não chega ao pedido", why: `${i.name} foi visto ${i.views} vezes e não tem unidades pedidas registadas neste período. As visitas e os pedidos não estão ligados por cliente: isto é uma pista, não uma taxa de conversão.`, steps: ["Confirme se o produto está disponível e se é possível pedir neste link.", "Reveja foto, descrição e preço em comparação com alternativas semelhantes.", "Teste apenas uma mudança e compare períodos equivalentes."], measure: "Observe unidades pedidas e visualizações; pedidos fora da Crumb não estão incluídos." } : { title: "Explore interest that does not reach an order", why: `${i.name} was viewed ${i.views} times with no recorded units ordered in this period. Visits and orders are not linked by customer: this is a clue, not a conversion rate.`, steps: ["Check availability and whether this link allows ordering.", "Review photo, description and price against comparable alternatives.", "Test one change and compare equivalent periods."], measure: "Watch units and views; orders outside Crumb are not included." },
    leader: pt ? { title: "Proteja um produto com procura", why: `${i.name} regista ${i.orders} unidades pedidas e está entre os produtos com maior procura e preço igual ou superior à mediana do menu. Isto não demonstra uma margem elevada.`, steps: ["Mantenha disponibilidade, apresentação e qualidade consistentes.", "Considere destacá-lo numa categoria relevante, sem repetir em todo o menu.", "Prepare o serviço para responder à procura sem comprometer outros produtos."], measure: "Acompanhe unidades e feedback depois de o destacar." } : { title: "Protect an item in demand", why: `${i.name} records ${i.orders} units ordered and is above average in demand, priced at or above the menu median. This does not demonstrate a high margin.`, steps: ["Keep availability, presentation and quality consistent.", "Consider featuring it in a relevant category, without repeating it everywhere.", "Prepare service for demand without compromising other items."], measure: "Monitor units and feedback after featuring it." },
    rating: pt ? { title: "Ouça o feedback antes de mudar", why: `${i.name} tem média de ${i.rating?.toFixed(1)} em ${i.ratingCount} avaliações. ${i.ratingCount < 5 ? "A amostra é pequena: não tire conclusões definitivas." : "Vale a pena procurar padrões no feedback da equipa e dos clientes."}`, steps: ["Confirme se a apresentação corresponde à fotografia e à descrição.", "Recolha feedback sobre sabor, porção e tempo de espera.", "Escolha uma melhoria concreta e acompanhe novas avaliações."], measure: "Observe média e número de avaliações em conjunto, não uma avaliação isolada." } : { title: "Listen before changing", why: `${i.name} averages ${i.rating?.toFixed(1)} from ${i.ratingCount} ratings. ${i.ratingCount < 5 ? "The sample is small: avoid firm conclusions." : "Look for patterns in team and customer feedback."}`, steps: ["Check that presentation matches the photo and description.", "Gather feedback on flavour, portion and waiting time.", "Choose one specific improvement and follow new ratings."], measure: "Read the average together with the count, not an isolated rating." },
    price: pt ? { title: "Reveja o posicionamento, não apenas o preço", why: `${i.name} regista ${i.orders} unidades pedidas a um preço abaixo da mediana do menu. Um preço baixo não significa margem baixa; os custos não estão disponíveis nesta análise.`, steps: ["Compare apenas produtos com porções e propostas semelhantes.", "Calcule custos de ingredientes e serviço antes de decidir.", "Se testar um ajuste, use uma mudança pequena e acompanhe o feedback."], measure: "Compare unidades e receita real dos pedidos; não estime lucro sem custos." } : { title: "Review positioning, not just price", why: `${i.name} records ${i.orders} units at a price below the menu median. A lower price does not mean a lower margin; costs are not available here.`, steps: ["Compare items with similar portions and propositions.", "Calculate ingredient and service costs before deciding.", "If testing a price change, keep it small and watch feedback."], measure: "Compare units and actual order revenue; do not estimate profit without costs." },
  };
  return copy[tip.kind];
}