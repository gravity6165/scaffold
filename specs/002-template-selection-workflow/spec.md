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

## PC v36 11-Group Kingdee Taxonomy (63 Menus)

- `概览入口` (101–103): `首页` (`/templates/dashboard-workbench`, 默认 `/` 页签标签为 `首页`)、`工作台` (`/templates/app-workbench`, 无页头应用启动器)、`数据概览` (`/templates/dashboard-analytics`)。
- `表单页` (201–205): 基础表单页、向导式表单页、锚点式表单页、纵向页签表单页、模板预览式表单页。
- `详情页` (301–305): 基础详情页、分栏式详情页、横向页签详情页（新）、纵向导航详情页（新）、流程式详情页。
- `列表页` (401–405): 基础列表页、左树右表页、内嵌表单列表页（新）、通栏卡片列表页、卡片列表页。
- `报表页` (501–502): 列表报表页、统计分析类报表页。
- `结果与异常` (601–605): 成功结果、失败结果、403 无权限、404 页面不存在、500 服务器异常（扁平 5 项，已移除旧 `/templates/result`）。
- 其余分组保持完整归位：`数据图表` (701–707, 7 项)、`智能协作` (801–804, 4 项)、`扩展场景` (901–912, 12 项)、`基础组件` (1001–1008, 8 项)、`系统底座` (1101–1107, 7 项)。

## Acceptance Criteria

- Given `"按标签筛选的卡片列表"`, `scripts/select-template.mjs` returns a valid JSON recommendation matching `list-card-grid` or `list-tag-filter` with matched keywords and required gates.
- Given `"主从采购单据明细"`, `scripts/select-template.mjs` returns `form-master-detail` with 1:N full-page spec hints and Gate B / `verify-domain-model` requirements.
- Given `"二维码扫码核销凭证"`, `scripts/select-template.mjs` returns `voucher-verify` with QR/Barcode-only spec hints and Gate D requirement.
- PC v36 menu taxonomy contains 11 groups and 63 PC menus with `首页` vs `工作台` split and `结果与异常` flattened to 5 routes (`result-success`, `result-fail`, `exception-403`, `exception-404`, `exception-500`) registered cleanly in `contracts/dual-end-contract.json` and `specs/001-core-foundation/spec.md`.
