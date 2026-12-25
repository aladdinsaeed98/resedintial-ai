/**
 * Browser helpers for per-session demo mode (cookie hvac_demo=1).
 * Monitor-only — never talks to equipment.
 */

"use client";

export const DEMO_COOKIE = "hvac_demo";

/** True when the browser has the demo cookie set. */
export function readDemoCookie(): boolean {
  if (typeof document === "undefined") return false;
  return /(?:^|;\s*)hvac_demo=1(?:;|$)/.test(document.cookie);
}

/** Set or clear the demo cookie in the browser. */
export function writeDemoCookie(enabled: boolean): void {
  if (typeof document === "undefined") return;
  if (enabled) {
    document.cookie = `${DEMO_COOKIE}=1; path=/; max-age=31536000; SameSite=Lax`;
  } else {
    document.cookie = `${DEMO_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  }
}

/** Enter demo: set cookie and reload so every poll picks it up. */
export function enterDemoMode(): void {
  writeDemoCookie(true);
  if (typeof window !== "undefined") {
    const url = new URL(window.location.href);
    url.searchParams.set("demo", "1");
    window.location.assign(url.pathname + url.search + url.hash);
  }
}

/** Leave demo: clear cookie and reload without ?demo=. */
export function exitDemoMode(): void {
  writeDemoCookie(false);
  if (typeof window !== "undefined") {
    const url = new URL(window.location.href);
    url.searchParams.delete("demo");
    window.location.assign(url.pathname + url.search + url.hash);
  }
}

/** True when cookie or current URL asks for demo (covers the first poll). */
export function clientWantsDemo(): boolean {
  if (typeof window === "undefined") return false;
  if (readDemoCookie()) return true;
  try {
    return new URL(window.location.href).searchParams.get("demo") === "1";
  } catch {
    return false;
  }
}

/**
 * Same-origin fetch so the demo cookie is sent. Also sends x-hvac-demo when
 * the client is entering demo, so the first poll works before Set-Cookie.
 */
export function demoAwareFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const headers = new Headers(init?.headers);
  if (clientWantsDemo() && !headers.has("x-hvac-demo")) {
    headers.set("x-hvac-demo", "1");
  }
  return fetch(input, {
    ...init,
    headers,
    credentials: "same-origin",
    cache: init?.cache ?? "no-store",
  });
}
