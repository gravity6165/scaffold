# SDD Delta Spec: 跨境货代费用对账与多币种分润台账系统 (`freight-settlement-ledger`)

- **Probe ID**: `P2-A2`
- **Slug**: `freight-settlement-ledger`
- **System Family**: 财务对账与主子明细台账结算（全新，与既有 13 蓝图、Round 01–10 及 Wave 2 十行业零重合）
- **Primary Stress Axes**: 密集主子表 (`1:N` `subTables[]` + `pcBindings`)、强制台账 (`requiresLedger: true`)、多币种分润核销、`form-master-detail` / `split-master-detail` / `billing-center`

## 1. 业务背景与目标

跨境货代在每票海空运结算时需按票据汇总运费、附加费、关税代垫与代理分润，并与上游船司/航司账单做多币种对账与差异核销。本探针重点压测脚手架在 **`requiresLedger: true` + `1:N` 子表明细绑定 + 财务多角色核销** 场景下的一体化编译与门禁表现。

## 2. 角色与边界 (RBAC)

| Role ID | 角色名称 | 端侧 | 核心职责 | 越权红线 |
| --- | --- | --- | --- | --- |
| `finance_controller` | 财务总监 | PC + H5 | 终审对账单、批准差异调账、执行结账核销 | 已核销 (`settled`) 台账不可回退 |
| `billing_specialist` | 结算专员 | PC + H5 | 编制费用对账单与费用明细、发起差异申诉 | 不可审批自身发起的高额调账 |
| `sales_agent` | 航线商务 | PC + H5 | 查看客户账单状态与分润试算 | 无账单核销与红冲权限 |

## 3. 核心实体与拓扑

1. `carrier_account` (承运商结算账户, `entityKind: master`, `topology: 1:1`, `aggregateRoot: true`)
   - 属性：`accountCode`, `carrierName`, `currencyCode`, `creditLimit`, `settlementCycle`, `remark`
2. `freight_statement` (费用对账主单, `entityKind: transaction`, `topology: 1:N`, `aggregateRoot: true`, `hasLineItems: true`)
   - 主表属性：`statementNo`, `carrierName`, `billingMonth`, `currencyCode`, `totalAmount`, `varianceAmount`, `voucherFile`（`required: true` 凭证附件守卫）
   - 子表 `subTables[]`: `feeLines`（字段：`feeCode`, `feeCategory`, `qty`, `unitPrice`, `lineAmount`）
   - 状态机：`draft` → `submitted` → `variance_review` → `settled`（异常分支：`disputed`）
3. `commission_ledger` (分润核销台账, `entityKind: ledger`, `topology: 1:1`, `aggregateRoot: true`)
   - 属性：`ledgerNo`, `statementNo`, `agentName`, `currencyCode`, `commissionRate`, `commissionAmount`, `reconcileDate`
   - 状态机：`accrued` → `confirmed` → `paid`（异常分支：`reversed`）

## 4. 关键业务不变量

- `domain.requiresLedger` 必须为 `true`，且存在 `ledger` 类型实体 `commission_ledger`。
- `freight_statement` 必须声明非空 `subTables[]`，并在 `pcBindings` 中挂载主子明细原型 (`form-master-detail` / `split-master-detail`)。
- `totalAmount >= 0`，差异核销仅限 `finance_controller` 审批流转。

## 5. 双端页面映射契约

- **PC 端**:
  - `/dashboard` (`dashboard-analytics`) — 结算资金总览
  - `/carrier-account` (`list-crud`) — 承运商账户档案
  - `/freight-statement` (`form-master-detail`) — 费用对账主子单
  - `/statement-reconcile` (`split-master-detail`) — 左右分栏账单核对
  - `/commission-ledger` (`billing-center`) — 分润核销台账中心
- **H5 端**:
  - `/` (`app-launcher`) — 结算移动工作台
  - `/freight-statement` (`todo-task-list`) — 对账单审批待办
  - `/commission-ledger` (`todo-task-list`) — 分润核销查询
  - `/carrier-account` (`todo-task-list`) — 账户额度查询

## 6. 行为验收标准 (AC)

1. **AC-1（模型与不变量）**: 通过 `verify-blueprint-model.mjs` 与 `verify-business-invariants.mjs`，无缺失 `subTables` 或 `requiresLedger` 冲突。
2. **AC-2（金额与凭证守卫）**: 对账主单携带 `required: true` 凭证附件字段，异常状态 `disputed` 与 `reversed` 可达且终态不可逆。
3. **AC-3（隔离构建与类型检查）**: `instantiate-demo.mjs` 生成实例并通过 PC/H5 `build` 或准确记录阻断原因。
4. **AC-4（门禁与 Critic）**: 完成 `verify-silent.mjs`、`verify-interaction-keyframes.mjs` 与 `run-autonomous-critic.mjs` 实测并记录原始 One-Shot 结果。
