/**
 * GET /api/readings — the only data the live page needs.
 *
 * Cache-Control: no-store so a phone never paints an old JSON blob as current.
 * Clerk session required when keys are configured. POST is not exported.
 * Value is already stripped for stale / bad / unknown in hub/live.ts.
 */

import { NextResponse } from "next/server";

import { SystemClock } from "@/hub/clock";
import { loadSettings } from "@/hub/config";
import { demoReadingsPayload, isDemoMode } from "@/hub/demo";
import { readingsPayload } from "@/hub/http";
import { collectorIsFresh } from "@/hub/ingest";
import { publicSnapshotFromMap } from "@/hub/live";
import { PrismaReadingStore } from "@/hub/prisma-store";
import { methodNotAllowed } from "@/hub/reject-write";
import { getRuntime } from "@/hub/runtime-slot";
import { dashboardUserId } from "@/hub/session";
import { databaseConfigured, getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request): Promise<NextResponse> {
  const userId = await dashboardUserId();
  if (userId === null) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (isDemoMode(process.env, request)) {
    return NextResponse.json(demoReadingsPayload(), {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const injected = getRuntime();
  if (injected) {
    const body = readingsPayload(
      injected.settings,
      injected.store,
      injected.clock,
      injected.gateway,
    );
    return NextResponse.json(body, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const settings = loadSettings();
  const clock = new SystemClock();
  if (!databaseConfigured()) {
    const empty = publicSnapshotFromMap(settings, {}, clock.now());
    return NextResponse.json(
      { ...empty, mqtt_connected: false },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const store = new PrismaReadingStore(getPrisma());
    const latest = await store.latestMap();
    const status = await store.collectorStatus();
    const now = clock.now();
    const mqttConnected = Boolean(
      status && status.mqttConnected && collectorIsFresh(status.lastIngestAt, now),
    );
    const body = {
      ...publicSnapshotFromMap(settings, latest, now),
      mqtt_connected: mqttConnected,
    };
    return NextResponse.json(body, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("readings store failed", error);
    const empty = publicSnapshotFromMap(settings, {}, clock.now());
    return NextResponse.json(
      { ...empty, mqtt_connected: false },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(): Promise<NextResponse> {
  return methodNotAllowed();
}

export async function PUT(): Promise<NextResponse> {
  return methodNotAllowed();
}

export async function PATCH(): Promise<NextResponse> {
  return methodNotAllowed();
}

export async function DELETE(): Promise<NextResponse> {
  return methodNotAllowed();
}
