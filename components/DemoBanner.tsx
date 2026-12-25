/**
 * Clear banner when demo payloads are serving fake data. Monitor-only.
 */

"use client";

import { exitDemoMode } from "./demoClient";

export function DemoBanner() {
  return (
    <div className="demo-banner" role="status">
      <span>
        DEMO DATA — fake readings and alerts. No MQTT, collector, or hardware.
      </span>
      <button
        type="button"
        className="demo-banner-exit"
        onClick={() => exitDemoMode()}
      >
        Exit demo
      </button>
    </div>
  );
}
