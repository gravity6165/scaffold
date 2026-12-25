# Domain Modeling & Dual-End SRP Verification Wall (Gate B0)

## Purpose

Gate B0 enforces deterministic domain-modeling integrity and dual-end Single-Responsibility Principle (SRP) before any blueprint is compiled into PC Admin or Mobile H5 pages. It synthesizes:

- **ERPNext / Kingdee BOTP Metamodel**: Three-layer separation of `master`, `document`, and `ledger` entities with immutable append-only ledgers, submit-time field locking, and explicit document conversion lineage.
- **Event Storming Pre-Flight Contract**: Every pivotal domain event maps 1-to-1 to a dedicated `document` entity, backed by explicit policies, read models, hot spots, and a default-FAIL gate checklist.
- **SAP Fiori 1-1-3 & Floorplans**: Every PC binding declares an explicit floorplan and mutation scope, keeping titles atomic, ledgers strictly read-only, documents separated into dedicated menus, and approvals isolated in worklists.
- **Kingdee KDesign / Feishu Mobile Workbench IA**: Mobile workbench tiles are explicitly decoupled from `mobileBindings[]`, enforce concise Chinese labels, ban detail/profile/bottom-tab leaks, route `create_document` directly to form pages, and enforce per-role grouping and count caps.
- **Stage 0 Industry Benchmark & 6-Slice Gap Audit**: Before Event Storming or entity synthesis, every blueprint aligns with at least 2 real commercial/industry reference systems across 6 mandatory slices, records explicit 3-tier gap-diff decisions, maps every included P0 gap to concrete blueprint entities, binds every `master` entity to a PC `list_report` menu, and passes a 4-point industry director red-team checklist.
- **Anthropic / OpenAI Harness Pattern**: Every violation emits a structured object with a machine code (`B0-*`), exact path, message, and actionable remediation instruction.

## CLI Contract

```bash
npm run verify:b0
npm run verify:b0:self-test
node scripts/verify-domain-modeling-srp.mjs --blueprint blueprints/<id>.blueprint.json
node scripts/verify-domain-modeling-srp.mjs --self-test
```

## Violation Format

Each violation reported by `verifyDomainModelingSrp` includes:

- `code`: Machine-readable rule identifier prefixed with `B0-`
- `path`: Exact JSON or file path locating the defect
- `message`: Concise description of the violation
- `remediation`: Actionable instruction to fix the violation

## Rules

### B0-0 Stage 0 Industry Benchmark & 6-Slice Gap Audit Wall

Before executing Event Storming (`B0-1`) or compiling a blueprint (`B0-2`–`B0-4`), every domain must ship a companion `blueprints/<domain>.industry-benchmark.json` artifact produced during Phase A (see `sharpen-stage0-agent-playbook.md`).

#### Schema: `blueprints/<domain>.industry-benchmark.json`

```json
{
  "schemaVersion": "1.0.0",
  "blueprintId": "<domain>",
  "benchmarkSystems": [
    "SAP MM",
    "金蝶云星空",
    "ERPNext"
  ],
  "sixSliceAudit": {
    "forwardChain": {
      "standardCapabilities": ["End-to-end happy-path capability"],
      "userCovered": ["Happy-path capability already present in user input"],
      "gaps": ["Missing capability relative to user input"]
    },
    "reverseAndExceptionChain": {
      "standardCapabilities": ["Returns, reversals, red-flush, cancellations, and disputes"],
      "userCovered": ["Reverse or exception capability already present in user input"],
      "gaps": ["Missing reverse or exception workflow"]
    },
    "financialAndReconciliationLoop": {
      "standardCapabilities": ["AR/AP settlement, cost accrual, tax invoice, and period-end reconciliation"],
      "userCovered": ["Financial or reconciliation step already present in user input"],
      "gaps": ["Missing financial or reconciliation step"]
    },
    "coreDimensionsAndStateMachines": {
      "standardCapabilities": ["Required dimensions (org, warehouse, lot, period) and lifecycle transitions"],
      "userCovered": ["Dimension or lifecycle state already present in user input"],
      "gaps": ["Missing dimension or state guard"]
    },
    "riskControlAndInternalFlow": {
      "standardCapabilities": ["Approval matrices, credit/stock limits, segregation of duties, and audit trails"],
      "userCovered": ["Internal control already present in user input"],
      "gaps": ["Missing internal control or escalation rule"]
    },
    "masterDataAndGovernance": {
      "standardCapabilities": ["Core master entities, coding rules, deduplication, and archival policies"],
      "userCovered": ["Master data entity already present in user input"],
      "gaps": ["Missing master data entity or governance rule"]
    }
  },
  "gapDiffDecisions": {
    "p0SkeletonMustAdd": [
      {
        "gapId": "GAP-01",
        "slice": "reverseAndExceptionChain",
        "title": "Sales return & red-flush note",
        "status": "included",
        "mappedEntityIds": ["sales_return_note"],
        "rationale": "Prevents irreversible inventory and revenue dead-ends"
      }
    ],
    "p1OptionalByScale": [
      {
        "gapId": "GAP-02",
        "slice": "riskControlAndInternalFlow",
        "title": "Multi-tier credit approval matrix",
        "status": "deferred",
        "rationale": "Deferred until enterprise multi-branch scale"
      }
    ],
    "outOfScopeExplicit": [
      {
        "gapId": "GAP-03",
        "slice": "financialAndReconciliationLoop",
        "title": "Automated bank-direct treasury settlement",
        "status": "excluded",
        "rationale": "External banking integration is out of demo scope"
      }
    ]
  },
  "industryRedTeamReview": {
    "persona": "10-Year Industry Director Completeness Auditor",
    "checklistPassed": {
      "reverseDeadEnds": true,
      "accountingBalance": true,
      "exceptionHandling": true,
      "masterDataCoverage": true
    },
    "findingsResolved": ["Summary of resolved blind spots and sign-off rationale"]
  }
}
```

#### Rules (`B0-0-*`)

- `B0-0-BENCHMARK-MISSING`: Companion file `blueprints/<domain>.industry-benchmark.json` must exist and parse as a valid JSON object.
- `B0-0-BENCHMARK-SYSTEMS`: `benchmarkSystems` (`string[]`) must list `>= 2` real commercial/industry reference systems.
- `B0-0-SIX-SLICE-INCOMPLETE`: `sixSliceAudit` must include all 6 mandatory slices (`forwardChain`, `reverseAndExceptionChain`, `financialAndReconciliationLoop`, `coreDimensionsAndStateMachines`, `riskControlAndInternalFlow`, `masterDataAndGovernance`), each with shape `{ standardCapabilities: string[], userCovered: string[], gaps: string[] }` where `standardCapabilities` is non-empty and `userCovered`/`gaps` are arrays.
- `B0-0-GAP-UNMAPPED`: Every `gapDiffDecisions.p0SkeletonMustAdd` item with `status: "included"` must have non-empty `mappedEntityIds` that all exist in `<domain>.blueprint.json` `entities[]`.
- `B0-0-MASTER-MENU-ORPHAN`: Every `master` entity declared in `<domain>.blueprint.json` must be bound to at least one single-responsibility PC `list_report` menu.
- `B0-0-INDUSTRY-REDTEAM`: `industryRedTeamReview` must include a non-empty `persona`, optional `findingsResolved[]`, and `checklistPassed` verifying `reverseDeadEnds`, `accountingBalance`, `exceptionHandling`, and `masterDataCoverage` are all `true`.

### B0-1 Event Storming Pre-Flight Contract

- `B0-1-MISSING-FILE`: Companion file `blueprints/<id>.event-storm.json` must exist.
- `B0-1-PIVOTAL-NODES`: `pivotalNodes[]` must be non-empty; each node requires `nodeId`, `domainEvent`, `command`, non-empty `actorRoles[]`, `targetDocumentEntity`, and `ledgerEffectSummary`.
- `B0-1-POLICIES`: `policies[]` must be non-empty; each policy requires `wheneverEvent`, `triggerCommand`, and `downstreamEntity`.
- `B0-1-READ-MODELS`: `readModels[]` must be non-empty.
- `B0-1-HOT-SPOTS`: `hotSpots[]` must be non-empty.
- `B0-1-NODE-UNMAPPED`: Every `pivotalNodes[].targetDocumentEntity` must exist in blueprint `entities[]` with `entityKind === "document"`.
- `B0-1-CHECKLIST`: `gateChecklist[]` must be non-empty; every item requires `id`, `rule`, `evidencePath`, and `verified: true`.

### B0-2 Three-Layer ERP Metamodel & Anti-Flattening

- `B0-2-ENTITY-KIND`: Every entity must declare `entityKind` in `master | document | ledger`.
- `B0-2-LAYER-COVERAGE`: Blueprint must declare at least 1 `master`, 1 `document`, and 1 `ledger`.
- `B0-2-MASTER-APPROVAL`: `master` entities must not have multi-step approval state machines in `stateMachines[]`.
- `B0-2-DOC-LIFECYCLE`: `document` entities must declare `docLifecycle: { draftState, submittedState, cancelledState, amendable: true, lockedFieldsOnSubmit: string[] }`.
- `B0-2-LOCKED-FIELDS`: Critical accounting or stock fields matching `qty|quantity|amount|price|rate|warehouse|postingDate|account` on a `document` entity must appear in `docLifecycle.lockedFieldsOnSubmit`.
- `B0-2-DOC-LINE-ITEMS`: `document` entities must declare boolean `hasLineItems`.
- `B0-2-LEDGER-POSTING`: `document` entities must declare `ledgerPostings[]` with valid `effect` (`none | increase | decrease | reconcile_diff`) and `rule`; non-`none` `targetLedger` values must reference an existing `ledger` entity.
- `B0-2-BOTP-SOURCE`: Each entry in `botpConversions[]` (when present) must include `sourceDocument`, `controlField`, `writebackMode`, and `excessPolicy`, referencing an existing `document` entity as `sourceDocument`.
- `B0-2-LEDGER-IMMUTABLE`: `ledger` entities must declare `immutable: true` and `writeMode: "append_only"`.
- `B0-2-ANTI-FLATTENING`: `master` and `document` entities must not embed another transactional document as a nested `array<object>` field.

### B0-3 PC Single-Responsibility & SAP Fiori Floorplan Wall

- `B0-3-FLOORPLAN`: Every `pcBindings[]` entry must declare `floorplan` in `overview | list_report | worklist | object_page | analytical_list | read_only_ledger`.
- `B0-3-MUTATION-SCOPE`: Every `pcBindings[]` entry must declare `mutationScope` in `none | create_only | manage_document | approve_only`.
- `B0-3-PRIMARY-ENTITY`: `primaryEntity` must match an entity ID, or `"*"` only for `overview` or `worklist`.
- `B0-3-COMPOUND-TITLE`: PC binding `title` must not contain `与`, `及`, `和`, `、`, `/`, or `&`.
- `B0-3-MULTI-DOC-BINDING`: A PC binding's `entities[]` must not merge unrelated `document`-layer entities alongside `primaryEntity` (only `primaryEntity` and declared BOTP source documents are permitted).
- `B0-3-LEDGER-WRITE`: Any PC binding targeting a `ledger` entity must use `floorplan: "read_only_ledger"` and `mutationScope: "none"`.
- `B0-3-DOC-MENU`: Every `document` entity must have its own dedicated PC `list_report` binding.
- `B0-3-APPROVAL-ISOLATION`: `mutationScope: "approve_only"` is only allowed on `floorplan: "worklist"`.

### B0-4 Mobile Workbench Tile Decoupling & Role IA Wall

- `B0-4-BOTTOM-TABS`: `mobileBottomTabs[]` must contain 2–5 items, each with `id`, `route`, and a 2–6 Chinese-character `label` with zero conjunctions.
- `B0-4-TILES-MISSING`: `mobileWorkbenchTiles[]` must be declared as an array decoupled from `mobileBindings[]`.
- `B0-4-TILE-SCHEMA`: Each tile must declare `tileId`, `label`, `group`, `roles[]`, `dutyType`, `targetRoute`, and `targetEntity`.
- `B0-4-TILE-LABEL`: Tile `label` must be 2–6 Chinese characters and must not contain conjunctions or Copy Wall punctuation (`()`, `（）`, `[]`, `【】`, `:`, `：`, `·`, `—`, `/`, `&`, `、`).
- `B0-4-FORBIDDEN-TILE-TARGET`: Tiles must not target bottom-tab routes or `mobileBindings` with `templateCapability` in `document-flow-detail`, `entity-360`, `operation-result`, `system-exception-recovery`, `notification-center`, `profile-center`, or `app-launcher`.
- `B0-4-DIRECT-FORM`: Tiles with `dutyType: "create_document"` must target a `mobileBindings` entry with a form capability (`basic-entry-form`, `line-item-subtable-form`, `step-wizard`, or `form-master-detail`).
- `B0-4-CAPS`: Tile `roles[]` must be non-empty valid domain roles; `group` must not use technical names (`事务型`, `分析型`, `列表页`, `表单页`); per role, each group has `<= 7` tiles, total tiles `<= 25`, and zero duplicate `targetRoute` values.

## Traceability Matrix

| Rule ID | Industry Standard | Enforcement Check (`scripts/verify-domain-modeling-srp.mjs`) | `--self-test` Probe Name |
| --- | --- | --- | --- |
| `B0-0-BENCHMARK-MISSING` | Stage 0 Industry Benchmark / Anthropic & OpenAI Harness | Implemented in `validateIndustryBenchmark`: verifies companion `blueprints/<domain>.industry-benchmark.json` exists and parses as a JSON object | — |
| `B0-0-BENCHMARK-SYSTEMS` | Stage 0 Industry Benchmark | Implemented in `validateIndustryBenchmark`: requires `benchmarkSystems` (`string[]`) with `>= 2` real commercial/industry reference systems | — |
| `B0-0-SIX-SLICE-INCOMPLETE` | Stage 0 6-Slice Gap Audit | Implemented in `validateIndustryBenchmark`: requires all 6 mandatory `sixSliceAudit` slices with `{ standardCapabilities: string[], userCovered: string[], gaps: string[] }` (`standardCapabilities` non-empty; `userCovered` and `gaps` arrays) | `Missing slice in sixSliceAudit` |
| `B0-0-GAP-UNMAPPED` | Stage 0 3-Tier Gap-Diff / ERPNext & Frappe | Implemented in `validateIndustryBenchmark`: verifies every `gapDiffDecisions.p0SkeletonMustAdd` item with `status: "included"` has non-empty `mappedEntityIds` all present in `entities[]` | `Non-existent entity ID in gapDiffDecisions.p0SkeletonMustAdd` |
| `B0-0-MASTER-MENU-ORPHAN` | SAP Fiori / Master Data Governance | Implemented in `validateIndustryBenchmark`: verifies every `master` entity is bound to at least one PC binding (`primaryEntity === entity.id`) | `Master entity with no PC list_report binding` |
| `B0-0-INDUSTRY-REDTEAM` | Stage 0 Industry Red-Team | Implemented in `validateIndustryBenchmark`: verifies non-empty `industryRedTeamReview.persona` and `checklistPassed` flags (`reverseDeadEnds`, `accountingBalance`, `exceptionHandling`, `masterDataCoverage`) are all `true` | `Industry red-team checklist reverseDeadEnds set to false` |
| `B0-1-MISSING-FILE` | Event Storming / Anthropic & OpenAI Harness | `validateEventStorm` checks companion `event-storm.json` exists and is valid JSON object | — |
| `B0-1-PIVOTAL-NODES` | Event Storming | `validateEventStorm` requires non-empty `pivotalNodes[]` with `nodeId`, `domainEvent`, `command`, `actorRoles[]`, `targetDocumentEntity`, `ledgerEffectSummary` | — |
| `B0-1-POLICIES` | Event Storming | `validateEventStorm` requires non-empty `policies[]` with `wheneverEvent`, `triggerCommand`, `downstreamEntity` | — |
| `B0-1-READ-MODELS` | Event Storming | `validateEventStorm` requires non-empty `readModels[]` | — |
| `B0-1-HOT-SPOTS` | Event Storming | `validateEventStorm` requires non-empty `hotSpots[]` | — |
| `B0-1-NODE-UNMAPPED` | Event Storming / ERPNext & Frappe | `validateEventStorm` verifies `targetDocumentEntity` exists in `entities[]` with `entityKind === 'document'` | `Missing Event Storming pivotal node mapping` |
| `B0-1-CHECKLIST` | Anthropic & OpenAI Harness | `validateEventStorm` enforces non-empty `gateChecklist[]` with `id`, `rule`, `evidencePath`, and `verified === true` | `Unchecked checklist item` |
| `B0-2-ENTITY-KIND` | ERPNext / Frappe | `validateEntities` enforces `entityKind` in `master \| document \| ledger` | — |
| `B0-2-LAYER-COVERAGE` | ERPNext / Frappe | `validateEntities` requires at least 1 `master`, 1 `document`, and 1 `ledger` entity | — |
| `B0-2-MASTER-APPROVAL` | ERPNext / Frappe | `validateEntities` rejects multi-step approval state machines on `master` entities via `isApprovalStateMachine` | — |
| `B0-2-DOC-LIFECYCLE` | ERPNext / Frappe | `validateEntities` validates `docLifecycle` (`draftState`, `submittedState`, `cancelledState`, `amendable: true`, `lockedFieldsOnSubmit[]`) on `document` entities | — |
| `B0-2-LOCKED-FIELDS` | ERPNext / Frappe | `validateEntities` verifies fields matching `CRITICAL_LOCK_FIELD_RE` appear in `docLifecycle.lockedFieldsOnSubmit` | `Unlocked accounting/qty field on submit` |
| `B0-2-DOC-LINE-ITEMS` | ERPNext / Frappe | `validateEntities` requires boolean `hasLineItems` on `document` entities | — |
| `B0-2-LEDGER-POSTING` | ERPNext / Frappe | `validateEntities` validates `ledgerPostings[]` (`effect` in `none \| increase \| decrease \| reconcile_diff`, non-empty `rule`, valid `targetLedger`) | — |
| `B0-2-BOTP-SOURCE` | Kingdee BOTP | `validateEntities` validates `botpConversions[]` (`sourceDocument`, `controlField`, `writebackMode`, `excessPolicy`) referencing an existing `document` entity | — |
| `B0-2-LEDGER-IMMUTABLE` | ERPNext / Frappe / Kingdee BOTP | `validateEntities` requires `immutable === true` and `writeMode === 'append_only'` on `ledger` entities | `Mutable ledger` |
| `B0-2-ANTI-FLATTENING` | ERPNext / Frappe / Kingdee BOTP | `validateEntities` rejects nested `array<object>` fields matching `FLATTENED_DOC_NAME_RE` on `master` and `document` entities | — |
| `B0-3-FLOORPLAN` | SAP Fiori | `validatePcBindings` enforces `floorplan` in `VALID_FLOORPLANS` | — |
| `B0-3-MUTATION-SCOPE` | SAP Fiori | `validatePcBindings` enforces `mutationScope` in `VALID_MUTATION_SCOPES` | — |
| `B0-3-PRIMARY-ENTITY` | SAP Fiori | `validatePcBindings` checks `primaryEntity` exists in `entityMap` or is `"*"` only for `overview` / `worklist` | — |
| `B0-3-COMPOUND-TITLE` | SAP Fiori / KDesign & Feishu | `validatePcBindings` rejects PC binding titles containing `CONJUNCTIONS` via `hasConjunction` | `Compound PC menu title` |
| `B0-3-MULTI-DOC-BINDING` | SAP Fiori / Kingdee BOTP | `validatePcBindings` rejects PC bindings whose `entities[]` merge unrelated `document`-layer entities beyond `primaryEntity` and allowed BOTP source IDs | `Multiple document entities merged in one list_report binding` |
| `B0-3-LEDGER-WRITE` | SAP Fiori / ERPNext & Frappe | `validatePcBindings` forces `ledger` PC bindings to `floorplan === 'read_only_ledger'` and `mutationScope === 'none'` | `Ledger page with write mutation` |
| `B0-3-DOC-MENU` | SAP Fiori | `validatePcBindings` requires every `document` entity to have a dedicated `list_report` binding | — |
| `B0-3-APPROVAL-ISOLATION` | SAP Fiori | `validatePcBindings` restricts `mutationScope === 'approve_only'` to `floorplan === 'worklist'` | — |
| `B0-4-BOTTOM-TABS` | KDesign / Feishu | `validateMobileIa` requires 2–5 `mobileBottomTabs[]` with `id`, `route`, and 2–6 Chinese-char `label` free of conjunctions | — |
| `B0-4-TILES-MISSING` | KDesign / Feishu | `validateMobileIa` requires `mobileWorkbenchTiles[]` declared as an array decoupled from `mobileBindings[]` | — |
| `B0-4-TILE-SCHEMA` | KDesign / Feishu | `validateMobileIa` requires `tileId`, `label`, `group`, `roles[]`, `dutyType`, `targetRoute`, and valid `targetEntity` | — |
| `B0-4-TILE-LABEL` | KDesign / Feishu | `validateMobileIa` enforces 2–6 Chinese-char `label` free of `FORBIDDEN_LABEL_CHARS` | — |
| `B0-4-FORBIDDEN-TILE-TARGET` | KDesign / Feishu | `validateMobileIa` blocks tiles targeting bottom-tab routes or `FORBIDDEN_TILE_CAPABILITIES` | `Detail/Profile/BottomTab route leaked into mobileWorkbenchTiles` |
| `B0-4-DIRECT-FORM` | KDesign / Feishu | `validateMobileIa` requires `create_document` tiles to target a capability in `FORM_CAPABILITIES` | `create_document tile pointing to list page instead of form` |
| `B0-4-CAPS` | KDesign / Feishu | `validateMobileIa` blocks `FORBIDDEN_TECHNICAL_GROUPS`, validates `roles[]`, enforces `<= 7` per group, `<= 25` per role, and zero duplicate `targetRoute` per role | — |

## Acceptance Criteria

1. Running `node scripts/verify-domain-modeling-srp.mjs --self-test` exits with code `0` after verifying a clean synthetic fixture produces 0 violations.
2. Self-test executes `14/14` destructive fault-injection probes confirming exact machine codes for implemented rules: `B0-0-SIX-SLICE-INCOMPLETE`, `B0-0-GAP-UNMAPPED`, `B0-0-MASTER-MENU-ORPHAN`, `B0-0-INDUSTRY-REDTEAM`, `B0-1-NODE-UNMAPPED`, `B0-1-CHECKLIST`, `B0-2-LOCKED-FIELDS`, `B0-2-LEDGER-IMMUTABLE`, `B0-3-COMPOUND-TITLE` (2 probes: `title` and `moduleName`), `B0-3-MULTI-DOC-BINDING`, `B0-3-LEDGER-WRITE`, `B0-4-FORBIDDEN-TILE-TARGET`, and `B0-4-DIRECT-FORM`.
3. Stage 0 industry benchmark enforcement is IMPLEMENTED in `validateIndustryBenchmark` in `scripts/verify-domain-modeling-srp.mjs` and verifies all 6 deterministic rules: `B0-0-BENCHMARK-MISSING`, `B0-0-BENCHMARK-SYSTEMS`, `B0-0-SIX-SLICE-INCOMPLETE`, `B0-0-GAP-UNMAPPED`, `B0-0-MASTER-MENU-ORPHAN`, and `B0-0-INDUSTRY-REDTEAM` against `blueprints/<domain>.industry-benchmark.json` and `<domain>.blueprint.json`.
4. Every violation includes `code` (`B0-*`), `path`, `message`, and actionable `remediation`.
5. `scripts/verify-domain-modeling-srp.mjs` contains zero code comments (`//`, `/*`, `*/`).
6. `package.json` exposes `verify:b0` and `verify:b0:self-test` scripts pointing to `scripts/verify-domain-modeling-srp.mjs`.
