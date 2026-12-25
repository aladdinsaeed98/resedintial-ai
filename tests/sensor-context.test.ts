/**
 * KB-backed sensor context hints for reading tiles.
 * Unknown points must resolve to null without throwing.
 */

import { expect, test } from "vitest";

import { loadSettings } from "../hub/config";
import { demoReadingsPayload } from "../hub/demo";
import { loadKb, type KbStore } from "../hub/kb";
import { publicSnapshotFromMap } from "../hub/live";
import {
  allSensorContextHints,
  clearSensorContextCache,
  hintFromEntry,
  sensorContextHint,
} from "../hub/sensor-context";

test("sensor context hints resolve for configured points from the KB", () => {
  clearSensorContextCache();
  const kb = loadKb();
  const settings = loadSettings({});
  for (const point of settings.points) {
    const hint = sensorContextHint(point.id, kb);
    expect(hint, point.id).toBeTruthy();
    expect(typeof hint).toBe("string");
    expect(hint!.length).toBeGreaterThan(8);
    expect(hint!.includes("\n")).toBe(false);
  }
});

test("unknown and empty point ids return null without crashing", () => {
  clearSensorContextCache();
  const kb = loadKb();
  expect(sensorContextHint("not_a_real_sensor_xyz", kb)).toBeNull();
  expect(sensorContextHint("", kb)).toBeNull();
  expect(sensorContextHint("   ", kb)).toBeNull();
  // @ts-expect-error intentional bad input
  expect(sensorContextHint(null, kb)).toBeNull();
  // @ts-expect-error intentional bad input
  expect(sensorContextHint(undefined, kb)).toBeNull();
  // @ts-expect-error intentional bad input
  expect(sensorContextHint(42, kb)).toBeNull();
});

test("hints are composed only from KB symptom and cause text", () => {
  clearSensorContextCache();
  const kb = loadKb();
  const hint = sensorContextHint("led_code", kb);
  expect(hint).toBeTruthy();
  const entry = kb.entries.find((row) => row.id === "board_led_fault");
  expect(entry).toBeTruthy();
  expect(hint).toContain(entry!.symptom);
  const cause = entry!.likely_causes.find((row) => !row.tech_only)?.cause;
  expect(cause).toBeTruthy();
  expect(hint).toContain(cause!);
  expect(hintFromEntry(entry!)).toBe(hint);
});

test("empty KB store yields null hints without throwing", () => {
  const empty: KbStore = { version: 1, entries: [] };
  expect(sensorContextHint("return_air_temp", empty)).toBeNull();
  expect(allSensorContextHints(empty)).toEqual({});
});

test("live and demo snapshots include context_hint on each point", () => {
  clearSensorContextCache();
  const settings = loadSettings({});
  const snap = publicSnapshotFromMap(settings, {}, new Date("2026-11-21T12:00:00Z"));
  for (const point of snap.points) {
    expect(point).toHaveProperty("context_hint");
    expect(typeof point.context_hint === "string" || point.context_hint === null).toBe(
      true,
    );
    expect(point.context_hint).toBeTruthy();
  }

  const demo = demoReadingsPayload(new Date("2026-11-21T12:00:00Z"), settings);
  for (const point of demo.points) {
    expect(typeof point.context_hint).toBe("string");
    expect(String(point.context_hint).length).toBeGreaterThan(8);
  }
});
