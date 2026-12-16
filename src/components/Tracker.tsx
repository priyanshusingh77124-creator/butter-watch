"use client";

import { useState, useSyncExternalStore } from "react";
import { site, type Item, type Shop } from "@/data/site";
import { best, fill, mondayMessage, quotes, rupees, todayInIndia, type Quote } from "@/lib/prices";
import { History } from "./History";

const { board, message } = site;
const KEY = "butter-watch";
type Plan = { targets: Record<string, number>; weekly: Record<string, number> };
const start: Plan = {
  targets: { butter: Math.round(site.items[0].usual * 0.96) },
  weekly: Object.fromEntries(site.items.map((i) => [i.id, i.weekly])),
};

/* The day and the baker's own numbers come from the browser, so the server draws a placeholder first */
let plan: Plan | null = null;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
function readPlan(): Plan {
  if (plan) return plan;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    plan = saved?.targets && saved?.weekly ? { targets: saved.targets, weekly: { ...start.weekly, ...saved.weekly } } : start;
  } catch {
    plan = start;
  }
  return plan;
}
function savePlan(next: Plan) {
  plan = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

type Reading = Record<string, "checking" | "read" | "failed">;

export function Tracker() {
  const day = useSyncExternalStore(subscribe, () => todayInIndia(), () => null);
  const mine = useSyncExternalStore(subscribe, readPlan, () => start);
  const [itemId, setItemId] = useState(site.items[0].id);
  const [live, setLive] = useState<Record<string, Quote[]>>({});
  const [reading, setReading] = useState<Record<string, Reading>>({});

  if (day === null) {
    return (
      <p id="prices" className="mt-10 min-h-[70rem] text-lg text-milk">
        {site.loading}
      </p>
    );
  }

  const item = site.items.find((i) => i.id === itemId)!;
  const today = live[itemId] ?? quotes(item, day);
  const status = reading[itemId] ?? {};
  const checking = Object.values(status).includes("checking");

  /** Opens each shop's page the way the morning robot would, and reads the price off it */
  async function checkNow(target: Item) {
    const { readPrice } = await import("@/lib/read");
    const mark = (shop: Shop, to: Reading[string]) => setReading((all) => ({ ...all, [target.id]: { ...all[target.id], [shop.id]: to } }));
    let list = quotes(target, day!);
    for (const shop of site.shops) {
      mark(shop, "checking");
      try {
        const response = await fetch(`/shops/${shop.id}/${target.id}`);
        const found = response.ok ? readPrice(await response.text()) : undefined;
        if (!found) throw new Error("no price");
        list = list.map((q) => (q.shop.id === shop.id ? { shop, price: found.price, inStock: found.inStock ?? true } : q));
        setLive((all) => ({ ...all, [target.id]: list }));
        mark(shop, "read");
      } catch {
        mark(shop, "failed");
      }
    }
  }

  const text = mondayMessage(day, mine.targets, live);

  return (
    <div id="prices" className="mt-10">
      <fieldset>
        <legend className="text-xl font-bold">{board.pick}</legend>
        <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3">
          {site.items.map((i) => {
            const now = best(live[i.id] ?? quotes(i, day));
            const change = now.price - best(quotes(i, day - 7)).price;
            return (
              <label key={i.id} className="choice">
                <input type="radio" name="item" checked={i.id === itemId} onChange={() => setItemId(i.id)} className="sr-only" />
                <span className="block text-lg leading-snug font-bold">{i.name}</span>
                <span className="block leading-snug">{fill(board.today, { price: rupees(now.price) })}</span>
                <span className="block leading-snug">{change ? fill(change < 0 ? board.down : board.up, { n: rupees(Math.abs(change)) }) : board.same}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <section aria-labelledby="item-heading" className="mt-8 rounded-2xl bg-cocoa-light p-4 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <h2 id="item-heading" className="font-soft text-3xl leading-tight sm:text-4xl">
            {fill(board.heading, { item: item.name, size: item.size })}
          </h2>
          <button type="button" disabled={checking} onClick={() => void checkNow(item)} className="btn btn-butter">
            {board.check}
          </button>
        </div>
        <Sticks item={item} today={today} status={status} />
        <Plans item={item} today={today} plan={mine} />
        <History key={itemId} item={item} day={day} today={today} target={mine.targets[itemId]} />
      </section>

      <section aria-labelledby="message-heading" className="mt-14 grid gap-x-12 gap-y-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <h2 id="message-heading" className="font-soft text-3xl leading-tight sm:text-4xl">
            {message.heading}
          </h2>
          <p className="mt-3 text-pretty">{message.text}</p>
          <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener" className="btn btn-line mt-5">
            {message.button}
            <span className="sr-only"> {site.newTab}</span>
          </a>
        </div>
        <p className="rounded-2xl rounded-tl-none bg-cream p-5 whitespace-pre-line text-cocoa">{text}</p>
      </section>
    </div>
  );
}

function Sticks({ item, today, status }: { item: Item; today: Quote[]; status: Reading }) {
  const dearest = Math.max(...today.map((q) => q.price));
  const cheapest = best(today);
  return (
    <ul className="mt-6 space-y-6">
      {[...today]
        .sort((a, b) => Number(b.inStock) - Number(a.inStock) || a.price - b.price)
        .map(({ shop, price, inStock }) => (
          <li key={shop.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <p className="text-lg font-bold">
                {shop.name}
                {shop.id === cheapest.shop.id && inStock && <span className="ml-3 rounded bg-butter px-2 py-0.5 text-base text-cocoa">{board.cheapest}</span>}
              </p>
              <p className="font-soft text-2xl">{rupees(price)}</p>
            </div>
            <div aria-hidden="true" className={`stick mt-1.5 ${inStock ? "" : "opacity-40"}`}>
              <div className="stick-kept" style={{ width: `${(price / dearest) * 100}%` }}>
                <div className="stick-marks" />
              </div>
              {price < dearest && <div className="stick-cut grow" />}
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-5">
              {!inStock ? <span className="font-bold text-jam">{board.out}</span> : price < dearest && <span>{fill(board.less, { n: rupees(dearest - price) })}</span>}
              <span role="status" className="text-milk">
                {{ checking: board.checking, read: board.read, failed: board.readFailed }[status[shop.id]] ?? board.checked}
              </span>
              <a href={`/shops/${shop.id}/${item.id}`} target="_blank" rel="noopener" className="text-link py-1.5">
                {board.page}
                <span className="sr-only">
                  : {shop.name} {site.newTab}
                </span>
              </a>
            </p>
          </li>
        ))}
    </ul>
  );
}

function Plans({ item, today, plan }: { item: Item; today: Quote[]; plan: Plan }) {
  const now = best(today);
  const open = today.filter((q) => q.inStock);
  const dearest = Math.max(...open.map((q) => q.price), now.price);
  const target = plan.targets[item.id];
  const weekly = plan.weekly[item.id] ?? 0;
  const monthly = Math.round(((dearest - now.price) * weekly * 52) / 12);
  const whole = (v: string, max: number) => Math.min(max, Math.max(0, Math.round(Number(v) || 0)));

  return (
    <div className="mt-8 grid gap-6 border-y border-cocoa-line py-6 md:grid-cols-2">
      <div>
        <p className="flex flex-wrap items-center gap-2">
          <label htmlFor="target">{board.target}</label>
          <span className="flex items-center gap-1">
            ₹
            <input
              id="target"
              type="number"
              inputMode="numeric"
              min={0}
              max={99999}
              aria-describedby="target-after target-result"
              value={target || ""}
              onChange={(e) => savePlan({ ...plan, targets: { ...plan.targets, [item.id]: whole(e.target.value, 99999) } })}
              className="field w-24"
            />
          </span>
          <span id="target-after">{board.targetAfter}</span>
        </p>
        <p id="target-result" role="status" className="mt-2 text-lg font-bold text-butter empty:hidden">
          {target
            ? now.price <= target
              ? fill(board.targetHit, { shop: now.shop.name, price: rupees(now.price) })
              : fill(board.targetMiss, { n: rupees(now.price - target) })
            : ""}
        </p>
      </div>
      <div>
        <p className="flex flex-wrap items-center gap-2">
          <label htmlFor="weekly">{board.weekly}</label>
          <input
            id="weekly"
            type="number"
            inputMode="numeric"
            min={0}
            max={9999}
            aria-describedby="weekly-after weekly-result"
            value={weekly || ""}
            onChange={(e) => savePlan({ ...plan, weekly: { ...plan.weekly, [item.id]: whole(e.target.value, 9999) } })}
            className="field w-24"
          />
          <span id="weekly-after">{board.weeklyAfter}</span>
        </p>
        <p id="weekly-result" className="mt-2 text-lg font-bold">
          {monthly ? fill(board.saving, { n: rupees(monthly) }) : weekly ? board.noSaving : ""}
        </p>
      </div>
    </div>
  );
}
