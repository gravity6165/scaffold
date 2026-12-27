# Critic Calibration and Meta-Evolution Runbook

Issue `gravity6165/scaffold#48` defines an independent autonomous Critic so quality is not capped by manual visual review. This runbook covers the deterministic L1 calibration harness (`scripts/verify-critic-calibration.mjs`) and its binary rubric (`scripts/critic-rules.json`).

## Rubric Policy

All rules in `scripts/critic-rules.json` output strictly binary `PASS` or `FAIL` results. Subjective 1–10 prose scores are forbidden. Each rule declares:

- `id`: stable machine identifier used in calibration logs and CI output.
- `tier`: `L1_CODE` for deterministic contract, geometry, and hygiene checks (leaving only semantic/visual checks to isolated L2 judges).
- `category`: `surface-ux`, `domain-model`, `mobile-parity`, `layout-geometry`, `code-hygiene`, or `rbac-security`.
- `severity`: `P0` or `P1`.
- `binaryPredicate`: exact field and pass condition.
- `defectFixtureId`: matching fault-injection case in `scripts/verify-critic-calibration.mjs`.
- `linkedIssue` and `graduatedFrom`: traceability to the escaped bug that created the rule.

Current L1 rules:

| Rule ID | Severity | Failure Mode |
| --- | --- | --- |
| `missing-primary-cta` | P0 | Generated surface omits an enabled primary action CTA. |
| `thin-master-entity` | P0 | Master entity has fewer than 5 fields or lacks `keyField`/`labelField`. |
| `unbound-mobile-route` | P0 | Mobile workbench tile points to an unregistered route. |
| `overflow-fixed-width` | P1 | `fixedWidthPx > viewportWidthPx` or `scrollWidthPx > viewportWidthPx + 1`. |
| `comment-slop-leak` | P0 | Forbidden comments outside strings or placeholder slop (`TODO:`, `FIXME:`, `TBD`, `Lorem ipsum`). |
| `missing-required-asterisk` | P1 | Required form field label omits `*`. |
| `empty-meta-bullet` | P1 | Metadata row contains empty placeholder bullets (`• -` or `• —`). |
| `rbac-fail-open` | P0 | Non-public action omits explicit `allowedRoles`. |

## Running Calibration

Run the self-test (clean baseline + all injected defects):

```bash
node scripts/verify-critic-calibration.mjs --self-test
```

Evaluate a specific fixture JSON against the rubric:

```bash
node scripts/verify-critic-calibration.mjs --fixture path/to/fixture.json
```

Emit machine-readable JSON for CI or downstream reporting:

```bash
node scripts/verify-critic-calibration.mjs --self-test --json
```

## Calibration Loop and Metrics

1. **Green baseline**: `createBaselineFixture()` represents a valid blueprint and PC/H5 surface contract. Every rule must return `PASS` (`fp = 0`).
2. **Red defect injections**: `buildDefectInjections()` clones the baseline and injects one known defect per rule. The Critic must return `FAIL` and trigger the exact expected `ruleId` (`fn = 0`).
3. **Metrics**: the runner reports `tprPct` (recall), `tnrPct` (clean pass rate), `fprPct` (false positive rate), and `powerStatus`. Target thresholds are `>= 90%` recall, `>= 90%` clean pass rate, and `< 10%` false positive rate. When total samples are below `20`, `powerStatus` is flagged `LOW_POWER` so small self-test suites are never mistaken for full statistical coverage.

## Graduating an Escaped Bug into a Rule

1. Capture the minimal reproducing blueprint or surface snapshot from the escaped bug (human-caught or AI-caught).
2. Add a new binary rule entry to `scripts/critic-rules.json` with `linkedIssue` and `graduatedFrom` populated.
3. Implement its deterministic predicate inside `evaluateRule()` in `scripts/verify-critic-calibration.mjs`.
4. Add a matching fault-injection entry in `buildDefectInjections()` that mutates the clean baseline to reproduce the defect.
5. Run `node scripts/verify-critic-calibration.mjs --self-test` and confirm the baseline stays `PASS` (green) and the new injection is caught as `FAIL` (red).
6. Run `node scripts/verify-no-comments.mjs` to ensure zero forbidden comments exist in the updated script.
7. Periodically retire or tighten any rule whose false-positive rate exceeds `10%` or whose real-world catch value stays zero.
