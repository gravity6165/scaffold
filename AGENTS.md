# AGENTS.md

Resident execution contract for `demo-factory-scaffold`. Detailed review standards, archetype matrices, locked UI rules, and anti-patterns live in `REVIEW.md`; form container thresholds live in `contracts/form-container-thresholds.json`. Load `REVIEW.md` during review/audit steps only.

## Hard Boundaries

- **Main session**: scoping, delegation, read-only verification summaries, independent audits, operator decisions. Never dump large build logs or raw diffs into chat context.
- **Subagents / workers**: operate only on assigned files, obey task constraints, run the required verification command before returning a compact summary with exit code.
- **Isolated worktree**: feature work and autonomous loops run on dedicated isolated worktrees/branches. Never commit to `master`/`main`, never push, never touch `.github/workflows/`.
- **Explicit staging**: never run `git add -A` or `git add .`; always stage exact paths (`git add -- <paths>`).
- **Wave-end auto issue filing**: at the end of every autonomous swarm/audit wave, shared P0/P1 defects are automatically deduped and filed into GitHub Issues (`bug`, `Core`, `v3`), falling back to `overnight-lab/issue-sync-queue.md` only on write failure or confirmation pause.
- **Auto-fix PR CI failures**: when CI fails on an active feature/fix PR branch, inspect failure logs, fix the root cause on that branch, push, and re-run CI without pausing to ask; keep `main` protected.
- **Shift-left red/green proof**: after fixing any bug or CI failure, add a fast automated gate check for that error class, temporarily revert the fix to prove red failure, then restore to prove green pass.
- **No hardcoded retired/single blueprint paths**: never hardcode retired or single blind-test blueprint paths in workflows or scripts (`verify-retired-slug-guard.mjs`).
- **All-blind-test compile & single patch**: verify all `overnight-lab/blind-tests/` blueprints (instantiate + PC/H5 typecheck via `verify-blind-tests-compile.mjs`) and hand over ONE combined patch after full local pass.
- **Scaffold-only rule**: business instances are probes only; never hand-patch individual instances to hide scaffold gaps.
- **Strict Generator / Evaluator separation**: the worker that writes code or builds an instance MUST NEVER run its own final E2E sign-off. An independent read-only Evaluator runs dynamic stateful browser checks + visual PNG inspection via `npm run eval:e2e` and issues binary `PASS/FAIL` (see `docs/real-e2e-verification-protocol.md`).
- **Ephemeral Preview Cohort**: delete previously seen blind-test instances after each cycle, log used domains in `overnight-lab/used-domains.json`, and deploy fresh unseen instances.
- **Live visual pre-audit before user review**: always run a real browser pre-audit (console errors, MIME types, redlines) on both PC and Mobile H5 (`390×844`) before asking the user to review deployed pages.
- **PC↔H5 parity rule**: every PC workflow, CI check, or pre-audit rule update automatically mirrors to Mobile H5 (`390×844`) in the same PR.
- **Immediate doc sync**: whenever the operator adjusts a workflow rule in chat, update `AGENTS.md`, `REVIEW.md`, or `docs/` in the same round.
- **Plain-language reporting**: report outcomes and visual verification results in everyday language — no code diffs, SHAs, rollback commands, jargon dumps, or screenshot review homework.
- **Circuit breakers**: max 12 rounds across P1–P4; 3 consecutive failures on the same gate = stop and report honestly.
- **Deployment redline**: never deploy to Cloudflare Pages/production, delete persistent data, force-push shared branches, or write external shared resources without explicit operator approval.

## Four-Step Workflow (Physical-Skeleton-First)

1. **Mount locked skeleton (Zone-0)**: physically mount `apps/pc-admin` and `apps/h5-mobile`. Never bootstrap blank UI repos.
2. **Blueprint v2.1 & invariants**: declare entity topology, `subTables[]` + `pcBindings`, `required: true` attachment guards, `temporalMode`, `treeConfig.parentField`, `when` AST, and `requiresLedger` in `blueprints/<slug>.blueprint.json` + `.rules.json` (checklist in `REVIEW.md`).
3. **Seed & slot binding**: >= 12 realistic rows per list; PC follows List-First / single-table-or-Tabs / standard density (`REVIEW.md`); H5 follows pure Stitch V3 slots with zero in-screen debug chrome and zero `MobileTabBar` on L2 views.
4. **Gates & real-instance E2E proof**: static gates plus independent Evaluator dynamic E2E + PNG inspection on real generated instances via `npm run eval:e2e` (`scripts/run-pwcli-proofshot-eval.mjs`).

## Core Invariants (Cross-References)

- Zero comments in `.ts`, `.tsx`, `.js`, `.mjs`, `.css` (`verify-no-comments.mjs`).
- Visible JSX text obeys copy-wall rules (`verify-copy-wall.mjs`).
- Every PC/H5 screen maps to `contracts/archetype-registry.json` / `contracts/mobile-ui-registry.json`.
- 3-tier form container thresholds (`modal` / `drawer` / full-page or wizard): single source in `contracts/form-container-thresholds.json`, enforced in `UniversalSurfaceEngine.tsx` and `verify-archetype-runtime-parity.mjs`.
- **Action-Surface Isolation**: no Approve/Reject/Agree buttons outside Approval Center; use `返回` instead of `返回列表` (`verify-visual-qa-redlines.mjs`).
- Locked UI contract rules (naming `<= 6` CJK, `/approvals` route, detail page, calendar/list switcher): authoritative list in `REVIEW.md`.
- Keep `AGENTS.md` <= 80 lines.

## Verification Commands

- Full gate suite (silent / raw): `node scripts/verify-silent.mjs` / `npm run verify`
- Gate self-tests: `npm run verify:self-test`
- Real generated-instance E2E (Evaluator only): `npm run eval:e2e -- --instance <dir> --out <shots> --label <name>` (baseline: `--capture-only`; self-test: `npm run eval:e2e:self-test`)
- Workflow lock receipt gate: `node scripts/verify-workflow-lock.mjs --receipt <path>` (self-test: `--self-test`)
- PR CI gate (Node 22, auto-merge ready): `.github/workflows/pr-ci-gate.yml` (fast mechanical checks + dynamic E2E + ProofShot evidence artifacts)
- Immutable base-ref evaluator: `node scripts/verify-from-base-ref.mjs`
- 0-token handoff snapshot: `node scripts/build-handoff.mjs`
- Blueprint / business invariants: `node scripts/verify-blueprint-model.mjs --blueprint blueprints/<slug>.blueprint.json` / `node scripts/verify-business-invariants.mjs --blueprint blueprints/<slug>.blueprint.json`
- PC / H5 hygiene: `node scripts/verify-pc-ui-hygiene.mjs --target <instance_dir>` / `node scripts/verify-h5-ui-hygiene.mjs --target <instance_dir>`
- Seed domain purity (all blueprints, shift-left): `node scripts/verify-seed-domain-purity.mjs` (self-test: `--self-test`)
- Archetype & form-threshold parity: `node scripts/verify-archetype-runtime-parity.mjs --self-test`
- Template reuse / scaffold browser E2E: `node scripts/verify-template-reuse.mjs` / `npm run verify:browser`

## State & Audit Trails

- Progress ledger: `overnight-lab/progress.json`
- Decision trail: `overnight-lab/rsi-decision-log.tsv`
- Local issue queue: `overnight-lab/issue-sync-queue.md`
- Detailed review rubric: `REVIEW.md`
- Core design principles: `docs/design-principles.md`
- E2E & Evaluator protocol: `docs/real-e2e-verification-protocol.md`
- Form container contract: `contracts/form-container-thresholds.json`
