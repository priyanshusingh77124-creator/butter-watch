import type { NextRequest } from "next/server";
import { parseAddress } from "@/lib/address";
import { open, OpenError } from "@/lib/open";
import { keepsOff, readPrice, type Found } from "@/lib/read";

export type ReadProblem = "invalid" | "busy" | "robots" | "blocked" | "noprice" | "notfound" | "unreachable";
export type ReadResponse = (Found & { shop: string }) | { problem: ReadProblem };

const LIMIT = 8;
const recent = new Map<string, number[]>();

/** Pages per visitor in the last minute. Kept per server, which is enough to stop casual overuse. */
function tooMany(visitor: string): boolean {
  const now = Date.now();
  if (recent.size > 5000) recent.clear();
  const times = (recent.get(visitor) ?? []).filter((t) => now - t < 60_000);
  times.push(now);
  recent.set(visitor, times);
  return times.length > LIMIT;
}

const reply = (body: ReadResponse, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });

export async function GET(request: NextRequest) {
  const address = parseAddress(request.nextUrl.searchParams.get("url") ?? "");
  if (!address) return reply({ problem: "invalid" }, 400);
  if (tooMany(request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local")) return reply({ problem: "busy" }, 429);

  const robots = await open(new URL("/robots.txt", address), { timeout: 4000, maxBytes: 200_000 }).catch(() => null);
  if (robots?.status === 200 && !/<html/i.test(robots.body) && keepsOff(robots.body, address.pathname + address.search)) return reply({ problem: "robots" });

  try {
    const page = await open(address, { timeout: 12_000 });
    if ([401, 403, 406, 429, 503].includes(page.status)) return reply({ problem: "blocked" });
    if (page.status >= 400) return reply({ problem: "noprice" });
    const found = readPrice(page.body);
    return reply(found ? { ...found, shop: page.url.hostname.replace(/^www\./, "") } : { problem: "noprice" });
  } catch (error) {
    const problem = error instanceof OpenError ? error.problem : "refused";
    return reply({ problem: problem === "private" ? "invalid" : problem === "notfound" ? "notfound" : "unreachable" });
  }
}
