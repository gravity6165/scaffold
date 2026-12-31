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
4. Every PR must fill the Evidence Receipt table in `.github/pull_request_template.md` (enforced by `scripts/verify-pr-evidence.mjs` in PR CI) with real commands, exit codes, RED→GREEN proof, PC+390x844 browser pre-audit, and Taste & Design Trade-off Log link.

## Independent Adversarial Review Cap
- Maximum **3 rounds** per PR/batch (`max_rounds = 3`).
- Block **only Medium severity and above** (`Medium / High / Critical`); `Low` and style-only nits are non-blocking.
- Once `Medium+` reaches **0**, stop immediately and approve/merge; never over-review minor details.

## Commands
- `npm run ci:local` — unified local & PR CI hard gate (100% aligned with `.github/workflows/pr-ci-gate.yml`)
- `npm run pr:open -- --title "<title>" --body-file <path> --watch` — single supported PR launcher (blocks missing/invalid Evidence Receipt locally before calling `gh`)
- `npm run verify:kernel` — run minimal kernel gates (`profile=kernel`)
- `node scripts/run-verify-gate.mjs --full --json` — run full gate suite (`profile=full`)
- `npm run verify:self-test` — run all gate self-tests + workflow lock + E2E oracle self-tests
- `npm run health` — print composite 0–100 health scorecard
- `node scripts/instantiate-demo.mjs --blueprint <path> --out <dir>` — compile dual-end instance

## Rule Enforcement Matrix

| Rule | Enforced By |
|---|---|
| Never call raw `gh pr create --body`; PR body must pass Evidence Receipt locally before opening | `scripts/open-pr.mjs` (`npm run pr:open`) + `.github/pull_request_template.md` + `scripts/verify-pr-evidence.mjs` (local preflight + PR CI) |
| Physically clear stale instance directories before instantiation, block retired slugs, and reject cross-industry entity ID or dictionary contamination | `scripts/instantiate-demo.mjs` (pre-gen workspace purge/isolation + post-gen scan) + `scripts/verify-retired-slug-guard.mjs` + `overnight-lab/used-domains.json` (`npm run ci:local` + PR CI) |
| PC list pages must auto-derive enum/date filters + collapsible "更多筛选" + reset | `apps/pc-admin/src/components/runtime/listFilterHelpers.ts` + `BlueprintListFilterToolbar.tsx` + `scripts/verify-visual-qa-redlines.mjs` |
| H5 relative base `./` multi-segment hash guard, conditional wizard, 1:N `lineItems`, and tile `label` | `apps/h5-mobile/index.html` + `UniversalMobileEngine.tsx` + `scripts/verify-visual-qa-redlines.mjs` |
| Zero untranslated camelCase keys, bare `ID` labels, or `-01` fake enums | `scripts/lib/compose-field-labels.mjs` (`hasCjk` guard) + `scripts/verify-seed-domain-purity.mjs` (kernel + `npm run ci:local`) |
| Never grow monolith runtime files past ceiling; extract sibling modules | `scripts/verify-monolith-boundaries.mjs` (`npm run verify:kernel` + `npm run ci:local`) |
| Zero code comments in runtime/script files | `scripts/verify-no-comments.mjs` (`npm run verify:kernel` + `npm run ci:local`) |
| H5 runtime must mount official `DetailView` (`TPL-13`) and `InboxView` (`TPL-10`) via `h5TemplateAdapters.ts`, never hand-write `BlueprintDetailScreen` or `blueprint-todo-tab` | `apps/h5-mobile/src/views/DetailView.tsx` + `InboxView.tsx` + `h5TemplateAdapters.ts` + `scripts/verify-batch3-h5.mjs` (`npm run verify` + `npm run ci:local`) |
| Never render `近期动态` / `最近动态` cards outside `TPL-09` Messages tab (banned in workbench & todo) | `scripts/verify-batch3-h5.mjs` (`npm run verify` + `npm run ci:local`) |
| Human-first dual-end naming: PC `name` must be `1..6 chars + 系统/平台` (total `<=8`), H5 `mobileName` must be exactly `4` human-readable chars; detailed scope belongs in description fields | `scripts/verify-human-naming.mjs` + `scripts/compose-from-blueprint.mjs` + `scripts/verify-formal-invariants.mjs` + `AdminShell.tsx` + `UniversalMobileEngine.tsx` + `scripts/run-pwcli-proofshot-eval.mjs` + `.agents/skills/formal-verify-human-naming/SKILL.md` (`npm run verify:kernel` + `npm run ci:local`) |
