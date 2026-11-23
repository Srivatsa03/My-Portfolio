import { NextRequest, NextResponse } from "next/server";
import { OWNER_COOKIE, clientIp, device, isOwnerToken, netTag, notify, ownerCookieValue } from "@/lib/visit";

// Open /api/visit/me?k=<OWNER_TOKEN> once on each of your own devices.
// That browser then gets a cookie and its visits stop sending alerts.
export async function GET(req: NextRequest) {
  const k = req.nextUrl.searchParams.get("k") ?? "";
  if (!isOwnerToken(k)) return new NextResponse("Not found", { status: 404 });

  const res = NextResponse.redirect(new URL("/", req.url));
  res.cookies.set(OWNER_COOKIE, ownerCookieValue(), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });

  const ua = req.headers.get("user-agent") ?? "";
  await notify({
    title: "Your device is registered",
    message: `${device(ua)} · net ${netTag(clientIp(req))}\nVisits from this browser won't alert you.`,
    priority: 2,
  });
  return res;
}
