import { Parser } from "htmlparser2";

export type Found = {
  name: string;
  price: number;
  /** "INR", "GBP" and so on, or "" when the page doesn't say */
  currency: string;
  /** Missing when the page doesn't say */
  inStock?: boolean;
  /** Where the price was: the shop's own product data, its page tags, or just the words on the page */
  how: "data" | "tags" | "words";
};

const symbols: Record<string, string> = { "₹": "INR", rs: "INR", inr: "INR", $: "USD", usd: "USD", "£": "GBP", gbp: "GBP", "€": "EUR", eur: "EUR" };
const money = /(₹|\brs\.?|\binr|\$|\busd|£|\bgbp|€|\beur)\s*(\d[\d.,]*)|(\d[\d.,]*)\s*(₹|€|£|\$|\b(?:inr|usd|gbp|eur)\b)/i;

/** Reads "1,20,000.50", "1.234,56" and "268" */
export function toNumber(text: string): number | undefined {
  let t = text.replace(/[^\d.,]/g, "").replace(/[.,]+$/, "");
  const comma = t.lastIndexOf(",");
  const dot = t.lastIndexOf(".");
  if (comma > dot && /,\d{1,2}$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
  else if (dot > -1 && comma === -1 && /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  else t = t.replace(/,/g, "");
  const n = Number(t);
  return t && Number.isFinite(n) && n > 0 ? n : undefined;
}

type Json = Record<string, unknown>;
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : v === undefined || v === null ? [] : [v]);
const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");
const stock = (v: unknown) => (text(v) ? !/out ?of ?stock|sold ?out|discontinued/i.test(text(v)) : undefined);

/** Finds a product in the data shops publish for Google */
function fromData(blocks: string[]): Found | undefined {
  const queue: unknown[] = blocks.flatMap((b) => {
    try {
      return [JSON.parse(b) as unknown];
    } catch {
      return [];
    }
  });
  for (let i = 0; i < queue.length && i < 2000; i++) {
    const node = queue[i];
    if (Array.isArray(node)) {
      queue.push(...node);
      continue;
    }
    if (!isObject(node)) continue;
    if (list(node["@type"]).some((t) => /^(https?:\/\/schema\.org\/)?(Product|ProductGroup|Book)$/.test(text(t)))) {
      const offers = [...list(node.offers), ...list(node.hasVariant).flatMap((v) => (isObject(v) ? list(v.offers) : []))].filter(isObject);
      for (const offer of offers) {
        const spec = list(offer.priceSpecification).find(isObject);
        const price = toNumber(text(offer.price) || text(offer.lowPrice) || text(spec?.price));
        if (price) return { name: text(node.name), price, currency: text(offer.priceCurrency) || text(spec?.priceCurrency), inStock: stock(offer.availability), how: "data" };
      }
    }
    queue.push(...Object.values(node).filter((v) => typeof v === "object"));
  }
  return undefined;
}

const quiet = new Set(["script", "style", "noscript", "template", "svg", "del", "s", "strike", "select"]);
const empty = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

/** Reads the price off a product page, trying the most dependable places first. */
export function readPrice(html: string): Found | undefined {
  const blocks: string[] = [];
  const tags: Record<string, string> = {};
  const item: Record<string, string> = {};
  let title = "";
  let h1 = "";
  let priced = "";
  let first = "";
  let wording = "";
  const open: { name: string; quiet: boolean; price: boolean; prop?: string; json?: boolean }[] = [];
  let json = "";

  const parser = new Parser({
    onopentag(name, a) {
      const above = open.at(-1);
      const label = `${a.class ?? ""} ${a.id ?? ""}`.toLowerCase();
      const old = /(old|was|mrp|strike|compare|regular|list)[-_ ]?price|price[-_ ]*(old|was|strike|compare|list)|line-through/.test(label);
      if (name === "meta") {
        const key = (a.property ?? a.name ?? "").toLowerCase();
        if (key && a.content) tags[key] ??= a.content;
      }
      if (a.itemprop && (a.content ?? a.href)) item[a.itemprop] ??= a.content ?? a.href;
      if (empty.has(name)) return;
      const isJson = name === "script" && /ld\+json/i.test(a.type ?? "");
      if (isJson) json = "";
      open.push({
        name,
        quiet: (above?.quiet ?? false) || quiet.has(name) || old,
        price: ((above?.price ?? false) || /price|amount/.test(label)) && !old,
        prop: a.itemprop && !a.content ? a.itemprop : above?.prop,
        json: isJson,
      });
    },
    ontext(t) {
      const here = open.at(-1);
      if (here?.json) {
        json += t;
        return;
      }
      if (here?.name === "title" && !open.some((o) => o.name === "svg")) title += t;
      if (!here || here.quiet) return;
      if (open.some((o) => o.name === "h1")) h1 += t;
      if (here.prop) item[here.prop] = `${item[here.prop] ?? ""}${t}`.slice(0, 300);
      if (here.price) priced = `${priced}${t}`.slice(0, 2000);
      if (first.length < 60_000) first += t;
      if (wording.length < 200 && /out of stock|sold out|currently unavailable/i.test(t)) wording += t;
    },
    onclosetag(name) {
      if (empty.has(name)) return;
      const closed = open.pop();
      if (closed?.json) blocks.push(json);
      if (closed?.price && !open.at(-1)?.price) priced += " ";
      if (/^(p|div|li|td|th|h\d|section|span|dd|dt)$/.test(name)) first += " ";
    },
  });
  parser.write(html);
  parser.end();

  const name = (tags["og:title"] || h1 || title).replace(/\s+/g, " ").trim().slice(0, 160);
  const unavailable = wording ? false : undefined;

  const data = fromData(blocks);
  if (data) return { ...data, name: data.name || name };

  const tagPrice = toNumber(tags["product:price:amount"] ?? tags["og:price:amount"] ?? "");
  if (tagPrice) return { name, price: tagPrice, currency: tags["product:price:currency"] ?? tags["og:price:currency"] ?? "", inStock: stock(tags["product:availability"] ?? tags["og:availability"]) ?? unavailable, how: "tags" };

  const itemPrice = toNumber(item.price ?? item.lowPrice ?? "");
  if (itemPrice) {
    const sign = money.exec(item.price ?? "");
    return { name: item.name?.replace(/\s+/g, " ").trim() || name, price: itemPrice, currency: item.priceCurrency?.trim() || symbols[(sign?.[1] ?? sign?.[4] ?? "").toLowerCase().replace(".", "")] || "", inStock: stock(item.availability) ?? unavailable, how: "tags" };
  }

  for (const words of [priced, first]) {
    const m = money.exec(words);
    const price = m && toNumber(m[2] ?? m[3]);
    if (m && price) return { name, price, currency: symbols[(m[1] ?? m[4]).toLowerCase().replace(".", "")] ?? "", inStock: unavailable, how: "words" };
  }
  return undefined;
}

/** Follows the shop's robots.txt. True when it asks robots to keep off this page. */
export function keepsOff(robots: string, path: string, agent = "headscratchpricereader"): boolean {
  type Rule = { allow: boolean; path: string };
  const groups: { agents: string[]; rules: Rule[] }[] = [];
  let last = "";
  for (const line of robots.split(/\r?\n/)) {
    const m = /^\s*(user-agent|allow|disallow)\s*:\s*([^#]*)/i.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === "user-agent") {
      if (last !== "user-agent" || !groups.length) groups.push({ agents: [], rules: [] });
      groups.at(-1)!.agents.push(value.toLowerCase());
    } else if (groups.length && value) groups.at(-1)!.rules.push({ allow: key === "allow", path: value });
    last = key;
  }
  const own = groups.filter((g) => g.agents.some((a) => a !== "*" && a && agent.includes(a)));
  const rules = (own.length ? own : groups.filter((g) => g.agents.includes("*"))).flatMap((g) => g.rules);
  const fits = (rule: string) => new RegExp(`^${rule.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$")}`).test(path);
  const best = rules.filter((r) => fits(r.path)).sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow))[0];
  return !!best && !best.allow;
}
