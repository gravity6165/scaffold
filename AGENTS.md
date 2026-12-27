# AGENTS.md

Resident execution contract for `demo-factory-scaffold`. Detailed review standards, archetype selection matrices, Good/Bad criteria, and historical anti-patterns live in `REVIEW.md` (load during review/audit steps only — do not preload every implementation turn).

## Hard Boundaries

- **Main session**: scoping, delegation, read-only verification summaries, independent audits, operator decisions. Never dump large build logs or raw diffs into chat context.
- **Subagents / workers**: operate only on assigned files, obey task constraints, run the required verification command before returning a compact summary with exit code.
- **Isolated RSI worktree**: autonomous loops run only on dedicated worktree/branch (`overnight/rsi-20261226`). Never commit to `master`/`main`, never push, never touch `.github/workflows/`.
- **Explicit staging**: never run `git add -A` or `git add .`; always stage exact paths (`git add -- <paths>`).
- **Local issue queue**: no GitHub MCP write calls during unattended runs; record updates in `overnight-lab/issue-sync-queue.md`.
- **Scaffold-only rule**: business instances are probes only; never hand-patch individual instances to hide scaffold gaps.
- **Circuit breakers**: max 12 rounds across P1–P4; 3 consecutive failures on the same gate = stop and report honestly.
- **Deployment redline**: never deploy to Cloudflare Pages/production, delete persistent data, force-push shared branches, or write external shared resources without explicit operator approval.

## Four-Step Workflow (Physical-Skeleton-First)

1. **Mount locked skeleton (Zone-0)**: physically mount `apps/pc-admin` and `apps/h5-mobile`. Never bootstrap blank UI repos.
2. **Blueprint v2.1 & invariants**: declare entity topology (`1:1` / `1:N` / `1:N:M` / `tree` / `effective-dated` / `batch-aggregation`), non-empty `subTables[]` + `pcBindings`, `required: true` attachment guards, `temporalMode` without destructive `cascade`, `treeConfig.parentField`, valid `when` AST, and `requiresLedger` in `blueprints/<slug>.blueprint.json` + `.rules.json`.
3. **Seed & slot binding**: >= 12 realistic rows per list; PC follows List-First (P10), single-table or Tabs (P11), zero AI banners + `'standard'` density (P12); H5 follows pure Stitch V3 slots with zero in-screen debug chrome and zero `MobileTabBar` on L2 views (H26).
4. **Gates & browser proof**: verify against the immutable `baseRef` evaluator and Chromium Playwright E2E before closing any round.

## Core Invariants

- All code files (`.ts`, `.tsx`, `.js`, `.mjs`, `.css`) stay strictly zero-comment (`verify-no-comments.mjs`).
- Visible JSX text follows copy-wall rules (`verify-copy-wall.mjs`).
- Every PC/H5 screen maps to a registry archetype/template in `contracts/archetype-registry.json` and `contracts/mobile-ui-registry.json` — never degrade everything to `list-crud`.
- Keep `AGENTS.md` <= 120 lines; add review rubrics and recurrence anti-patterns to `REVIEW.md`.

## Verification Commands

- Full gate suite (silent on pass, verbose on fail): `node scripts/verify-silent.mjs`
- Full gate suite (raw): `npm run verify`
- Gate self-tests (red→green): `npm run verify:self-test`
- Immutable base-ref evaluator: `node scripts/verify-from-base-ref.mjs`
- 0-token handoff snapshot: `node scripts/build-handoff.mjs`
- Blueprint model: `node scripts/verify-blueprint-model.mjs --blueprint blueprints/<slug>.blueprint.json`
- Business invariants: `node scripts/verify-business-invariants.mjs --blueprint blueprints/<slug>.blueprint.json`
- PC / H5 hygiene: `node scripts/verify-pc-ui-hygiene.mjs --target <instance_dir>` / `node scripts/verify-h5-ui-hygiene.mjs --target <instance_dir>`
- Template reuse: `node scripts/verify-template-reuse.mjs`
- Real browser E2E: `npm run verify:browser`

## State & Audit Trails

- Progress ledger: `overnight-lab/progress.json`
- Decision trail: `overnight-lab/rsi-decision-log.tsv`
- Local issue queue: `overnight-lab/issue-sync-queue.md`
- Detailed review rubric: `REVIEW.md`
