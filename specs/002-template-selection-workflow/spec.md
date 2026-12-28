# Feature Specification 002 Spec-to-Template Selection Workflow

## Overview

Define a deterministic, auditable 4-stage Spec-to-Template workflow that translates natural-language business requirements into matched VibePM-adapted UI archetypes, domain-specific KPI specifications, and shift-left verification gate checklists.

## 4-Stage Pipeline

1. **自然语言需求输入**: Product owner or operator describes the business scenario in plain Chinese (for example, `按标签筛选的卡片列表`, `主从采购单据明细`, or `二维码扫码核销凭证`).
2. **AI 生成模块规范与差异化指标**: Author `specs/<id>-<feature>/spec.md` declaring entity cardinality (`1:1` vs `1:N`), read/write interaction mode, and domain-specific `kpiMetrics` (no generic recycled KPI 4-tuples).
3. **自动判定匹配页面模板**: Run `node scripts/select-template.mjs "<需求描述>"` against `contracts/archetype-registry.json`. The CLI matcher deterministically scores every archetype using `matchKeywords` plus explicit cardinality/interaction rules (`主从`/`明细` -> `form-master-detail`, `核销`/`二维码` -> `voucher-verify`, `卡片` -> `list-card-grid`, etc.) and emits structured JSON (`recommendedTemplateId`, `name`, `blueprintRoute`, `matchedKeywords`, `specHints`, `gatesToPass`).
4. **左移验证墙全量验收**: Implement strictly against the matched archetype shell and verify through `verify-no-comments`, `verify-copy-wall`, `verify-pc-ui-hygiene` (Gates A–G), `verify-menu-srp`, `verify-domain-model`, `verify-data-integrity`, `verify-spec-sync`, `verify-qa-hud-parity`, and real-browser Playwright checks (`verify-browser-real.mjs`).

## Selection Rules & Cardinality Overrides

- Transactional 1:N documents (`主从`, `明细`, `子表`, `采购单`, `入库单`, `出库单`, `报销单`, `订单`, `合同`, `开票`, `盘点`) boost `form-master-detail` and enforce dedicated full-page `/new`, `/edit`, and `/detail` routes.
- Voucher/redemption flows (`核销`, `二维码`, `条形码`, `扫码`, `凭证`) boost `voucher-verify` and enforce QR/Barcode-only verification (Gate D).
- Card-oriented browsing (`卡片`) boosts `list-card-grid`; tag-based facet filtering (`标签`) boosts `list-tag-filter` when paired with list/filter intent.
- Every matched output cites the exact `blueprintRoute` under `/templates/*` and the list of gates that must pass before delivery.

## CLI Contract

Command:

```bash
node scripts/select-template.mjs "<自然语言需求描述>"
```

Output JSON schema:

- `recommendedTemplateId`: string (archetype `id` in `contracts/archetype-registry.json`)
- `name`: string (Chinese display name)
- `blueprintRoute`: string (canonical `/templates/*` or starter blueprint path)
- `matchedKeywords`: string[] (matched intent terms)
- `specHints`: string[] (required spec clauses and container rules)
- `gatesToPass`: string[] (mandatory verification scripts and gates)

## Archetype Selection & Prototype Mapping

| Scenario Intent | Cardinality / Mode | Matched Archetype ID | Blueprint Route | Required Gates |
| --- | --- | --- | --- | --- |
| 按标签筛选的卡片列表 | `1:N` Read / Browse | `list-card-grid` / `list-tag-filter` | `/templates/list-card-grid` | `verify-pc-ui-hygiene`, `verify-copy-wall` |
| 主从采购单据明细 | `1:N` Write / Full-page | `form-master-detail` | `/templates/form-master-detail` | `verify-domain-model`, `verify-pc-ui-hygiene` (Gate B) |
| 二维码扫码核销凭证 | `1:1` Verify / Scan | `voucher-verify` | `/templates/result-success` | `verify-pc-ui-hygiene` (Gate D) |
| 应用启动器工作台 | `1:N` Launcher / Headerless | `app-workbench` | `/templates/app-workbench` | `verify-pc-ui-hygiene` (Gate P10a) |
| 横向页签详情页 | `1:1` Detail / Tabs | `detail-tabs` | `/templates/detail-tabs` | `verify-pc-ui-hygiene`, `verify-browser-real` |
| 纵向导航详情页 | `1:1` Detail / Vertical Nav | `detail-vertical-nav` | `/templates/detail-vertical-nav` | `verify-pc-ui-hygiene`, `verify-browser-real` |
| 内嵌表单列表页 | `1:N` List + Embedded Form | `list-embedded-form` | `/templates/list-embedded-form` | `verify-pc-ui-hygiene`, `verify-browser-real` |
| 结果与异常（成功/失败/403/404/500） | `1:1` Result / Exception / Recovery | `result-success` / `result-fail` / `exception-403` / `404` / `500` | `/templates/result-success` / `result-fail` / `exception-403` / `404` / `500` | `verify-pc-ui-hygiene`, `verify-browser-real` |

## PC 8-Group Canonical Taxonomy (63 Menus)

- `列表与台账` (101–112, 12 项): `list-table`、`tree-ledger`、`list-embedded-form`、`list-horizontal`、`list-card-grid`、`list-grouped`、`list-filter-sidebar`、`list-inline-edit`、`report-basic`、`report-analytics`、`file-manager`、`config-tree`（新注册 `树形配置管理样板`）。
- `详情与流程` (201–207, 7 项): `detail-basic`、`split-pane`、`detail-tabs`、`detail-vertical-nav`、`detail-workflow`、`detail-drawer-preview`、`entity-profile`。
- `表单与向导` (301–307, 7 项): `form-basic`、`wizard`、`form-grouped-anchor`、`form-settings-tabs`、`form-template-preview`、`form-master-detail`、`import-wizard`。
- `视图与排程` (401–411, 11 项): `kanban`、`calendar`、`gantt`、`timeline`、`charts-bar`、`charts-line`、`charts-combo`、`charts-pie`、`charts-gauge`、`charts-radar-funnel`、`charts-relation`。
- `总览与系统` (501–513, 13 项): `dashboard-workbench`、`app-workbench`、`dashboard-analytics`、`auth-login`、`profile`、`permission-matrix`、`menus`、`roles`、`org`、`users`、`audit`、`billing-center`、`developer-keys`。
- `智能协作` (601–604, 4 项): `helpdesk-inbox`、`agent-chat`、`voucher-verify`、`agent-approvals`。
- `结果与异常` (701–705, 5 项): `result-success`、`result-fail`、`exception-403`、`exception-404`、`exception-500`（扁平 5 项，已移除旧 `/templates/result`）。
- `基础组件` (801–804, 4 项): `components-forms`、`components-richtext`、`components-metrics`、`components-loading`。

## Acceptance Criteria

- Given `"按标签筛选的卡片列表"`, `scripts/select-template.mjs` returns a valid JSON recommendation matching `list-card-grid` or `list-tag-filter` with matched keywords and required gates.
- Given `"主从采购单据明细"`, `scripts/select-template.mjs` returns `form-master-detail` with 1:N full-page spec hints and Gate B / `verify-domain-model` requirements.
- Given `"二维码扫码核销凭证"`, `scripts/select-template.mjs` returns `voucher-verify` with QR/Barcode-only spec hints and Gate D requirement.
- PC menu taxonomy contains 8 canonical groups and 63 PC menus (including `config-tree` under `列表与台账`, `首页` vs `工作台` split under `总览与系统`, and `结果与异常` flattened to 5 routes) registered cleanly in `contracts/dual-end-contract.json` and `specs/001-core-foundation/spec.md`.
