# Real End-to-End (E2E) + Visual Self-Inspection Protocol

Mandatory operating standard for verifying changes in `demo-factory-scaffold`. Static gates and empty template sample pages (`/` / `/templates/*`) alone are never sufficient evidence to close a UI, routing, or data fix.

## 0. Governance Rules (Single Source)

Governance rules (strict Generator/Evaluator separation, real generated-instance E2E, immediate doc sync, and plain-language reporting) are maintained in `AGENTS.md`. Detailed review redlines and locked UI rules live in `REVIEW.md` and `contracts/form-container-thresholds.json`.

## 1. Primary Runner: `npm run eval:e2e` (`@playwright/cli` + `ProofShot`)

The primary E2E and visual evaluation runner is **`scripts/run-pwcli-proofshot-eval.mjs`** (`npm run eval:e2e`, self-test `npm run eval:e2e:self-test`).

- Zero daemon, disk-isolated evidence under `/tmp/e2e-shots/{before,after}/`, and structured `report.json` paired with PNG screenshots.
- Runtime note: `@playwright/cli@0.1.0` runs cleanly on Node 18; `proofshot`'s `agent-browser` peer dependency requires Node 22+. See `docs/pwcli-proofshot-adoption.md`.
- Domain/contract seed checks are shared from `scripts/lib/instance-domain-checks.mjs`.
- Form container layout assertions read thresholds directly from **`contracts/form-container-thresholds.json`** (`modal`: `<= 4` fields, 1-col `<= 2`, 2-col `3–4`; `drawer`: `5–6` fields, default 1 column; full-page/wizard: `>= 7` fields or sub-tables).

## 2. Dynamic Checks Verified by `run-pwcli-proofshot-eval.mjs`

Every full evaluation records `dynamicActions` in `report.json`:
- `filter`: switches a non-default tab/filter and confirms snapshot update.
- `formSubmit`: opens a create/edit form, fills fields, submits, and confirms state change.
- `overlayLayout`: when `[role="dialog"]` opens, confirms the live list stays behind a translucent backdrop and rendered column count matches `contracts/form-container-thresholds.json` (Drawer = 1 col; Modal = 1–2 col).
- `workflowTransition`: opens a detail view and triggers an available workflow/state-machine action, confirming snapshot update.
- `reloadPersistence`: reloads the page after a state-changing action and reports **`PERSISTED`** or **`RESET_IN_MEMORY`** explicitly (never hiding in-memory reset behavior).

## 3. Mandatory Workflow for Every Code Change

1. **Generator builds real probe instances** (never test only template sample pages):
   ```bash
   node scripts/instantiate-demo.mjs --blueprint overnight-lab/blind-tests/agri-supply-trace.blueprint.json --out /tmp/e2e-inst-agri
   (cd /tmp/e2e-inst-agri/apps/pc-admin && npm run build)
   ```
2. **Capture BEFORE proof** (for bug fixes / UI changes): run baseline capture without failing the run:
   ```bash
   npm run eval:e2e -- --instance /tmp/e2e-inst-agri --out /tmp/e2e-shots/before --label agri-before --capture-only
   ```
3. **Generator fixes at the scaffold layer** (renderers, compiler, bootstrapper, gates). Never hand-patch generated instances.
4. **Generator runs static gates & rebuilds probe instances** (Generator stops here — it does NOT self-sign-off E2E or screenshots):
   ```bash
   node scripts/verify-silent.mjs
   npm run verify:self-test
   ```
5. **Independent read-only Evaluator runs strict E2E verification**:
   ```bash
   npm run eval:e2e -- --instance /tmp/e2e-inst-agri --out /tmp/e2e-shots/after --label agri
   npm run eval:e2e -- --instance /tmp/e2e-inst-news --out /tmp/e2e-shots/after --label news
   ```
   *(Add `--video` to record session video via `@playwright/cli`, or `--proofshot` on Node 22+ environments with `agent-browser` installed.)*
6. **Independent Evaluator visually inspects EVERY AFTER PNG screenshot** via `view_file` against the locked UI contract in `REVIEW.md` and `contracts/form-container-thresholds.json`, then issues binary **`PASS`** or **`FAIL`** with plain-language findings.
7. **Verify machine-verifiable receipt lock** (blocks skipped steps and missing dynamic action records):
   ```bash
   node scripts/verify-workflow-lock.mjs --receipt /tmp/e2e-shots/after/receipt.json
   node scripts/verify-workflow-lock.mjs --self-test
   ```
   The receipt JSON must include distinct non-empty `generatorId` and `evaluatorId`, a valid `e2eReportPath` (`passed > 0`, `failed === 0`, and `dynamicActions` with boolean `filter`, `formSubmit`, `workflowTransition` plus `reloadPersistence` in `PERSISTED` / `RESET_IN_MEMORY`), non-empty `screenshots[]` where every file exists and is `> 1024` bytes, and `visualReviewed: true`.
8. **Sync docs immediately** if any workflow rule changed during the round, then report outcomes and visual verification results to the user in plain everyday language.

## 4. Automated PR CI Gate (Node 22)

Every pull request targeting `main` runs **`.github/workflows/pr-ci-gate.yml`** on **`ubuntu-latest`** with **Node.js 22**:
- **Job 1 (`arch-mechanical-checks`)**: `verify-workflow-lock.mjs --self-test`, `verify-archetype-runtime-parity.mjs --self-test` and live check, `verify-no-comments.mjs`, `verify-copy-wall.mjs`, `npm run eval:e2e:self-test`, plus PC/H5 `tsc --noEmit` and builds.
- **Job 2 (`runtime-e2e-node22`)**: installs `@playwright/cli`, `proofshot`, and `agent-browser` on Node 22 with cached Chromium, runs `scripts/run-pwcli-proofshot-eval.mjs --video` (soft auto mode by default on PRs; hard `--proofshot` mode via `workflow_dispatch` input `require_proofshot: true`), and uploads screenshots/report/video as the `pr-e2e-evidence-node22` artifact for 14 days.
- The existing Cloudflare Pages deploy workflow (`.github/workflows/deploy-cloudflare-pages.yml`) remains untouched.

## 5. Reusable Independent Evaluator Prompt

> You are a brand-new independent read-only Evaluator. You did NOT write the code or build these instances. NEVER run a screenshot-only audit. Run `npm run eval:e2e -- --instance <dir> --out /tmp/e2e-shots/after --label <name>` (`scripts/run-pwcli-proofshot-eval.mjs`), verify all dynamic actions (`filter`, `formSubmit`, `overlayLayout`, `workflowTransition`, and honest `reloadPersistence`: `PERSISTED` vs `RESET_IN_MEMORY`), zero 404s, zero console errors, and distinct H5 deep links. Cross-check every rendered screen against the locked UI rules in `REVIEW.md` and `contracts/form-container-thresholds.json`. Open and visually inspect EVERY generated AFTER PNG screenshot, verify `scripts/verify-workflow-lock.mjs --receipt <path>`, and return binary `PASS` or `FAIL` with plain-language observations.
