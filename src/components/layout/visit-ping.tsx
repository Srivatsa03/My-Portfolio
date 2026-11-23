"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

interface Visitor {
  id: string;
  n: number;
  first: number;
}

// Tells /api/visit about each page view. The browser keeps an anonymous id
// and a visit count so repeat visitors can be told apart.
export function VisitPing() {
  const pathname = usePathname();

  useEffect(() => {
    let v: Visitor | null = null;
    let newSession = true;
    let ref: string | null = null;
    try {
      newSession = !sessionStorage.getItem("sk_s");
      v = JSON.parse(localStorage.getItem("sk_v") ?? "null");
      if (!v) {
        v = { id: crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, "0").slice(0, 6), n: 0, first: Date.now() };
      }
      if (newSession) {
        v.n += 1;
        sessionStorage.setItem("sk_s", "1");
        localStorage.setItem("sk_v", JSON.stringify(v));
      }
      const tag = new URLSearchParams(window.location.search).get("r");
      if (tag) sessionStorage.setItem("sk_r", tag);
      ref = sessionStorage.getItem("sk_r");
    } catch {}

    const send = (hints: { model?: string; platformVersion?: string }) =>
      fetch("/api/visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: pathname,
          ref,
          referrer: newSession ? document.referrer : "",
          id: v?.id,
          n: v?.n,
          first: v?.first,
          newSession,
          // Screen size tells iPhone models apart; Android Chrome reports its model directly.
          screen: { w: window.screen.width, h: window.screen.height, r: window.devicePixelRatio },
          model: hints.model,
          osVersion: hints.platformVersion,
        }),
        keepalive: true,
      }).catch(() => {});

    const uaData = (navigator as Navigator & {
      userAgentData?: { getHighEntropyValues(h: string[]): Promise<{ model?: string; platformVersion?: string }> };
    }).userAgentData;
    if (uaData) {
      uaData.getHighEntropyValues(["model", "platformVersion"]).then(send, () => send({}));
    } else {
      send({});
    }
  }, [pathname]);

  return null;
}
