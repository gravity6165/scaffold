# Round 16 Report — `rail-transit-ops-cmms`（城市轨道交通车辆段维保与行车调度平台）

## 1. 本轮目标与蓝图摘要

- **轮次编号**：`round-16`（Stage 6 首轮，满 3 轮后于 `round-18` 触发 `review-06.md` 与定期瘦身插件）
- **系统类型与行业**：`EAM/CMMS/OA` × `城市轨道交通与地铁车辆段运维`（复杂度：`极复杂`）
- **角色矩阵（4 角色）**：`occ_chief_dispatcher`（行车总调）、`depot_supervisor`（车辆段长）、`traction_engineer`（牵引检修师）、`signal_inspector`（信号巡检员）
- **蓝图路径**：`overnight-lab/blueprints/rail-transit-ops-cmms.blueprint.json`（7 实体：3 主档含树形 `metro_line_depot_tree` + 4 核心流转单据含故障扣修看板、轨行区请点施工单、架大修出库放行向导与轴温超限告警记录）
- **重点攻克项**：彻底根治 Round 15 暴露的主干 `dom:pc:/` 偶发 React `#418` 水合冲突，并验证全新轨交行业零手改双端实机闭环。

## 2. 零手改一键实例化与双端构建表现

- **脚手架原生承接**：`compose-from-blueprint.mjs` 首次编译即退出码 `0`（`15` 产物零漂移）；`npm run instantiate` 零手改一键实例化通过（升级前 `231ms`，升级后 `174ms`，`10` 个 PC 页面、`26` 个 Zone-0 锁定文件）。
- **目标级门控与双端构建**：
  - `verify-pc-ui-hygiene --target /tmp/overnight-round-16`：`PASS`（`10 pages clean, zone0=26 locked`）
  - `verify-h5-ui-hygiene --target /tmp/overnight-round-16`：`PASS`（`H1-H26 clean, App.tsx=231 lines`）
  - `verify-archetype-intelligence --target /tmp/overnight-round-16 --strict`：`PASS`（`3 blueprints, 0 warnings`）
  - PC `next build`：`14/14` 静态页面构建通过（退出码 `0`）
  - H5 `tsc --noEmit && vite build`：`1775` 模块构建通过（退出码 `0`）

## 3. 探索性测试与红队攻击（审查轮次 1/3）

- **真实浏览器探针（`mountVirtualOrigin` 虚拟源 `http://pc.local` / `http://h5.local`）**：
  - **PC `1440×900` 9/9 路由走查**：`/dashboard`、`/approvals`、`/master/metro-line-depot-trees`、`/master/traction-part-catalogs`、`/master/axle-temp-thresholds`、`/train-fault-dispatches`、`/night-window-permits`、`/overhaul-release-plans`、`/axle-overheat-alarms` 全部 `0` console error、`0` pageerror、`0` 水平溢出、`0` 原始 camelCase、`0` 跨行业串味。
  - **双端单位格式化泛化**：`/master/axle-temp-thresholds` 自动显示 `2℃`/`6℃`，`/axle-overheat-alarms` 自动显示 `2℃`。
  - **H5 `390×844` + `1280×900` 走查**：`工作台`、`待办`、`消息`、`我的` 4 底栏全部 `0` 报错、`0` 溢出；PC 与 H5 外框 `重置数据`（`bundle-reset-btn`）均点击通过且 `0` 报错。
- **红队根因定位（主干 Medium/High 级水合缺陷，第 1 轮即根治清零）**：
  - 定位 Round 15 主干 `dom:pc:/` `React #418 (text)` 报错根因：`apps/pc-admin/src/app/(admin)/templates/dashboard-workbench/page.tsx:143,171` 在组件渲染阶段同步调用 `new Date().getHours()` 返回 `'上午好'` / `'下午好'`，导致下午构建的静态 HTML 在凌晨/上午客户端水合时文本不一致。
- **本轮综合评分**：**`9.3 / 10`**（连续第 14 轮零手改首次构建全通；主干 26 项全量门禁重新 100% 全绿）。

## 4. 12 维缺口映射与带回滚保险丝的脚手架升级

- **回滚基线**：`89f381b`（工作区干净）。
- **必须补（本轮已根治）**：
  - `[维度 11/12]` 修复 `apps/pc-admin/src/app/(admin)/templates/dashboard-workbench/page.tsx`：将 `greeting` 初始状态改为 SSR/客户端一致的 `'您好'`，并在挂载后通过 `useEffect(() => { setGreeting(getGreeting()); }, [])` 更新时段问候语（零注释）。
  - 重建主干 `apps/pc-admin`（`70/70` 静态页导出通过）并执行全量 `npm run verify`：输出 **`ALL 26 GATES PASSED`**（`CRITIC BASELINE PASS: static=14/14, liveDom=5/5`，`dom:pc:/` 彻底消除 `#418`，未触发回滚）。
- **建议增强（延续至 Round 17）**：首页柱状图各业务实体样本条数差异化与看板单卡快捷状态流转。

## 5. 证据交卷表（Evidence Receipt）

| 检查项 | 真实命令 | 退出码 | 关键结果摘要 |
| --- | --- | --- | --- |
| 蓝图编译验证 | `node scripts/compose-from-blueprint.mjs overnight-lab/blueprints/rail-transit-ops-cmms.blueprint.json --out /tmp/r16-compose-check` | `0` | `ok: true`, `blueprintId: rail-transit-ops-cmms`, `15` 个产物编译零漂移 |
| 零手改一键实例化（升级后） | `npm run instantiate -- --blueprint overnight-lab/blueprints/rail-transit-ops-cmms.blueprint.json --out /tmp/overnight-round-16` | `0` | `ok: true`, `10` PC 页, `26` Zone-0 锁定, `174ms` |
| 实例目标级门控 | `node scripts/verify-pc-ui-hygiene.mjs --target /tmp/overnight-round-16 && node scripts/verify-h5-ui-hygiene.mjs --target /tmp/overnight-round-16 && node scripts/verify-archetype-intelligence.mjs --target /tmp/overnight-round-16 --strict` | `0` | PC 10 页全清、H5 H1-H26 全清、母版智能门控 `0 warnings` |
| 主干 PC 重建 + 全量硬门禁 | `npm --prefix apps/pc-admin run build && npm run verify` | `0` | 主干 `70/70` 静态页导出通过；`ALL 26 GATES PASSED`（`CRITIC static=14/14 liveDom=5/5`, `verify-no-comments 317 files clean`） |
| 实例双端生产构建（升级后） | `npm --prefix /tmp/overnight-round-16/apps/pc-admin run build && npm --prefix /tmp/overnight-round-16/apps/h5-mobile run build` | `0` | PC `14/14` 静态页、H5 `1775` 模块构建通过 |
| 双端实机浏览器验证（PC + H5 `390×844` + Reset Data） | `node /tmp/r16-probe.mjs` | `0` | PC `1440×900` 9/9 路由 `0` 报错/`0` 溢出/`2℃` & `6℃` 生效 + PC 重置通过；H5 `390×844` 4/4 底栏 `0` 报错/`0` 溢出 + `1280×900` 外框 `重置数据` 通过 |

## 6. 下一轮建议（Round 17）

- 下一轮 `round-17` 建议选取新行业极复杂组合（如 `医药器械临床试验 CTMS / 医院大型医疗设备运维` 或 `矿山智慧安全调度`），重点攻克首页柱状图各业务实体记录条数差异化（替代均等条数）与看板卡片快捷状态流转体验。
