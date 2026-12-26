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

## 必须补 Stage 4 与 Round 11

<!-- 记录阻断编译、破坏闭环或严重失真的缺口 -->
- 暂无阻断性必须补项，Round 10 已根治跨字段算术不可能值、反转或零宽度温度区间以及 PC `/dashboard` 指标与表格越权泄漏。

## 建议增强

<!-- 记录体验打磨、表达力提升或效率优化建议 -->
- `[R10][维度5 行业专属种子标题与规格]` 种子生成器在部分字段仍残留通用中性标题与五金规格文案，例如 `100双/盒` 与 `M8×30mm`，需进一步强化领域专属表达。
- `[R08/R09/R10][维度6 StepWizard 负数即时钳制]` `StepWizard` 数字输入框虽设置 `min="0"`，但在 DOM 值层面仍可保留 `-50`，需补充即时钳制。
- `[R08/R09/R10][维度4/9 数值单位格式化]` 部分字段标签与单元格缺少清晰单位后缀格式，例如 `成品收率百分数` 未补齐 `%` 以及 `预计挽回金额元` 无空格拼接。
- `[R10][维度9 侧边栏品牌与图表横轴截断]` 侧边栏品牌区与首页柱状图横轴标签存在局部截断，需优化排版宽度与省略策略。
- `[R02/R04/R06/R08/R09/R10][维度1/7 首页图表差异化与看板拖拽]` 首页柱状图各实体条数差异化，以及看板卡片支持拖拽流转状态与多实体列表批量操作。

## 已修复归档 Round 10

- `[R10-FIXED][台账维度5/6]` 在 `scripts/compose-from-blueprint.mjs` 新增 `reconcileSeedRecordInvariants`，联动约束 `plannedQty` 与 `goodQty` 满足 `0 < good <= planned` 且 `planned >= 50`，并实时重算 `yieldRatePct` 达成 `12/12` 精确匹配；强制校验 `min* < max*` 与 `lower* < upper*` 严格区间不变量，达成 `12/12` 行满足 `minTempC < maxTempC`。
- `[R10-FIXED][台账维度4/10]` 在 `apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx` 升级 `getRecordTitle`，优先解析 `*Title` `*Subject` `*Topic` `*Summary` 与非人名 `*Name` 键，并对 `待办` 副标题与实体标签重复时去重。
- `[R10-FIXED][台账维度3/9/12]` 在 `apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx` 新增 `canRoleViewEntity`，按激活角色全量过滤 `/dashboard` 的 KPI 卡片、柱状图、状态分布图与 `待我审批` 表格，`coldchain_ops` 实机验证 `totalRecords=60` `pendingKpi=0` `modulesKpi=6` 且 `0` 条未授权行。
- `[R09-VERIFIED-R10][台账维度3/4/8/11]` 实机验证连续第 8 轮零手改首次构建 `PASS`，实例化耗时 `216ms`，修复后 `npm run verify` 输出 `ALL 17 GATES PASSED`；`0` 跨领域泄漏、`/dashboard` 侧边栏与快捷入口 RBAC 隐藏生效、内联详情页 `取证附件` 重置实时清空、`新增质量偏差` CTA 纯净、`0` console errors、`0` `pageerror`s、`0` React Hydration `#418`、`0` 水平溢出，综合得分 `8.5 / 10`。

## 已修复归档 Round 09

- `[R09-FIXED][台账维度5]` 清理 `scripts/compose-from-blueprint.mjs` 中 `DEFAULT_SEED_POOLS.erpPlans`、`neutralTitles` 与 `neutralNotes` 的跨领域 ERP、冷链与研发术语；新增 `resolveAnyOverridePool` 优先消费 `blueprint.seedDictionary` 数组；新增上游系统字段启发式与 `DEFAULT_SEED_POOLS.neutralSystems`，消除 `/data-quality-incidents` 路由 `故障上游系统` 列的 `备注说明已核实` 泄漏。
- `[R09-FIXED][台账维度4]` 在 `buildCreateButtonLabel` 的 `VERBOSE_ENTITY_SUFFIX_RE` 中将 `工单` 置于 `单` 之前，修复 `新增异常预警工` 硬切片缺字问题，规范编译为 `新增异常预警`。
- `[R09-FIXED][台账维度3/8/12]` 在 `apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx` 中将 `/dashboard` 的 `quickLaunchRoutes` 接入 `route.roles` 与 `snapshot.activeRole` 过滤，对齐侧边栏 RBAC；移除内联详情 `detailAttachments` 影子状态改为直读 `activeRecord`，确保 `重置数据` 后立即清空当前打开详情的附件展示。
- `[R08-VERIFIED-R09][台账维度3/4/10/11]` 实机验证连续第 7 轮零手改首次构建 `PASS`，实例化耗时 `208ms`，修复后全量 `npm run verify` 与 `ALL 17 GATES PASSED` 通过；`0` P0、`0` console errors、`0` `pageerror`s、`0` React Hydration `#418`、`0` 水平溢出、`0` 原始英文状态键名、`0` H5 原始 `parentId` `level` `path` 泄漏；通用 RBAC 路由拦截与 H5 实体作用域 `待办` 标签验证通过，综合得分升至 `8.8 / 10`。

## 已修复归档（Round 08）

- `[R08-FIXED][台账维度3/4/10]` 新增 `obsolete: '已淘汰'` 及 `deprecated`/`released`/`analyzing`/`verifying` 中文化映射，并将 `obsolete`/`deprecated` 加入 `TERMINAL_STATUS_SET`（修复 P0 淘汰 BOM 节点未锁定 `编辑`）；H5 `待办` 实现实体作用域状态标签查找（防止 `待总监立项审` vs `待总监终审冻结` 碰撞）；H5 L3 详情页屏蔽 `parentId`/`level`/`path` 原始技术行。
- `[R08-FIXED][台账维度5]` 清理 `compose-from-blueprint.mjs` 中残留的跨领域种子泄漏（产后 `28天尊享套系` 与冷链 `批次效期不足三分之二`）；修复 `month` 优先级高于 `plan`（`plannedMonth: "2026-12"`）；防止 `title`/`site`/`factory` 回退为 `备注说明已核实`。
- `[R07-VERIFIED-R08][台账维度3/4/6/8/11]` 实机验证 **ZERO React Hydration `#418` 错误**（全部 4 角色 × 4 路由重载 + H5，0 console errors / 0 `pageerror`s / 0 failed assets / 0 水平溢出）；全量 PC 直接路由 RBAC 守卫通过（`hardware_engineer` 下 `/pilot-run-reviews` 与 `/approvals` 侧边栏隐藏且直连 URL 提示 `访问受限`）；H5 新建表单 100% 中文化（10/10 字段无原始 camelCase 键）；`/ecn-change-orders` `取证附件` Tab 切换 + 上传 + 重载持久化通过；`/pilot-run-reviews` `StepWizard` 顺序跳转守卫通过。

## 已修复归档（Round 07）

- `[R07-FIXED][台账维度11]` 永久根治 React Hydration `#418`：在 `useBlueprintStore` 与 `AdminShell` 中通过 `setTimeout(..., 0)` 延迟 `hydrateFromStorage()` 并增加 `hydrated` 门控，使 SSR 与客户端初始水合树在所有 Suspense 边界 100% 一致。
- `[R07-FIXED][台账维度3/4/10]` PC 端将 `route.roles` 直接路由 RBAC 守卫扩展至全部业务实体路由（如 `/monthly-payroll-batches`）；H5 新建表单接入 `entityFieldLabels` 中文字段标签映射。
- `[R07-FIXED][台账维度3/4/5]` 扩展 HRM 及通用主数据状态中文映射（`preparing`/`probation`/`leave`/`resigned`/`onboarding`/`terminated` 等）并为 `resigned`/`terminated` 增加终态锁定；修复 `compose-from-blueprint.mjs` 中 `unit`（组织 vs 包装单位）、`month`/`quarter`/`year` 及 `employee`/`applicant`/`appraisee` 人名种子启发式规则。
- `[R06-VERIFIED-R07][台账维度3/4/6/9/10]` 验证非草稿态工作流编辑锁、`StepWizard` 顺序跳转守卫（Step 1 直点 `3 确认提交` 提示 `请按步骤依次完成当前阶段`）、树侧边栏中文节点名（`华东旗舰一区`/`华南核心二区`/`西南重点三区` 联动 `10 -> 4` 行）、全部 9 个 PC 路由 `YYYY-MM-DD HH:mm` 格式与 H5 角色态 `待办`/`消息` 角标同步（`人资总监 10 -> 门店店长 6 -> 薪酬专员 8 -> 门店员工 0`）。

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
