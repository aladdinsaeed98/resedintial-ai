/**
 * Demo mode: env HVAC_DEMO locally, plus per-session cookie/header/query
 * that also works in production. Real mode stays default when unset.
 */

import fs from "node:fs";
import path from "node:path";

import { afterEach, expect, test } from "vitest";

import { GET as getAlerts } from "../app/api/alerts/route";
import { POST as postDemo } from "../app/api/demo/route";
import { GET as getHistory } from "../app/api/history/route";
import { GET as getReadings } from "../app/api/readings/route";
import { loadSettings } from "../hub/config";
import {
  demoAlertsPayload,
  demoCookieEnabled,
  demoFlagFromRequest,
  demoHistoryPayload,
  demoReadingsPayload,
  demoSetCookieHeader,
  isDemoMode,
  isEnvDemoMode,
} from "../hub/demo";

const savedEnv: Record<string, string | undefined> = {};

function setEnv(key: string, value: string | undefined): void {
  if (!(key in savedEnv)) savedEnv[key] = process.env[key];
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}

function demoRequest(init?: {
  cookie?: string;
  header?: string;
  query?: string;
  url?: string;
}): Request {
  const headers = new Headers();
  if (init?.cookie) headers.set("cookie", init.cookie);
  if (init?.header) headers.set("x-hvac-demo", init.header);
  const url = init?.url ?? `http://localhost/api/readings${init?.query ?? ""}`;
  return new Request(url, { headers });
}

afterEach(() => {
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
    delete savedEnv[key];
  }
});

test("demo mode is off by default", () => {
  setEnv("HVAC_DEMO", undefined);
  setEnv("NODE_ENV", "development");
  setEnv("VERCEL_ENV", undefined);
  expect(isDemoMode()).toBe(false);
  expect(isEnvDemoMode()).toBe(false);
});

test("HVAC_DEMO env is blocked in production even when set to 1", () => {
  setEnv("HVAC_DEMO", "1");
  setEnv("NODE_ENV", "production");
  setEnv("VERCEL_ENV", undefined);
  expect(isEnvDemoMode()).toBe(false);
  expect(isDemoMode()).toBe(false);

  setEnv("NODE_ENV", "development");
  setEnv("VERCEL_ENV", "production");
  expect(isEnvDemoMode()).toBe(false);
  expect(isDemoMode()).toBe(false);
});

test("HVAC_DEMO=1 enables demo outside production", () => {
  setEnv("HVAC_DEMO", "1");
  setEnv("NODE_ENV", "development");
  setEnv("VERCEL_ENV", "preview");
  expect(isDemoMode()).toBe(true);
});

test("cookie / header / query enable demo even in production", () => {
  setEnv("HVAC_DEMO", undefined);
  setEnv("NODE_ENV", "production");
  setEnv("VERCEL_ENV", "production");
  expect(isDemoMode()).toBe(false);

  expect(demoCookieEnabled("hvac_demo=1")).toBe(true);
  expect(demoCookieEnabled("other=1; hvac_demo=1; x=y")).toBe(true);
  expect(demoCookieEnabled("hvac_demo=0")).toBe(false);

  const cookieReq = demoRequest({ cookie: "hvac_demo=1" });
  expect(demoFlagFromRequest(cookieReq)).toBe(true);
  expect(isDemoMode(process.env, cookieReq)).toBe(true);

  const headerReq = demoRequest({ header: "1" });
  expect(isDemoMode(process.env, headerReq)).toBe(true);

  const queryReq = demoRequest({ query: "?demo=1" });
  expect(isDemoMode(process.env, queryReq)).toBe(true);

  const offReq = demoRequest({ cookie: "session=abc" });
  expect(isDemoMode(process.env, offReq)).toBe(false);
});

test("demo Set-Cookie helpers enter and clear session demo", () => {
  expect(demoSetCookieHeader(true)).toContain("hvac_demo=1");
  expect(demoSetCookieHeader(true)).toContain("Path=/");
  expect(demoSetCookieHeader(true)).toContain("Secure");
  expect(demoSetCookieHeader(true)).toContain("SameSite=Lax");
  expect(demoSetCookieHeader(true, { secure: false })).not.toContain("Secure");
  expect(demoSetCookieHeader(false)).toMatch(/hvac_demo=;/);
  expect(demoSetCookieHeader(false)).toContain("Max-Age=0");
});

test("demo readings cover every points.json sensor with live values", () => {
  const settings = loadSettings({});
  const body = demoReadingsPayload(new Date("2026-11-21T12:00:00Z"), settings);
  expect(body.demo).toBe(true);
  expect(body.mqtt_connected).toBe(true);
  expect(body.points.map((point) => point.point_id)).toEqual(
    settings.points.map((point) => point.id),
  );
  for (const point of body.points) {
    expect(point.status).toBe("live");
    expect(typeof point.value).toBe("number");
    expect(point.plain_label).toBeTruthy();
    expect(point.description).toBeTruthy();
  }
});

test("demo alerts include one active warning and one cleared alert", () => {
  const body = demoAlertsPayload(new Date("2026-11-21T12:00:00Z"));
  expect(body.demo).toBe(true);
  expect(body.active_count).toBe(1);
  expect(body.alerts).toHaveLength(2);
  expect(body.alerts.filter((row) => row.cleared_at === null)).toHaveLength(1);
  expect(body.alerts.filter((row) => row.cleared_at !== null)).toHaveLength(1);
  expect(body.alerts.every((row) => row.hint.length > 10)).toBe(true);
});

test("demo history returns sortable rows", () => {
  const body = demoHistoryPayload(new Date("2026-11-21T12:00:00Z"));
  expect(body.demo).toBe(true);
  expect(body.rows.length).toBeGreaterThan(5);
  expect(body.rows.some((row) => row.severity === "warning")).toBe(true);
});

test("API routes serve demo payloads when HVAC_DEMO=1", async () => {
  setEnv("HVAC_DEMO", "1");
  setEnv("NODE_ENV", "test");
  setEnv("VERCEL_ENV", undefined);
  setEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "");
  setEnv("CLERK_SECRET_KEY", "");

  const readings = await getReadings(demoRequest());
  expect(readings.status).toBe(200);
  const readingsBody = (await readings.json()) as {
    demo?: boolean;
    points: Array<{ point_id: string; status: string }>;
  };
  expect(readingsBody.demo).toBe(true);
  expect(readingsBody.points.every((point) => point.status === "live")).toBe(true);

  const alerts = await getAlerts(demoRequest({ url: "http://localhost/api/alerts" }));
  expect(alerts.status).toBe(200);
  const alertsBody = (await alerts.json()) as {
    demo?: boolean;
    active_count: number;
    alerts: unknown[];
  };
  expect(alertsBody.demo).toBe(true);
  expect(alertsBody.active_count).toBe(1);

  const history = await getHistory(
    demoRequest({ url: "http://localhost/api/history" }),
  );
  expect(history.status).toBe(200);
  const historyBody = (await history.json()) as { demo?: boolean; rows: unknown[] };
  expect(historyBody.demo).toBe(true);
  expect(historyBody.rows.length).toBeGreaterThan(0);
});

test("API routes serve demo payloads from cookie in production NODE_ENV", async () => {
  setEnv("HVAC_DEMO", undefined);
  setEnv("NODE_ENV", "production");
  setEnv("VERCEL_ENV", "production");
  setEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "");
  setEnv("CLERK_SECRET_KEY", "");
  setEnv("DATABASE_URL", undefined);

  const req = demoRequest({ cookie: "hvac_demo=1" });
  const readings = await getReadings(req);
  expect(readings.status).toBe(200);
  const readingsBody = (await readings.json()) as { demo?: boolean; mqtt_connected?: boolean };
  expect(readingsBody.demo).toBe(true);
  expect(readingsBody.mqtt_connected).toBe(true);

  const alerts = await getAlerts(
    demoRequest({ cookie: "hvac_demo=1", url: "http://localhost/api/alerts" }),
  );
  expect((await alerts.json() as { demo?: boolean }).demo).toBe(true);

  const history = await getHistory(
    demoRequest({ header: "1", url: "http://localhost/api/history" }),
  );
  expect((await history.json() as { demo?: boolean }).demo).toBe(true);

  const real = await getReadings(demoRequest());
  const realBody = (await real.json()) as { demo?: boolean; mqtt_connected?: boolean };
  expect(realBody.demo).toBeUndefined();
  expect(realBody.mqtt_connected).toBe(false);
});

test("POST /api/demo sets and clears the demo cookie", async () => {
  setEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "");
  setEnv("CLERK_SECRET_KEY", "");

  const on = await postDemo(
    new Request("http://localhost/api/demo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ enabled: true }),
    }),
  );
  expect(on.status).toBe(200);
  expect((await on.json() as { demo: boolean }).demo).toBe(true);
  expect(on.headers.get("set-cookie") ?? "").toContain("hvac_demo=1");

  const off = await postDemo(
    new Request("http://localhost/api/demo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ enabled: false }),
    }),
  );
  expect(off.status).toBe(200);
  expect((await off.json() as { demo: boolean }).demo).toBe(false);
  expect(off.headers.get("set-cookie") ?? "").toMatch(/hvac_demo=;/);
});

test(".env.example documents session demo and production stays empty", () => {
  const example = fs.readFileSync(path.join(process.cwd(), ".env.example"), "utf8");
  const production = fs.readFileSync(path.join(process.cwd(), ".env.production"), "utf8");
  expect(example).toContain("HVAC_DEMO");
  expect(example).toContain("hvac_demo=1");
  expect(example).toContain("HVAC_DEMO is blocked when NODE_ENV or VERCEL_ENV is production");
  expect(production).toMatch(/^HVAC_DEMO=$/m);
});

test("client and settings wire demo entry without a hub process", () => {
  const client = fs.readFileSync(
    path.join(process.cwd(), "components", "demoClient.ts"),
    "utf8",
  );
  expect(client).toContain("x-hvac-demo");
  expect(client).toContain("enterDemoMode");
  expect(client).toContain("exitDemoMode");
  expect(client).toContain("rememberDemoIntent");
  expect(client).toContain("Secure");

  const settings = fs.readFileSync(
    path.join(process.cwd(), "components", "SettingsView.tsx"),
    "utf8",
  );
  expect(settings).toContain("EnterDemoButton");

  const cta = fs.readFileSync(
    path.join(process.cwd(), "components", "EnterDemoButton.tsx"),
    "utf8",
  );
  expect(cta).toContain("Enter demo");
  expect(cta).toContain("/api/demo");

  const shell = fs.readFileSync(
    path.join(process.cwd(), "components", "AppShell.tsx"),
    "utf8",
  );
  expect(shell).toContain("DemoBootstrap");

  const middleware = fs.readFileSync(
    path.join(process.cwd(), "middleware.ts"),
    "utf8",
  );
  expect(middleware).toContain("hvac_demo");
  expect(middleware).toContain("returnBackUrl");
  expect(middleware).toContain("redirectToSignIn");

  const ideas = fs.readFileSync(path.join(process.cwd(), "docs", "IDEAS.md"), "utf8");
  expect(ideas).toContain("Futuristic UI pass");
  expect(ideas).toContain("Glassmorphism");
  expect(ideas).toContain("install-scripts");
  expect(ideas).toContain("allowScripts");
});
