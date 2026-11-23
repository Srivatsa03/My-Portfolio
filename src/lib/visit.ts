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

// Apple hides the iPhone model, but the screen size (in CSS pixels, portrait)
// narrows it to a group. The pixel ratio splits the one size two groups share.
const IPHONES: Record<string, string> = {
  "375x667": "iPhone SE / 6 / 7 / 8",
  "414x736": "iPhone 6 / 7 / 8 Plus",
  "375x812": "iPhone X / XS / 11 Pro / 12 mini / 13 mini",
  "414x896@2": "iPhone XR / 11",
  "414x896@3": "iPhone XS Max / 11 Pro Max",
  "390x844": "iPhone 12 / 13 / 14 / 16e (or 12 Pro / 13 Pro)",
  "428x926": "iPhone 12 Pro Max / 13 Pro Max / 14 Plus",
  "393x852": "iPhone 14 Pro / 15 / 15 Pro / 16",
  "430x932": "iPhone 14 Pro Max / 15 Plus / 15 Pro Max / 16 Plus",
  "402x874": "iPhone 16 Pro / 17 / 17 Pro",
  "420x912": "iPhone Air",
  "440x956": "iPhone 16 Pro Max / 17 Pro Max",
};

// Samsung reports a model code; the common ones get their real name.
const SAMSUNG: Record<string, string> = {
  "S901": "Galaxy S22", "S906": "Galaxy S22+", "S908": "Galaxy S22 Ultra",
  "S911": "Galaxy S23", "S916": "Galaxy S23+", "S918": "Galaxy S23 Ultra", "S711": "Galaxy S23 FE",
  "S921": "Galaxy S24", "S926": "Galaxy S24+", "S928": "Galaxy S24 Ultra", "S721": "Galaxy S24 FE",
  "S931": "Galaxy S25", "S936": "Galaxy S25+", "S938": "Galaxy S25 Ultra", "S937": "Galaxy S25 Edge",
  "F946": "Galaxy Z Fold5", "F956": "Galaxy Z Fold6", "F966": "Galaxy Z Fold7",
  "F731": "Galaxy Z Flip5", "F741": "Galaxy Z Flip6", "F766": "Galaxy Z Flip7",
  "A546": "Galaxy A54", "A556": "Galaxy A55", "A566": "Galaxy A56",
  "A356": "Galaxy A35", "A366": "Galaxy A36", "A256": "Galaxy A25", "A266": "Galaxy A26",
  "A155": "Galaxy A15", "A156": "Galaxy A15", "A165": "Galaxy A16", "A166": "Galaxy A16",
};

export interface DeviceInfo {
  model?: string;
  osVersion?: string;
  screen?: { w: number; h: number; r: number };
}

function phoneName(os: string, ua: string, info: DeviceInfo) {
  if (os === "iPhone") {
    const s = info.screen;
    const w = s && Math.min(s.w, s.h);
    const h = s && Math.max(s.w, s.h);
    const group = s && (IPHONES[`${w}x${h}@${Math.round(s.r)}`] ?? IPHONES[`${w}x${h}`]);
    // Safari's Version/ token tracks iOS; the OS token is frozen in newer Safari.
    const v = ua.match(/Version\/(\d+(?:\.\d+)?)/)?.[1] ?? ua.match(/OS (\d+)_(\d+)/)?.slice(1, 3).join(".");
    return [group ?? (s ? `iPhone (screen ${w}×${h})` : "iPhone"), v && `iOS ${v}`].filter(Boolean).join(" · ");
  }
  if (os === "Android") {
    const m = info.model;
    const name = m?.startsWith("SM-") ? `${SAMSUNG[m.slice(3, 7)] ?? "Samsung"} (${m})` : m || null;
    const v = info.osVersion?.split(".")[0];
    return [name ?? "Android phone (model hidden)", v && `Android ${v}`].filter(Boolean).join(" · ");
  }
  return os;
}

export function device(ua: string, info: DeviceInfo = {}) {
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
  return `${phoneName(os, ua, info)} · ${app ?? browser}`;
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
