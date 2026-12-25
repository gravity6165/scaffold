# Blueprint Compiler & Verification Wall Specification

## 1. Purpose & Scope

This specification defines the **Blueprint v2 (`schemaVersion: "2.0.0"`)** contract, semantic capability decoupling rules, three-zone compilation architecture, and verification wall gates (`B1`–`B4`) for the Dual-End Demo Factory scaffold. It preserves full backward compatibility with existing v1 blueprints while enabling deterministic code generation and automated drift detection across PC Admin and Mobile H5 surfaces.

## 2. Blueprint v2 Schema (`schemaVersion: "2.0.0"`)

A Blueprint v2 document (`blueprints/*.blueprint.json` with `"schemaVersion": "2.0.0"`) is the single domain-level source of truth for entities, state transitions, role permissions, workflows, surface bindings, mock relations, demo scripts, business rules, and copy constraints.

### 2.1 Required Top-Level Keys

| Key | Type | Requirement | Purpose |
| :--- | :--- | :--- | :--- |
| `schemaVersion` | `string` | Exact value `"2.0.0"` | Selects v2 validation and compilation pipeline |
| `id` | `string` | Non-empty kebab-case identifier | Unique blueprint identifier |
| `name` | `string` | Non-empty display name | Human-readable domain title |
| `domain` | `object` | Non-empty object containing `roles` | Domain metadata and canonical role registry |
| `entities` | `array` | Non-empty list of entity definitions | Core domain data models and key fields |
| `stateMachines` | `array` | Non-empty list; each item references `entity` | Valid lifecycle states and allowed transitions |
| `rolesPermissions` | `array \| object` | Non-empty; every role exists in `domain.roles` | Role-scoped visibility and command permissions |
| `workflows` | `array` | Non-empty list of business flows | End-to-end operational flows across roles |
| `pcBindings` | `array` | Non-empty; each item sets `templateCapability` | Semantic bindings to PC Admin archetypes |
| `mobileBindings` | `array` | Non-empty; each item sets `templateCapability` | Semantic bindings to Mobile H5 capabilities |
| `mockRelations` | `array` | Non-empty; `from`/`to` reference `entities` | Seeded relational graph for deterministic mock data |
| `demoScripts` | `array` | Non-empty; each item has non-empty `steps` | Guided walkthrough scripts for live demonstrations |
| `acceptanceScenarios` | `array` | Non-empty list of verifiable scenarios | Business acceptance scenarios mapped to gates |
| `businessRules` | `array` | Non-empty list of domain rules | Invariants enforced by runtime and mock services |
| `terminology` | `object \| array` | Non-empty domain glossary | Canonical domain labels for UI copy |
| `forbiddenTerms` | `array` | Non-empty banned-copy list | Terms prohibited across generated artifacts |

### 2.2 Backward Compatibility Contract (Blueprint v1)

Existing blueprints without `"schemaVersion": "2.0.0"` remain valid under the v1 rule set in `scripts/verify-domain-blueprints.mjs`. The three baseline v1 blueprints (`cultural-tourism-ticketing.blueprint.json`, `inventory-management.blueprint.json`, `postpartum-care-center.blueprint.json`) validate against the v1 required keys (`id`, `name`, `sourceProject`, `entities`, `commands`, `stateMachines`, `businessRules`, `pcArchetypeBindings`, `mobileCapabilityBindings`, `acceptanceScenarios`), `archetype-registry.json` (`archetypes[*].id`), and `dual-end-contract.json` (`capabilities`). Migration to v2 is opt-in per blueprint by setting `"schemaVersion": "2.0.0"`.

### 2.3 Opt-In Blueprint v2.1 Semantic Extensions

Transactional v2 blueprints (`schemaVersion: "2.0.0"`) may opt into v2.1 semantic modeling metadata without breaking v1/v2 backward compatibility. Simple master-data entities are not required to declare orchestrations.

| Extension Path | Scope | Allowed Values / Shape | Purpose |
| :--- | :--- | :--- | :--- |
| `mockRelations[*].cardinality` | Relation edge | `"1:1"`, `"1:N"`, `"N:M"` | Normalized relation multiplicity for referential and sandbox checks |
| `mockRelations[*].deletePolicy` | Relation edge | `"restrict"`, `"cascade"`, `"archive"` | Prevents silent orphan records on delete |
| `entities[*].aggregateRoot` | Transactional aggregate | `boolean` (`true`) | Marks consistency boundary root entities |
| `entities[*].uniqueConstraints` | Entity definition | `string[]` | Business uniqueness keys enforced across creates and conversions |
| `entities[*].snapshotFields` | Transactional aggregate | `{ field, sourceEntity, sourceField, semantic: "snapshot", lockOnEvent }[]` | Freezes point-in-time values against later master-data drift |
| `entities[*].referenceFields` | Transactional aggregate | `{ field, targetEntity, semantic: "reference" }[]` | Explicitly tags live foreign references vs snapshots |
| `rowScopeRules` | Top-level array | `{ role, entity, scope, ownerField?, supportField? }[]` | Row-level visibility rules (`all`, `assigned_or_support`, `own_tenant`) across roles and entities |
| `orchestrations` | Top-level array | `{ id, name, participants, triggerEvent, transactionMode, compensationMode, irreversibleSideEffects?, preconditions, mutations, compensationAction, recoveryPolicy }[]` | Cross-entity transactional flows (`atomic` / `saga`) with compensation (`technical_rollback` / `business_compensation` / `manual_intervention`) |

## 3. Semantic Capability Decoupling

Blueprint v2 forbids direct coupling to concrete template identifiers (`TPL-01` through `TPL-44` or higher). All string values in a v2 blueprint are recursively scanned to reject any match against `/\bTPL-\d+\b/i` (`gate: B1-DECOUPLE`).

| Surface | Blueprint Binding Field | Registry Source & Index Path | Concrete Target |
| :--- | :--- | :--- | :--- |
| Mobile H5 | `mobileBindings[*].templateCapability` | `contracts/mobile-ui-registry.json` (`v3Architecture.capabilityIndex`, fallback `v3Architecture.masters[*].templateCapability`) | Concrete Stitch V3 master template |
| PC Admin | `pcBindings[*].templateCapability` | `contracts/archetype-registry.json` (`capabilityIndex`, fallback `archetypes[*].templateCapability` / `archetypes[*].id`) | Concrete PC Admin page archetype |

Indirection through `capabilityIndex` allows Stitch V3 templates or PC archetypes to be refactored, versioned, or replaced inside the registries without modifying domain blueprints.

## 4. Three-Zone Compilation Architecture (S2)

The blueprint compiler (`scripts/compose-from-blueprint.mjs`, `GENERATOR_VERSION = '2.0.0'`) partitions all generated and authored code into three isolated zones to guarantee idempotency and protect custom engineering work.

### 4.1 Zone Partitioning

| Zone | Path Pattern | Ownership | Overwrite Policy | Verification Rule |
| :--- | :--- | :--- | :--- | :--- |
| Zone 1: Deterministic Generated | `src/generated/` (9 TypeScript / ESM artifacts) | Blueprint Compiler | Overwritten on compile when SHA-256 differs; hashes recorded in `src/generated/manifest.gen.json` | Idempotent re-compile produces byte-identical output |
| Zone 2: Declarative Config & Manifest | `src/generated/` (3 declarative JSON config files + `src/generated/manifest.gen.json`) | Compiler + Shared Runtime | Updated from blueprint; interpreted dynamically by shared runtime | Runtime schema matches compiled contract and manifest digests |
| Zone 3: Protected Extensions | `src/extensions/index.ts` and `src/extensions/**` | Human / AI Engineers | Stubbed once if absent; strictly never overwritten or deleted by the compiler | Verified via `--check` dry-run diff mode |

### 4.2 Compiler CLI Usage

| Invocation | Behavior |
| :--- | :--- |
| `node scripts/compose-from-blueprint.mjs <path-to-blueprint.json> --out <dir>` | Compiles the Blueprint v2 source deterministically into `<dir>`, writing all 13 artifacts in `src/generated/` (including `src/generated/manifest.gen.json`) without overwriting `src/extensions/index.ts` or `src/extensions/**`. |
| `node scripts/compose-from-blueprint.mjs <path-to-blueprint.json> --out <dir> --check` | Computes in-memory outputs for all 13 Zone 1/Zone 2 artifacts, compares SHA-256 digests and orphaned `.gen.` files against `<dir>/src/generated/`, reports drift without writing, and exits non-zero on any mismatch. |
| `node scripts/compose-from-blueprint.mjs <path-to-v1-blueprint.json>` | Legacy v1 mode: prints a JSON reuse summary against `archetype-registry.json`, `dual-end-contract.json`, and `shared-capabilities.json`. |

### 4.3 Deterministic Generated Artifacts (13 Files in `src/generated/`)

**Zone 1 (9 files):**
1. `src/generated/types.gen.ts` — Strongly typed entity interfaces, role union, and status/action types.
2. `src/generated/enums.gen.ts` — Shared status/category enums and label maps for PC Admin and Mobile H5.
3. `src/generated/mockSeed.gen.ts` — Deterministic relational seed data generated from `entities` and `mockRelations`.
4. `src/generated/stateMachine.gen.ts` — Typed state graphs, transition tables, and role-guard helper functions.
5. `src/generated/store.gen.ts` — In-memory reactive store wiring entities, transitions, and reset behavior.
6. `src/generated/pcRoutes.gen.ts` — Canonical PC Admin route registry derived from `pcBindings` and `archetype-registry.json`.
7. `src/generated/h5Routes.gen.ts` — Canonical Mobile H5 route registry derived from `mobileBindings` and `mobile-ui-registry.json`.
8. `src/generated/mobileWorkbenchTiles.gen.ts` — Deterministic Mobile H5 bottom tabs and workbench tile registry (`MOBILE_BOTTOM_TABS`, `MOBILE_WORKBENCH_TILES`, `getWorkbenchTilesForRole(roleId)`) derived from `mobileBottomTabs` and `mobileWorkbenchTiles` (emits empty typed arrays when omitted).
9. `src/generated/acceptance.gen.spec.mjs` — Generated executable acceptance probe script derived from `acceptanceScenarios` and `stateMachines`.

**Zone 2 (3 files):**
10. `src/generated/permissions.config.gen.json` — Declarative role-scoped visibility and command permission matrix from `rolesPermissions`.
11. `src/generated/state-machines.config.gen.json` — Declarative normalized runtime state-machine config from `stateMachines`.
12. `src/generated/demo-scripts.config.gen.json` — Declarative demo walkthrough scripts and state presets from `demoScripts`.

**Manifest (1 file, tagged `zone: "zone2"`):**
13. `src/generated/manifest.gen.json` — `generatorVersion` (`"2.0.0"`), `blueprintId`, `blueprintSchemaVersion`, `blueprintSha256`, `registrySha256` (`mobile`, `pc`), and per-file SHA-256/byte inventory for the 12 generated entries above.

## 5. Verification Wall (`B0`–`B4`)

### 5.1 Active S1/Hardened & S2 Compiler Gates

| Gate ID | Script / Enforcement Scope | Pass Condition |
| :--- | :--- | :--- |
| **B0** | `scripts/verify-domain-modeling-srp.mjs` (`--self-test` supported; see `specs/domain-modeling-srp-wall/spec.md`) | Runs before Gate **B1** inside `run-verify-gate.mjs` (14 total gates). Enforces Event Storming traceability, 3-layer domain modeling (`master` / `document` / `ledger`), PC floorplan/SRP isolation, and Mobile H5 bottom-tab & workbench-tile SRP decoupled from `mobileBindings`. |
| **B1** | `scripts/verify-domain-blueprints.mjs` (`--self-test` supported) | v1/v2 schema valid, zero raw `TPL-\d+` coupling (`B1-DECOUPLE`), all `templateCapability` bindings resolve (`B1-MOBILE-CAP` / `B1-PC-CAP`), zero global forbidden copy terms (`B1-COPY`: `/\bSLA\b/i`, `核销码`, `核销链接`) and zero blueprint-declared `forbiddenTerms` outside the declaration array (case-insensitive), plus `B1-SM` and `B1-REF` checks below. |
| **B1-SM** | `scripts/verify-domain-blueprints.mjs` (v2 `stateMachines`) | Valid `initialState` and transition `from`/`to` states; valid non-empty `transitions[*].allowedRoles`; non-terminal states have outgoing transitions (`outDegree >= 1`); **forward BFS** from `initialState` flags any unreachable island state; **reverse BFS** from all `terminal` states flags any non-terminal state (including trap cycles such as `trap_a <-> trap_b`) that cannot reach any terminal state. |
| **B1-REF** | `scripts/verify-domain-blueprints.mjs` (v2 cross-references) | Zero duplicate `entities[*].id` and zero duplicate state IDs per state machine; `rolesPermissions[*].permissions[*].entity` resolves in `entities`; `workflows[*]` (`actors`, `entities`, plus `sourceState`/`targetState`/`transitionAction` against `stateMachines` transitions); `acceptanceScenarios[*].roles`; `pcBindings[*]`/`mobileBindings[*]` (`roles`, `entities`); `demoScripts[*].steps[*]` (`role` and `statePreset` matching `<entity>.status = <state>` against `stateMachines`). |
| **B2** | `scripts/verify-blueprint-compiler.mjs` (S2 Compiler Gate) | Blueprint ↔ Registry ↔ Routes convergence: every binding resolves cleanly to an active registry entry and generated route in `pcRoutes.gen.ts` / `h5Routes.gen.ts` with zero orphans. |
| **B3** | `scripts/verify-blueprint-compiler.mjs` (S2 Compiler Gate) | PC ↔ H5 enum & role-action parity: shared entity enums, status labels, and role-permitted command actions match symmetrically across PC Admin and Mobile H5. |
| **B4** | `scripts/verify-blueprint-compiler.mjs` (S2 Compiler Gate, `--check`) | Generated artifact manifest/SHA-256 tamper & orphan drift wall: all 13 files in `src/generated/` match `src/generated/manifest.gen.json` digests, no unexpected orphaned `.gen.` files exist, and Zone 3 `src/extensions/**` remains untouched. |

### 5.2 Legacy v1 Blueprint Checks (`scripts/verify-domain-blueprints.mjs`)

For backward compatibility, `scripts/verify-domain-blueprints.mjs` retains its own legacy v1 gate labels when validating v1 blueprints (without `schemaVersion: "2.0.0"`) and `blueprints/shared-capabilities.json`:

- Legacy v1 `B1`: Required v1 top-level keys (`id`, `name`, `sourceProject`, `entities`, `commands`, `stateMachines`, `businessRules`, `pcArchetypeBindings`, `mobileCapabilityBindings`, `acceptanceScenarios`).
- Legacy v1 `B2`: `pcArchetypeBindings[*].archetypeId` exists in `archetype-registry.json`.
- Legacy v1 `B3`: `mobileCapabilityBindings[*].capabilityId` exists in `dual-end-contract.json`.
- Legacy v1 `B4`: `shared-capabilities.json` Rule-of-Two (`verifiedInProjects >= 2`) and valid scaffold/archetype references.

These legacy v1 labels inside `verify-domain-blueprints.mjs` are distinct from the S2 compiler gates **B2–B4** enforced by `scripts/verify-blueprint-compiler.mjs`.

### 5.3 Gate B5 — Semantic Modeling & Executable Verification Wall (Opt-In v2.1)

Gate **B5** validates opt-in Blueprint v2.1 semantic extensions for complex transactional domains across three layered sub-gates:

| Sub-Gate | Name | Verification Scope & Pass Condition |
| :--- | :--- | :--- |
| **B5-A** | Structural & Semantic Wall | Validates `mockRelations[*].cardinality` (`"1:1"`, `"1:N"`, `"N:M"`) and `deletePolicy` (`"restrict"`, `"cascade"`, `"archive"`), `aggregateRoot` and `uniqueConstraints` on transactional aggregates, `snapshotFields` vs `referenceFields` classification, `rowScopeRules` coverage across declared roles and core entities, and `orchestrations` participant/transaction/compensation completeness (including `irreversibleSideEffects` for `manual_intervention` flows). |
| **B5-B** | Executable Business Sandbox + Differential Verification | Executes transactional `orchestrations` inside an isolated deterministic sandbox with **differential verification** (comparing runtime outputs against the declared blueprint specification), **interleaved concurrency** probes (optimistic locking on `revision` and stock contention), **idempotency** checks (replayed `triggerEvent` keys produce no duplicate mutations), and **virtual clock** advancement (deterministic response/resolution deadline overdue escalation). |
| **B5-C** | Adversarial Mutation Evaluation + Modeling Defect Corpus Regression | Applies controlled semantic mutations (dropping `rowScopeRules`, removing `snapshotFields` locks, weakening stock preconditions, flipping `deletePolicy`, or breaking compensation hooks) to verify the gate suite kills injected defects, and replays a regression corpus of known modeling defects to prevent recurrence. |

## 6. Acceptance Criteria

- Blueprint v2 documents declaring `"schemaVersion": "2.0.0"` include all 16 required top-level keys with non-empty values.
- All three existing v1 blueprints continue to pass `node scripts/verify-domain-blueprints.mjs` with zero modifications.
- Any v2 blueprint containing a raw template ID matching `/\bTPL-\d+\b/i` in any string value fails Gate `B1-DECOUPLE`.
- Any v2 blueprint binding an unregistered `templateCapability` fails Gate `B1-MOBILE-CAP` (mobile) or `B1-PC-CAP` (PC).
- Any v2 blueprint containing global forbidden copy terms (`/\bSLA\b/i`, `核销码`, `核销链接`) or blueprint-declared `forbiddenTerms` (matched case-insensitively) outside the `forbiddenTerms` declaration array fails Gate `B1-COPY`.
- Any v2 blueprint with invalid `stateMachines` (missing states, empty/unknown `allowedRoles`, `outDegree=0` non-terminal states, unreachable states via forward BFS, or non-terminal states/trap cycles unable to reach a terminal state via reverse BFS) fails Gate `B1-SM`.
- Any v2 blueprint with broken cross-references (`rolesPermissions[*].permissions[*].entity`, duplicate entity/state IDs, `workflows[*]` roles/entities/transitions, `acceptanceScenarios[*].roles`, `pcBindings`/`mobileBindings` roles/entities, or `demoScripts[*].steps[*]` roles/`statePreset`) fails Gate `B1-REF`.
- Opt-in v2.1 blueprints with `mockRelations` (`cardinality` + `deletePolicy`), transactional aggregate metadata (`aggregateRoot`, `uniqueConstraints`, `snapshotFields`, `referenceFields`), `rowScopeRules`, and `orchestrations` satisfy Gate `B5` (`B5-A`, `B5-B`, `B5-C`) while remaining 100% compatible with Gates `B1`–`B4`.
- `node scripts/compose-from-blueprint.mjs <blueprint.json> --out <dir>` writes the exact 13 artifacts in `src/generated/` with `GENERATOR_VERSION = '2.0.0'` and preserves `src/extensions/**`.
- `node scripts/verify-domain-blueprints.mjs --self-test` exits `0`, confirming all positive and negative v1/v2 probes.
- `node scripts/verify-spec-sync.mjs` and `node scripts/verify-no-comments.mjs` pass cleanly against this specification and verifier script.
