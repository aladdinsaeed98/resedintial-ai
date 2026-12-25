# Ideas (parked)

Not started. Do not build these until the matching plan phase is open.

- Idle / Fan / Cooling / Heating from real Y/G/W calls and amps, not from
  delta-T alone. Home currently uses live return vs supply only as a color
  hint, and never shows Idle. `call_w` is not in points.json yet.
- History charts (24 h / 7 d) with large axis labels. Do not squeeze ticks.
  The History screen is a sortable table for now; charts wait for Phase 2.
- Alert and code count badges on the tab bar — never a stray `0`. Home
  already shows an active-alert count only when it is not zero.
- Settings thresholds UI and per-brand LED code tables (Plan phases 3–5).
  `config/led_codes.json` only treats 0 as normal; any other value is an
  unknown warning. Ask now uses the curated KB + optional Claude; richer
  multi-turn memory and voice can wait.
- Offline PWA cache for the shell CSS. Do not cache `/api/readings`,
  `/api/alerts`, or `/api/history`.
- Phase C: ntfy push, failure emails, healthchecks.io, audit log. The
  engine already calls an empty `notifyAlert` hook. Do not port POST
  `/api/erase`.
- Raise `call_no_compressor.after_s` from 180 to 360 if the installed
  thermostat waits ~5 minutes before starting the compressor.
- Vercel Hobby cron is a daily backstop (`0 9 * * *`). The collector ticks
  `/api/cron/rules` every 60 s; Alerts evaluates lazily. Phase C
  healthchecks.io is what should catch the collector dying.
- Persist real sparkline history from Postgres for non-demo Live tiles.
- iOS splash screens beyond `apple-touch-icon`.
- Wrapping the PWA as a store app later.

## Futuristic UI pass (after current checklist work)

Do **not** apply this until the open checklist items that are in progress are
done. Capture only — no CSS/component rewrite in this note.

Design direction for a later visual pass:

- Glassmorphism panels (frosted surfaces already started; deepen consistently)
- Subtle grid or scanline texture in the background atmosphere
- Monochrome palette with one accent color (keep cyan or pick a single new one;
  avoid purple-on-white / terracotta-cream defaults)
- Micro-interactions on sensor readings (value tick, sparkline breathe, status
  edge — presence, not noise)
- Engineering context layer: each sensor box shows a one-line hint about
  heating and cooling concepts pulled from the troubleshooting knowledge base,
  so the app feels like a high-end computing device rather than a generic
  dashboard

## Watch: npm `install-scripts` / `allowScripts` warning

Vercel build logs may show `npm warn install-scripts` for packages whose
install scripts are not yet listed under `allowScripts` — currently seen for
`@prisma/client`, `@prisma/engines`, `prisma`, `better-sqlite3`, and `esbuild`.
Park for later: if a future npm version starts **blocking** unapproved install
scripts, add an explicit allow-list (or migrate off packages that need those
scripts) before builds break. No action while it remains a warning only.
