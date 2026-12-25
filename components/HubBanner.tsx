/**
 * Connection / hub error banner with an optional link into demo mode.
 */

"use client";

import Link from "next/link";

export function HubBanner({ banner }: { banner: string }) {
  const offerDemo =
    banner === "Can't reach the hub." ||
    banner === "MQTT broker not connected.";
  return (
    <p className="banner">
      {banner}
      {offerDemo ? (
        <>
          {" "}
          <Link href="/?demo=1">Enter demo mode</Link> to preview without
          hardware.
        </>
      ) : null}
    </p>
  );
}
