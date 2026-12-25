/**
 * Clear banner when demo payloads are serving fake data. Monitor-only.
 */

"use client";

import { EnterDemoButton } from "./EnterDemoButton";

export function DemoBanner() {
  return (
    <div className="demo-banner" role="status">
      <span className="demo-banner-copy">
        DEMO DATA — fake readings and alerts. No MQTT, collector, or hardware.
      </span>
      <EnterDemoButton mode="exit" className="demo-banner-exit" />
    </div>
  );
}
