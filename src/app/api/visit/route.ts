import { NextRequest, NextResponse } from "next/server";
import { clientIp, device, isBot, isHomeNet, isOwner, netTag, network, notify, place } from "@/lib/visit";

interface Ping {
  path?: unknown;
  ref?: unknown;
  referrer?: unknown;
  id?: unknown;
  n?: unknown;
  first?: unknown;
  newSession?: unknown;
  model?: unknown;
  osVersion?: unknown;
  screen?: unknown;
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 && v < 10000 ? v : 0);

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export async function POST(req: NextRequest) {
  const none = new NextResponse(null, { status: 204 });

  // Only the site's own pages may ping, so nobody can flood the alerts.
  // iPhone Safari can leave out Origin on this request, so Referer and
  // Sec-Fetch-Site count too; a header that names another site is refused.
  const host = req.headers.get("host");
  const origin = req.headers.get("origin") === "null" ? null : req.headers.get("origin");
  const referer = req.headers.get("referer");
  const site = req.headers.get("sec-fetch-site");
  const hostOf = (u: string) => {
    try {
      return new URL(u).host;
    } catch {
      return "";
    }
  };
  if ((origin && hostOf(origin) !== host) || (!origin && referer && hostOf(referer) !== host) || (site && site !== "same-origin")) {
    console.warn("visit refused", { origin, referer, site, host });
    return new NextResponse(null, { status: 403 });
  }

  const ua = req.headers.get("user-agent") ?? "";
  if (isOwner(req) || isBot(ua)) return none;

  let p: Ping;
  try {
    p = await req.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const path = str(p.path, 200);
  if (!path.startsWith("/")) return new NextResponse(null, { status: 400 });
  const ref = str(p.ref, 40).replace(/[^\w-]/g, "");
  const id = str(p.id, 12).replace(/[^0-9a-f]/g, "");
  const n = typeof p.n === "number" && p.n > 0 ? Math.floor(p.n) : 0;
  const first = typeof p.first === "number" ? p.first : 0;
  const newSession = p.newSession === true;
  const sc = (p.screen ?? {}) as { w?: unknown; h?: unknown; r?: unknown };
  const info = {
    model: str(p.model, 40).replace(/[^\w .()+-]/g, "") || undefined,
    osVersion: str(p.osVersion, 12).replace(/[^\d.]/g, "") || undefined,
    screen: num(sc.w) && num(sc.h) ? { w: num(sc.w), h: num(sc.h), r: num(sc.r) || 1 } : undefined,
  };

  let from = "";
  try {
    const r = new URL(str(p.referrer, 300));
    if (r.host !== req.headers.get("host")) from = r.hostname.replace(/^www\./, "");
  } catch {}

  const ip = clientIp(req);
  const tag = netTag(ip);
  const net = await network(ip);
  const firstSeen = first
    ? new Date(first).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Chicago" })
    : "";

  const lines = [
    device(ua, info),
    `${net} · net ${tag}${isHomeNet(tag) ? " · YOUR HOME NETWORK" : ""}`,
    from && `came from ${from}`,
    ref && `link tag: ${ref}`,
    id && `visitor ${id} · visit ${n}${firstSeen ? ` · first seen ${firstSeen}` : ""}`,
  ].filter(Boolean);

  await notify({
    title: `${place(req)} · ${path}`,
    message: lines.join("\n"),
    // The first page of a visit buzzes; later pages in the same visit arrive quietly.
    priority: newSession ? 3 : 2,
  });

  return none;
}
