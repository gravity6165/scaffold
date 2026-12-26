# Round 03 — 跨境贸易多币种订单与库存锁定系统

## 1. 本轮概览

- **轮次**：`round-03`
- **日期**：`2026-12-25`
- **业务实例**：跨境贸易多币种订单与库存锁定系统（`cross-border-erp`）
- **系统类型**：`ERP`
- **所属行业**：`跨境贸易与供应链分销`
- **复杂度**：`复杂`
- **蓝图文件**：`overnight-lab/blueprints/cross-border-erp.blueprint.json`
- **一次性构建结果（One-Shot Build）**：**FIRST-TRY PASS**（首次尝试全通）
  - `npm run instantiate`：`156ms`，生成 `10` 个 PC 页面、`26` 个 Zone-0 锁定项
  - 3 项目标门禁 + PC `next build`（`14/14` 静态页面）+ H5 `tsc && vite build` 全部退出码 `0`，零编译错误

## 2. 量化评分与质量基线

- **综合得分**：`6.2 / 10`（较 Round 01 / 02 的 `5.0 / 10` 提升 **+1.2**）
- **Round 02 回归验证通过项**：
  - 浏览器运行时 **0 console errors**，**0 horizontal overflow**，**0 postpartum leaks**。
  - 专用 `/approvals` 待办箱验证正常（无虚假 `新增审批中心` 按钮）。
  - RBAC 只读守卫 `当前角色仅可查看` 在 PC 与 H5 双端均正常生效。
  - 工作流终态记录正确隐藏 `编辑` / `删除` 操作。
  - 表单校验成功拦截空值、`-88888` 负数金额及 `>100` 字符超长输入。
  - Reset Data 重置数据正常将记录恢复为 `2 -> 3`。
- **主要扣分项 / 本轮新暴露问题**：
  - 蓝图字段标签此前未直达 PC 与 H5 运行时，出现 `业务字段`、重复 `编号`/`金额` 及 H5 详情页 `14` 个原始英文键名。
  - 主数据实体 `status` 枚举（`credit_hold`、`pending_audit`、`discontinued`）未透传至运行时 `STATUS_ENUMS` 与本地化映射。
  - `/approvals` 与 H5 `待办` 未聚合全部 4 个模块（`export_sales_order`、`inventory_allocation`、`customs_declaration`、`fx_settlement`），且 Quick Launch `审批中心` 角标未同步。
  - `list-crud`、`step-wizard`、`advanced-detail` 实体默认展示为看板视图而非 `列表视图`。
  - `/approvals` 仍存在 React hydration `#418` 不匹配；`StepWizardShell` 步骤头直跳可绕过 Step 1/2 校验；`customs_declaration` 详情流转视图缺少附件上传面板；主数据 `discontinued`/`已停用` 终态及详情页非审批流转 RBAC 守卫待补齐。

## 3. 本轮已完成修复（Scaffold Self-Evolution）

1. **直读蓝图 `ENTITY_FIELD_LABELS` 透传至 PC & H5 运行时引擎**：
   - 将蓝图字段标签直接注入 PC 与 H5 运行时，彻底消除 `业务字段`、重复 `编号`/`金额` 以及 H5 详情页 `14` 个原始英文键名。
2. **主数据实体 `status` 枚举透传与中文化**：
   - 将 `credit_hold`、`pending_audit`、`discontinued` 注入 `STATUS_ENUMS` 及本地化映射表。
3. **扩大 `APPROVAL_TO_RE` 实现 4 模块审批聚合**：
   - 在 PC 与 H5 的 `blueprintRuntimeStore.ts` 中扩展 `APPROVAL_TO_RE`，使 `/approvals` 与 H5 `待办` 统一聚合全部 4 个模块：`export_sales_order`、`inventory_allocation`、`customs_declaration`、`fx_settlement`。
   - 同步 Quick Launch `审批中心` 角标计数。
4. **修正默认视图为 `列表视图`**：
   - 将 `list-crud`、`step-wizard`、`advanced-detail` 实体的默认视图从 Kanban 调整为 `列表视图`。

## 4. 遗留开放缺口（带入 Round 04–06）

### 必须补
1. **[维度11/12 Hydration]**：`/approvals` 及客户端 store 在 SSR hydration 阶段读取状态导致 React hydration `#418` 不匹配。
2. **[维度6/8 向导与附件]**：`StepWizardShell` 点击步骤头可直接跳转绕过 Step 1/2 校验；`customs_declaration` 详情工作流视图缺少附件上传面板。
3. **[维度3 终态与流转 RBAC]**：主数据实体 `discontinued` / `已停用` 终态守卫缺失；详情页非审批类状态流转缺少 RBAC 守卫（如 `trade_specialist` 流转 `customs_declaration` 草稿）。
4. **[维度5/10 H5 独立模式]**：脱离外置 `DevicePreview` 时，H5 `我的` Tab 缺少应用内角色切换器与 `重置数据` 入口。

### 建议增强
1. **[维度6 拟真数据]**：种子数据跨字段算术一致性（如 `cnyAmount = foreignAmount * exchangeRate`）及首页柱状图各实体计数差异化（不再平铺为 12）。
2. **[维度1/7 树表与看板]**：树表行级展开/折叠交互、看板卡片拖拽流转。

## 5. 产物与可追溯链接

- 蓝图文件：`overnight-lab/blueprints/cross-border-erp.blueprint.json`
- 阶段复盘：`overnight-lab/reviews/review-01.md`
- 实验台账：`overnight-lab/ledger.json`
- 缺口池：`overnight-lab/gaps-backlog.md`
- 演进路线图：`overnight-lab/ROADMAP.md`

## 6. 下一轮计划（Round 04）

- **目标业务域**：**仓储物流 WMS/TMS + 电商仓配波次拣货与动态库存盘点**（`wms-wave-picking`）
- **复杂度**：`复杂`
- **重点验证目标**：
  - 树表展开/折叠交互
  - 批量波次聚合（batch wave aggregation）
  - 条码/二维码扫码核验交互
  - 回归验证 Round 03 的 `ENTITY_FIELD_LABELS` 与多实体审批聚合升级效果
