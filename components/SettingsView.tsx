/**
 * Settings: per-session demo mode toggle. Monitor-only — no equipment controls.
 */

"use client";

import { useEffect, useState } from "react";

import {
  demoAwareFetch,
  enterDemoMode,
  exitDemoMode,
  readDemoCookie,
} from "./demoClient";

export function SettingsView() {
  const [demoOn, setDemoOn] = useState(false);

  useEffect(() => {
    setDemoOn(readDemoCookie());
  }, []);

  async function toggle(next: boolean) {
    try {
      await demoAwareFetch("/api/demo", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ enabled: next }),
      });
    } catch {
      // Cookie write below still lets the client enter/exit.
    }
    if (next) enterDemoMode();
    else exitDemoMode();
  }

  return (
    <section className="page fade-in">
      <header className="page-header">
        <p className="micro-label">Preferences</p>
        <h1>Settings</h1>
        <p className="sub">
          Demo mode uses fake live data so you can review the app without a
          collector, hub process, or ESP32. Real mode stays the default.
        </p>
      </header>

      <div className="panel glass settings-panel">
        <p className="settings-label">Demo mode</p>
        <p className="settings-copy">
          {demoOn
            ? "On — Home, Live, Alerts, History, and Ask use synthetic readings."
            : "Off — the app expects live ingest from your collector."}
        </p>
        <button
          type="button"
          className="settings-action"
          onClick={() => void toggle(!demoOn)}
        >
          {demoOn ? "Exit demo" : "Enter demo"}
        </button>
      </div>
    </section>
  );
}
