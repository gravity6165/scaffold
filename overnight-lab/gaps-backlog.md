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

## 必须补

<!-- 记录阻断编译、破坏闭环或严重失真的缺口 -->
- `[R04][维度3 PC 路由与侧边栏门控]` PC 路由/侧边栏导航未与 `pcRoutes.gen.ts` 的 `roles` 声明对齐（例如对无权限角色隐藏 `/approvals` 侧边栏入口）。
- `[R02/R03/R04][维度5/10 移动端角色切换]` H5 独立模式（脱离 `DevicePreview` 外置面板）下，`我的` Tab 缺少应用内角色切换器与 `重置数据` 入口。
- `[R04][维度4/9 表格列去重与状态筛选 Tab]` PC 表格冗余的 `编号` + 领域业务编码双列需去重；工作流状态筛选 Tab 上限为 4 个状态（隐藏了后续状态）。
- `[R04][维度3/9 审批中心行元数据]` `/approvals` 行记录需展示真实的 `负责人`、`更新时间` 及业务标题，替代当前的 `-` 占位符和重复单据编号。

## 建议增强

<!-- 记录体验打磨、表达力提升或效率优化建议 -->
- `[R02/R03/R04][维度6 拟真数据]` Mock 种子跨字段算术一致性（如 `cnyAmount = foreignAmount * exchangeRate`），首页柱状图各实体条数差异化（不再平铺为 12）。
- `[R02/R04][维度1/7 看板拖拽]` 看板卡片支持拖拽流转。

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
