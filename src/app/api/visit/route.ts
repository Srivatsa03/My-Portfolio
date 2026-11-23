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
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export async function POST(req: NextRequest) {
  const none = new NextResponse(null, { status: 204 });

  // Only the site's own pages may ping, so nobody can flood the alerts.
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host")) {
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
    device(ua),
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
