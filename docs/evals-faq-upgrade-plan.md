# Evals FAQ Upgrade Plan (Review, Critic & Dataset Calibration)

> Branch: `feat/evals-faq-wall-upgrade` (base `a9bb4e4`)
> Grounding source: Hamel Husain & Shreya Shankar, *AI Evals: Everything You Need to Know* (`https://hamel.dev/blog/posts/evals-faq/`)

## 1. `/arena` Comparison Across All 4 Evaluation Layers

Rather than defaulting to bloating the 26-gate static verification wall, four candidate layers in `demo-factory-scaffold` were compared:

| Candidate | Scope | Strengths | Weaknesses / Trade-offs | Verdict |
| --- | --- | --- | --- | --- |
| **A. Static Verification Wall** | Add Gate #27/#28 to `scripts/run-verify-gate.mjs` | Enforces rules automatically on every `npm run verify` | Bloats a healthy 26-gate code-assertion wall with process/doc checks; risks false positives unrelated to runtime UI/domain defects | **Rejected as primary** (graft strict non-zero CLI exit codes only) |
| **B. Monolithic Eval Framework** | Custom annotation web UI, YAML runner, live LLM judge daemon | Full-featured pipeline | Severe over-engineering; no API keys in offline sandbox; high maintenance cost | **Rejected** |
| **C. Review + Critic + Dataset Calibration** | Upgrade `run-autonomous-critic.mjs` calibration (`TPR`/`TNR`, `dev`/`test`, `LOW_POWER`), add per-failure-mode binary judge specs, add standalone `evals-report-tools.mjs` (Transition Matrix, Axial Coding gate, Tuple Probe schema) + review playbook | Directly fixes observed blind spots in `ledger.json`, `review-03.md`, and Critic benchmark (`0/3` controls reporting `0% FP`); zero bloat to the 26 static gates; zero external API dependencies | Requires human/agent discipline to invoke CLI helpers during RSI reviews | **Winner** |
| **D. Docs-Only Checklist** | Markdown guidelines with no executable scripts | Zero code risk | Unenforceable prose; no RED→GREEN proof | **Rejected** (graft concise human spot-check checklist into playbook) |

## 2. `/validate` Findings Against Live Repo Files

1. `scripts/run-autonomous-critic.mjs`: `runBenchmark()` currently pools all 10 mutations and 3 controls into one list and prints `recall=10/10 (100%), syntheticFalsePositives=0/3 (0%)`. No `dev`/`test` split, no `TNR`, and no small-sample `LOW_POWER` flag (`n = 3 < 20`).
2. `scripts/run-verify-gate.mjs`: Runs 26 gates cleanly in parallel. Keeping it untouched preserves zero regression risk and keeps deterministic code checks separated from review/calibration workflows.
3. `scripts/verify-no-comments.mjs`: Scans every `.js/.mjs/.ts/.tsx/.css` under `scripts/` and `apps/` for comments (`//`, `/*`, `*/`). All JS/MJS edits must contain zero comments.
4. `overnight-lab/ledger.json` & `overnight-lab/reviews/review-03.md`: Historical reviews still use 1–10 Likert-like scores (`5.0 -> 6.2 -> 8.8 / 10`) and prose summaries without a `lastPassStep × firstFailStep` Transition Failure Matrix or Axial Coding failure-category counts.
5. `overnight-lab/wave2-manifest.json`: Tracks blind-test industries cleanly, but does not express probe variation as structured tuples (`dimensions × industry × entityShape × approvals × attachments`) or explicitly mark synthetic probes as non-production fault-rate estimates.

## 3. Explicit Non-Goals

- Do NOT modify `scripts/run-verify-gate.mjs` or add a 27th gate to the static verification wall.
- Do NOT modify `.github/workflows/`, `master`, `main`, or `demo-factory-scaffold-rsi`.
- Do NOT perform any GitHub MCP write calls.
- Do NOT add fake `__simulateFailOpen`-style toggles or generic Likert/ROUGE/BERTScore metrics.
- Do NOT introduce external API dependencies or live LLM calls.

## 4. Exact Minimal File List

1. `docs/evals-faq-upgrade-plan.md` (this plan)
2. `docs/evals-review-playbook.md` (Open Coding → Axial Coding workflow, Criteria-Drift binary spot-check checklist, code-vs-judge boundary rules)
3. `contracts/critic-judge-specs.json` (isolated single-failure-mode binary `PASS/FAIL` judge specs with minimal scoped context slices and `L1_CODE` vs `L2_JUDGE` boundary tags)
4. `scripts/run-autonomous-critic.mjs` (upgrade `runBenchmark()` to report `TPR`, `TNR`, `dev` vs frozen `test` split, and `LOW_POWER` when `n < 20`, keeping `--self-test` / `--benchmark` backward-compatible)
5. `scripts/evals-report-tools.mjs` (zero-comment standalone CLI with `transition-matrix`, `axial-summary`, `tuple-probe-check`, and `--self-test` running real RED→GREEN proofs)
6. `overnight-lab/issue-sync-queue.md` (append-only local queue note for follow-up sync)

## 5. Exact Metrics & Calibration Semantics

For every calibration split (`dev`, `test`, and `overall`):
- `TPR` (Sensitivity / Recall) = `TP / (TP + FN)` where positive = defect present (mutation expected `FAIL`).
- `TNR` (Specificity) = `TN / (TN + FP)` where negative = clean control (expected `PASS`).
- `lowPowerPos = (TP + FN) < 20`, `lowPowerNeg = (TN + FP) < 20`.
- `powerStatus = (lowPowerPos || lowPowerNeg) ? 'LOW_POWER' : 'ADEQUATE'`.
- Console output MUST print `LOW_POWER` explicitly whenever `n < 20` so `0/3` false positives is never presented as a statistically reliable `0% FP` claim.

## 6. RED → GREEN Proof Specifications

| Check | Injected Real Defect (RED) | Fixed Input (GREEN) |
| --- | --- | --- |
| `Critic calibration split & LOW_POWER` | Clean mutation suite with `nNeg=3 < 20` must emit `LOW_POWER` instead of unqualified `0% FP`; injecting a failing control drops `TNR < 100%` and marks `FAIL` | 10/10 mutations caught (`TPR=100%`), 3/3 controls passed (`TNR=100%`), split into `dev` & `test`, explicitly flagged `LOW_POWER` |
| `Transition Failure Matrix` | Multi-step traces with upstream `[B5-RULES]` failures cascading into downstream `pc-build` / `dom` failures | Matrix counts exact `(lastPassStep, firstFailStep)` cells and identifies top upstream hotspot |
| `Axial Coding gate` | Proposed rule entry with empty `rawTraceNotes` / missing `traceId` exits non-zero (`NO_RAW_TRACE_EVIDENCE`) | Rule linked to real raw-trace failure notes aggregates into sorted category counts and exits `0` |
| `Tuple-driven probe check` | Synthetic probe missing `dimensions` or missing `syntheticOnly: true` / `notForProductionFaultRate: true` exits non-zero | Structured probe tuple (`industry × entityShape × approvals × attachments`) with explicit synthetic markers exits `0` |
| `Single-failure-mode judge contract` | Monolithic judge spec covering `> 1` failure mode or missing `contextSlice` / `binaryOutput: true` exits non-zero | All entries in `contracts/critic-judge-specs.json` declare 1 failure mode, minimal `contextSlice`, `binaryOutput: true`, and `tier` (`L1_CODE` or `L2_JUDGE`) |
