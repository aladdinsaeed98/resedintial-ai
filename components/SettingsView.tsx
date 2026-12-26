/**
 * Settings: per-session demo mode toggle. Monitor-only — no equipment controls.
 */

"use client";

import { useEffect, useState } from "react";

import { EnterDemoButton } from "./EnterDemoButton";
import { readDemoCookie } from "./demoClient";

export function SettingsView() {
  const [demoOn, setDemoOn] = useState(false);

  useEffect(() => {
    setDemoOn(readDemoCookie());
  }, []);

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
        <EnterDemoButton
          mode={demoOn ? "exit" : "enter"}
          className="settings-action"
        />
      </div>
    </section>
  );
}
