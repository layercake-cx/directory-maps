import { request } from "node:https";
import { resolve4 } from "node:dns/promises";
import { htmlToText } from "../_shared/entryResearch.ts";

// Resolve once, reject mixed public/private answers, connect to the checked
// numeric address with the original TLS name. Never forward cookies or redirects.
export function publicAddress(address: string) {
  const parts = address.split(".").map(Number);
  if (
    parts.length !== 4 ||
    parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)
  ) return false;
  const [a, b, c] = parts;
  return a > 0 && a < 224 && a !== 10 && a !== 127 &&
    !(a === 100 && b >= 64 && b <= 127) && !(a === 169 && b === 254) &&
    !(a === 172 && b >= 16 && b <= 31) &&
    !(a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) &&
    !(a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) &&
    !(a === 203 && b === 0 && c === 113);
}
export function pageURL(value: string) {
  const u = new URL(value);
  if (
    u.protocol !== "https:" || u.username || u.password || u.port || u.search ||
    u.hash ||
    !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) ||
    /\.(local|internal|localhost|home|lan)$/i.test(u.hostname)
  ) {
    throw Error("Invalid public URL");
  }
  return u;
}
export async function publicPage(value: string, signal: AbortSignal) {
  const url = pageURL(value);
  const ips = await resolve4(url.hostname);
  if (!ips.length || !ips.every(publicAddress)) throw Error("Non-public host");
  signal.throwIfAborted();
  return await new Promise<string>((resolve, reject) => {
    const req = request({
      hostname: ips[0],
      servername: url.hostname,
      path: url.pathname,
      port: 443,
      agent: false,
      signal,
      headers: {
        host: url.hostname,
        accept: "text/html",
        "user-agent": "DiscoverResearch/1.0",
      },
    }, (res) => {
      if (
        res.statusCode !== 200 ||
        !/^text\/html\b/i.test(res.headers["content-type"] ?? "") ||
        res.headers["www-authenticate"]
      ) {
        res.destroy();
        reject(Error("Public HTML required"));
        return;
      }
      let html = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        html += chunk;
        if (html.length > 256000) {
          res.destroy();
          reject(Error("Page limit"));
        }
      });
      res.on("error", reject);
      res.on("end", () => resolve(htmlToText(html).slice(0, 8000)));
    });
    req.on("error", reject);
    req.end();
  });
}
