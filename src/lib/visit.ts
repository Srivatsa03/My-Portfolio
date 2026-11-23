import { createHash, createHmac, timingSafeEqual } from "crypto";
import type { NextRequest } from "next/server";

// Visit alerts: each page view is pushed to a private ntfy topic.
// Nothing is stored, and the raw IP never leaves this server except for the
// one network lookup below.
const NTFY_TOPIC = process.env.NTFY_TOPIC;
const OWNER_TOKEN = process.env.OWNER_TOKEN ?? "";
// Comma-separated net tags to label as "your home network".
const HOME_NETS = (process.env.HOME_NET ?? "").split(",").map((s) => s.trim()).filter(Boolean);

export const OWNER_COOKIE = "sk_owner";

export function ownerCookieValue() {
  return createHmac("sha256", OWNER_TOKEN).update("owner").digest("hex");
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function isOwnerToken(k: string) {
  return OWNER_TOKEN.length > 0 && safeEqual(k, OWNER_TOKEN);
}

export function isOwner(req: NextRequest) {
  const c = req.cookies.get(OWNER_COOKIE)?.value;
  return OWNER_TOKEN.length > 0 && !!c && safeEqual(c, ownerCookieValue());
}

export function clientIp(req: NextRequest) {
  return req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
}

// A short, salted hash of the IP: the same network gets the same tag, and
// the IP itself can't be read back from it.
export function netTag(ip: string) {
  return createHash("sha256").update(`${OWNER_TOKEN}:${ip}`).digest("hex").slice(0, 4);
}

export function isHomeNet(tag: string) {
  return HOME_NETS.includes(tag);
}

export function place(req: NextRequest) {
  const city = req.headers.get("x-vercel-ip-city");
  const region = req.headers.get("x-vercel-ip-country-region");
  const country = req.headers.get("x-vercel-ip-country");
  const parts = [city && decodeURIComponent(city), country === "US" ? region : country].filter(Boolean);
  return parts.length ? parts.join(", ") : "Unknown place";
}

export function device(ua: string) {
  const os =
    /iPhone/.test(ua) ? "iPhone" :
    /iPad/.test(ua) ? "iPad" :
    /Android/.test(ua) ? "Android" :
    /CrOS/.test(ua) ? "Chromebook" :
    /Macintosh|Mac OS X/.test(ua) ? "Mac" :
    /Windows/.test(ua) ? "Windows" :
    /Linux/.test(ua) ? "Linux" : "Unknown device";
  const app =
    /Instagram/.test(ua) ? "Instagram app" :
    /FBAN|FBAV/.test(ua) ? "Facebook app" :
    /LinkedInApp/.test(ua) ? "LinkedIn app" :
    /Snapchat/.test(ua) ? "Snapchat app" :
    /WhatsApp/.test(ua) ? "WhatsApp" : null;
  const browser =
    /Edg\//.test(ua) ? "Edge" :
    /SamsungBrowser/.test(ua) ? "Samsung Internet" :
    /OPR\//.test(ua) ? "Opera" :
    /Firefox|FxiOS/.test(ua) ? "Firefox" :
    /CriOS|Chrome\//.test(ua) ? "Chrome" :
    /Safari/.test(ua) ? "Safari" : "Browser";
  return `${os} · ${app ?? browser}`;
}

export function isBot(ua: string) {
  return !ua || /bot|crawl|spider|slurp|headless|lighthouse|preview|monitor/i.test(ua);
}

interface IpInfo {
  status: string;
  isp?: string;
  org?: string;
  mobile?: boolean;
  proxy?: boolean;
  hosting?: boolean;
}

// Who owns the connection: a company on an office network, otherwise the
// home internet or phone carrier. ip-api.com's free endpoint is HTTP only.
export async function network(ip: string) {
  if (!ip || ip === "127.0.0.1" || ip === "::1") return "Local network";
  try {
    const res = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,isp,org,mobile,proxy,hosting`, {
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });
    const d: IpInfo = await res.json();
    if (d.status !== "success") return "Unknown network";
    const name = d.org && d.org !== d.isp ? `${d.org} (${d.isp})` : d.isp ?? "Unknown network";
    const kind = d.hosting ? " · data center" : d.proxy ? " · VPN or proxy" : d.mobile ? " · mobile data" : "";
    return name + kind;
  } catch {
    return "Unknown network";
  }
}

export async function notify(n: { title: string; message: string; priority: number }) {
  if (!NTFY_TOPIC) return;
  await fetch("https://ntfy.sh/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic: NTFY_TOPIC, ...n }),
    signal: AbortSignal.timeout(4000),
  }).catch(() => {});
}
