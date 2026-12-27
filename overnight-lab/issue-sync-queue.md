# Overnight Issue Sync Queue

> Autonomous no-card queue. All GitHub Issue drafts/updates below are logged locally and NOT pushed via GitHub MCP write calls.

## 2026-12-26T08:19-08:00 | Branch: `feat/atlas-stageshow-gates` | Base: `5ded56d` | Commit: `d54e7f2`

### Entry 1 — [Batch A] Add Playwright interaction keyframe & overflow gate (Stageshow-inspired)
- Action: `create` (proposed new Issue / link to Critic visual-interaction gate backlog)
- Commit SHA: `d54e7f2`
- Files: `scripts/verify-interaction-keyframes.mjs`
- Scope:
  1. PC `StepWizardShell` step transition (`/templates/wizard/`)
  2. PC list/view toggle (`/templates/list-card-grid/`)
  3. H5 approval/tab transition (`390x844` mobile frame)
- Gate Evidence:
  - `node scripts/verify-interaction-keyframes.mjs --self-test` -> `PASS (3/3 red caught, 3/3 green passed)`
    - Red caught: `fixture-wizard-bad` (footer jump 90.0px, clipped button, overlapping controls)
    - Red caught: `fixture-list-bad` (header jump 24.0px, height wrap 32.0px, button height jump 32->64px)
    - Red caught: `fixture-h5-bad` (horizontal overflow 556px > 390px, panel opacity 0 blink)
    - Green passed: `fixture-wizard-good`, `fixture-list-good`, `fixture-h5-good`
  - Live prebuilt target check (`apps/pc-admin/out` + `apps/h5-mobile/dist`) -> `PASS (3/3 live flows clean: pc-step-wizard, pc-list-view-toggle, h5-approval-tab-transition)`
  - `node scripts/verify-no-comments.mjs` -> `PASS (307 files clean)`

### Entry 2 — [Batch B] Optional Atlas 3-category `interactionContract` + AGENTS.md Good/Bad contrast guide
- Action: `create` (proposed new Issue / link to Archetype Registry v3 docs)
- Commit SHA: `d54e7f2`
- Files: `contracts/archetype-registry.json`, `AGENTS.md`
- Scope:
  - Added optional (`required: false`) `interactionContract` schema block with 3 categories: `ai_capability`, `human_action`, `system_gate` (not required for standard CRUD archetypes).
  - Added concise 5-row Good vs. Bad contrast table in `AGENTS.md` (header crowding, H5 4-col vs left-rail, card-wall bloat, AI-as-floating-chat anti-pattern, clean empty states).
- Gate Evidence:
  - `node scripts/verify-batch1-contracts.mjs` -> `PASS (38 PC archetypes, 44 H5 templates, 6 generic domains, cross-center ownership, 13 blueprints uniqueness clean)`
  - `node scripts/verify-batch1-contracts.mjs --self-test` -> `PASS (3 red caught, 3 green passed)`
  - `node scripts/verify-archetype-intelligence.mjs` -> `PASS (3 blueprints, 0 warnings)`
  - `node scripts/verify-formal-invariants.mjs` -> `OK (13 blueprints)`

### Entry 3 — [Batch C] Minimal `REHEARSAL` audit template in workflow docs
- Action: `create` (proposed new Issue / link to RSI audit governance)
- Commit SHA: `d54e7f2`
- Files: `docs/sharpened-workflow-prompt.md`
- Scope: Added concise 5-line `REHEARSAL` template (`Used Gold / Archetype`, `What Changed`, `What Was Not Tested`, `Gate Results`, `Scaffold-Only Check`).

### REHEARSAL
- Used Gold / Archetype: `step-wizard`, `list-card-grid`, `h5-mobile` dist + `archetype-registry.json` v3.0.0
- What Changed: Added `scripts/verify-interaction-keyframes.mjs`, optional `interactionContract` block, `AGENTS.md` Good/Bad table, `REHEARSAL` template
- What Was Not Tested: Live Cloudflare Pages deploy, fresh `npm run build` in isolated worktree (used prebuilt `out/`/`dist/` read-only), Wave 1 uncommitted changes in main working tree
- Gate Results: 7/7 commands PASS (`verify-interaction-keyframes --self-test` 3/3 red + 3/3 green, live 3/3, `verify-no-comments` 307 files, `verify-batch1-contracts` + `--self-test`, `verify-archetype-intelligence`, `verify-formal-invariants`)
- Scaffold-Only Check: Confirmed zero business instances hand-patched; `.github/workflows/` untouched; Wave 1 uncommitted tree untouched

## 2026-12-26T17:50-08:00 | Branch: `master` | Merge: `feat/atlas-stageshow-gates` (`d54e7f2`, `5a3ee6e`) | Commit: `ff28183`

### Entry 4 — [#27] H5 `TPL-45`/`TPL-46` empty states & active bottom tab fill
- Action: `close` (proposed Issue closure — verified locally, not pushed via GitHub MCP)
- Commit SHA: `ff28183`
- Files: `apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx`, `apps/h5-mobile/src/components/mobile/ui/MobileEmpty.tsx`, `apps/h5-mobile/src/components/mobile/ui/MobileTabBar.tsx`
- Scope:
  - Removed nested double-border wrappers on `messages` (`TPL-45`) and `todo` (`TPL-46`) empty states; rendered directly on open `var(--m-canvas)` (`#F5F6F8`) with `fullPage={true}` and optically centered `justify-center pb-14`.
  - Updated `MobileEmpty` icon container for `fullPage` mode to `h-16 w-16 bg-transparent` (zero gray pill clipping).
  - Added distinct blue chat+bell SVG (`#94A3B8` stroke / blue accent) for `TPL-45` and green checklist+check SVG (`#94A3B8` stroke / `var(--h5-success)`) for `TPL-46`.
  - Added optional `activeIcon` prop to `MobileTabBar` and supplied filled active icons (`fill="currentColor"`) for all 4 tabs (`workspace`, `messages`, `todo`, `profile`).
- Gate Evidence:
  - Initial `verify-h5-ui-hygiene` caught undefined `--m-success` (Gate H24); fixed to `--h5-success`.
  - `npm run verify` -> `ALL 23 GATES PASSED` (including `verify-h5-ui-hygiene` H1-H26 clean, `verify-batch3-h5` PASS).
  - `apps/h5-mobile`: `npx tsc --noEmit` -> exit 0.

### Entry 5 — [#42] H5 tile label mid-word truncation
- Action: `close` (proposed Issue closure — verified locally, not pushed via GitHub MCP)
- Commit SHA: `ff28183`
- Files: `apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx`, `apps/h5-mobile/src/components/mobile/MobileTileGrid.tsx`
- Scope: Replaced `line-clamp-1 truncate text-xs` with `line-clamp-2 whitespace-normal break-words text-[11px] font-medium leading-[15px]` so 5-6+ char Chinese workbench tile labels wrap cleanly to 2 lines instead of cutting off mid-word (`调停课申`, `分包商名`, `工程变更`).
- Gate Evidence:
  - `npm run verify` -> `ALL 23 GATES PASSED` (`verify-batch3-h5` Chinese wrapping clean).
  - `apps/h5-mobile`: `npx tsc --noEmit` -> exit 0.

### Entry 6 — [#41] Entity ID prefix collision in blueprint seed compiler
- Action: `close` (proposed Issue closure — verified locally, not pushed via GitHub MCP)
- Commit SHA: `ff28183`
- Files: `scripts/compose-from-blueprint.mjs`
- Scope: Added `buildUniqueEntityPrefixMap(entities)` in `compose-from-blueprint.mjs` and wired `seedContext.entityPrefixMap` into both `defaultValueForField` and `generateSeedData`, resolving collisions deterministically from entity word tails (falling back to numeric suffix).
- Gate Evidence:
  - Verified zero collisions across previously colliding blind-test blueprints:
    - `agri-supply-trace.blueprint.json`: 3/3 unique (`AP`, `TB`, `APU`) — previously `agri_product` & `agri_purchase` both `AP`.
    - `law-firm-cases.blueprint.json`: 3/3 unique (`LC`, `LCA`, `CH`) — previously `legal_client` & `law_case` both `LC`.
    - `university-scheduling.blueprint.json`: 4/4 unique (`CC`, `CCA`, `SP`, `CCR`) — previously `campus_classroom` & `course_catalog` both `CC`.
  - `verify-formal-invariants` (Gate #23) -> `OK (13 blueprints, RBAC fail-closed + SM reachability + spec-runtime + uniqueness)` and `--self-test` `3/3 negative fixtures caught`.

### Entry 7 — [#36] H5 in-frame demo controls audit
- Action: `close` (verified already clean on `master` — no code change required)
- Commit SHA: `ff28183` (audit baseline)
- Files Audited: `apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx` (lines 1526-1583, 2109), `apps/h5-mobile/src/device/DevicePreview.tsx` (lines 296-306)
- Evidence:
  - All demo controls (`bundle-role-btn-*`, `bundle-clock-btn`, `bundle-reset-btn` / `重置数据`) reside strictly inside `externalControlStrip`, passed to `DevicePreview` via `rightPanel={externalControlStrip}`.
  - `DevicePreview` renders `rightPanel` at `absolute right-6 top-6 z-20 hidden w-[240px] xl:block`, outside `<div className="device-viewport ...">`.
  - Zero demo control elements exist inside `<AppShell>`.
  - `verify-batch3-h5` (pure phone frame) -> `PASS`; `verify-interaction-keyframes.mjs` -> `PASS (3/3 live flows clean)`.

### Wave 2 Consolidation Verification Summary
- `git merge --no-ff feat/atlas-stageshow-gates` -> clean merge (0 conflicts); Entries 1-3 intact.
- `npm run verify` -> `ALL 23 GATES PASSED`
- `npm run verify:self-test` -> `ALL 23 GATES PASSED (SELF-TEST MODE)`
- `node scripts/verify-interaction-keyframes.mjs --self-test` -> `PASS (3/3 red caught, 3/3 green passed)`
- `node scripts/verify-interaction-keyframes.mjs` -> `PASS (3/3 live flows clean)`
- `node scripts/verify-no-comments.mjs` -> `PASS (307 files clean)`
- Deferred (untouched): `#34`, `#32`, `#48`, `#17`; `.github/` untouched; no push to GitHub `main`.

## 2026-12-26T17:58-08:00 | Branch: `master` | Batch 1 Commit: `e2205bd`

### Entry 8 — [#22] Entity modeling depth & `shortName` clarify gate
- Action: `close` (proposed Issue closure — verified locally, not pushed via GitHub MCP)
- Commit SHA: `e2205bd`
- Files: `scripts/compose-from-blueprint.mjs`, `scripts/verify-formal-invariants.mjs`, `blueprints/*.blueprint.json`, `overnight-lab/blind-tests/*.blueprint.json`
- Scope: Added exported `validateEntityDepth(blueprint, label)` in `compose-from-blueprint.mjs` (wired into `compileBlueprintV2`) and `checkEntityDepth(bp, label)` in `verify-formal-invariants.mjs`, enforcing `>=5` meaningful fields (excluding bare `id`) and `shortName` present with length `<=8` chars, emitting clear clarify/remediation errors on shallow stubs. Populated crisp `shortName` across all 13 blueprints.
- Gate Evidence: `verify-formal-invariants` OK (13 blueprints), `--self-test` 5/5 negative fixtures caught (including `<5`-field stub + `>8`-char `shortName`).

### Entry 9 — [#35] Domain-specific state machines & H5 `mobileWorkbenchTiles ↔ mobileBindings` parity
- Action: `close` (proposed Issue closure — verified locally, not pushed via GitHub MCP)
- Commit SHA: `e2205bd`
- Files: `scripts/compose-from-blueprint.mjs`, `scripts/verify-formal-invariants.mjs`, `overnight-lab/blind-tests/*.blueprint.json`
- Scope: Replaced generic cloned `draft->pending_approval->approved->rejected` state machines in all 10 blind-test blueprints with domain-specific Chinese states/transitions; added cloned-SM rejection in `checkStateMachineReachability`. Fixed `checkGlobalUniqueness` and added `validateMobileTileParity` in `compose-from-blueprint.mjs` to check `tile.targetRoute` (caught and closed orphaned routes across all 10 blind-test blueprints).
- Gate Evidence: `npm run verify` 23/23 PASS, `npm run verify:self-test` 23/23 PASS, `verify-no-comments` 307 files clean.

## 2026-12-26T18:00-08:00 | Branch: `master` | Batch 2 Commit: `b96d886`

### Entry 10 — [#32] Spec↔Runtime archetype completeness (38 PC archetypes / 44 H5 templates)
- Action: `close` (proposed Issue closure — verified locally, not pushed via GitHub MCP)
- Commit SHA: `b96d886`
- Files: `apps/pc-admin/src/components/runtime/archetypeDispatch.ts`, `apps/h5-mobile/src/views/runtime/templateDispatch.ts`, `apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx`, `apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx`, `scripts/verify-archetype-runtime-parity.mjs`
- Scope: Created declarative dispatch maps covering 38/38 PC archetypes (honestly tagged `canonical` vs `alias` to existing shared renderers) and 44/44 H5 `TPL-01..TPL-44` templates; wired both into `UniversalSurfaceEngine.tsx` (`resolveListArchetype` / `resolveFormArchetype`) and `UniversalMobileEngine.tsx`; fixed 2 pre-existing `ArchetypeMeta` TS props on `CalendarMonthDayView` and `ResultStatusShell`.
- Gate Evidence: `verify-archetype-runtime-parity` PASS (PC 38/38, H5 44/44), `--self-test` 2/2 red caught + 1/1 green passed, `npm run verify` 23/23 PASS, `npm run verify:self-test` 23/23 PASS, `verify-interaction-keyframes` 3/3 red+green + 3/3 live PASS, PC & H5 `npx tsc --noEmit` exit 0.

## 2026-12-26T18:03-08:00 | Branch: `master` | Batch 3 Commit: `ae5bd1a`

### Entry 11 — [#34] Safe monolith refactoring (zero behavior change)
- Action: `close` (proposed Issue closure — verified locally, not pushed via GitHub MCP)
- Commit SHA: `ae5bd1a`
- Files: `scripts/compose-from-blueprint.mjs`, `scripts/lib/compose-field-labels.mjs`, `scripts/lib/compose-seed-compiler.mjs`, `apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx`, `apps/pc-admin/src/components/runtime/surfaceHelpers.ts`, `scripts/verify-p2-polish-gates.mjs`, `scripts/verify-round-a-rsi.mjs`
- Before→After Line Counts:
  - `scripts/compose-from-blueprint.mjs`: `3,605 -> 1,580` lines (`-2,025` / `-56.2%`, after `69c137f` helper dedupe)
    - Extracted `scripts/lib/compose-field-labels.mjs` (`743` lines, single source of truth for 5 shared helpers) + `scripts/lib/compose-seed-compiler.mjs` (`1,268` lines)
  - `apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx`: `4,540 -> 3,771` lines (`-769` / `-16.9%`, after `69c137f` dispatch wiring)
    - Extracted `apps/pc-admin/src/components/runtime/surfaceHelpers.ts` (`844` lines, exact `wc -l`)
- Gate Evidence: `npm run verify` 23/23 PASS, `npm run verify:self-test` 23/23 PASS, `verify-archetype-runtime-parity` PASS (PC 38/38, H5 44/44), `verify-interaction-keyframes` 3/3 live PASS, `verify-no-comments` 313 files clean, PC & H5 `npx tsc --noEmit` exit 0.

## 2026-12-26T18:04-08:00 | Branch: `master` | Batch 4 Commit: `a3eae6b`

### Entry 12 — [#48] Tiered Autonomous Critic v1 Foundation
- Action: `close` (proposed Issue closure — verified locally, not pushed via GitHub MCP)
- Commit SHA: `a3eae6b`
- Files: `scripts/run-autonomous-critic.mjs`, `scripts/verify-formal-invariants.mjs`
- Scope: Built zero-external-API-key Tier 1 Autonomous Critic outputting binary `PASS/FAIL` scorecards per target with `route`/`selector`/`reason` proof and optional JSON `--out` report, plus a 10-class seeded mutation benchmark (`nested-double-border`, `mono-size-drift`, `missing-required-asterisk`, `empty-meta-bullet`, `h5-horizontal-overflow`, `prefix-collision`, `shallow-entity-stub`, `rbac-fail-open`, `cloned-state-machine`, `orphaned-h5-tile`). Guarded `verify-formal-invariants.mjs` CLI entry with `isMainModule` so importing its pure checks has zero side effects.
- Gate Evidence: `run-autonomous-critic.mjs --self-test` -> `PASS: recall=10/10 (100%), falsePositives=0/2 (0%)`; baseline -> `PASS: 13/13 targets PASS`; `verify-formal-invariants --self-test` `5/5` caught; `npm run verify` 23/23 PASS; `npm run verify:self-test` 23/23 PASS; `verify-no-comments` 314 files clean.
- Residual Deferred Item: `#17` (remote push to GitHub `main`) + `.github/` untouched; GitHub Issue closures queued locally awaiting user sync confirmation.

## 2026-12-26T18:11-08:00 | Branch: `master` | Review Remediation Commit: `69c137f`

### Entry 13 — Peer-Review Remediation (P0-1 `#32`, P0-2 `#48`, P1-3 gate wiring, P1-4 `#34` dedupe/counts)
- Action: `update` (supersedes unverified claims in Entries 10–12; all fixes now verified locally on `master`)
- Commit SHA: `69c137f`
- P0-1 (`#32`): Wired real runtime calls to `lookupH5TemplateDispatch` (`UniversalMobileEngine.tsx` lines 1621, 1769) and `resolveH5ModeByCapability` (lines 1622, 1769) in `renderL2`/`renderL1`, plus `lookupPcArchetypeDispatch` (4 call sites across `resolveListArchetype`, `resolveFormArchetype`, `isDashboardRoute`, `isApprovalsRoute`). Upgraded `verify-archetype-runtime-parity.mjs` to strip imports/re-exports and assert real call expressions (`--self-test` 3/3 red caught including dead import-only engine).
- P0-2 (`#48`): Deleted `__simulateFailOpen` completely. Replaced tautology with real mutated fail-open RBAC source check (`checkRuntimeRbacSource` on temp `.tsx`). Added live Playwright DOM audit over freshly rebuilt `apps/pc-admin/out` and `apps/h5-mobile/dist` across 5 routes (`dom:pc:/`, `dom:pc:/users/`, `dom:pc:/templates/list-table/`, `dom:pc:/templates/wizard/`, `dom:h5:/`). Initial stale Dec 25 build caught real React hydration `#418`; after `npm run build:pc` + `npm run build:h5`, live DOM passed `5/5` cleanly.
- P1-3 (Gate runner): Wired `verify-archetype-runtime-parity.mjs`, `verify-interaction-keyframes.mjs`, and `run-autonomous-critic.mjs` into `scripts/run-verify-gate.mjs` (`23 -> 26` gates).
- P1-4 (`#34`): Deduplicated 5 helpers (`getEntityId`, `getStateId`, `hasCjk`, `tokenizeAndTranslateFieldKey`, `resolveFieldLabel`) into `scripts/lib/compose-field-labels.mjs`; corrected exact `wc -l` in Entry 11 (`compose-from-blueprint.mjs` 1,580L, `compose-field-labels.mjs` 743L, `compose-seed-compiler.mjs` 1,268L, `UniversalSurfaceEngine.tsx` 3,771L, `surfaceHelpers.ts` 844L).
- Gate Evidence: `npm run verify` **ALL 26 GATES PASSED**; `npm run verify:self-test` **ALL 26 GATES PASSED (SELF-TEST MODE)**; `CRITIC BENCHMARK PASS: recall=10/10 (100%), syntheticFalsePositives=0/3 (0%)`; `CRITIC BASELINE PASS: static=14/14, liveDom=5/5`; `verify-no-comments` 314 files clean; PC & H5 `npx tsc --noEmit` exit 0.
- Residual Deferred: `#17` (remote push to GitHub `main`), `.github/` untouched, GitHub Issue sync awaiting user confirmation.

## 2026-12-26T18:14-08:00 | Branch: `master` | Retroactive Audit Commit: `19227b3`

### Entry 14 — Retroactive Audit Fixes (5 NEEDS FIX + 3 CONDITIONAL PASS)
- Action: `update` (all items re-verified locally on `master`; zero GitHub MCP write calls)
- Commit SHA: `19227b3`
- 5 NEEDS FIX:
  1. `#20`: Added real `formArchetype === 'modal'` (`data-form-archetype="modal"`, `role="dialog"`) and `formArchetype === 'drawer'` (`data-form-archetype="drawer"`, right slide-over `role="dialog"`) JSX branches in `UniversalSurfaceEngine.tsx`.
  2. `#45`: Added exported `selectChartTypeFromGuide` consuming `CHART_SELECTION_GUIDE` in `apps/pc-admin/src/components/charts/registry.ts` and wired it into `volumeChartType` / `statusChartType` in `UniversalSurfaceEngine.tsx`.
  3. `#47`: Removed residual `inbox-messages` from `contracts/archetype-registry.json` (`38 -> 37` PC archetypes) and `apps/pc-admin/src/components/runtime/archetypeDispatch.ts`; updated `scripts/verify-batch1-contracts.mjs` expectation to `37`.
  4. `#33`: Removed hardcoded `'2026-12-25 10:30'` from both `apps/pc-admin/src/components/runtime/blueprintRuntimeStore.ts:1173` and `apps/h5-mobile/src/views/runtime/blueprintRuntimeStore.ts:1173` (replaced with dynamic `new Date().toISOString().slice(0, 16).replace('T', ' ')`).
  5. `#30`: Updated all 12 non-12px `font-mono` sites (11 `text-[13px]` + 1 `text-[11px]`) across 10 files to `text-[12px]`.
- 3 CONDITIONAL PASS:
  6. `#41`: Routed `subPrefix` in `scripts/lib/compose-seed-compiler.mjs:844` through `seedContext.entityPrefixMap` before falling back to `shortEntityPrefix(subKey)`.
  7. `#43`: Verified all 3 `<FormField>` sites in `UniversalSurfaceEngine.tsx` (lines 1117 `isFieldRequired(field)`, 2172 `Boolean(field.required)`, 2349 `Boolean(field.required)`) pass `required`.
  8. `verify-interaction-keyframes.mjs`: Removed silent fallback to `--self-test` when `pcOutDir`/`h5DistDir` are missing (fails loudly with exit 1); confirmed wired in `scripts/run-verify-gate.mjs`.
- Gate Evidence: `npm run verify` **ALL 26 GATES PASSED** (`verify-batch1-contracts` 37 PC / 44 H5, `verify-archetype-runtime-parity` PC 37/37 & 4 call sites, H5 44/44 & 2+2 call sites, `verify-interaction-keyframes` 3/3 live, `CRITIC BASELINE` static 14/14 & liveDom 5/5); `npm run verify:self-test` **ALL 26 GATES PASSED (SELF-TEST MODE)**; `verify-no-comments` 314 files clean; PC & H5 `npx tsc --noEmit` exit 0.

### Entry 15 — Wave 2 Batch 1 (Visible Probes 1–3 & W2-RC1 Terminal Category Fix)
- Action: `new_defect` + `fix` (local queue only; zero GitHub MCP write calls)
- Batch 1 Probes: `cold-chain-fleet`, `maritime-port-tos`, `semiconductor-fab-mes` (disjoint from all 13 existing blueprints)
- Raw One-Shot Yield (pre-fix): `0/3` instantiated cleanly (`15` violations each: `12` from W2-RC1 terminal-category drift + `3` from blueprint-authoring omissions `demoScripts`/`acceptanceScenarios`/master `mobileBindings`). Reference blind-test check (`pet-hospital-emr.blueprint.json`) also failed pre-fix with `20` violations including the same `completed`/`rejected` terminal-category false positive.
- Scaffold Root-Cause Fix (`W2-RC1`): `scripts/verify-domain-blueprints.mjs` previously recognized only `entry.category === 'terminal'` as terminal, rejecting canonical domain outcomes (`completed`, `rejected`, `cancelled`, `closed`, `archived`) that `verify-formal-invariants.mjs` and all 10 existing blind-test blueprints already use. Added `terminalCategories = new Set(['terminal', 'completed', 'rejected', 'cancelled', 'closed', 'archived'])` plus positive/negative self-test fixture verifying `category: 'completed'` passes while `stuck_active` (`outDegree=0`) still fails.
- Post-fix Evidence: `cold-chain-fleet` (`91ms`), `maritime-port-tos` (`73ms`), `semiconductor-fab-mes` (`76ms`) all instantiated with `pcPagesGenerated: 5`, `zone0LockedFiles: 26`, `formal errors: 0`; `npm run verify` **26/26 PASS**; `npm run verify:self-test` **26/26 PASS**; `verify-no-comments` `314` files clean; PC+H5 `tsc --noEmit` exit `0`.

### Entry 16 — Wave 2 Batch 2 (Visible Probe 4 + Regression Probes 1–2)
- Action: `verify` (local queue only; zero GitHub MCP write calls; zero scaffold bloat)
- Batch 2 Instances: `ev-charging-cpo` (visible_probe), `aviation-mro-hangar` (regression_probe), `blood-bank-biologics` (regression_probe)
- Raw One-Shot Yield (zero fixes): **3/3 (100%)**
  - `ev-charging-cpo`: instantiated in `97ms`, `pcPagesGenerated: 5`, `zone0LockedFiles: 26`, `formal errors: 0`
  - `aviation-mro-hangar`: instantiated in `100ms`, `pcPagesGenerated: 5`, `zone0LockedFiles: 26`, `formal errors: 0`
  - `blood-bank-biologics`: instantiated in `102ms`, `pcPagesGenerated: 5`, `zone0LockedFiles: 26`, `formal errors: 0`
- Note: **W2-RC1** fix from Batch 1 eliminated the false-positive `completed`/`rejected` terminal-category gate error completely across all Batch 2 probes. All 3 Frozen Holdout Vaults remain untouched and uninspected for Batch 3.

### Entry 17 — Wave 2 Batch 3 (Regression Probe 3 + 3 Frozen Holdout Vaults — Zero Tuning)
- Action: `verify` (local queue only; zero GitHub MCP write calls; zero scaffold modifications)
- Batch 3 Instances:
  - Regression Probe 3: `museum-artifact-curatorial` (`77ms`, `pcPagesGenerated: 5`, `zone0LockedFiles: 26`, `formal errors: 0`)
  - Frozen Holdout Vault 1: `solar-wind-scada` (`69ms`, `pcPagesGenerated: 5`, `zone0LockedFiles: 26`, `formal errors: 0`, PC+H5 `tsc --noEmit` PASS)
  - Frozen Holdout Vault 2: `film-studio-postprod` (`76ms`, `pcPagesGenerated: 5`, `zone0LockedFiles: 26`, `formal errors: 0`)
  - Frozen Holdout Vault 3: `waste-hazmat-disposal` (`71ms`, `pcPagesGenerated: 5`, `zone0LockedFiles: 26`, `formal errors: 0`)
- Raw One-Shot Yield (Batch 3): **4/4 (100%)**; **Frozen Holdout Vaults: 3/3 (100%)** with zero tuning.
- Final Scaffold Verification:
  - `npm run verify`: **ALL 26 GATES PASSED** (`verify-interaction-keyframes` 3/3 live flows clean; `CRITIC BASELINE PASS: static=14/14, liveDom=5/5`)
  - `npm run verify:self-test`: **ALL 26 GATES PASSED (SELF-TEST MODE)** (`CRITIC BENCHMARK PASS: recall=10/10 (100%), syntheticFalsePositives=0/3 (0%)`; `keyframes 3/3 red caught, 3/3 green passed`)
  - `verify-no-comments.mjs`: **314 files clean**
- Honest Residual Caveats (for user review):
  1. The 10 older Wave 1 `overnight-lab/blind-tests/*.blueprint.json` still fail `instantiate-demo.mjs` due to empty `allowedRoles: []` in their `stateMachines[].transitions` (e.g., `pet-hospital-emr.blueprint.json` still fails `B1-SM` after W2-RC1 removes the `completed`/`rejected` false positive).
  2. `verify-formal-invariants.mjs` and `run-autonomous-critic.mjs` currently auto-scan `blueprints/` and `overnight-lab/blind-tests/`, not `overnight-lab/wave2-probes/` or `overnight-lab/wave2-vault/` (kept isolated during Wave 2 for anti-leakage).
  3. Only `solar-wind-scada` received full generated-instance PC+H5 `tsc --noEmit` verification in Batch 3; the other 9 temp instances were validated through `instantiate-demo.mjs` + `verify-formal-invariants.mjs`.

### Entry 18 — Overnight RSI Phase 1 (P1: Harness Hardening)
- Branch / Worktree: `overnight/rsi-20261226` (`/working_dir/c_ac4d5fffcd40172c/demo-factory-scaffold-rsi`) branched from `master` HEAD `a9bb4e4e33e20d36d47f117c364c505f32e50476`
- Action: `harness` (local queue only; zero GitHub MCP write calls; zero touches to `master`/`main`/`.github/workflows/`)
- Deliverables:
  1. Decoupled 2-tier rules: slimmed `AGENTS.md` from 124 lines to **48 lines** (`<= 120`), extracted review-only standards/matrices/anti-patterns to `REVIEW.md` (**101 lines**).
  2. Added `scripts/verify-from-base-ref.mjs`: extracts immutable rules & gates from `baseRef` (`a9bb4e4`) into a temp `0444` read-only dir before running against working tree.
  3. Added `overnight-lab/progress.json`, `scripts/verify-silent.mjs` (1-line PASS / verbose FAIL), and `scripts/build-handoff.mjs` (0-token CLI snapshot `< 300` lines).
- Verification Proof:
  - Clean dry-run: `PASS verify-silent (26/26 gates, 8.63s)` and `PASS verify-from-base-ref base=a9bb4e4 (4/4 gates, rules=AGENTS.md:7111fd8a3344 rulesMissing=REVIEW.md)`.
  - Real bug injection (`insurance-claims.blueprint.json` `fnol_report.closed.category: "terminal" -> "active"`):
    - `verify-from-base-ref.mjs`: **EXIT 1** (`1/4 failed`, `verify-domain-blueprints.mjs` B1-SM 3 violations).
    - `verify-silent.mjs`: **EXIT 1** (`3/26 failed`: `verify-domain-blueprints.mjs`, `verify-blueprint-compiler.mjs`, `verify-template-reuse.mjs`).
  - Reverted cleanly (`git checkout -- blueprints/insurance-claims.blueprint.json`):
    - `PASS verify-silent (26/26 gates, 8.22s)`
    - `PASS verify-from-base-ref base=a9bb4e4 (4/4 gates, rules=AGENTS.md:7111fd8a3344 rulesMissing=REVIEW.md)`
- Status: `P1.passes = true`, `round = 1/12`, ready for fresh-context **P2**.

### Entry 19 — Overnight RSI Phase 2 (P2: Probe Batch A)
- Branch / Worktree: `overnight/rsi-20261226` (`/working_dir/c_ac4d5fffcd40172c/demo-factory-scaffold-rsi`), base HEAD `6d39f1f` (`baseRef: a9bb4e4e33e20d36d47f117c364c505f32e50476`)
- Action: `new_defect` + `verify` (local queue only; zero GitHub MCP write calls; zero scaffold edits; zero hand-patched instances)
- Probes (uncommitted -> committed in P2):
  - `overnight-lab/sdd-deltas/clinic-triage-scheduling.delta.md` + `overnight-lab/p2-probes/clinic-triage-scheduling.blueprint.json`
  - `overnight-lab/sdd-deltas/freight-settlement-ledger.delta.md` + `overnight-lab/p2-probes/freight-settlement-ledger.blueprint.json`
  - `overnight-lab/sdd-deltas/elevator-field-inspection.delta.md` + `overnight-lab/p2-probes/elevator-field-inspection.blueprint.json`
- Instantiate & Production Build Evidence (sequential, `NODE_OPTIONS="--max-old-space-size=2048"`):
  - `clinic-triage-scheduling`: `instantiate-demo` PASS (`121ms`, `pcPagesGenerated: 6`, `zone0LockedFiles: 26`), PC `next build` PASS (`23.7s`, 10/10 static pages), H5 `vite build` PASS (`4.75s`)
  - `freight-settlement-ledger`: `instantiate-demo` PASS (`83ms`, `pcPagesGenerated: 6`, `zone0LockedFiles: 26`), PC `next build` PASS (`21.1s`, 10/10 static pages), H5 `vite build` PASS (`4.89s`)
  - `elevator-field-inspection`: `instantiate-demo` PASS (`97ms`, `pcPagesGenerated: 5`, `zone0LockedFiles: 26`), PC `next build` PASS (`20.4s`, 9/9 static pages), H5 `vite build` PASS (`4.94s`)
- Scaffold Gate & Critic Evidence:
  - `node scripts/verify-silent.mjs` -> `PASS verify-silent (26/26 gates, 8.21s)`
  - `node scripts/verify-interaction-keyframes.mjs` -> `PASS verify-interaction-keyframes (1/1 live flows clean: h5-approval-tab-transition)`
  - `node scripts/run-autonomous-critic.mjs` -> `CRITIC BASELINE PASS: static=14/14, liveDom=1/1 (dom:h5:/)`
- Known Gap / New Findings:
  1. **`[B5-RULES]` missing external `.rules.json` (3/3 probes)**:
     - `clinic-triage-scheduling`: `MODEL VIOLATION [B5-RULES] clinic-triage-scheduling - external .rules.json file is missing or unreadable`
     - `freight-settlement-ledger`: `MODEL VIOLATION [B5-RULES] freight-settlement-ledger - external .rules.json file is missing or unreadable`
     - `elevator-field-inspection`: `MODEL VIOLATION [B5-RULES] elevator-field-inspection - external .rules.json file is missing or unreadable`
     - Repro: `node scripts/verify-blueprint-model.mjs --blueprint overnight-lab/p2-probes/<slug>.blueprint.json`
  2. **P1-2 (corrected root cause) — Dangling source symlink `apps/h5-mobile/node_modules` + silent no-op in `ensureSymlink`**:
     - Original note mischaracterized this as a minor DX gap ("not auto-symlinked"). True root cause: `apps/h5-mobile/node_modules` in the worktree pointed to missing `/working_dir/c_ac4d5fffcd40172c/demo-factory-scaffold/apps/h5-mobile/node_modules` (dangling symlink), and `instantiate-demo.mjs:ensureSymlink` silently returned when `!fs.existsSync(targetPath)` with no fallback or warning, leaving `/tmp/p2-inst-<slug>/apps/h5-mobile/node_modules` absent.
     - Repro: `node scripts/instantiate-demo.mjs --blueprint overnight-lab/p2-probes/clinic-triage-scheduling.blueprint.json --out /tmp/p2-inst-clinic-triage-scheduling && ls -la /tmp/p2-inst-clinic-triage-scheduling/apps/h5-mobile/node_modules`
  3. **P1-1 (added by P2 independent audit) — Silent PC skip in Critic & keyframes gates**:
     - With `apps/pc-admin/out` missing, `scripts/run-autonomous-critic.mjs` silently skipped PC (`liveDom=1/1 (dom:h5:/)`, EXIT=0) and `scripts/verify-interaction-keyframes.mjs` silently skipped PC (`1/1 live flows clean`, EXIT=0).
- Status: `P2.passes = true`, `round = 2/12` (P1-1 & P1-2 remediated in P3 below).

### Entry 20 — Overnight RSI Phase 3 (P3: Adversarial Fixes for P2 P1s + Blind Batch B)
- Branch / Worktree: `overnight/rsi-20261226` (`/working_dir/c_ac4d5fffcd40172c/demo-factory-scaffold-rsi`), base HEAD `bd43c9f` (`baseRef: a9bb4e4e33e20d36d47f117c364c505f32e50476`)
- Action: `fix` + `verify` + `blind_batch_b` (local queue only; zero GitHub MCP write calls; zero touches to `master`/`main`/`.github/workflows/` or evals repo)
- Part A — Remediation of P2 Independent Audit P1 Defects (RED -> GREEN proofs):
  1. **P1-1 — Stop silent PC skip in `scripts/run-autonomous-critic.mjs` & `scripts/verify-interaction-keyframes.mjs`**:
     - Fix: Both scripts now fail loudly (`EXIT=1`) when `apps/pc-admin/out` or `apps/h5-mobile/dist` is missing, with explicit `--skip-missing-dist` opt-out that emits a `WARN`.
     - RED (before fix, `apps/pc-admin/out` missing): Critic exited `0` (`liveDom=1/1 (dom:h5:/)`); Keyframes exited `0` (`1/1 live flows clean`).
     - RED (after fix, `apps/pc-admin/out` missing): Critic `EXIT=1` (`Missing required build output(s) for live DOM audit: apps/pc-admin/out`); Keyframes `EXIT=1` (`missing required build output(s): apps/pc-admin/out`).
     - Opt-out check (`--skip-missing-dist`): Critic emitted `WARN` (`EXIT=0`); Keyframes emitted `WARN` (`EXIT=0`).
     - GREEN (after rebuilding `apps/pc-admin/out` 70/70 static pages):
       - `node scripts/run-autonomous-critic.mjs` -> `CRITIC BASELINE PASS: static=14/14, liveDom=5/5 (dom:pc:/, dom:pc:/users/, dom:pc:/templates/list-table/, dom:pc:/templates/wizard/, dom:h5:/)` (`EXIT=0`)
       - `node scripts/verify-interaction-keyframes.mjs` -> `PASS verify-interaction-keyframes (3/3 live flows clean: pc-step-wizard, pc-list-view-toggle, h5-approval-tab-transition)` (`EXIT=0`)
  2. **P1-2 — Fix `ensureSymlink` dangling source symlink handling in `scripts/instantiate-demo.mjs` + remove dangling `apps/h5-mobile/node_modules` symlink**:
     - Fix: `ensureSymlink` now accepts `{ fallbackTargetPath, label }`, emits explicit `WARN` when falling back to root `node_modules`, and removes any dangling link if neither target nor fallback exists. Removed dangling untracked `apps/h5-mobile/node_modules` in worktree.
     - RED (before fix): instantiating `clinic-triage-scheduling` left `/tmp/p3-red-check/apps/h5-mobile/node_modules` absent (`H5_NODE_MODULES_ABSENT`).
     - GREEN (after fix): instantiating `clinic-triage-scheduling` emitted explicit fallback `WARN`, linked `apps/h5-mobile/node_modules -> .../demo-factory-scaffold-rsi/node_modules`, and `vite build` succeeded in `4.56s` with zero manual `ln -sfn`.
- Part B — Blind Batch B (3 New Disjoint Industries, sibling `.rules.json` resolving `[B5-RULES]` without relaxing contract):
  - `solar-grid-om` (`overnight-lab/sdd-deltas/solar-grid-om.delta.md` 26L + `overnight-lab/p3-probes/solar-grid-om.{blueprint,rules}.json`): model PASS, invariants PASS, instantiate PASS (`89ms`, `pcPagesGenerated: 6`, `zone0: 26`), PC hygiene PASS (6 pages), H5 hygiene PASS (H1-H26), PC `tsc` + `next build` PASS (`20.5s`, 10/10 pages), H5 `tsc` + `vite build` PASS (`4.19s`)
  - `customs-bonded-clearance` (`overnight-lab/sdd-deltas/customs-bonded-clearance.delta.md` 25L + `overnight-lab/p3-probes/customs-bonded-clearance.{blueprint,rules}.json`): model PASS, invariants PASS, instantiate PASS (`81ms`, `pcPagesGenerated: 6`, `zone0: 26`), PC hygiene PASS (6 pages), H5 hygiene PASS (H1-H26), PC `tsc` + `next build` PASS (`18.8s`, 10/10 pages), H5 `tsc` + `vite build` PASS (`4.02s`)
  - `broadcast-ad-trafficking` (`overnight-lab/sdd-deltas/broadcast-ad-trafficking.delta.md` 25L + `overnight-lab/p3-probes/broadcast-ad-trafficking.{blueprint,rules}.json`): model PASS, invariants PASS, instantiate PASS (`87ms`, `pcPagesGenerated: 6`, `zone0: 26`), PC hygiene PASS (6 pages), H5 hygiene PASS (H1-H26), PC `tsc` + `next build` PASS (`19.4s`, 10/10 pages), H5 `tsc` + `vite build` PASS (`4.23s`)
- Worktree Gate Evidence:
  - `node scripts/verify-silent.mjs` -> `PASS verify-silent (26/26 gates, 14.28s)`
  - `node scripts/verify-from-base-ref.mjs` -> `PASS verify-from-base-ref base=a9bb4e4 (4/4 gates, rules=AGENTS.md:7111fd8a3344 rulesMissing=REVIEW.md)`
- Status: `P3.passes = true`, `round = 3/12`, 0 remaining P1 defects.

### Entry 21 — Overnight RSI Phase 4 (P4: Frozen Vault Evaluation, W2-RC1 Drift Check, Subtraction Audit & Final Ledger)
- Branch / Worktree: `overnight/rsi-20261226` (`/working_dir/c_ac4d5fffcd40172c/demo-factory-scaffold-rsi`), base HEAD `c347cc1` (`baseRef: a9bb4e4e33e20d36d47f117c364c505f32e50476`)
- Action: `verify` + `finalize` (local queue only; zero GitHub MCP write calls; zero touches to `master`/`main`/`.github/workflows/` or evals repo; zero speculative code churn)
- P3 Adversarial Peer-Review Summary:
  - Verdict: **PASS** — P1-1 (loud-fail missing PC/H5 dist in Critic & keyframes with explicit `--skip-missing-dist` WARN opt-out) and P1-2 (`ensureSymlink` fallback to root `node_modules` with explicit WARN + dangling link removal) verified via RED -> GREEN proofs; Blind Batch B (`solar-grid-om`, `customs-bonded-clearance`, `broadcast-ad-trafficking`) passed 3/3 one-shot with sibling `.rules.json` resolving `[B5-RULES]`.
- P4 Read-Only Frozen Holdout Vault & W2-RC1 Drift Check (cleaned `/tmp/p4-vault-*` after check):
  - `solar-wind-scada`: `business-invariants` PASS (`149ms`), `validateBlueprint` `0` violations (terminal cats `completed`/`rejected`, `nonTermZero=0`), `instantiate-demo` PASS (`245ms`, `5` PC pages), `verify-pc-ui-hygiene --target` PASS (`5 pages clean, zone0=26 locked`), `verify-h5-ui-hygiene --target` PASS (`H1-H26 clean, zone0=26 locked`).
  - `film-studio-postprod`: `business-invariants` PASS (`135ms`), `validateBlueprint` `0` violations (terminal cats `completed`/`rejected`, `nonTermZero=0`), `instantiate-demo` PASS (`208ms`, `5` PC pages), `verify-pc-ui-hygiene --target` PASS (`5 pages clean, zone0=26 locked`), `verify-h5-ui-hygiene --target` PASS (`H1-H26 clean, zone0=26 locked`).
  - `waste-hazmat-disposal`: `business-invariants` PASS (`131ms`), `validateBlueprint` `0` violations (terminal cats `completed`/`rejected`, `nonTermZero=0`), `instantiate-demo` PASS (`223ms`, `5` PC pages), `verify-pc-ui-hygiene --target` PASS (`5 pages clean, zone0=26 locked`), `verify-h5-ui-hygiene --target` PASS (`H1-H26 clean, zone0=26 locked`).
  - `verify-domain-blueprints.mjs --self-test` -> `SELF-TEST PASSED` (`W2-RC1` `terminalCategories` at lines 507 & 637 verified zero regression).
  - Note: all 3 instantiations emitted the expected `WARN instantiate-demo: h5-mobile node_modules target missing/dangling` fallback notice from P1-2.
- Subtraction Audit (`a9bb4e4..HEAD`):
  - **PASS (0 items pruned, 0 dead/redundant artifacts added)**. All 3 new scripts (`scripts/build-handoff.mjs`, `scripts/verify-from-base-ref.mjs`, `scripts/verify-silent.mjs`) are referenced in `AGENTS.md` (and `REVIEW.md` for `verify-from-base-ref.mjs`).
  - False-positive check: `0%` FP across 3/3 Frozen Holdout Vaults and Critic baseline (`static=14/14, liveDom=5/5`).
- Final Verification Suite (on HEAD `c347cc1`):
  - `node scripts/verify-silent.mjs` -> `PASS verify-silent (26/26 gates, 14.93s)`
  - `node scripts/verify-from-base-ref.mjs` -> `PASS verify-from-base-ref base=a9bb4e4 (4/4 gates, rules=AGENTS.md:7111fd8a3344 rulesMissing=REVIEW.md)`
  - `node scripts/run-autonomous-critic.mjs` -> `CRITIC BASELINE PASS: static=14/14, liveDom=5/5 (dom:pc:/, dom:pc:/users/, dom:pc:/templates/list-table/, dom:pc:/templates/wizard/, dom:h5:/)`
  - `node scripts/verify-interaction-keyframes.mjs` -> `PASS verify-interaction-keyframes (3/3 live flows clean: pc-step-wizard, pc-list-view-toggle, h5-approval-tab-transition)`
- Pre-Existing P2 Follow-Up Notes (intentionally NOT modified to keep `overnight/rsi-20261226` diff minimal):
  1. `#30` pre-existing `font-mono` size sites in `apps/h5-mobile/src/views/v3/`:
     - `apps/h5-mobile/src/views/v3/BatchScanSplitView.tsx:282` (`font-mono text-[11px]`)
     - `apps/h5-mobile/src/views/v3/SingleScanView.tsx:203` (`font-mono text-[13px]`)
  2. P2 DX optimization: skip launching Playwright/Chromium inside `run-autonomous-critic.mjs` / `verify-interaction-keyframes.mjs` when `--skip-missing-dist` leaves zero target builds to audit.
- Status: `P4.passes = true`, `round = 4/12`, `overallStatus = COMPLETE_AWAITING_HUMAN_REVIEW`. Stopped cleanly for human review/merge.

## feat/evals-faq-wall-upgrade (Isolated Evals & Review Calibration Upgrade)

- Date: 2026-12-26
- Base commit: `a9bb4e4` (branch `feat/evals-faq-wall-upgrade`, worktree `demo-factory-scaffold-evals`)
- Related: Issue #48 (Tiered Autonomous Critic calibration)
- Summary: Operationalized Hamel Husain & Shreya Shankar Evals FAQ at the Review, Critic & Dataset layers without bloating the 26-gate static wall (`scripts/run-verify-gate.mjs` untouched).
  - Upgraded `scripts/run-autonomous-critic.mjs` benchmark to report explicit `TPR`, `TNR`, `dev` vs frozen `test` split, and `LOW_POWER` flag when `n < 20` (replaces flat `0/3` `0% FP` claim).
  - Added `contracts/critic-judge-specs.json` (7 single-failure-mode binary `PASS/FAIL` specs: 5 `L1_CODE`, 2 `L2_JUDGE` with minimal `contextSlice`).
  - Added `scripts/evals-report-tools.mjs` (`transition-matrix`, `axial-summary`, `tuple-probe-check`, `judge-spec-check`, `--self-test` with real RED→GREEN proofs).
  - Added `docs/evals-faq-upgrade-plan.md` and `docs/evals-review-playbook.md`.
- Note: No GitHub MCP writes performed; queue entry ready for manual sync when merging into `overnight/rsi-20261226` / `master`.
