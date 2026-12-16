import { site, type Item, type Shop } from "../data/site.ts";

/** Today's number in India, counting days from 1970 */
export const todayInIndia = (date = new Date()) => Math.floor((date.getTime() + 330 * 60_000) / 86_400_000);
const asDate = (day: number) => new Date(day * 86_400_000);
export const dayName = (day: number) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short" }).format(asDate(day));
export const longDay = (day: number) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(asDate(day));

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, key: string) => String(values[key] ?? all));

/** 0 to 1, always the same for the same words */
function chance(seed: string): number {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * A made-up price that behaves like a real one: it drifts with the season, holds for
 * a week or so at a time, and now and then there's an offer for four days.
 */
export function priceOn(item: Item, shop: Shop, day: number): { price: number; inStock: boolean } {
  const key = `${item.id}:${shop.id}`;
  const hold = 6 + Math.floor(chance(`${key}:hold`) * 6);
  const step = Math.floor((day + Math.floor(chance(`${key}:start`) * hold)) / hold);
  const season = 0.05 * Math.sin((2 * Math.PI * step * hold) / 120 + chance(item.id) * 6.28);
  const wobble = 0.07 * (chance(`${key}:${step}`) - 0.5);
  const round = Math.floor(day / 4);
  const offer = chance(`${key}:offer:${round}`) < 0.09 ? 0.89 : 1;
  const price = item.usual * shop.level * (1 + season + wobble) * offer;
  return { price: Math.max(1, Math.round(price)), inStock: chance(`${key}:stock:${Math.floor(day / 2)}`) > 0.03 };
}

export type Quote = { shop: Shop; price: number; inStock: boolean };
export const quotes = (item: Item, day: number): Quote[] => site.shops.map((shop) => ({ shop, ...priceOn(item, shop, day) }));

/** The lowest price you could actually buy at */
export function best(list: Quote[]): Quote {
  const open = list.filter((q) => q.inStock);
  return (open.length ? open : list).reduce((a, b) => (b.price < a.price ? b : a));
}

export function mondayMessage(day: number, targets: Record<string, number>, live: Record<string, Quote[]> = {}): string {
  const m = site.message;
  const lines = site.items.map((item) => {
    const now = best(live[item.id] ?? quotes(item, day));
    const change = now.price - best(quotes(item, day - 7)).price;
    const target = targets[item.id];
    return (
      fill(m.line, { item: item.name, price: rupees(now.price), shop: now.shop.name }) +
      (change ? fill(change < 0 ? m.lineDown : m.lineUp, { n: rupees(Math.abs(change)) }) : "") +
      (target && now.price <= target ? m.hit : "")
    );
  });
  return [fill(m.open, { day: longDay(day) }), "", ...lines].join("\n");
}
