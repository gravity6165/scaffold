# Feature Specification 001 Core Foundation

## Overview

Build an industry-agnostic Spec-Driven Dual-End Demo Factory Scaffold covering three surfaces: HQ PC Admin Console, Frontline Staff H5, and External Client H5. The scaffold provides multi-level Organization management, Menu registry, Role permission binding, User account management, automatic Audit Logging, dual-end Personal Profile, and a composable Enterprise UI Archetype System with `/` (`业务类型样式总览`) and live blueprint gallery backed by automated Playwright conformance checks.

## User Stories and Acceptance Scenarios

### US-01 Organization Tree Management

As an HQ or regional administrator, I can view, create, edit, and toggle active status on multi-level organization nodes (HQ, Region, Store) so that organizational structure drives PC filters and H5 store switchers.

- Given the Organization page, when I add a new Store under East Region, then the store appears in the table, increases the active node count, writes an Audit Log entry, and appears in H5 staff switchers.
- Given an active Store, when I toggle its status to Disabled, then its badge updates immediately and an Audit Log entry records the status change.

### US-02 Menu Registry Management

As a Super Admin, I can manage menu items across System Core and Scenario Templates groups and toggle visibility so that PC sidebar and H5 workbench entries update dynamically.

- Given the Menu page, when I toggle visibility on a Scenario Template menu item, then the PC sidebar hides or shows that item immediately and logs the change.

### US-03 Role Permission Binding

As a Super Admin, I can create or edit roles, assign data scopes, and bind allowed menus so that switching the active role dynamically filters accessible PC menus and H5 tiles.

- Given the Role page, when I remove a menu from Store Manager and switch demo identity to a Store Manager account, then that menu is hidden in navigation.

### US-04 User Account Management

As an administrator, I can create, edit, reset password, and enable or disable user accounts bound to an organization and role, and inspect User 360 details in a side drawer.

- Given the User page, when I create a new user bound to Store 01 and Staff role, then the user appears in the table, is selectable in the demo identity switcher, and writes an Audit Log entry.

### US-05 Automatic Audit Logging

As a compliance auditor or administrator, I can inspect all create, edit, status, permission, and profile mutations across the system filtered by module or action.

- Given any mutation in Organization, Menu, Role, User, or Profile, when I open Audit Logs, then the newest entry appears at the top with actor, role, org, module, action, target, summary, and timestamp.

### US-06 Dual-End Personal Profile

As any logged-in staff user on PC or H5, I can view my organization and role context, update my display name, phone, email, or simulated password, and have the change persisted and audited.

### US-07 Scenario View Showcase Pack

As a demo builder cloning this scaffold for a new industry, I have four ready-to-clone interactive showcase pages under the Scenario Templates group: Kanban Board, Shift Calendar, Gantt Schedule, and Master-Detail Version Timeline.

### US-09 External Client H5 Shell and Staff H5 Direct-to-Form

As a demo presenter, I can switch between Staff H5 (`world-internal`) and Client H5 (`world-external`) inside a 390x780 desktop phone frame, trigger Client Preview directly from a Staff card, and reset all demo data cleanly.

### US-11 Enterprise UI Archetype System & Business Type Style Overview

As an agent or engineer instantiating new business modules in this scaffold, I have the root landing page `/` (`业务类型样式总览`) showcasing all business archetype categories and links, 6 composable headless-slot layout shells (`FormPageShell`, `EditableSubTable`, `StepWizardShell`, `AdvancedDetailShell`, `SplitMasterDetailShell`, `ResultStatusShell`) registered in `contracts/archetype-registry.json`, live interactive blueprint pages under `/templates/*` (`form-master-detail`, `wizard`, `detail-workflow`, `split-pane`, `result`, `catalog`), a deterministic CLI scaffolding lever (`scripts/scaffold-page.mjs`), and an automated Playwright behavioral judge keyed by `data-archetype`.

- Every archetype blueprint renders live interactive state with zero copy-wall violations, AntD v5 32px/14px density, and canonical `data-archetype` and `data-slot` hooks.
- **1:N Full-Page Iron Law**: Static hygiene and domain-model gates hard-block any `<Drawer` containing `<EditableSubTable` via balanced JSX AST ancestor-stack checks, and any `cardinality === '1:N'` dataset must have dedicated full-page `/new` & `/detail` routes (`DomainMasterDetailPage` / `FormPageShell`).
- **Stable Persistent QA `localStorage`**: Both PC & H5 `QaReviewHud` persist QA state under stable unversioned keys (no `_v4`/`_v5`/`_v6`/`_v7` volatile rotation), skip already-passed items (`status !== 'pass'`), display `验收完毕`, omit `qa-hud-overview`, and never attach `cursor-grab` on status counters.
- Playwright behavioral judge automatically verifies sticky footer visibility, dynamic row add/remove + live recalculation, horizontal/vertical stepper switching + step validation, workflow detail tab switching, split-pane selection, and result recovery actions.

## Spec Traceability Matrix

| Spec ID | Surface | Primary Route | QA Check ID |
| --- | --- | --- | --- |
| US-01 | PC Admin | /org | PC-01 |
| US-02 | PC Admin | /menus | PC-02 |
| US-03 | PC Admin | /roles | PC-03 |
| US-04 | PC Admin | /users | PC-04 |
| US-05 | PC Admin | /audit | PC-05 |
| US-06 | PC + H5 | /profile | PC-06 |
| US-07A | PC Admin | /templates/kanban | PC-07 |
| US-07B | PC Admin | /templates/calendar | PC-07 |
| US-07C | PC Admin | /templates/gantt | PC-07 |
| US-07D | PC Admin | /templates/timeline | PC-07 |
| US-09A | H5 Mobile | / | H5-01 |
| US-09B | H5 Mobile | / | H5-02 |
| US-09C | H5 Mobile | / | H5-03 |
| US-11A | PC Admin | /templates/form-master-detail | PC-08 |
| US-11B | PC Admin | /templates/wizard | PC-08 |
| US-11C | PC Admin | /templates/detail-workflow | PC-08 |
| US-11D | PC Admin | /templates/split-pane | PC-08 |
| US-11E | PC Admin | /templates/result-success | PC-08 |
| US-11F | PC Admin | /templates/result-fail | PC-08 |
| US-11G | PC Admin | / | PC-08 |
| US-11H | PC Admin | /templates/list-table | PC-08 |
| US-11I | PC Admin | /templates/tree-ledger | PC-08 |
| US-11J | PC Admin | /templates/permission-matrix | PC-08 |
| US-11K | PC Admin | /templates/config-tree | PC-08 |
| US-11L | PC Admin | /templates/reconciliation-split | PC-08 |
| US-11M | PC Admin | /templates/contract-diff | PC-08 |
| US-11N | PC Admin | /templates/print-document-preview | PC-08 |
| US-11M | PC Admin | /templates/form-master-detail/edit | PC-08 |
| US-11N | PC Admin | /templates/form-master-detail/detail | PC-08 |
| US-12A | PC Admin | /templates/dashboard-analytics | PC-08 |
| US-12B | PC Admin | /templates/dashboard-workbench | PC-08 |
| US-12C | PC Admin | /templates/list-card-grid | PC-08 |
| US-12D | PC Admin | /templates/list-horizontal | PC-08 |
| US-12E | PC Admin | /templates/list-filter-sidebar | PC-08 |
| US-12F | PC Admin | /templates/list-grouped | PC-08 |
| US-12G | PC Admin | /templates/form-settings-tabs | PC-08 |
| US-12H | PC Admin | /templates/form-grouped-anchor | PC-08 |
| US-12I | PC Admin | /templates/auth-login | PC-08 |
| US-12K | PC Admin | /templates/detail-drawer-preview | PC-08 |
| US-12L | PC Admin | /templates/helpdesk-inbox | PC-08 |
| US-12M | PC Admin | /templates/voucher-verify | PC-08 |
| US-13I | PC Admin | /templates/list-inline-edit | PC-08 |
| US-13J | PC Admin | /templates/file-manager | PC-08 |
| US-13K | PC Admin | /templates/import-wizard | PC-08 |
| US-13L | PC Admin | /templates/form-basic | PC-08 |
| US-13N | PC Admin | /templates/detail-basic | PC-08 |
| US-13V | PC Admin | /templates/components-metrics | PC-08 |
| US-13X | PC Admin | /templates/components-forms | PC-08 |
| US-16A | PC Admin | /templates/components-richtext | PC-08 |
| US-16C | PC Admin | /templates/components-loading | PC-08 |
| US-17A | PC Admin | /templates/agent-chat | PC-08 |
| US-17B | PC Admin | /templates/agent-approvals | PC-08 |
| US-17C | PC Admin | /templates/helpdesk-inbox | PC-08 |
| US-17D | PC Admin | /templates/entity-profile | PC-08 |
| US-17E | PC Admin | /templates/billing-center | PC-08 |
| US-17F | PC Admin | /templates/developer-keys | PC-08 |
| US-33A | PC Admin | /templates/form-template-preview | PC-08 |
| US-33B | PC Admin | /templates/report-basic | PC-08 |
| US-33C | PC Admin | /templates/report-analytics | PC-08 |
| US-33D | PC Admin | /templates/charts-bar | PC-08 |
| US-33E | PC Admin | /templates/charts-line | PC-08 |
| US-33F | PC Admin | /templates/charts-combo | PC-08 |
| US-33G | PC Admin | /templates/charts-pie | PC-08 |
| US-33H | PC Admin | /templates/charts-gauge | PC-08 |
| US-33I | PC Admin | /templates/charts-radar-funnel | PC-08 |
| US-33J | PC Admin | /templates/charts-relation | PC-08 |
| US-35A | PC Admin | /templates/app-workbench | PC-08 |
| US-35B | PC Admin | /templates/detail-tabs | PC-08 |
| US-35C | PC Admin | /templates/detail-vertical-nav | PC-08 |
| US-35D | PC Admin | /templates/list-embedded-form | PC-08 |
| US-35E | PC Admin | /templates/exception-403 | PC-08 |
| US-35F | PC Admin | /templates/exception-404 | PC-08 |
| US-35G | PC Admin | /templates/exception-500 | PC-08 |

## Acceptance Criteria

- PC Admin 侧栏按 8 个规范分组组织 66 项菜单：`总览与系统`（14，含新登记的 `/templates/config-tree`）、`列表与台账`（12，含 `/templates/reconciliation-split`）、`详情与流程`（9，含 `/templates/contract-diff` 与 `/templates/print-document-preview`）、`表单与向导`（7）、`视图与排程`（11）、`智能协作`（4）、`结果与异常`（5）、`基础组件`（4），移除旧 `扩展场景` 杂项分组并完整保留全部既有 `/templates/*` 路由地址。
- `总览与系统` 明确拆分 `首页`（`/` 与 `/templates/dashboard-workbench`，数据概览工作台，默认 `/` 页签标签为 `首页`）与 `工作台`（`/templates/app-workbench`，无页头应用启动器工作台，含置顶应用、分类页签与启动器卡片）。
- 核心页面与独立能力分组清晰分离：`列表与台账` 含 8 类列表、2 类报表与文件管理，`详情与流程` 含 5 类详情页、抽屉速览与客户档案，`表单与向导` 含 5 类表单、主从单据与导入向导，`视图与排程` 含 4 类协作排程视图与 7 类图表，`智能协作`、`结果与异常`（扁平 5 页）与 `基础组件`（4 项组件示例）保持独立分组。
- 7 页 `数据图表` 套件（`charts-bar`、`charts-line`、`charts-combo`、`charts-pie`、`charts-gauge`、`charts-radar-funnel`、`charts-relation`）与 `dashboard-analytics` 统一通过 ECharts `SpecChart` 渲染，严禁手写 SVG 图表，已移除旧路由 `/templates/components-charts`。
- 追踪矩阵中所有路由与 QA 编号均与 `contracts/dual-end-contract.json`、磁盘 `page.tsx` 及 `qaStorage.ts` 保持双向一致。

