# Screen IA & Interaction State Report

- Generated At: 2026-12-23T14:19:23.374Z
- Clean-Room Mode: brand assets, screenshots, and raw copy stripped

## Static IA Structure Summary

- Target Directory: `/working_dir/c_ac4d5fffcd40172c/demo-factory-scaffold/apps/h5-mobile/src/views`
- Total Screens Scanned: 15
- SRP Violations: 1

| Screen | Archetype | Families | Max | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/h5-mobile/src/views/BizOrderFormView.tsx` | form | form-inputs | 1 | PASS | - |
| `apps/h5-mobile/src/views/CaptureView.tsx` | form | none | 1 | PASS | - |
| `apps/h5-mobile/src/views/CheckinView.tsx` | form | none | 1 | PASS | - |
| `apps/h5-mobile/src/views/ClientPreviewView.tsx` | unknown | none | 2 | PASS | - |
| `apps/h5-mobile/src/views/DetailView.tsx` | detail | none | 2 | PASS | - |
| `apps/h5-mobile/src/views/EntityCardView.tsx` | detail | form-inputs | 2 | FAIL | forbidden families for detail: form-inputs |
| `apps/h5-mobile/src/views/InboxView.tsx` | inbox | alert-feed | 2 | PASS | - |
| `apps/h5-mobile/src/views/InsightsView.tsx` | analytics | kpi-cards | 2 | PASS | - |
| `apps/h5-mobile/src/views/LedgerListView.tsx` | unknown | list-table | 2 | PASS | - |
| `apps/h5-mobile/src/views/ProfileView.tsx` | unknown | none | 2 | PASS | - |
| `apps/h5-mobile/src/views/SecondaryViewRouter.tsx` | unknown | list-table | 2 | PASS | - |
| `apps/h5-mobile/src/views/VerifyView.tsx` | detail | none | 2 | PASS | - |
| `apps/h5-mobile/src/views/WizardFormView.tsx` | form | form-inputs | 1 | PASS | - |
| `apps/h5-mobile/src/views/WorkflowFormView.tsx` | form | form-inputs | 1 | PASS | - |
| `apps/h5-mobile/src/views/WorkspaceView.tsx` | launcher | tile-grid | 1 | PASS | - |

## Dynamic H5 State Trace Summary

- Profile: `workspace-v22` (390x844 @2x)
- Total Duration: 2392ms

| State | Action | Elapsed (ms) | Buttons | Inputs | KPIs | Alerts |
| --- | --- | --- | --- | --- | --- | --- |
| initial | observe | 181 | 16 | 1 | 0 | 0 |
| search-filter | fill-first-search-input | 229 | 8 | 1 | 0 | 0 |
| tab-switch | click-second-tab | 250 | 24 | 0 | 0 | 0 |
| form-submit-or-error | skipped-no-submit-button | 184 | 24 | 0 | 0 | 0 |
| reset | reload-initial-route | 771 | 16 | 1 | 0 | 0 |

## Remediation Guidance

- Keep `launcher` screens limited to `org-context-header`, `tile-quick-search`, and `categorized-tile-grid` (`maxDistinctWidgetFamilies: 1`).
- Route `kpiSummary` to `analytics-overview` and `pendingApprovals` / `operationAlerts` to `inbox-action-list`.
- Apply feedback rhythm thresholds from `design-knowledge/feedback-rhythm.json` (delay 200ms, toast 2000ms, retryable error banner with preserved inputs).
