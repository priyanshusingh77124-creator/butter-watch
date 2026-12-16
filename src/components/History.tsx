"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { site, type Item } from "@/data/site";
import { dayName, fill, longDay, priceOn, rupees, type Quote } from "@/lib/prices";

const { chart } = site;
const HEIGHT = 260;
const PAD = { top: 14, right: 14, bottom: 30, left: 50 };

/** Round numbers for the side of the chart, about four of them */
function ticks(low: number, high: number): number[] {
  const step = [5, 10, 20, 25, 50, 100, 200].find((s) => (high - low) / s <= 4) ?? 500;
  const from = Math.floor(low / step) * step;
  return Array.from({ length: Math.ceil((high - from) / step) + 1 }, (_, i) => from + i * step);
}

export function History({ item, day, today, target }: { item: Item; day: number; today: Quote[]; target?: number }) {
  const [range, setRange] = useState(90);
  const [at, setAt] = useState<number>();
  const [width, setWidth] = useState(0);
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const days = Array.from({ length: range }, (_, i) => day - range + 1 + i);
  const series = today.map(({ shop, price }) => ({ shop, values: days.map((d) => (d === day ? price : priceOn(item, shop, d).price)) }));
  const all = series.flatMap((s) => s.values);
  const low = Math.min(...all);
  const high = Math.max(...all);
  // Show the target line only when it's near enough to read
  const line = target && target > low * 0.85 && target < high * 1.15 ? target : undefined;
  const marks = ticks(Math.min(low, line ?? low), Math.max(high, line ?? high));
  const bottom = marks[0];
  const top = marks[marks.length - 1];

  const x = (i: number) => PAD.left + (i / (range - 1)) * (width - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - (v - bottom) / (top - bottom)) * (HEIGHT - PAD.top - PAD.bottom);
  // A price holds until it changes, so the line moves in steps
  const path = (values: number[]) => values.map((v, i) => (i === 0 ? `M${x(0)} ${y(v)}` : v === values[i - 1] && i < values.length - 1 ? "" : `H${x(i)}V${y(v)}`)).join("");

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const share = (e.clientX - box.left - PAD.left) / (box.width - PAD.left - PAD.right);
    setAt(Math.min(range - 1, Math.max(0, Math.round(share * (range - 1)))));
  };
  const press = (e: KeyboardEvent) => {
    const move = { ArrowLeft: -1, ArrowRight: 1, PageUp: -7, PageDown: 7, Home: -range, End: range }[e.key];
    if (e.key === "Escape") setAt(undefined);
    if (!move) return;
    e.preventDefault();
    setAt((i) => Math.min(range - 1, Math.max(0, (i ?? range - 1) + move)));
  };

  const dates = [0, 1, 2, 3].slice(0, width < 420 ? 3 : 4).map((i, _, a) => Math.round((i / (a.length - 1)) * (range - 1)));
  const weeks = days.filter((d) => (day - d) % 7 === 0);

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h3 className="text-xl font-bold">{chart.heading}</h3>
        <fieldset className="flex gap-2">
          <legend className="sr-only">{chart.range}</legend>
          {Object.entries(chart.ranges).map(([n, label]) => (
            <label key={n} className="choice py-1.5!">
              <input
                type="radio"
                name="range"
                checked={Number(n) === range}
                onChange={() => {
                  setRange(Number(n));
                  setAt(undefined);
                }}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </fieldset>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
        {site.shops.map((shop) => (
          <li key={shop.id} className="flex items-center gap-2">
            <span aria-hidden="true" className="h-[3px] w-6 rounded-full" style={{ background: shop.color }} />
            {shop.name}
          </li>
        ))}
      </ul>
      <div
        ref={frame}
        role="img"
        tabIndex={0}
        aria-label={fill(chart.label, { item: item.name, days: range, low: rupees(low), high: rupees(high) })}
        onPointerMove={point}
        onPointerDown={point}
        onPointerLeave={(e) => e.pointerType === "mouse" && setAt(undefined)}
        onBlur={() => setAt(undefined)}
        onKeyDown={press}
        className="relative mt-3 touch-pan-y"
        style={{ height: HEIGHT }}
      >
        {width > 0 && (
          <svg width={width} height={HEIGHT} aria-hidden="true" className="block text-sm">
            {marks.map((m) => (
              <g key={m}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(m)} y2={y(m)} stroke="#5e3a2c" />
                <text x={PAD.left - 8} y={y(m) + 5} textAnchor="end" fill="var(--color-milk)">
                  {rupees(m)}
                </text>
              </g>
            ))}
            {dates.map((i, n) => (
              <text key={i} x={x(i)} y={HEIGHT - 8} textAnchor={n === 0 ? "start" : n === dates.length - 1 ? "end" : "middle"} fill="var(--color-milk)">
                {dayName(days[i])}
              </text>
            ))}
            {line && <line x1={PAD.left} x2={width - PAD.right} y1={y(line)} y2={y(line)} stroke="var(--color-milk)" strokeWidth="1.5" strokeDasharray="6 4" />}
            {at !== undefined && <line x1={x(at)} x2={x(at)} y1={PAD.top} y2={HEIGHT - PAD.bottom} stroke="var(--color-milk)" />}
            {series.map(({ shop, values }) => (
              <path key={shop.id} d={path(values)} fill="none" stroke={shop.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            ))}
            {series.map(({ shop, values }) => (
              <circle key={shop.id} cx={x(at ?? range - 1)} cy={y(values[at ?? range - 1])} r="5" fill={shop.color} stroke="var(--color-cocoa-light)" strokeWidth="2" />
            ))}
            {line && (
              <text x={PAD.left + 6} y={y(line) - 6} fill="var(--color-cream)" stroke="var(--color-cocoa-light)" strokeWidth="4" paintOrder="stroke">
                {fill(chart.target, { price: rupees(line) })}
              </text>
            )}
          </svg>
        )}
        {at !== undefined && width > 0 && (
          <div
            className="pointer-events-none absolute top-0 w-52 rounded-lg bg-cream p-3 text-base leading-snug text-cocoa shadow-lg"
            style={{ left: Math.min(Math.max(0, x(at) + (at > range / 2 ? -220 : 12)), Math.max(0, width - 208)) }}
          >
            <p>{dayName(days[at])}</p>
            {series.map(({ shop, values }) => (
              <p key={shop.id} className="flex items-center gap-2">
                <span className="h-[3px] w-4 rounded-full" style={{ background: shop.color }} />
                <strong>{rupees(values[at])}</strong> <span className="truncate text-sm">{shop.name}</span>
              </p>
            ))}
          </div>
        )}
      </div>
      <p aria-live="polite" className="sr-only">
        {at !== undefined && `${longDay(days[at])}: ${series.map((s) => `${s.shop.name} ${rupees(s.values[at])}`).join(", ")}`}
      </p>
      <details className="mt-3">
        <summary className="text-link inline-block cursor-pointer py-2">{chart.table}</summary>
        <div className="relative overflow-x-auto" role="region" aria-label={fill(chart.tableCaption, { item: item.name })} tabIndex={0}>
          <table className="mt-2 w-full border-collapse text-left">
            <caption className="sr-only">{fill(chart.tableCaption, { item: item.name })}</caption>
            <thead>
              <tr className="border-b border-cocoa-line">
                <th scope="col" className="py-2 pr-4">
                  {chart.week}
                </th>
                {site.shops.map((s) => (
                  <th key={s.id} scope="col" className="py-2 pr-4">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map((d) => (
                <tr key={d} className="border-b border-cocoa-line">
                  <th scope="row" className="py-1.5 pr-4 font-normal whitespace-nowrap">
                    {dayName(d)}
                  </th>
                  {series.map((s) => (
                    <td key={s.shop.id} className="py-1.5 pr-4">
                      {rupees(s.values[days.indexOf(d)])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
