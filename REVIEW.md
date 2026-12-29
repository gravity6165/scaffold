# REVIEW.md

Detailed review-only standards, archetype selection criteria, Good/Bad checklists, theme/UI floors, and historical anti-patterns for `demo-factory-scaffold`. Load this file during review, audit, and Critic calibration steps only — do not preload during routine implementation turns.

## Authoritative References

- Repository constitution: `.specify/memory/constitution.md`
- Core design principles: `docs/design-principles.md`
- Sharpened workflow prompt: `docs/sharpened-workflow-prompt.md`
- Real E2E & Evaluator protocol: `docs/real-e2e-verification-protocol.md`
- PC archetype contract: `contracts/archetype-registry.json`
- H5 template contract: `contracts/mobile-ui-registry.json`

## Evaluation Protocol Reference

Governance boundaries and Generator/Evaluator separation live in `AGENTS.md`. Full dynamic E2E workflow (`npm run eval:e2e`, `--capture-only`, overlay column checks, honest `PERSISTED` vs `RESET_IN_MEMORY` reload persistence reporting, and `scripts/verify-workflow-lock.mjs` receipt requirements) lives in `docs/real-e2e-verification-protocol.md`.

## Blueprint v2.1 & Domain Modeling Checklist

- Entity topology explicitly declared: `1:1` / `1:N` / `1:N:M` / `tree` / `effective-dated` / `batch-aggregation`.
- `1:N` / `1:N:M` entities carry non-empty `subTables[]` with matching `pcBindings`.
- Every `attachments[]` item with `required: true` has a blocking guard or business rule.
- `effective-dated` entities declare `temporalMode` and forbid destructive `cascade` deletion.
- `tree` entities declare `treeConfig.parentField`.
- `when` conditional rules parse cleanly and reference real entity fields.
- `requiresLedger` explicitly marks ledger boundaries.
- Every state machine has populated `allowedRoles` on transitions and explicit terminal states (`terminalCategories` aligned with `verify-formal-invariants.mjs` and `verify-domain-blueprints.mjs`).
- Every business list ships >= 12 realistic topology-aware seed rows with distinct `title` vs `summary` seed pools.

## Locked UI & Form Container Contract Rules

- **System naming**: `name` / `shortName` must be `<= 6` Chinese characters (no sidebar wrapping or truncation).
- **Form container thresholds (single source: `contracts/form-container-thresholds.json`)**:
  - `ModalForm`: `<= 4` fields, **strictly 1 column per row (no multi-column)**, overlay over live list with translucent backdrop and icon-only `×`.
  - `DrawerForm`: `5–6` fields, **strictly 1 column per row (no multi-column)**, overlay over live list with translucent backdrop and icon-only `×`.
  - Full-page / Wizard: `>= 7` fields (or any entity with sub-tables).
- **Approvals static route**: auto-generate a real `/approvals` static page whenever a blueprint declares `workflows` (or `stateMachines`) so sidebar links produce zero 404s.
- **Detail page**: zero duplicated title/ID in `Descriptions`, no orphan `-` badge when status is empty, distinct `title` vs `summary` seed pools, and hide empty `Tabs` card when `tabs.length <= 1`.
- **Schedule / calendar pages**: place in the main body with a compact `日历 / 列表` switcher showing one view at a time — never duplicate stacked calendar and list views.

## PC Admin Review Redlines

- **List-First (Gate P10)**: business menu entries land on a `DataTable` list by default. Never render `<form>` or `<EditableSubTable>` inline on the same screen as the primary list. Add/edit/detail open in dedicated form/detail modes and write back to the list.
- **Single-Table or Tabs (Gate P11)**: never place >= 2 `<DataTable>` / `<table>` elements in the same page component outside `<Tabs>` / `<TabsContent>`.
- **Zero AI Engineering Banners & Standard Density (Gate P12)**: forbid `动态分锅引擎`, `引擎实时`, `自动重算`, `由蓝图自动生成`, and similar AI-flavored banners. Default density token must be `'standard'` (not `'compact'`).

## H5 Mobile Review Redlines (Gate H26)

- 100% pure Stitch V3 skeleton slot fill. Never inject `role-switcher`, `clock-toggle`, or other fake App Chrome inside the phone screen canvas (debug controls belong outside the bezel).
- L2 views (`ApprovalActionView`, `DetailView`, `WorkflowFormView`, `MultiTabSubtableFormView`, `BatchScanSplitView`, `OutboundOrderFormView`, `QuestionnaireFormView`) must never render `MobileTabBar` or a 4-tab bottom navigation bar.

## Copy Budget

| Constraint | Max | Scope |
| --- | --- | --- |
| `systemShortNameMaxChars` | `<= 6` CJK chars | System `name` / `shortName` in header and sidebar |
| `pcMenuMaxChars` | `<= 8` chars | PC sidebar menu titles |
| `pcCreateButtonMaxChars` | `<= 8` chars | PC header create/primary button labels |
| `h5GridTileMaxChars` | `<= 5` chars | H5 4-column grid tile labels |
| `h5GridMaxTilesBeforeLeftRail` | `<= 12` items | H5 4-column grid cap (switch to left-rail above 12) |

## PC Archetype Selection Matrix

Before designing or reviewing any PC page, cross-check `contracts/archetype-registry.json` (`whenToUse`, `whenNotToUse`, `selectionCriteria`). Never collapse distinct business flows into `list-crud`.

| Scenario / Quantitative Trigger | Required Archetype | Forbidden Mis-selection |
| --- | --- | --- |
| Flat single-table CRUD, no cover image, no chart, drawer fields `<= 6` | `list-crud` | `tree-table` / `dashboard-analytics` |
| `topology === 'tree'` or parent-child hierarchy | `tree-table` | `list-crud` |
| Cover-image catalog, products, recipes, store cards | `list-card-grid` (`list-filter-sidebar` if filter facets `>= 5`) | `list-crud` |
| Stage transitions, batch/work-order swimlanes (3–6 cols) | `scenario-kanban` | `list-crud` |
| High-frequency inline pricing / quota batch edits (editable cols `<= 5`) | `list-inline-edit` | `form-master-detail` |
| 1:N dynamic detail documents (`subTables.length >= 1`) | `form-master-detail` | drawer form / `form-basic` |
| Sequential multi-stage validation or `fieldCount >= 10` (strict order) | `step-wizard` (`import-wizard` for Excel/CSV) | `form-basic` / `form-grouped-anchor` |
| Long form `fieldCount >= 10` with free anchor jumping | `form-grouped-anchor` | `step-wizard` |
| System config, global parameters, tabbed rule saving | `form-settings-tabs` | `form-basic` / `form-master-detail` |
| Approval progress bar, `subTables.length >= 2`, `effective-dated` | `advanced-detail` | `detail-basic` / `detail-drawer-preview` |
| Single-entity 360 profile (summary header + KPI + read-only tabbed details) | `entity-profile` | `detail-basic` |
| Operational KPIs, trend monitoring, analytics (`ResponsiveChartBox`) | `dashboard-analytics` | `list-crud` (never pass off a table as analytics) |
| Role todo queue + quick-action workbench | `dashboard-workbench` | `dashboard-analytics` |
| QR/barcode voucher verification (pure SVG) | `voucher-verify` | `detail-basic` (never plain-text code) |

## H5 Workbench Navigation Policy

| Mode | `whenToUse` | `whenNotToUse` |
| --- | --- | --- |
| `grid-4col` | `visibleTiles <= 8` and `maxLabelChars <= 5` | `visibleTiles > 8` or any label `> 5` chars causes wrap/truncation |
| `left-rail-category` | `visibleTiles > 8` or any label `> 5` chars | trivial single-group entry with `visibleTiles <= 4` |

## Good vs. Bad Visual & Interaction Criteria

| Dimension | Good | Bad |
| --- | --- | --- |
| Header density | Single clean row: title + `<= 1` filled primary button + secondary actions collapsed | Stacked button rows, long subtitle banners, endless pill tags |
| H5 grid vs. left-rail | `<= 8` items and `<= 5` chars use `grid-4col`; above that switch to `left-rail-category` | Cramming `10+` entries into 4-column grid causing wrap/truncation |
| Card wall bloat | Primary list defaults to `DataTable`; KPIs opt-in and restrained (no auto-count cards) | Nested cards everywhere, giant unmotivated metric card walls |
| AI interaction | Embedded recommendation/draft/proofread with explicit `human_action` approval | Replacing structured business flows with floating chat bubbles |
| Empty state | Clean icon + one-line status + single clear next action | Paragraphs of explanation, fake demo data, or dead-end blank screens |

## Theme & Interaction Floor

- `AdminShell` preserves Ant Design 8-color brand switcher (`#1677ff`, `#f5222d`, `#fa541c`, `#faad14`, `#13c2c2`, `#52c41a`, `#2f54eb`, `#722ed1`) and light/dark mode toggle.
- `StatusBadge` uses Ant Design dot indicator only (no background pill or border, `data-status-badge="dot"`).
- `AdminShell` first-level sidebar groups default to all expanded (`data-sidebar-group` + `data-expanded`); forbid partial whitelist `DEFAULT_EXPANDED_GROUPS`.
- Top brand logo and dual-end favicons (PC `public/favicon.svg` + `src/app/icon.svg`, H5 `public/favicon.svg`) use pure vector SVG geometry; forbid single-character text badges and `<text>` elements.
- `AdvancedDetailShell` and `StepWizardShell` follow `var(--brand-primary)`; forbid hardcoded `emerald-` classes. All wide line/area/bar charts render dynamically via `ResponsiveChartBox`.
- `apps/pc-admin` interactive primitives use official single-file `shadcn/ui` calibrated to Ant Design v5/v6 density; forbid `@ui-sdk`.
- Visible JSX copy obeys copy-wall rules; source files keep zero comments.

## Historical Anti-Patterns (Must Reject in Review)

1. **Self-signed-off E2E**: Generator worker claiming pass after running its own browser test or skipping real generated instances in favor of template sample pages.
2. **Silent rule loosening**: evaluator scripts or review rules edited on the same branch as the implementation under test. Always cross-check with `node scripts/verify-from-base-ref.mjs`.
3. **Dead dispatch wiring**: registry tables exist (e.g., `PC_ARCHETYPE_DISPATCH` / `H5_TEMPLATE_DISPATCH`) without live call-sites in the runtime engines.
4. **Fake Critic markers**: test-only flags such as `__simulateFailOpen` or synthetic pass shortcuts instead of real DOM/data checks.
5. **Unwired gates**: adding a `scripts/verify-*.mjs` script without wiring it into `scripts/run-verify-gate.mjs`.
6. **Dual-schema RBAC bypass**: object-schema `rolesPermissions` skipping fail-closed checks.
7. **Terminal-category drift**: `verify-domain-blueprints.mjs` and `verify-formal-invariants.mjs` disagreeing on valid terminal outcomes (`completed`/`rejected`).
8. **Shallow stubs & cloned state machines**: entities with `< 5` fields, missing `shortName <= 6` CJK chars, or cloned `draft->pending_approval->approved->rejected` workflows across unrelated domains.
9. **Hardcoded timestamps or leftover dummy tabs**: synthetic static dates like `2026-12-25 10:30` or unused placeholder tabs.
10. **Stranded chat-only rules**: agreeing to a workflow adjustment in chat without syncing `AGENTS.md` / `REVIEW.md` / `docs/` in the same round.
