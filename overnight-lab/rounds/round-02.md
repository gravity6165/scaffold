# Round 02 — 工程总包进度款审批与合同变更系统

## 1. 本轮概览

- **轮次**：`round-02`
- **日期**：`2026-12-25`
- **业务实例**：工程总包进度款审批与合同变更系统（`epc-contract-bpm`）
- **系统类型**：`OA/BPM`
- **所属行业**：`工程总包与建筑施工`
- **复杂度**：`复杂`
- **角色集合**：`project_manager`（项目经理）、`cost_engineer`（造价工程师）、`finance_director`（财务总监）、`subcontractor_rep`（分包商代表）
- **蓝图文件**：`overnight-lab/blueprints/epc-contract-bpm.blueprint.json`

## 2. 量化评分与质量基线

- **综合得分**：`5.0 / 10`
- **正向表现**：
  - 浏览器运行时 **0 console errors**，**0 horizontal overflow**。
  - **0 postpartum cross-domain leaks**（跨领域月子中心种子彻底清零）。
  - **0 truncated buttons**（无按钮截断）。
  - **`/dashboard` 真实概览图表验证可用**。
- **主要扣分项**：
  - `/approvals` 路由初版仍克隆单一实体，未能跨实体聚合待办箱。
  - `listPendingApprovals` 遗漏多阶段审批状态（`pending_cost_audit`、`pending_finance_approval`、`pending_review`、`pending_director`）。
  - 表单校验缺失，允许提交负数金额 `-500000` 与超长 150 字符字符串。
  - RBAC 审批按钮越权暴露给 `subcontractor_rep`。
  - 终态记录仍暴露 `编辑` / `删除` 操作按钮。
  - H5 详情页残留原始英文状态与字段键名。

## 3. 本轮已完成修复（Scaffold Self-Evolution）

1. **编译器 `status` 枚举保留修复**（`scripts/compose-from-blueprint.mjs`，commit `d8ec348`）：
   - 对无 `stateMachine` 的 `master` 实体，正确尊重蓝图中声明的 `status` 字段 `enum` 取值。
2. **多阶段审批聚合与专用跨实体审批中心**：
   - 补齐 `listPendingApprovals` / `decideApproval` 多阶段审批聚合能力（覆盖 `pending_cost_audit`、`pending_finance_approval`、`pending_review`、`pending_director`）。
   - 新增专用跨实体 PC `/approvals` 待办箱页面（`BlueprintApprovalCenterPage`）。
3. **真实表单校验补齐**：
   - 在 `StepWizardShell` 与 `FormPageShell` 中补齐 `min=0`、`maxLength=100`、必填校验及负数金额拦截。
4. **RBAC 守卫、终态锁定与中文中文化增强**：
   - 强化审批按钮 RBAC 守卫，抑制终态记录上的 `编辑` / `删除` 操作。
   - 扩展中文状态映射与 H5 详情页字段中文化本地化。

## 4. 遗留开放缺口（带入 Round 03+）

### 必须补
1. **[维度4/6 表单与表格]**：表头与向导表单存在重复泛型标签（多个 `编号`/`金额`/`业务字段`），需优先直读蓝图 `field.label` 而非二次泛化映射。
2. **[维度5 移动端角色切换]**：H5 `我的` 或独立预览模式下缺少可直接切换角色的控件（目前依赖外置 `DevicePreview` 右侧面板）。
3. **[维度1/4 树表与看板]**：树表缺少行级展开/折叠交互，部分看板状态列计数与筛选统计不一致，PC 存在 React hydration `#418` 警告需排查。

### 建议增强
1. **[维度6 拟真数据]**：子表金额汇总联动（如 `netPayableAmount = appliedAmount - retentionDeducted`），首页柱状图各实体条数差异化。
2. **[维度4 看板交互]**：看板卡片支持拖拽流转。

## 5. 产物与可追溯链接

- 蓝图文件：`overnight-lab/blueprints/epc-contract-bpm.blueprint.json`
- 编译器提交：`d8ec348`（`scripts/compose-from-blueprint.mjs`）
- 实验台账：`overnight-lab/ledger.json`
- 缺口池：`overnight-lab/gaps-backlog.md`
- 演进路线图：`overnight-lab/ROADMAP.md`

## 6. 下一轮计划（Round 03 + 首份阶段复盘）

- **目标业务域**：**核心经营 ERP + 跨境贸易多币种订单与库存锁定**（`cross-border-erp`）
- **复杂度**：`复杂`
- **阶段复盘产出**：在 Round 03 结束后产出首份 3 轮阶段复盘报告 `overnight-lab/reviews/review-01.md`。
- **重点验证目标**：
  - 多币种金额与汇率换算/汇总校验
  - 订单与库存锁定联动及终态释放
  - 直读蓝图 `field.label` 消除重名泛型标签
  - H5 独立预览模式角色切换与树表/看板计数一致性
