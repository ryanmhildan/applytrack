// Address checks for fetching user-supplied URLs on the server (SSRF guard).
// Pure, so the ranges are unit-tested.

import { isIP } from "node:net";

function ipv4Parts(address: string) {
  const parts = address.split(".").map(Number);
  return parts.length === 4 && parts.every((p) => Number.isInteger(p) && p >= 0 && p <= 255) ? parts : null;
}

function isPrivateIPv4(address: string) {
  const p = ipv4Parts(address);
  if (!p) return true;
  const [a, b] = p;
  return (
    a === 0 || // "this" network
    a === 10 ||
    a === 127 || // loopback
    (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
    (a === 169 && b === 254) || // link-local, cloud metadata (169.254.169.254)
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && p[2] === 0) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) || // benchmarking
    a >= 224 // multicast and reserved
  );
}

/** True for any address that is not a public unicast address (loopback, LAN, link-local, metadata, …). */
export function isPrivateAddress(address: string) {
  const ip = address.replace(/^\[|\]$/g, "").split("%")[0].toLowerCase();
  const version = isIP(ip);
  if (version === 4) return isPrivateIPv4(ip);
  if (version !== 6) return true;

  // IPv4-mapped / -compatible (::ffff:10.0.0.1) and NAT64 (64:ff9b::a00:1) embed an IPv4 address.
  const embedded = ip.match(/^(?:::ffff:|::|64:ff9b::)(\d+\.\d+\.\d+\.\d+)$/);
  if (embedded) return isPrivateIPv4(embedded[1]);
  if (ip.startsWith("::ffff:") || ip.startsWith("64:ff9b:")) return true;

  return (
    ip === "::" ||
    ip === "::1" ||
    /^f[cd]/.test(ip) || // unique local fc00::/7
    /^fe[89ab]/.test(ip) || // link-local fe80::/10
    ip.startsWith("ff") // multicast
  );
}

/** Only plain http(s) on the default ports; no credentials in the URL. */
export function isFetchableUrl(raw: string): URL | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.port && url.port !== "80" && url.port !== "443") return null;
  if (url.username || url.password) return null;
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return null;
  if (isIP(host) && isPrivateAddress(host)) return null;
  return url;
}
