// Safe image fetching (SSRF defence) - blueprint ch. 7.4.
// Enforces https, an exact hostname allowlist, public-IP-only resolution,
// manual redirect handling with re-validation, a size cap and a content-type
// check. The sandbox seed uses locally generated images instead of fetching,
// but this module ships with the codebase for production use.
import dns from "node:dns/promises";
import ipaddr from "ipaddr.js";

const MAX_BYTES = 6 * 1024 * 1024;

async function assertPublicHost(hostname: string): Promise<void> {
  const addrs = await dns.lookup(hostname, { all: true, verbatim: true });
  if (addrs.length === 0) throw new Error("dns: no address");
  for (const a of addrs) {
    const range = ipaddr.process(a.address).range(); // process() unwraps IPv4-mapped IPv6
    // private, loopback, linkLocal, ...
    if (range !== "unicast") throw new Error(`blocked address range: ${range}`);
  }
}

export async function safeFetchImage(rawUrl: string, allowedHosts: string[], maxHops = 3): Promise<Buffer> {
  let url = new URL(rawUrl);
  for (let hop = 0; hop <= maxHops; hop++) {
    if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443"))
      throw new Error("url not allowed");
    if (!allowedHosts.includes(url.hostname.toLowerCase()))
      throw new Error(`host not allowlisted: ${url.hostname}`);
    await assertPublicHost(url.hostname);

    const res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
      headers: { accept: "image/avif,image/webp,image/*", "user-agent": "trendn-image-bot/1.0" },
    });
    if (res.status >= 300 && res.status < 400) {
      // re-validate every hop
      const loc = res.headers.get("location");
      if (!loc) throw new Error("redirect without location");
      url = new URL(loc, url);
      continue;
    }
    if (!res.ok || !res.body) throw new Error(`http ${res.status}`);
    if (!/^image\/(jpeg|png|webp|avif)/i.test(res.headers.get("content-type") ?? ""))
      throw new Error("not an image");
    if (Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) throw new Error("too large");

    const chunks: Uint8Array[] = [];
    let total = 0;
    for await (const c of res.body as unknown as AsyncIterable<Uint8Array>) {
      // stream with a hard cap
      total += c.byteLength;
      if (total > MAX_BYTES) throw new Error("too large");
      chunks.push(c);
    }
    return Buffer.concat(chunks);
  }
  throw new Error("too many redirects");
}
