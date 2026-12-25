/**
 * Connection / hub error banner with a phone-friendly demo CTA.
 */

"use client";

import { EnterDemoButton } from "./EnterDemoButton";

export function HubBanner({ banner }: { banner: string }) {
  const offerDemo =
    banner === "Can't reach the hub." ||
    banner === "MQTT broker not connected.";
  return (
    <div className="banner hub-banner" role="status">
      <p className="banner-text">{banner}</p>
      {offerDemo ? (
        <div className="banner-actions">
          <EnterDemoButton label="Enter demo mode" />
          <p className="banner-hint">Preview without hardware or a hub.</p>
        </div>
      ) : null}
    </div>
  );
}
