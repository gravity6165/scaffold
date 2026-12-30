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

## 已修复归档 Round 11

- `[R11-FIXED][台账维度5]` 清理 `scripts/lib/compose-seed-compiler.mjs` 中 `erpSpecs` 的跨行业五金/劳保规格残留（`100双/盒`、`M8×30mm`、`DN25标准型` 替换为通用中性规格），`semiconductor-fab-yield` 重新实例化泄漏由 `16` 降至 `0`。
- `[R11-FIXED][台账维度6]` 在 `apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx` 的数字输入处增加非负即时钳制与 `min={0}`（保留温差/偏移等允许负数语义）。
- `[R11-VERIFIED][台账维度11/12]` `npm run verify` 输出 `ALL 26 GATES PASSED`（退出码 `0`），实例 PC `14` 页与 H5 `1775` 模块重建退出码均为 `0`；实例专属 Chromium 走查因沙箱拦截 `127.0.0.1` 诚实标注为 `待验证`。

## 已修复归档 Round 12 与 Stage Review 04

- `[R12-VERIFIED][台账维度5/10/11/12]` 智慧港口多式联运 `maritime-port-tms` 连续第 10 轮零手改首次构建全通（`227ms`），使用虚拟源 `mountVirtualOrigin` 完成 PC `1440×900` 9/9 路由、H5 `390×844` 四底栏与 `1280×900` 外框 `重置数据` 实机验证，全部 `0` 报错、`0` 溢出、`0` 五金串味，得分 `9.0 / 10`。
- `[R12-FUSE-PROVEN][台账维度10/12]` 实测纯手机画布红线与回滚保险丝：误注屏内重置按钮被 `verify-batch3-h5` 与 `verify-h5-ui-hygiene` 即时拦截，自动回滚至 `49d0207` 后 `npm run verify` 输出 `ALL 26 GATES PASSED`。
- `[REVIEW-04][定期瘦身插件]` 完成 `review-04.md`：`scripts/*.mjs` 全量扫描识别 `9` 个孤立/辅助脚本候选，`AGENTS.md`（48 行）与 `REVIEW.md`（101 行）完成 `/reflect` → `/correct` → `/no-prose` 减法清单梳理。

## 已修复归档 Round 13

- `[R13-LEAN][台账维度12]` 按 `review-04.md` 瘦身清单核查引用后，安全删除全仓零引用的旧脚本 `scripts/generate-instance-plan.mjs`，全量 `npm run verify` 保持 `ALL 26 GATES PASSED`（`317` 文件零注释）。
- `[R13-VERIFIED][台账维度10/11/12]` 航空机务定检 `aviation-mro-fleet` 连续第 11 轮零手改首次构建全通（`202ms`），PC `1440×900` 9/9 路由 + PC 重置 + H5 `390×844` 4/4 底栏 + H5 `1280×900` 重置全链路 0 报错、0 溢出、0 串味，得分 `9.1 / 10`。

## 已修复归档 Round 14

- `[R14-FIXED][台账维度4/9/10]` 统一双端数值单位后缀格式化：在 `apps/pc-admin/src/components/runtime/surfaceHelpers.ts` 去重并增强 `splitNumericUnitLabel`（支持 `℃`/`%`/`元`/`万元`）与新增 `formatFieldCellValue`，在 `UniversalSurfaceEngine.tsx`（表格、详情、1:N:M、向导、看板）与 `UniversalMobileEngine.tsx`（L3 详情与子表）全量接线，实机浏览器验证温度列由 `2`/`6` 升级为 `2℃`/`6℃`。
- `[R14-VERIFIED][台账维度10/11/12]` 乳制品冷链品控 `coldchain-dairy-erp` 连续第 12 轮零手改首次构建全通（`179ms`），全量 `npm run verify` 输出 `ALL 26 GATES PASSED`（`317` 文件零注释），PC `1440×900` 9/9 路由 + PC 重置 + H5 `390×844` 4/4 底栏 + H5 `1280×900` 外框重置全链路 `0` 报错、`0` 溢出，得分 `9.2 / 10`。

## 已修复归档 Round 15 与 Stage Review 05

- `[R15-VERIFIED][台账维度4/9/10/11/12]` 智能电网变电站 `power-grid-substation-eam` 连续第 13 轮零手改首次构建全通（`224ms`），Round 14 双端数值单位格式化跨行业自动泛化（`2℃`/`6℃`），PC `1440×900` 9/9 路由 + PC 重置 + H5 `390×844` 4/4 底栏 + H5 `1280×900` 外框重置全链路 `0` 报错、`0` 溢出，得分 `9.2 / 10`。
- `[REVIEW-05][定期瘦身插件]` 完成 `review-05.md`：全仓脚本收敛至 `40` 个，核查 `select-template.mjs` 被 spec 显式引用予以保留，`AGENTS.md`（48 行）与 `REVIEW.md`（101 行）保持精简无膨胀。

## 已修复归档 Round 16

- `[R16-FIXED][台账维度11/12]` 根治主干 `dom:pc:/` 跨时段水合报错 `React #418`：将 `apps/pc-admin/src/app/(admin)/templates/dashboard-workbench/page.tsx` 的 `getGreeting()` 改为初始确定值 `'您好'` + 挂载后 `useEffect` 更新，重建主干 `70/70` 静态页后 `npm run verify` 恢复 **`ALL 26 GATES PASSED`**（`CRITIC static=14/14, liveDom=5/5`）。
- `[R16-VERIFIED][台账维度4/9/10/11/12]` 城市轨交车辆段 `rail-transit-ops-cmms` 连续第 14 轮零手改首次构建全通（`174ms`），PC `1440×900` 9/9 路由 + PC 重置 + H5 `390×844` 4/4 底栏 + H5 `1280×900` 外框重置全链路 `0` 报错、`0` 溢出、`2℃`/`6℃` 自动泛化，得分 `9.3 / 10`。

## 已修复归档 Round 17

- `[R17-FIXED][台账维度1/5/7]` 升级 `scripts/lib/compose-seed-compiler.mjs`，将固定 `rowCount = 12` 升级为按主档/流转单据分层的确定性差异化记录数（实测 7 实体分布 `10/13/11/16/12/18/14`），消除首页柱状图等高失真，且保持 `verify-blueprint-compiler` 100% 幂等与 `ALL 26 GATES PASSED`。
- `[R17-VERIFIED][台账维度4/9/10/11/12]` 智慧矿山安全调度 `mining-smart-safety-mes` 连续第 15 轮零手改首次构建全通（`202ms`），PC `1440×900` 9/9 路由 + PC 重置 + H5 `390×844` 4/4 底栏 + H5 `1280×900` 外框重置全链路 `0` 报错、`0` 溢出，得分 `9.4 / 10`。

## 已修复归档 Round 18 与 Stage Review 06

- `[R18-VERIFIED][台账维度1/4/5/9/10/11/12]` 三甲医院设备与 SPD `hospital-medical-spd-eam` 连续第 16 轮零手改首次构建全通（`265ms`），全量 `npm run verify` 输出 **`ALL 26 GATES PASSED`**（`21` 份蓝图唯一性通过、`317` 文件零注释），PC `1440×900` 9/9 路由 + PC 重置 + H5 `390×844` 4/4 底栏 + H5 `1280×900` 外框重置全链路 `0` 报错、`0` 溢出，得分 `9.4 / 10`。
- `[REVIEW-06][定期瘦身插件]` 完成 `review-06.md`：核查全仓 `40/40` 个 `scripts/*.mjs` 均为有效引用（`0` 死脚本残留），`AGENTS.md`（48 行）与 `REVIEW.md`（101 行）零膨胀。

## 已修复归档 Round 19

- `[R19-VERIFIED][台账维度1/4/5/7/9/10/11/12]` 连锁餐饮央厨食安与冷链配送 `central-kitchen-food-safety` 连续第 17 轮零手改首次构建全通（`265ms`），全量 `npm run verify` 输出 **`ALL 26 GATES PASSED`**（`22` 份蓝图唯一性通过、`317` 文件零注释、`CRITIC static=14/14 liveDom=5/5`），PC `1440×900` 9/9 路由（`2℃`/`6℃` 生效）+ PC 重置 + H5 `390×844` 4/4 底栏 + H5 `1280×900` 外框重置全链路 `0` 报错、`0` 溢出，核查确认看板 `kanbanNode` 已原生支持 RBAC 快捷流转按钮，得分 `9.4 / 10`。

## 已修复归档 Round 20

- `[R20-FIXED][台账维度5]` 升级 `scripts/lib/compose-seed-compiler.mjs` 标题字段池映射，优先消费 `seedDictionary.deviationEvents` / `capaActions` / `actions` / `events` / `claims`，根治新行业 `*Title` 字段（如 `claimTitle`/`clearanceTitle`）回退通用办公套话（`季度经营协同推进任务`/`核心流程优化核查单`）的问题，复核实机通用套话回退降至 `0`。
- `[R20-VERIFIED][台账维度3/4/5/9/10/11/12]` 跨境电商海外仓关务与退货 RMA `overseas-warehouse-rma` 连续第 18 轮零手改首次构建全通（重实例 `179ms`），全量 `npm run verify` 输出 **`ALL 26 GATES PASSED`**（`23` 份蓝图唯一性通过、`317` 文件零注释），PC `1440×900` 9/9 路由 + RBAC 切角拦截 + PC 重置 + H5 `390×844` 4/4 底栏 + H5 `1280×900` 外框重置全链路 `0` 报错、`0` 溢出，得分提升至 `9.5 / 10`。

## 已修复归档 Round 21 与 Stage Review 07

- `[R21-VERIFIED][台账维度3/4/5/9/10/11/12]` 化工园区危化品储罐与环保联控 `chemical-park-hazmat-eam` 连续第 19 轮零手改首次构建全通（`246ms`），全量 `npm run verify` 输出 **`ALL 26 GATES PASSED`**（`24` 份蓝图唯一性通过、`317` 文件零注释），Round 20 标题池升级跨行业泛化达成 `0` 通用套话回退，PC `1440×900` 9/9 路由 + 双路由 RBAC 拦截 + PC 重置 + H5 `390×844` 4/4 底栏 + H5 `1280×900` 外框重置全链路 `0` 报错、`0` 溢出，得分 `9.5 / 10`。
- `[REVIEW-07][定期瘦身插件]` 完成 `review-07.md`：核查 `40` 个脚本无新增死校验脚本，`AGENTS.md`（49 行）与 `REVIEW.md`（102 行）保持精简，并按 `/no-prose` 减法审查清理下方 3 条已被 Round 11/17/20 彻底修复的过期建议增强条目。

## 已修复归档 Round 22

- `[R22-VERIFIED][台账维度3/4/5/9/10/11/12]` 农牧渔业智慧养殖与屠宰冷链溯源 `smart-aquaculture-traceability` 连续第 20 轮零手改首次构建全通（`241ms`），全量 `npm run verify` 输出 **`ALL 26 GATES PASSED`**（`25` 份蓝图唯一性通过、`317` 文件零注释），PC `1440×900` 9/9 路由（`0` 通用套话、`℃` 自动泛化）+ 双路由 RBAC 拦截 + PC 重置 + H5 `390×844` 4/4 底栏 + H5 `1280×900` 外框重置全链路 `0` 报错、`0` 溢出，得分 `9.5 / 10`。

## 已修复归档 Round 23

- `[R23-VERIFIED][台账维度3/4/5/9/10/11/12]` 文旅景区票务演艺与客流应急调度 `scenic-park-crowd-ops` 连续第 21 轮零手改首次构建全通（`267ms`），全量 `npm run verify` 输出 **`ALL 26 GATES PASSED`**（`26` 份蓝图唯一性通过、`317` 文件零注释），PC `1440×900` 9/9 路由（`0` 通用套话、`℃`/`元` 自动泛化）+ 双路由 RBAC 拦截 + PC 重置 + H5 `390×844` 4/4 底栏 + H5 `1280×900` 外框重置全链路 `0` 报错、`0` 溢出，得分 `9.5 / 10`。

## 已修复归档 Round 24 与 Stage Review 08

- `[R24-VERIFIED][台账维度3/4/5/9/10/11/12]` 高校大型科研仪器共享与危化试剂管理 `university-lab-equip-reagent` 连续第 22 轮零手改首次构建全通（`209ms`），全量 `npm run verify` 输出 **`ALL 26 GATES PASSED`**（`27` 份蓝图唯一性通过、`317` 文件零注释），PC `1440×900` 9/9 路由（`0` 通用套话、`℃` 自动泛化）+ 双路由 RBAC 拦截（`/approvals` 与 `/instrument-calib-releases`）+ PC 重置 + H5 `390×844` 4/4 底栏 + H5 `1280×900` 外框重置全链路 `0` 报错、`0` 溢出，得分 `9.5 / 10`。
- `[REVIEW-08][定期瘦身插件]` 完成 `review-08.md`：扫描 `40` 个顶层脚本与 `2` 个 lib 模块确认 `0` 死校验脚本与 `0` 注释漂移，`AGENTS.md`（49 行）与 `REVIEW.md`（102 行）连续 4 个 Stage 零膨胀。

## 已修复归档 Round 25

- `[R25-VERIFIED][台账维度3/4/5/9/10/11/12]` 水利枢纽大坝安全监测与闸门防汛调度 `hydro-dam-flood-dispatch` 连续第 23 轮零手改首次构建全通（`171ms`），全量 `npm run verify` 输出 **`ALL 26 GATES PASSED`**（`28` 份蓝图唯一性通过、`317` 文件零注释），PC `1440×900` 9/9 路由（`0` 通用套话、`℃` 与 `元` 双单位自动泛化）+ 双路由 RBAC 拦截（`/approvals` 与 `/sluice-discharge-orders`）+ PC 重置 + H5 `390×844` 4/4 底栏 + H5 `1280×900` 外框重置全链路 `0` 报错、`0` 溢出，得分 `9.5 / 10`。

## 已修复归档 Round 26

- `[R26-VERIFIED][台账维度3/4/5/9/10/11/12]` 供应链金融保理与动产质押风控 `supply-chain-factoring-risk` 连续第 24 轮零手改首次构建全通（`226ms`），全量 `npm run verify` 输出 **`ALL 26 GATES PASSED`**（`29` 份蓝图唯一性通过、`317` 文件零注释），PC `1440×900` 9/9 路由（`0` 通用套话、`℃` 与 `元` 双单位自动泛化）+ 双路由 RBAC 拦截（`/approvals` 与 `/factoring-disburse-orders`）+ PC 重置 + H5 `390×844` 4/4 底栏 + H5 `1280×900` 外框重置全链路 `0` 报错、`0` 溢出，得分 `9.5 / 10`。

## 已修复归档 Round 27 与 Stage Review 09

- `[R27-VERIFIED][台账维度3/4/5/9/10/11/12]` 大型国际会展场馆搭建与特装安全 `expo-venue-booth-safety` 连续第 25 轮零手改首次构建全通（`336ms`），全量 `npm run verify` 输出 **`ALL 26 GATES PASSED`**（`30` 份蓝图唯一性里程碑通过、`317` 文件零注释），PC `1440×900` 9/9 路由（`0` 通用套话、`℃` 与 `元` 双单位自动泛化）+ 双路由 RBAC 拦截（`/approvals` 与 `/booth-construct-permits`）+ PC 重置 + H5 `390×844` 4/4 底栏 + H5 `1280×900` 外框重置全链路 `0` 报错、`0` 溢出，得分 `9.5 / 10`。
- `[REVIEW-09][定期瘦身插件]` 完成 `review-09.md`：扫描 `40` 个顶层脚本与 `2` 个 lib 模块确认 `0` 死校验脚本与 `0` 注释漂移，`AGENTS.md`（49 行）与 `REVIEW.md`（102 行）连续 5 个 Stage 零膨胀。

## 必须补 Stage 10 与 Round 28

<!-- 记录阻断编译、破坏闭环或严重失真的缺口 -->
- 暂无阻断性必须补项，Round 16 已根治主干 `dom:pc:/` 跨时段水合冲突。

## 建议增强

<!-- 记录体验打磨、表达力提升或效率优化建议 -->
- `[R10][维度9 侧边栏品牌与图表横轴截断]` 侧边栏长系统名与首页柱状图横轴长标签存在局部截断，可按需优化排版宽度与省略策略。
- `[R19/R21][维度7 看板拖拽与列表批量推进]` 看板卡片已支持 RBAC 快捷按钮流转，后续可按需评估拖拽交互与标准业务列表页的多选批量状态推进。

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
