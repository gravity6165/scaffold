# Demo Factory Scaffold Gaps Backlog

> 用于沉淀 Overnight Lab 多行业/多系统压力测试中暴露的脚手架缺口，按 12 个评估维度持续追踪。

## 12 个评估维度

1. **蓝图 Schema 表达力**：拓扑（`tree` / `1:N` / `1:N:M` / `effective-dated` / `batch-aggregation`）、条件规则、附件与时间语义是否够用。
2. **原型分发与路由准确度**：`compose-from-blueprint.mjs` 是否将不同业务实体精准分发到匹配的 PC / H5 Archetype。
3. **状态机与权限闭环**：多角色流转、条件分支、退回重提、终态可达性与 RBAC 权限校验是否完整。
4. **字段中文与文案预算**：字段标签 100% 中文、PC 菜单 ≤ 8 字、新建按钮 ≤ 8 字、H5 宫格磁贴 ≤ 5 字。
5. **种子数据真实度**：`seedDictionary` 注入后的行业名词、人员姓名、编码规则、关联外键是否逼真且无串味。
6. **主从子表与复杂表单**：`1:N` / `1:N:M` 明细编辑、汇总计算、吸底操作栏与分步向导校验是否稳健。
7. **批量聚合与看板流转**：`batch-aggregation` 汇总守恒、泳道看板拖拽状态变更、批量操作体验。
8. **附件取证与扫码防错**：现场拍照、多图必填拦截、扫码核验交互在双端是否贯通。
9. **PC 端 UI 卫生与密度**：列表首屏、宽表 ≤ 9 列、KPI 卡片纯净、无多余 Filler 文案与嵌套弹窗。
10. **H5 移动端体验与对齐**：带壳预览沉浸感、底部 Tab、单职责工作台磁贴与 PC 端契约对称。
11. **编译产物与类型安全**：`compose-from-blueprint.mjs`、`instantiate-demo.mjs`、TypeScript 编译与静态检查零报错。
12. **自动化回归与可观测性**：验证门禁覆盖率、失败定位清晰度与跨轮次回归可追溯性。

---

## 必须补（Stage 3 / Round 07+）

<!-- 记录阻断编译、破坏闭环或严重失真的缺口 -->
- `[R06][维度5 次要描述/设备字段拟真度]` 消除 `资产节点名称1` / `重点巡检设备1` 等带编号兜底文案，以及 `关联抢修工单` 中的自引用外键编码（如 `SRO-01`）。
- `[R06][维度3/9 /approvals 复合标题]` `/approvals` 审批列表标题需组合场站与单据类型/主题，而非仅展示场站名称。
- `[R06][维度10 H5 L3 详情重复编号行]` H5 详情页去重同时展示 `单据编号` 与 `<module>编号` 的重复行。

## 建议增强

<!-- 记录体验打磨、表达力提升或效率优化建议 -->
- `[R02/R03/R04/R05/R06][维度5/6 拟真数据]` Mock 种子跨字段算术一致性（如 `total = qty * price`、`cnyAmount = foreignAmount * exchangeRate`），首页柱状图各实体条数差异化（不再平铺为 12）。
- `[R02/R04/R06][维度1/7 看板拖拽与批量操作]` 看板卡片支持拖拽流转状态，以及多实体列表批量操作。

## 已修复归档（Round 06）

- `[R06-FIXED][台账维度11]` 修复 `demoStore.tsx` / `AdminShell.tsx` 中残留的 React Hydration `#418` 源头（将 `localStorage` 读取延迟至挂载后 `useEffect`）。
- `[R06-FIXED][台账维度3]` 新增非草稿态工作流编辑锁（单据一旦离开 `draft`/`rejected` 即锁定 `编辑`/`删除`）。
- `[R06-FIXED][台账维度6]` 拦截 `StepWizard` 从 Step 1 直接点击步骤头跳转至 Step 3。
- `[R06-FIXED][台账维度4/5]` `tree-table` 左侧树侧边栏标签解析为中文资产名称，替代原始编码。
- `[R06-FIXED][台账维度9/10]` 统一 `updatedAt` 展示格式为 `YYYY-MM-DD HH:mm`；H5 `待办` 按当前激活角色过滤，且 `消息` Tab 角标同步真实审计日志条数。
- `[R05-VERIFIED-R06][台账维度3/8/9/10]` 验证 PC 侧边栏与 `/approvals` 路由级 RBAC 门控（`field_engineer` 拦截）、H5 `我的` Tab 角色切换（`profile-role-btn-*`）与重置（`profile-reset-btn`）、持久化 `取证附件` 跨 `page.reload()` 保留且重置清除、`/approvals` 真实 `负责人`/`更新时间`（`0` 个 `-`）、PC 表格 `编号` 去重与 `5–7` 个含终态状态筛选 Tab。

## 已修复归档（Round 05）

- `[R05-FIXED][台账维度3、10、11]` 改为 hydration 后同步 `localStorage` 角色状态（修复角色切换 + reload 后的 React `#418` mismatch）；补齐 PC 侧边栏与 `/approvals` 路由级 RBAC 门控（`sales_rep` 拦截无法访问 `/approvals`）；H5 独立 `我的` Tab 新增应用内交互式角色切换器与 `重置演示数据`。
- `[R05-FIXED][台账维度5]` 增强种子日期字段识别（`effectiveDate` / `expiryDate` -> ISO 日期而非 `备注说明已核实`）；补齐编码 vs 人员守卫（`leadCode` 不再误匹配 `lead` 人员正则）。
- `[R05-FIXED][台账维度8]` `取证附件` 上传接入 store 实现持久化。
- `[R05-FIXED][台账维度3、4、9]` `/approvals` 补齐真实 `owner` / `updatedAt` / `title` 元数据；PC 表格去重 `编号` 列；工作流状态筛选 Tab 取消 4 项上限（支持最多 `7` 个状态）。
- `[R04-VERIFIED-R05][台账维度1/2/3/4/8]` 验证 PC 与 H5 全端 0 原始英文状态码、`tree-table` 节点点击联动筛选（`RT-01` -> 4 行，`RT-07` -> 2 行）、`取证附件` 上传面板交互与终态隐藏、RBAC 行级/新建守卫及主数据终态（`已停产`/`已停用`）锁定。

## 已修复归档（Round 04）

- `[R04-FIXED][台账维度3]` 补齐 RBAC 行级与新建操作守卫（只读权限角色 `wave_picker` 不再看到 `编辑`/`删除`/`新增`）及主数据终态锁定（`discontinued`/`inactive`/`archived`/`retired`/`scrapped`）。
- `[R04-FIXED][台账维度8]` 详情流转视图新增可交互附件取证上传面板（`count_evidence_photos`）。
- `[R04-FIXED][台账维度1/2]` `tree-table` 支持节点点击联动筛选当前节点及其后代节点（`warehouse_bin`）。
- `[R04-FIXED][台账维度4、5]` 跨编译器与 PC / H5 运行时扩展主数据状态中文字典（`available`/`frozen`/`near_expiry`/`locked`/`maintenance`/`suspended` 等）；修复 Mock 种子人员字段启发式规则（`主责盘点员`/`指派拣货员`/`波次下发主管` 不再填入单据编号）。
- `[R03-VERIFIED-R04][台账维度6、11、12]` 验证 `0` React hydration `#418` 错误、`StepWizardShell` 拦截空 Step 1 直跳 Step 2/3 及 `-999` 负数量输入、PC `重置数据` 恢复审批计数（`9 -> 8 -> reload -> 8 -> 9`）。

## 已修复归档（Round 03）

- `[R03-FIXED][台账维度4、6、10]` 将蓝图 `ENTITY_FIELD_LABELS` 直接透传至 PC 与 H5 运行时引擎，消除 `业务字段`、重复 `编号`/`金额` 及 H5 详情页 14 个原始英文键名。
- `[R03-FIXED][台账维度3、4]` 将主数据实体 `status` 枚举（`credit_hold`、`pending_audit`、`discontinued`）透传至 `STATUS_ENUMS` 及本地化映射。
- `[R03-FIXED][台账维度2、3、10]` 扩展 PC 与 H5 `blueprintRuntimeStore.ts` 中的 `APPROVAL_TO_RE`，使 `/approvals` 与 H5 `待办` 统一聚合全部 4 个模块（`export_sales_order`、`inventory_allocation`、`customs_declaration`、`fx_settlement`），并同步 Quick Launch `审批中心` 角标计数。
- `[R03-FIXED][台账维度2、9]` 将 `list-crud`、`step-wizard`、`advanced-detail` 实体默认视图由看板修正为 `列表视图`。

## 已修复归档（Round 02）

- `[R02-FIXED][台账维度11]` 编译器 `scripts/compose-from-blueprint.mjs`：对无 `stateMachine` 的 `master` 实体尊重蓝图声明的 `status` 字段 `enum` 取值（commit `d8ec348`）。
- `[R02-FIXED][台账维度2、3]` 多阶段审批聚合（`listPendingApprovals` / `decideApproval`）+ 专用跨实体 PC `/approvals` 待办箱（`BlueprintApprovalCenterPage`）。
- `[R02-FIXED][台账维度6]` `StepWizardShell` 与 `FormPageShell` 补齐真实表单校验（`min=0`、`maxLength=100`、必填校验、负数金额拦截）。
- `[R02-FIXED][台账维度3、4、10]` RBAC 审批按钮守卫、终态记录 `编辑`/`删除` 抑制、扩展中文状态与 H5 详情页字段中文化本地化。

## 已修复归档（Round 01）

- `[R01-FIXED][台账维度11]` 树节点父级可空类型（`parentNodeId?: string | null`）、`types.gen.ts` 自动补齐 `id: string` 与结构字段、`versionNo` 统一为 `string`、`seedDictionary` 模糊匹配（`scripts/compose-from-blueprint.mjs`，commit `db0fee7`）。
- `[R01-FIXED][台账维度2、4、5]` 跨领域月子中心种子隔离（消除 `1号药膳灶` / `产后第1周排露调理方案`）、`/dashboard` 分析页路由分发、`active` 状态中文化与 KPI `其他状态` 口径修正、RBAC 拦截 Toast 中文角色名。
