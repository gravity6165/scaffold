# Demo Factory Scaffold — Agent Index

Single source of truth for product and UI rules: `docs/design-principles.md`.
Quantified goals and conflict priority order: `docs/GOALS.md`.
Adversarial audit blind spots: `docs/adversarial-audit-checklist.md`.

## Core Contracts
- `contracts/form-container-thresholds.json`: Modal (`<=4`, strict 1-col), Drawer (`5-6`, strict 1-col), H5 branchless long form (`same-page-collapsible`), H5 conditional branch (`step-wizard` / TPL-30), PC skeleton freeze.
- `contracts/dual-end-contract.json`: Shared PC + H5 runtime contract.
- `scaffold.config.json`: Surface toggles (`pc`, `h5`), `profile` (`full` | `kernel`), and `plugins[]`.

## Non-Negotiable Rules
1. Never hand-patch generated business instances; fix defects in the scaffold and re-instantiate.
2. Zero code comments (`//`, `/* */`, `<!-- -->`) in `.ts`, `.tsx`, `.mjs`, `.js`, `.css`.
3. Every change must pass real browser verification on PC (`1440x900`) and H5 (`390x844`) with zero raw camelCase keys, zero `-01` fake enums, zero pitch copy, and clean Reset Data.

## Commands
- `npm run build` — build PC (`apps/pc-admin`) and H5 (`apps/h5-mobile`)
- `npm run verify:kernel` — run minimal kernel gates (`profile=kernel`)
- `node scripts/run-verify-gate.mjs --full --json` — run full 38-gate suite (`profile=full`)
- `npm run verify:self-test` — run all gate self-tests + workflow lock + E2E oracle self-tests
- `npm run health` — print composite 0–100 health scorecard
- `node scripts/instantiate-demo.mjs --blueprint <path> --out <dir>` — compile dual-end instance

## Rule Enforcement Matrix

| Rule | Enforced By |
|---|---|
| Never keep retired blueprints in `overnight-lab/blind-tests/` or hardcode retired slugs | `scripts/verify-retired-slug-guard.mjs` (runs in PR CI) |
| PC list pages must auto-derive enum/date filters + collapsible "更多筛选" + reset | `apps/pc-admin/src/components/runtime/listFilterHelpers.ts` + `BlueprintListFilterToolbar.tsx` + `scripts/verify-visual-qa-redlines.mjs` |
| H5 relative base `./` multi-segment hash guard, conditional wizard, 1:N `lineItems`, and tile `label` | `apps/h5-mobile/index.html` + `UniversalMobileEngine.tsx` + `scripts/verify-visual-qa-redlines.mjs` |
| Zero untranslated camelCase keys, bare `ID` labels, or `-01` fake enums | `scripts/lib/compose-field-labels.mjs` (`hasCjk` guard) + `scripts/verify-seed-domain-purity.mjs` (kernel + PR CI) |
| Never grow monolith runtime files past ceiling; extract sibling modules | `scripts/verify-monolith-boundaries.mjs` (`npm run verify:kernel` + PR CI) |
| Zero code comments in runtime/script files | `scripts/verify-no-comments.mjs` (`npm run verify:kernel` + PR CI) |
