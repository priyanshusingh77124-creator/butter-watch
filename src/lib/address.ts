import { BlockList, isIP } from "node:net";

const privateRanges = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 3],
] as const) {
  privateRanges.addSubnet(net, prefix, "ipv4");
}

// Only 2000::/3 is public IPv6. Inside it, these can wrap or stand in for other addresses.
const publicV6 = new BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");
const wrappedV6 = new BlockList();
wrappedV6.addSubnet("2001::", 23, "ipv6");
wrappedV6.addSubnet("2001:db8::", 32, "ipv6");
wrappedV6.addSubnet("2002::", 16, "ipv6");

/** True for addresses on the open internet, false for local networks and cloud internals. */
export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return !privateRanges.check(address, "ipv4");
  if (family === 6) return publicV6.check(address, "ipv6") && !wrappedV6.check(address, "ipv6");
  return false;
}

/** Turns what someone typed into a web address we're willing to open, or null. */
export function parseAddress(input: string): URL | null {
  const text = input.trim();
  if (!text || text.length > 500 || /\s/.test(text)) return null;
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text);
  let url: URL;
  try {
    url = new URL(hasScheme ? text : `https://${text}`);
  } catch {
    return null;
  }
  return isAllowedUrl(url) ? url : null;
}

/** Normal websites only: a name with a dot, the usual ports, no login details. */
export function isAllowedUrl(url: URL): boolean {
  const host = url.hostname.replace(/\.$/, "");
  return (
    (url.protocol === "https:" || url.protocol === "http:") &&
    url.port === "" &&
    !url.username &&
    !url.password &&
    host.includes(".") &&
    !host.startsWith("[") &&
    isIP(host) === 0 &&
    !/\.(local|localhost|internal|home|lan|arpa|test|invalid|onion)$/i.test(host)
  );
}
