/**
 * On first paint, honor ?demo=1 / ?demo=0 and any sessionStorage intent left
 * when Clerk drops the query. Writes the cookie, POSTs /api/demo for a Secure
 * Set-Cookie, then cleans the URL — only after the cookie is in place so the
 * first /api/readings poll is not racing a stripped query.
 */

"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import {
  consumeDemoIntent,
  demoAwareFetch,
  hasDemoIntent,
  readDemoCookie,
  rememberDemoIntent,
  writeDemoCookie,
} from "./demoClient";

export function DemoBootstrap() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() || "/";
  const started = useRef(false);

  const flag = params.get("demo");

  // Sync path: keep demo alive across Clerk redirects that strip ?demo=.
  if (flag === "1") {
    writeDemoCookie(true);
    rememberDemoIntent(true);
  } else if (flag === "0") {
    writeDemoCookie(false);
    rememberDemoIntent(false);
  } else if (hasDemoIntent() && !readDemoCookie()) {
    writeDemoCookie(true);
  }

  useEffect(() => {
    if (started.current) return;

    const wantsOn = flag === "1" || (flag !== "0" && hasDemoIntent());
    const wantsOff = flag === "0";
    if (!wantsOn && !wantsOff) return;
    started.current = true;

    const enabled = wantsOn;
    writeDemoCookie(enabled);
    if (enabled) rememberDemoIntent(true);
    else {
      consumeDemoIntent();
      rememberDemoIntent(false);
    }

    let cancelled = false;
    void (async () => {
      try {
        await demoAwareFetch("/api/demo", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ enabled }),
        });
      } catch {
        // Client cookie already written.
      }
      if (cancelled) return;

      // Strip ?demo= only after cookie + optional Set-Cookie are done.
      if (flag === "1" || flag === "0") {
        const next = new URLSearchParams(params.toString());
        next.delete("demo");
        const query = next.toString();
        router.replace(query ? `${pathname}?${query}` : pathname);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [flag, params, pathname, router]);

  return null;
}
