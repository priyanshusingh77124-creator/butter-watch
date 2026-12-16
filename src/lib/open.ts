import { lookup as dnsLookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import type { LookupFunction } from "node:net";
import type { Transform } from "node:stream";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import { isAllowedUrl, isPublicAddress } from "./address.ts";

export type OpenProblem = "notfound" | "timeout" | "certificate" | "refused" | "private" | "redirects";

export class OpenError extends Error {
  readonly problem: OpenProblem;
  constructor(problem: OpenProblem) {
    super(problem);
    this.problem = problem;
  }
}

export type Opened = { url: URL; status: number; headers: http.IncomingHttpHeaders; body: string; waited: number };

/**
 * Looks the name up and refuses private addresses. The connection uses the
 * address checked here, so it can't be swapped for another one afterwards.
 */
const publicLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 4);
    if (!addresses.length || addresses.some((a) => !isPublicAddress(a.address))) {
      return callback(new OpenError("private") as NodeJS.ErrnoException, "", 4);
    }
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
};

function problemFor(error: unknown): OpenError {
  if (error instanceof OpenError) return error;
  const code = (error as NodeJS.ErrnoException)?.code ?? "";
  if (code === "ENOTFOUND" || code === "EAI_AGAIN" || code === "ENODATA") return new OpenError("notfound");
  if (/CERT|SSL|TLS|SELF_SIGNED|UNABLE_TO_VERIFY|EPROTO/.test(code)) return new OpenError("certificate");
  return new OpenError("refused");
}

const unzippers = new Map<string, () => Transform>([
  ["gzip", createGunzip],
  ["x-gzip", createGunzip],
  ["br", createBrotliDecompress],
  ["deflate", createInflate],
]);

type Cookie = { domain: string; name: string; value: string };

/** Cookies last for one check only. Some sign-in systems redirect in circles without them. */
function keepCookies(jar: Cookie[], url: URL, headers: string[] = []) {
  for (const header of headers) {
    const [pair, ...attributes] = header.split(";");
    const equals = pair.indexOf("=");
    if (equals < 1) continue;
    const given = attributes.map((a) => /^\s*domain\s*=\s*\.?(\S+)\s*$/i.exec(a)?.[1].toLowerCase()).find(Boolean);
    const domain = given && url.hostname.endsWith(`.${given}`) ? given : url.hostname;
    const name = pair.slice(0, equals).trim();
    const old = jar.findIndex((c) => c.name === name && c.domain === domain);
    if (old >= 0) jar.splice(old, 1);
    if (jar.length < 50) jar.push({ domain, name, value: pair.slice(equals + 1).trim() });
  }
}

const cookiesFor = (jar: Cookie[], url: URL) =>
  jar
    .filter((c) => url.hostname === c.domain || url.hostname.endsWith(`.${c.domain}`))
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

function request(url: URL, signal: AbortSignal, maxBytes: number, cookie: string): Promise<Opened> {
  return new Promise((resolve, reject) => {
    const started = performance.now();
    const fail = (e: unknown) => reject(signal.aborted ? new OpenError("timeout") : problemFor(e));
    const req = (url.protocol === "https:" ? https : http).get(
      url,
      {
        agent: false,
        lookup: publicLookup,
        signal,
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; HeadScratchPriceReader/1.0; +https://butter-watch.vercel.app)",
          accept: "text/html,application/xhtml+xml,text/plain,application/xml;q=0.9,*/*;q=0.5",
          "accept-encoding": "gzip, deflate, br",
          "accept-language": "en",
          ...(cookie && { cookie }),
        },
      },
      (res) => {
        const waited = performance.now() - started;
        const unzip = unzippers.get(res.headers["content-encoding"]?.toLowerCase() ?? "")?.();
        const stream = unzip ? res.pipe(unzip) : res;
        const chunks: Buffer[] = [];
        let size = 0;
        const finish = () => {
          resolve({ url, status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks).toString("utf8"), waited });
          req.destroy();
        };
        stream.on("data", (chunk: Buffer) => {
          chunks.push(chunk);
          size += chunk.length;
          if (size >= maxBytes) finish();
        });
        stream.on("end", finish);
        stream.on("error", fail);
        res.on("error", fail);
      },
    );
    req.on("error", fail);
  });
}

/** Opens a page like a browser would, following redirects and checking every hop. */
export async function open(start: URL, { timeout = 10_000, maxBytes = 2_000_000 } = {}): Promise<Opened> {
  const signal = AbortSignal.timeout(timeout);
  const jar: Cookie[] = [];
  let url = start;
  for (let hop = 0; hop <= 8; hop++) {
    if (!isAllowedUrl(url)) throw new OpenError("private");
    const page = await request(url, signal, maxBytes, cookiesFor(jar, url));
    keepCookies(jar, url, page.headers["set-cookie"]);
    const next = page.status >= 300 && page.status < 400 ? page.headers.location : undefined;
    if (!next) return page;
    try {
      url = new URL(next, url);
    } catch {
      throw new OpenError("refused");
    }
  }
  throw new OpenError("redirects");
}
