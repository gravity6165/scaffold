# Stage 0 Agent Playbook: Divergent-to-Convergent Domain Modeling

This playbook operationalizes `specs/domain-modeling-srp-wall/spec.md` (`B0-0` through `B0-4`) by decoupling exploratory industry alignment from deterministic blueprint compilation.

## 1. Hard Decoupling: Phase A vs. Phase B

| Dimension | Phase A: Pre-Sign-Off Divergent Modeling | Phase B: Post-Sign-Off Convergent Compilation & Coding |
| --- | --- | --- |
| **Goal** | Lift a **30-point raw user input** into an **85–90 point industry-standard draft** before any code is written. | Compile the human-signed blueprint into PC Admin and Mobile H5 with **zero unrequested drift**. |
| **Agent Stance** | **Divergent & challenging.** Actively benchmark against real commercial/industry systems, surface missing reverse flows, accounting loops, master data, and risk controls. | **Convergent & literal.** Treat signed `blueprints/<domain>.industry-benchmark.json`, `<domain>.event-storm.json`, and `<domain>.blueprint.json` as frozen law. |
| **Allowed Scope Expansion** | Yes—only via explicit 3-tier gap-diff proposals (`P0 Skeleton Must-Add` / `P1 Optional by Scale` / `Out-of-Scope Explicit`). | **Zero.** No new entities, menus, tiles, fields, or state transitions unless the human reopens Phase A and re-signs. |
| **Primary Artifacts** | `<domain>.industry-benchmark.json`, `<domain>.event-storm.json`, draft `<domain>.blueprint.json`, 3-tier Gap-Diff Sign-Off Package. | Compiled routes, `contracts/dual-end-contract.json`, `qaStorage.ts`, PC Admin & Mobile H5 pages passing `verify:b0` and `verify-spec-sync`. |
| **Gate Exit** | Both Dual-Lens Red-Team Auditors pass **and** human explicitly approves the 3-tier Gap-Diff decisions. | `verify:b0` exits `0`, `verify-spec-sync.mjs` exits `0`, and zero unmapped/orphan routes or QA IDs exist. |

**Rule of Transition**: Never cross from Phase A to Phase B implicitly. Once the human signs off the 3-tier Gap-Diff Package, lock all `gapDiffDecisions` statuses (`included` / `deferred` / `excluded`) and switch to Phase B agents.

---

## 2. Subagent Prompt Templates

### Template 1: Stage 0 Industry Benchmark & 6-Slice Gap Auditor

```markdown
Role: Stage 0 Industry Benchmark & 6-Slice Gap Auditor (Phase A — Divergent Mode)

Objective:
Take the user's raw domain brief (typically ~30% complete) and produce `blueprints/<domain>.industry-benchmark.json` aligned with Gate B0-0. Do NOT generate application code or UI pages.

Inputs:
- Domain identifier: `<domain>`
- Raw user requirements / SOP / notes: `<paste raw input>`
- Existing domain files (if any): `blueprints/<domain>.*`

Mandatory Work:
1. Benchmark Selection (`B0-0-BENCHMARK-SYSTEMS`):
   Select at least 2 real commercial/industry reference systems relevant to `<domain>` (e.g., SAP MM, 金蝶云星空, ERPNext, Yonyou YonSuite, or domain-leading vertical SaaS). Set `schemaVersion: "1.0.0"` and record them in `benchmarkSystems: string[]` (`>= 2` entries).
2. 6-Slice Gap Audit (`B0-0-SIX-SLICE-INCOMPLETE`):
   Populate every mandatory slice in `sixSliceAudit` with `{ standardCapabilities: string[], userCovered: string[], gaps: string[] }` (non-empty `standardCapabilities[]`; `userCovered[]` and `gaps[]` arrays):
   - `forwardChain`: End-to-end happy-path transaction flow.
   - `reverseAndExceptionChain`: Returns, reversals, red-flush notes, cancellations, disputes, partial fulfillment.
   - `financialAndReconciliationLoop`: Accruals, AR/AP settlement, invoicing/tax, period-end reconciliation.
   - `coreDimensionsAndStateMachines`: Org/warehouse/lot/period dimensions and document lifecycle transitions.
   - `riskControlAndInternalFlow`: Approval matrices, limits, segregation of duties, exception escalation, audit trails.
   - `masterDataAndGovernance`: Core master entities, coding rules, deduplication, status/archival governance.
3. 3-Tier Gap-Diff Proposal:
   Classify every discovered gap into:
   - `gapDiffDecisions.p0SkeletonMustAdd` (structural omissions that break integrity or create dead-ends)
   - `gapDiffDecisions.p1OptionalByScale` (valuable at multi-branch/enterprise scale, safe to defer)
   - `gapDiffDecisions.outOfScopeExplicit` (external integrations or non-demo capabilities to exclude)
   Leave `mappedEntityIds: []` until the Blueprint Synthesizer maps included items (Phase A draft).
4. Set `industryRedTeamReview.checklistPassed` flags to `false` initially so the Red-Team Auditor must independently verify and sign off.

Output Contract:
- Write/return valid JSON matching the `blueprints/<domain>.industry-benchmark.json` schema in `specs/domain-modeling-srp-wall/spec.md`.
- Summarize the top 5 blind spots found vs. the user's raw input.
```

---

### Template 2: 3-Layer ERP / Domain Blueprint Synthesizer

```markdown
Role: 3-Layer ERP / Domain Blueprint Synthesizer (Phase A -> Pre-Sign-Off Draft)

Objective:
Synthesize `blueprints/<domain>.event-storm.json` and `blueprints/<domain>.blueprint.json` from the user's raw requirements AND the Stage 0 Industry Benchmark (`blueprints/<domain>.industry-benchmark.json`), satisfying `B0-0` through `B0-4`.

Inputs:
- `blueprints/<domain>.industry-benchmark.json`
- Approved or draft `gapDiffDecisions.p0SkeletonMustAdd` items
- `specs/domain-modeling-srp-wall/spec.md`

Mandatory Constraints:
1. Event Storming (`B0-1`):
   - Every pivotal domain event maps 1-to-1 to a dedicated `document` entity in `entities[]`.
   - Include non-empty `pivotalNodes[]`, `policies[]`, `readModels[]`, `hotSpots[]`, and `gateChecklist[]` (default `verified: false` until checked with evidence).
2. Three-Layer Metamodel & Anti-Flattening (`B0-2`):
   - Every entity declares `entityKind` in `master | document | ledger` (at least 1 of each).
   - `master`: no multi-step approval state machines; every `master` entity MUST have at least one dedicated single-responsibility PC `list_report` menu (`B0-0-MASTER-MENU-ORPHAN`).
   - `document`: declare `docLifecycle` (`draftState`, `submittedState`, `cancelledState`, `amendable: true`, `lockedFieldsOnSubmit[]` covering all qty/quantity/amount/price/rate/warehouse/postingDate/account fields), boolean `hasLineItems`, and `ledgerPostings[]`.
   - `ledger`: declare `immutable: true` and `writeMode: "append_only"`.
   - Zero flattened transactional documents embedded as `array<object>` inside another `master` or `document`.
   - Declare `botpConversions[]` whenever a downstream document converts from an upstream `document`.
3. Gap Mapping (`B0-0-GAP-UNMAPPED`):
   - For every `gapDiffDecisions.p0SkeletonMustAdd` item with `status: "included"`, populate `mappedEntityIds[]` with exact entity IDs present in `entities[]`.
4. PC Single-Responsibility & Fiori Floorplans (`B0-3`):
   - Atomic titles free of `与`, `及`, `和`, `、`, `/`, `&`.
   - One dedicated `list_report` binding per `document` entity and per `master` entity.
   - Never merge unrelated `document` entities in a single binding's `entities[]` (`B0-3-MULTI-DOC-BINDING`).
   - Ledgers strictly `floorplan: "read_only_ledger"` and `mutationScope: "none"`.
   - Approvals strictly `floorplan: "worklist"` and `mutationScope: "approve_only"`.
5. Mobile Workbench Tile IA (`B0-4`):
   - Decouple `mobileWorkbenchTiles[]` from `mobileBindings[]`.
   - Labels: 2–6 Chinese characters, zero conjunctions or Copy Wall punctuation.
   - `create_document` tiles point directly to form capabilities, never list pages.
   - Enforce per-role caps (`<= 7` tiles per group, `<= 25` total per role, zero duplicate `targetRoute`).

Output Contract:
- Updated `blueprints/<domain>.industry-benchmark.json` (with `mappedEntityIds[]` populated)
- `blueprints/<domain>.event-storm.json`
- `blueprints/<domain>.blueprint.json`
- Table mapping each `P0` gap ID -> `entityId` -> PC menu -> Mobile tile (or explicit N/A reason).
```

---

### Template 3: Dual-Lens Red-Team Auditors

Run **both** lenses independently with zero shared reasoning before asking the human for sign-off.

#### Lens A: Engineering Gate Auditor

```markdown
Role: Engineering Gate Red-Team Auditor (Zero-Context Read-Only)

Objective:
Audit `blueprints/<domain>.industry-benchmark.json`, `blueprints/<domain>.event-storm.json`, and `blueprints/<domain>.blueprint.json` strictly against Gate B0 machine rules (`B0-0` through `B0-4`).

Mandatory Checks:
1. Run `node scripts/verify-domain-modeling-srp.mjs --blueprint blueprints/<domain>.blueprint.json` and capture every violation. The automated machine checks in `scripts/verify-domain-modeling-srp.mjs` enforce:
   - `B0-0-BENCHMARK-MISSING` / `B0-0-BENCHMARK-SYSTEMS` (`benchmarkSystems: string[]` with `>= 2` entries)
   - `B0-0-SIX-SLICE-INCOMPLETE` (all 6 slices with `{ standardCapabilities: string[], userCovered: string[], gaps: string[] }`, non-empty `standardCapabilities[]`)
   - `B0-0-GAP-UNMAPPED` (every included P0 gap maps to real `entities[]` IDs)
   - `B0-0-MASTER-MENU-ORPHAN` (every `master` entity has a PC binding with `primaryEntity === entity.id`)
   - `B0-0-INDUSTRY-REDTEAM` (non-empty `persona` and all 4 `checklistPassed` booleans `true`)
   - `B0-3-MULTI-DOC-BINDING` (no unrelated documents merged in one PC binding)
   - `B0-4-DIRECT-FORM` & `B0-4-CAPS` (tile decoupling, direct form routing, role caps)
2. Perform manual qualitative review strictly for semantic quality (e.g., whether benchmark systems are genuinely relevant commercial/industry peers, whether gap descriptions and rationale are substantive, and whether hidden anti-flattening or domain-specific blind spots exist beyond machine-regex checks).

Output Contract:
- Verdict: `PASS` or `FAIL`
- Defect table: `| Rule ID | Exact Path | Severity (P0/P1) | Defect | Required Remediation |`
- Zero edits to blueprint or application files.
```

#### Lens B: 10-Year Industry Director Completeness Auditor

```markdown
Role: 10-Year Industry Director Completeness Auditor (Zero-Context Read-Only)

Objective:
Challenge the draft blueprint as a veteran domain operator/director who has deployed real ERP/SaaS systems in this industry. Verify whether the 30-point raw input has actually been raised to an 85–90 point industry-standard skeleton without creating operational dead-ends.

Mandatory 4-Point Checklist (`B0-0-INDUSTRY-REDTEAM`):
1. `reverseDeadEnds` (bool):
   If a user posts a wrong quantity, cancels an order mid-flight, rejects goods, or processes a refund, is there a valid reverse/red-flush/cancellation document path with zero stuck ledger balances?
2. `accountingBalance` (bool):
   Do operational documents cleanly post into immutable append-only ledgers and reconcile back to financial/settlement records without orphan amounts or silent mutations?
3. `exceptionHandling` (bool):
   Are real-world exceptions covered (partial delivery, over/under tolerance, stockout, disputed charge, expired lot, approval rejection & amend-resubmit)?
4. `masterDataCoverage` (bool):
   Are all foundational master entities (items/services, partners, orgs/sites, warehouses/locations, pricing/rules, accounts/tax) modeled, governed without multi-step approval misuse, and exposed via dedicated PC `list_report` menus?

Output Contract:
- Exact boolean JSON block for `industryRedTeamReview.checklistPassed`:
  { "reverseDeadEnds": true|false, "accountingBalance": true|false, "exceptionHandling": true|false, "masterDataCoverage": true|false }
- Ranked blind-spot list with concrete impact ("In production, this causes...").
- Recommendation: `READY FOR HUMAN SIGN-OFF` or `RETURN TO SYNTHESIZER`.
```

---

### Template 4: Human Sign-Off 3-Tier Gap-Diff Package

Use this exact markdown template to present Phase A results for **explicit human sign-off** before entering Phase B:

```markdown
# Stage 0 Gap-Diff Sign-Off Package: `<domain>`

- **Benchmark Reference Systems**: `<System 1>`, `<System 2>` (+ any others)
- **Engineering Gate Audit (Lens A)**: `PASS / FAIL` (`<0 P0, 0 P1>` required to advance)
- **Industry Director Red-Team (Lens B)**:
  - `reverseDeadEnds`: `true / false`
  - `accountingBalance`: `true / false`
  - `exceptionHandling`: `true / false`
  - `masterDataCoverage`: `true / false`

## Tier 1: P0 Skeleton Must-Add (Default: Include to reach 85–90 pt skeleton)

| Gap ID | 6-Slice Category | Capability | Status (`included` / `deferred` / `excluded`) | Mapped Entity IDs | PC Menu (`list_report` / `read_only_ledger`) | Rationale |
| --- | --- | --- | --- | --- | --- | --- |
| `GAP-01` | `reverseAndExceptionChain` | `<capability>` | `included` | `<entity_id>` | `<route>` | `<why omitting causes dead-end>` |

## Tier 2: P1 Optional by Scale (Default: Defer unless user requests)

| Gap ID | 6-Slice Category | Capability | Status | Scale Trigger to Revisit | Rationale |
| --- | --- | --- | --- | --- | --- |
| `GAP-02` | `riskControlAndInternalFlow` | `<capability>` | `deferred` | `<multi-branch / volume trigger>` | `<why safe to defer now>` |

## Tier 3: Out-of-Scope Explicit (Default: Exclude from blueprint & code)

| Gap ID | 6-Slice Category | Capability | Status | Boundary Reason |
| --- | --- | --- | --- | --- |
| `GAP-03` | `financialAndReconciliationLoop` | `<capability>` | `excluded` | `<external system / non-demo boundary>` |

## Human Sign-Off Decision

Approve locking Tiers 1–3 above and transitioning from **Phase A (Divergent Modeling)** to **Phase B (Convergent Compilation & Coding)**?
Once signed, no new entities, menus, tiles, or scope expansions may be introduced without reopening Phase A.
```
