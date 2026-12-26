/**
 * POST /api/demo — set or clear the per-session demo cookie.
 *
 * Body: { enabled: boolean }. Clerk session when configured.
 * Never talks to equipment. Monitor-only.
 */

import { NextResponse } from "next/server";

import { demoSetCookieHeader } from "@/hub/demo";
import { methodNotAllowed } from "@/hub/reject-write";
import { dashboardUserId } from "@/hub/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  const userId = await dashboardUserId();
  if (userId === null) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { enabled?: unknown };
  try {
    body = (await request.json()) as { enabled?: unknown };
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const enabled = body.enabled === true;
  let secure = true;
  try {
    secure = new URL(request.url).protocol === "https:";
  } catch {
    secure = true;
  }
  const response = NextResponse.json(
    { demo: enabled, accepted: true },
    { headers: { "Cache-Control": "no-store" } },
  );
  response.headers.append(
    "Set-Cookie",
    demoSetCookieHeader(enabled, { secure }),
  );
  return response;
}

export async function GET(): Promise<NextResponse> {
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
