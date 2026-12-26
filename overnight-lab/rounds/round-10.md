# Round 10 生物医药与无菌制剂 GMP 放行与冷链监控系统

## 1. 本轮概览

- 轮次 `round-10`
- 日期 `2026-12-25`
- 业务实例 生物医药与无菌制剂 GMP 生产放行与冷链监控系统 `biopharma-gmp-release`
- 系统类型 `QMS/GMP/冷链深度压测`
- 所属行业 `生物医药与无菌制剂GMP生产`
- 复杂度 `极复杂`
- 阶段里程碑 Stage 4 首轮深度压测，在 `9/9` 全系统家族覆盖收官后切入高严苛算数与权限边界检验
- 角色集合共 4 个
  - `qa_director` 质量受权人
  - `mfg_lead` 车间生产主管
  - `qc_analyst` 质控检验员
  - `coldchain_ops` 冷链储运专员，受限角色，无权访问 `/approvals` `/capa-rectification-orders` `/batch-release-packs`
- 业务实体共 7 个
  - `gmp_workshop_tree` 对应 `tree-table`
  - `material_spec_catalog` 对应 `list-card-grid`
  - `coldchain_sensor_rule` 对应 `list-crud`
  - `quality_deviation_ticket` 对应 `scenario-kanban` 且启用 `attachments`
  - `capa_rectification_order` 对应 `advanced-detail` 且启用 `attachments`
  - `batch_release_pack` 对应 `step-wizard` 与 `subTables`，含子表 `release_test_items` 及字段 `plannedQty` `goodQty` `yieldRatePct`
  - `coldchain_excursion_log` 对应 `list-crud`
- 一次性构建结果 **PASS**，自 Round 03 起连续第 8 轮零手改首次构建全通
  - `npm run instantiate` 耗时 `216ms`，生成 `10` 个 PC 页面与 `26` 个 Zone-0 锁定项
  - PC 与 H5 UI 卫生门禁、严格原型门禁、PC `next build` 共 `14` 个静态页面与 H5 `tsc && vite build` 全部退出码 `0`

## 2. 量化评分与质量基线

- 综合得分 **`8.5 / 10`**，本轮作为 Stage 4 首轮深度压测，主动暴露并根治隐藏的算术守恒与首页看板越权汇总缺陷
- 10 轮评分轨迹 `5.0 -> 5.0 -> 6.2 -> 7.8 -> 8.3 -> 8.5 -> 8.2 -> 8.4 -> 8.8 -> 8.5`
- Round 09 升级项实机复核通过
  - `0` 跨领域种子泄漏
  - `/dashboard` 侧边栏与快捷入口 RBAC 隐藏生效
  - 内联详情页执行重置后 `取证附件` 实时清空，无需退出详情页
  - 新建按钮文案纯净输出 `新增质量偏差`
  - `0` console errors、`0` `pageerror`s、`0` React Hydration `#418` 错误、`0` 水平溢出
- 本轮发现并定位的问题
  - P0 `batch_release_pack` 种子数据存在算术不可能值，12 行中有 5 行出现 `goodQty > plannedQty`，12 行中有 11 行 `yieldRatePct` 与实算结果不一致
  - P0 `coldchain_sensor_rule` 存在反转或零宽度温度区间，12 行中有 10 行出现 `minTempC >= maxTempC`
  - P1 PC `/dashboard` 顶部指标 `记录总数` `待审批事项` `业务模块数`、柱状图与 `待我审批` 表格仍向 `coldchain_ops` 泄漏无权访问的 `CAPA整改督办单` 与 `成品批次放行评审单` 记录
  - P1 H5 `待办` 与 L2 列表卡片重复展示实体名称而非具体记录标题，`getRecordTitle` 遗漏业务域常见的 `*Title` 与非人名 `*Name` 键
  - P1 种子生成器在部分字段仍残留通用中性标题与五金规格文案，例如 `100双/盒` 与 `M8×30mm`，已保留至缺口池继续治理
  - P2 `StepWizard` 数字输入框虽声明 `min="0"`，但在 DOM 值层面仍可保留 `-50`
  - P2 部分数值字段标签缺少清晰单位后缀格式，例如 `成品收率百分数` 未附加 `%`
  - P2 侧边栏品牌区与柱状图横轴标签存在局部截断

## 3. 本轮已完成修复与脚手架自演进

- 回滚基线 `1fd53c9`
- 编译器种子不变量守恒修复 `scripts/compose-from-blueprint.mjs`
  - 新增 `reconcileSeedRecordInvariants`，联动约束计划数与合格数满足 `0 < good <= planned` 且 `planned >= 50`，并实时重算 `yieldRatePct` 达成 `12/12` 精确匹配
  - 强制校验 `min* < max*` 与 `lower* < upper*` 严格区间不变量，达成 `12/12` 行满足 `minTempC < maxTempC`
- H5 语义化记录标题升级 `apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx`
  - 升级 `getRecordTitle`，优先解析 `*Title` `*Subject` `*Topic` `*Summary` 以及非人名类 `*Name` 字段
  - 对 `待办` 副标题与实体标签重复时进行去重显示
- PC 首页全量 RBAC 数据过滤 `apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx`
  - 新增 `canRoleViewEntity`，并按当前激活角色统一过滤 `/dashboard` 的 KPI 卡片、柱状图、状态分布图与 `待我审批` 表格
  - `coldchain_ops` 实机验证结果为 `totalRecords=60`、`pendingKpi=0`、`modulesKpi=6`、`0` 条未授权行
- 修复后全量验证结果
  - `npm run verify` 输出 `ALL 17 GATES PASSED`
  - 重新实例化、PC `next build`、H5 `tsc && vite build` 与 Playwright 实机取证全部退出码 `0`

## 4. 遗留开放缺口与后续带入

### 建议增强
1. 维度 5 种子标题与规格文案进一步行业化，清除通用中性标题与五金规格模板，如 `100双/盒` `M8×30mm`
2. 维度 6 `StepWizard` 数字输入框在输入或失焦时即时钳制负数，避免 DOM 保留 `-50`
3. 维度 4 与 9 数值字段补齐单位格式化展示，例如将 `成品收率百分数` 规范为含 `%` 的清晰呈现
4. 维度 9 侧边栏品牌区与首页柱状图横轴标签防截断优化
5. 维度 1 与 7 首页柱状图各实体条数差异化以及泳道看板卡片拖拽流转状态

## 5. 产物与可追溯链接

- 蓝图文件 `overnight-lab/blueprints/biopharma-gmp-release.blueprint.json`
- 实验台账 `overnight-lab/ledger.json`
- 缺口池 `overnight-lab/gaps-backlog.md`
- 演进路线图 `overnight-lab/ROADMAP.md`

## 6. 下一轮计划 Round 11 深度压测方向

- 阶段定位 Stage 4 第二轮深度压测，持续收口拟真度与交互细节缺陷
- 重点验证目标
  - 根治通用中性种子标题与硬件规格残留，强化行业词典消费优先级
  - 落地 `StepWizard` 数字输入框负数即时钳制与数值单位格式化输出
  - 修复侧边栏品牌区与首页柱状图横轴标签截断问题
  - 保持零手改首次构建 `PASS`、跨字段算术守恒、`ALL 17 GATES PASSED` 与零 React Hydration `#418` 稳定基线
