/**
 * Browser helpers for per-session demo mode (cookie hvac_demo=1).
 * Monitor-only — never talks to equipment.
 */

"use client";

export const DEMO_COOKIE = "hvac_demo";
export const DEMO_INTENT_KEY = "hvac_demo_intent";

/** True when the browser has the demo cookie set. */
export function readDemoCookie(): boolean {
  if (typeof document === "undefined") return false;
  return /(?:^|;\s*)hvac_demo=1(?:;|$)/.test(document.cookie);
}

/** Cookie attributes that work on iPhone Safari over HTTPS. */
function demoCookieAttributes(enabled: boolean): string {
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";
  if (enabled) {
    return `${DEMO_COOKIE}=1; path=/; max-age=31536000; SameSite=Lax${secure}`;
  }
  return `${DEMO_COOKIE}=; path=/; max-age=0; SameSite=Lax${secure}`;
}

/** Set or clear the demo cookie in the browser. */
export function writeDemoCookie(enabled: boolean): void {
  if (typeof document === "undefined") return;
  document.cookie = demoCookieAttributes(enabled);
}

/** Remember demo intent across Clerk redirects that drop ?demo=1. */
export function rememberDemoIntent(enabled: boolean): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    if (enabled) sessionStorage.setItem(DEMO_INTENT_KEY, "1");
    else sessionStorage.removeItem(DEMO_INTENT_KEY);
  } catch {
    // Private mode / blocked storage — cookie + header still work.
  }
}

/** True when a prior navigation asked for demo before auth finished. */
export function consumeDemoIntent(): boolean {
  if (typeof sessionStorage === "undefined") return false;
  try {
    const value = sessionStorage.getItem(DEMO_INTENT_KEY);
    if (value === "1") {
      sessionStorage.removeItem(DEMO_INTENT_KEY);
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

/** Peek without clearing — used while bootstrapping. */
export function hasDemoIntent(): boolean {
  if (typeof sessionStorage === "undefined") return false;
  try {
    return sessionStorage.getItem(DEMO_INTENT_KEY) === "1";
  } catch {
    return false;
  }
}

/** Enter demo: set cookie and reload so every poll picks it up. */
export function enterDemoMode(): void {
  writeDemoCookie(true);
  rememberDemoIntent(true);
  if (typeof window !== "undefined") {
    const url = new URL(window.location.href);
    url.searchParams.set("demo", "1");
    window.location.assign(url.pathname + url.search + url.hash);
  }
}

/** Leave demo: clear cookie and reload without ?demo=. */
export function exitDemoMode(): void {
  writeDemoCookie(false);
  rememberDemoIntent(false);
  if (typeof window !== "undefined") {
    const url = new URL(window.location.href);
    url.searchParams.delete("demo");
    window.location.assign(url.pathname + url.search + url.hash);
  }
}

/** True when cookie, pending intent, or current URL asks for demo. */
export function clientWantsDemo(): boolean {
  if (typeof window === "undefined") return false;
  if (readDemoCookie()) return true;
  if (hasDemoIntent()) return true;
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
