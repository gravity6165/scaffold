# Evals & Review Playbook (Binary Error Analysis)

Use this playbook during RSI rounds and adversarial peer reviews instead of assigning subjective 1–10 Likert scores.

## 1. Error Analysis First (Open Coding → Axial Coding)

1. **Collect raw traces**: Inspect concrete failed runs (`instantiate`, blueprint validation, build, Playwright DOM, or human spot-check) before writing any new gate or prompt rule.
2. **Open coding**: Record short, factual notes for each trace—prioritizing the **first upstream failure** rather than downstream cascade noise.
3. **Axial coding**: Group notes into concise failure categories and count occurrences.
4. **Promotion rule**: Do not propose or merge a new deterministic gate or L2 judge check unless it links to at least 1 real raw-trace note (`node scripts/evals-report-tools.mjs axial-summary --input <file>`).

## 2. Code-Assertion vs. LLM/VLM Judge Boundary

- **L1 (`L1_CODE`)**: Put every deterministic DOM, CSS geometry, schema, FK, RBAC, state-machine, and route assertion in code. Never spend an LLM judge on checks code can verify reliably.
- **L2 (`L2_JUDGE`)**: Reserve LLM/VLM judges strictly for semantic or visual defects rules cannot express (e.g., cross-domain copy mismatch, clipped visual composition, misleading workflow labels).
- Every L2 judge must:
  - Target **one single failure mode** (never a monolithic "judge everything" prompt).
  - Receive **minimal scoped context** (`contextSlice`: one route, one DOM slice, or one screenshot region).
  - Return a strict **binary `PASS` / `FAIL`** verdict with concrete evidence.
  - Validate against labeled examples with separate `dev` (tuning) and frozen `test` (final holdout) splits, reporting both **TPR** and **TNR** plus `LOW_POWER` whenever `n < 20`.

## 3. Transition Failure Matrix (`lastPassStep × firstFailStep`)

When multi-step pipelines fail, run:

```bash
node scripts/evals-report-tools.mjs transition-matrix --input <traces.json>
```

Investigate the highest-count `(lastPassStep -> firstFailStep)` cell first (e.g., `blueprint-schema -> B5-RULES`) before debugging downstream build or DOM failures.

## 4. Structured Tuple-Driven Probes (`Tuples → Natural Language`)

When creating new blind-test probes, define variation axes explicitly first:
- `industry`
- `entityShape` (`1:1`, `1:N`, `1:N:M`, `tree`, `effective-dated`, `batch-aggregation`)
- `approvals` (`none`, `single-stage`, `multi-stage`, `conditional`)
- `attachments` (`none`, `optional`, `required-blocking`)

Validate probe metadata with:

```bash
node scripts/evals-report-tools.mjs tuple-probe-check --input <probes.json>
```

Always mark synthetic probes with `"syntheticOnly": true` and `"notForProductionFaultRate": true`. They measure **gate coverage**, never real production fault rates.

## 5. Human Spot-Check Checklist (Criteria Drift Guard)

Before closing a review batch, check 3–5 random samples manually (binary `PASS` / `FAIL` only, no 1–10 scores):

- [ ] First upstream failure recorded accurately (not masked by downstream build/DOM noise)
- [ ] No new silent defect outside existing rubrics (criteria drift check)
- [ ] Zero generic Likert/composite scores substituted for binary check counts
- [ ] Small denominators (`n < 20`) explicitly flagged `LOW_POWER`
