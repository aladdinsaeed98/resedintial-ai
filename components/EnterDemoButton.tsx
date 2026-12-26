/**
 * Phone-friendly control to enter (or exit) per-session demo mode.
 * Uses a real <button> with ≥44×44px hit area — not an inline text link.
 */

"use client";

import { useState } from "react";

import {
  demoAwareFetch,
  enterDemoMode,
  exitDemoMode,
} from "./demoClient";

export function EnterDemoButton({
  mode = "enter",
  className = "",
  label,
}: {
  mode?: "enter" | "exit";
  className?: string;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const entering = mode === "enter";
  const text =
    label ?? (entering ? "Enter demo" : "Exit demo");

  async function onActivate() {
    if (busy) return;
    setBusy(true);
    try {
      await demoAwareFetch("/api/demo", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ enabled: entering }),
      });
    } catch {
      // Client cookie + reload below still flips the session.
    }
    if (entering) enterDemoMode();
    else exitDemoMode();
  }

  return (
    <button
      type="button"
      className={`demo-cta ${entering ? "demo-cta-enter" : "demo-cta-exit"}${className ? ` ${className}` : ""}`}
      disabled={busy}
      aria-busy={busy}
      onClick={() => void onActivate()}
    >
      {busy ? (entering ? "Entering…" : "Exiting…") : text}
    </button>
  );
}
