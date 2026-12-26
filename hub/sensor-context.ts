/**
 * One-line HVAC engineering context for each sensor tile.
 *
 * Hints are pulled only from the troubleshooting KB (symptom + top
 * non-tech cause). Unknown point ids return null — never throw.
 */

import { loadKb, type KbEntry, type KbStore } from "./kb";

/**
 * Prefer the KB entry that best explains why this point matters in
 * heating/cooling diagnostics. Ids must exist in config/troubleshooting.
 */
const PREFERRED_ENTRY_ID: Record<string, string> = {
  return_air_temp: "high_delta_t",
  supply_air_temp: "high_delta_t",
  compressor_amps: "compressor_not_starting",
  blower_amps: "blower_not_running",
  call_y: "no_cooling",
  call_g: "blower_not_running",
  led_code: "board_led_fault",
  condensate_leak: "condensate_overflow",
};

const MAX_HINT_LEN = 140;

let cachedStore: KbStore | null = null;

/** Load + cache the KB for tile hints. Tests may pass a store explicitly. */
export function kbStoreForHints(store?: KbStore): KbStore {
  if (store) return store;
  if (!cachedStore) {
    cachedStore = loadKb();
  }
  return cachedStore;
}

/** Reset the module cache (tests). */
export function clearSensorContextCache(): void {
  cachedStore = null;
}

function oneLine(text: string): string {
  const compact = text.replace(/\s+/g, " ").trim();
  if (compact.length <= MAX_HINT_LEN) return compact;
  return compact.slice(0, MAX_HINT_LEN - 1).trimEnd() + "…";
}

/** Build a one-liner from KB symptom + top homeowner-safe cause only. */
export function hintFromEntry(entry: KbEntry): string {
  const cause =
    entry.likely_causes.find((row) => row.tech_only !== true) ??
    entry.likely_causes[0];
  const causeText = cause?.cause?.trim() || entry.call_pro_when.trim();
  return oneLine(`${entry.symptom} — ${causeText}`);
}

function pickEntry(pointId: string, entries: KbEntry[]): KbEntry | null {
  if (entries.length === 0) return null;
  const preferredId = PREFERRED_ENTRY_ID[pointId];
  if (preferredId) {
    const preferred = entries.find((entry) => entry.id === preferredId);
    if (preferred) return preferred;
  }
  // Fewest co-points first (most specific), then stable id order.
  const ranked = [...entries].sort(
    (a, b) =>
      a.point_ids.length - b.point_ids.length || a.id.localeCompare(b.id),
  );
  return ranked[0] ?? null;
}

/**
 * Resolve a KB-backed engineering hint for a sensor point id.
 * Returns null for unknown / empty ids; never throws on bad input.
 */
export function sensorContextHint(
  pointId: string,
  store?: KbStore,
): string | null {
  try {
    if (typeof pointId !== "string" || !pointId.trim()) return null;
    const id = pointId.trim();
    const kb = kbStoreForHints(store);
    const matches = kb.entries.filter((entry) => entry.point_ids.includes(id));
    const entry = pickEntry(id, matches);
    if (!entry) return null;
    const hint = hintFromEntry(entry);
    return hint || null;
  } catch {
    return null;
  }
}

/** Map of point_id -> hint for every point referenced by the KB. */
export function allSensorContextHints(
  store?: KbStore,
): Record<string, string> {
  const kb = kbStoreForHints(store);
  const out: Record<string, string> = {};
  const ids = new Set<string>();
  for (const entry of kb.entries) {
    for (const pointId of entry.point_ids) {
      ids.add(pointId);
    }
  }
  for (const pointId of ids) {
    const hint = sensorContextHint(pointId, kb);
    if (hint) out[pointId] = hint;
  }
  return out;
}
