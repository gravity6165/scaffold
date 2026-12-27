# Playwright CLI + ProofShot E2E Adoption Guide

This document describes the transition from hand-rolled Playwright browser-launch/click/capture plumbing to **`@playwright/cli` + optional `ProofShot`**, while keeping our domain invariants and independent Evaluator receipt lock.

## What Was Replaced vs. What Was Kept

| Layer | Status | File / Tool |
| --- | --- | --- |
| Browser navigation, viewport resize, clicks, form fills, screenshots, console log capture, optional video | **Replaced** | `@playwright/cli` via `scripts/run-pwcli-proofshot-eval.mjs` |
| Accessibility tree snapshot ref parsing (`[ref=eXX]`) | **Added** | `parseSnapshotRefs()` in `scripts/run-pwcli-proofshot-eval.mjs` |
| Session video/evidence wrapper | **Optional / Auto-detected** | `proofshot` (when `agent-browser` is available) or `@playwright/cli video-start/stop` |
| Pure Node seed invariants, cross-domain leak checks, calendar distribution, route discovery | **Kept & Extracted** | `scripts/lib/instance-domain-checks.mjs` |
| Independent Generator vs Evaluator receipt lock (`generatorId !== evaluatorId`, `passed > 0`, `failed === 0`, screenshots `> 1024B`) | **Kept unchanged** | `scripts/verify-workflow-lock.mjs` |
| Legacy monolithic runner | **Removed (Phase 3)** | `scripts/verify-instance-e2e.mjs` (superseded by `scripts/run-pwcli-proofshot-eval.mjs` + `scripts/lib/instance-domain-checks.mjs`) |

## Exact Runtime Findings in This Linux VM (Honest Status)

- **Node.js version in VM**: `v18.20.4`
- **System Chromium**: `/usr/bin/chromium` (also `/usr/bin/google-chrome`; no `~/.cache/ms-playwright` cache required)
- **`@playwright/cli`**:
  - Latest published `0.1.27` (and `0.1.24`) transitively require **Node.js `>= 20`** (`playwright@1.66/1.67-alpha`) and exit with `Playwright requires Node.js 20 or higher.` on Node 18.
  - **`@playwright/cli@0.1.0`** (`playwright@1.59.0-alpha`) **works cleanly on Node 18.20.4** and supports `open`, `resize`, `goto`, `snapshot`, `click`, `fill`, `screenshot`, `console`, `video-start/stop`, and `close`.
- **`proofshot`**:
  - Published `proofshot@1.6.0` runs itself on Node 18 (`--version`, `--help`, `doctor` work; `/usr/bin/ffmpeg` is installed).
  - **Blocker**: `proofshot` requires peer dependency `agent-browser` (`>=0.1.0`), and `agent-browser@0.45.1` is not installed and requires **Node.js `>= 22.0.0`**.
  - `run-pwcli-proofshot-eval.mjs` therefore auto-detects `proofshot` + `agent-browser`: it fails hard only if `--proofshot` is explicitly passed, otherwise logs the exact skip reason in `report.json.proofshot` without faking video/ProofShot output.
- **VM localhost restriction**:
  - Chromium in this sandbox VM blocks `http://127.0.0.1` and `http://localhost` with `net::ERR_BLOCKED_BY_ADMINISTRATOR`, and blocks `file://` in `@playwright/cli`.
  - When invoked with `--instance <dir>`, `run-pwcli-proofshot-eval.mjs` uses a minimal CDP virtual-host route bridge (`http://pc.demo.local/` and `http://h5.demo.local/`) **only** to serve static files read-only; every browser action (`open`, `resize`, `goto`, `snapshot`, `click`, `fill`, `screenshot`, `console`, `close`) still executes through `@playwright/cli`.
  - When invoked with `--url <https://...>` (or on any machine/CI with open localhost and Node 20+), `@playwright/cli` runs directly with zero CDP bridge.

## Commands

### 1. Self-test (no browser launch required)
```bash
npm run eval:e2e:self-test
```
Verifies snapshot YAML ref parsing, seed invariants, calendar distribution check, route fallback detection, `verify-workflow-lock.mjs` receipt compatibility, and prints the exact live `TOOLING_PROBE` JSON.

### 2. Run an independent Evaluator against a local built instance
```bash
node scripts/run-pwcli-proofshot-eval.mjs \
  --instance /path/to/demo-instance \
  --out /tmp/eval-out \
  --label retail-v2 \
  --pwcli /path/to/playwright-cli
```
Add `--video` to record a session video via `@playwright/cli video-start/stop` or `--proofshot` (on Node 22+ environments with `agent-browser` installed) to require ProofShot.

### 3. Run directly against a live preview URL
```bash
node scripts/run-pwcli-proofshot-eval.mjs \
  --url https://your-preview.pages.dev \
  --out /tmp/eval-out \
  --label preview
```

### 4. Verify the Evaluator receipt lock
```bash
node scripts/verify-workflow-lock.mjs --receipt /tmp/eval-out/receipt.json
```

## Evidence Checked

Each run writes `<out>/<label>-report.json` with:
- `runner`: `"@playwright/cli"`, `runnerVersion`, `transport` (`direct-playwright-cli` or `cdp-virtual-host-route-bridge`)
- `proofshot`: `{ mode, ready, version, reason }`
- `totalChecks`, `passed`, `failed`
- `screenshots`: list of copied PNG paths (`<label>-01-home.png`, `-02-form.png`, `-03-calendar.png`, `-04-detail.png`, `-05-h5-home.png`)
- `evidenceDir`: `.playwright-cli/` directory containing YAML accessibility snapshots and console log
- `videoPath`: optional recorded video path when `--video` is enabled
- `checks`: itemized domain invariants, menu routes, H5 deep links, filter tab switches, calendar/list toggle, form fill & submit, workflow transition, and zero console errors
