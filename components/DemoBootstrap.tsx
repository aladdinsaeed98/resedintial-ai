/**
 * On first paint, honor ?demo=1 / ?demo=0 by writing the hvac_demo cookie.
 * Lets production (where HVAC_DEMO is unset) enter demo without a deploy.
 * Cookie is written during render so the first /api/readings poll can see it.
 */

"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { writeDemoCookie } from "./demoClient";

export function DemoBootstrap() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() || "/";
  const wrote = useRef(false);

  const flag = params.get("demo");
  if ((flag === "1" || flag === "0") && !wrote.current) {
    writeDemoCookie(flag === "1");
    wrote.current = true;
  }

  useEffect(() => {
    if (flag !== "1" && flag !== "0") return;
    const next = new URLSearchParams(params.toString());
    next.delete("demo");
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }, [flag, params, pathname, router]);

  return null;
}
