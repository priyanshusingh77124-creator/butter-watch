"use client";

import { useState, type FormEvent } from "react";
import type { ReadResponse } from "@/app/api/read/route";
import { site } from "@/data/site";

const { real } = site;

function showPrice(price: number, currency: string): string {
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-GB", { style: "currency", currency, minimumFractionDigits: Number.isInteger(price) ? 0 : 2 }).format(price);
  } catch {
    return `${price} ${currency}`.trim();
  }
}

export function RealPage() {
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<ReadResponse>();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const url = String(new FormData(e.currentTarget).get("url")).trim();
    if (!url || busy) return;
    setBusy(true);
    setAnswer(undefined);
    try {
      const response = await fetch(`/api/read?url=${encodeURIComponent(url)}`);
      setAnswer((await response.json()) as ReadResponse);
    } catch {
      setAnswer({ problem: "unreachable" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form onSubmit={submit} className="mt-5 max-w-2xl">
        <label htmlFor="url" className="font-bold">
          {real.label}
        </label>
        <div className="mt-1 flex flex-wrap gap-2">
          <input id="url" name="url" type="text" inputMode="url" autoCapitalize="none" autoComplete="off" spellCheck={false} required maxLength={500} placeholder={real.placeholder} className="field min-w-0 flex-[1_1_18rem] border-cocoa!" />
          <button type="submit" disabled={busy} className="btn bg-cocoa text-cream hover:bg-cocoa-line">
            {real.button}
          </button>
        </div>
      </form>
      <div role="status" className="mt-5 min-h-14 max-w-2xl">
        {busy && <p>{real.reading}</p>}
        {answer &&
          ("problem" in answer ? (
            <p className="text-lg font-bold text-pretty">{real.problems[answer.problem]}</p>
          ) : (
            <>
              <p className="font-soft text-5xl">{showPrice(answer.price, answer.currency)}</p>
              <p className="mt-1 text-lg wrap-anywhere">
                {answer.name && <strong>{answer.name}</strong>}
                {answer.name && ", "}
                {answer.shop}
              </p>
              <p>
                {answer.inStock !== undefined && `${answer.inStock ? real.inStock : real.outOfStock}. `}
                {real.how[answer.how]}
              </p>
            </>
          ))}
      </div>
    </>
  );
}
