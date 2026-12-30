# Round 11 半导体晶圆良率与特气预警平台

## 1. 本轮概览
- 轮次编号：`round-11`（Stage 4 第二轮深度压测）
- 业务实例：`semiconductor-fab-yield`（半导体晶圆良率与特气预警平台）
- 系统类型 / 行业 / 复杂度：`MES/QMS/BI预警` / `半导体晶圆制造与特种气体管理` / `极复杂`
- 角色矩阵（4 角色）：`fab_director`（厂务总监）、`yield_engineer`（良率工程师）、`gas_safety_officer`（特气安全员）、`equipment_tech`（设备技术员）
- 回滚基线 Commit：`b17d8eebf3b543b27937fd0eaea3e3db641c62bf`（保留未追踪 `.github/` 不动）
- 蓝图路径：`overnight-lab/blueprints/semiconductor-fab-yield.blueprint.json`
- 审查与修复轮次：`1 / 3`（命中 2 个 Medium 根因缺陷并一次修复收尾，未触发回滚）

## 2. 量化评分与质量基线（防跳步证据交卷表）
| 检查项 | 真实命令 | 退出码 | 关键结果摘要 | 状态 |
| --- | --- | --- | --- | --- |
| 蓝图编译验证 | `node scripts/compose-from-blueprint.mjs --blueprint overnight-lab/blueprints/semiconductor-fab-yield.blueprint.json --out /tmp/compose-r11-check` | `0` | 初稿因缺 `shortName` 拦下 7 条报错，补齐 4 字简称后一次通过（`blueprintSha256=28627c78...`） | 已通过 |
| 零手改实例化 | `npm run instantiate -- --blueprint overnight-lab/blueprints/semiconductor-fab-yield.blueprint.json --out /tmp/overnight-round-11` | `0` | `10` 个 PC 页面、`26` 个 Zone-0 锁文件、修复前后耗时 `207ms` / `197ms` | 已通过 |
| PC UI 卫生门控 | `node scripts/verify-pc-ui-hygiene.mjs --target /tmp/overnight-round-11` | `0` | `AntD v5/v6 32px/14px/8px, official shadcn/ui, DataTable, Gates A-Q + P10-P12, 10 pages clean, zone0=26 locked` | 已通过 |
| H5 UI 卫生门控 | `node scripts/verify-h5-ui-hygiene.mjs --target /tmp/overnight-round-11` | `0` | `H1-H26 clean, targets=61, capabilities=11, App.tsx=231 lines, zone0=26 locked` | 已通过 |
| 母版分发对称门控 | `node scripts/verify-archetype-runtime-parity.mjs --strict` | `0` | `PC 37/37 mapped & 4 call sites, H5 44/44 mapped & 2+2 call sites` | 已通过 |
| 脚手架全量门禁 | `npm run verify` | `0` | `ALL 26 GATES PASSED`（含 `verify-no-comments 318 files clean`、`verify-interaction-keyframes 3/3`、`CRITIC BASELINE static=14/14, liveDom=5/5`） | 已通过 |
| 实例 PC 构建 | `cd /tmp/overnight-round-11/apps/pc-admin && npx next build` | `0` | 修复前 `14/14` 静态路由构建成功；修复后重建 `REBUILD_PC_EXIT=0` | 已通过 |
| 实例 H5 构建 | `cd /tmp/overnight-round-11/apps/h5-mobile && npx tsc --noEmit && npx vite build` | `0` | `1775 modules transformed`；修复后重建 `REBUILD_H5_EXIT=0` | 已通过 |
| 种子串味审计（先红后绿） | 扫描 `/tmp/overnight-round-11/apps/pc-admin/src/generated/mockSeed.gen.ts` | `0` | 修复前 `100双/盒` `8` 处、`M8×30mm` `8` 处；修复后全部清零 `{'100双/盒': 0, 'M8×30mm': 0, 'DN25标准型': 0, '备注说明已核实': 0}` | 已通过 |
| 实例专属双端实机走查（PC 1440×900 + H5 390×844、Reset Data） | `node /tmp/r11-probe.mjs` | `1` | 沙箱无头 Chromium 对 `http://127.0.0.1:34933/dashboard` 报 `net::ERR_BLOCKED_BY_ADMINISTRATOR`，未绕过实测 | 待验证 |

- 综合评分：暂评 **待实机复核（静态/门禁 26/26 全绿，不虚报实机分数）**。

## 3. 本轮已完成修复与脚手架自演进
1. **`[R11-FIXED][维度5 行业专属种子规格]`** `scripts/lib/compose-seed-compiler.mjs:190`：将 `DEFAULT_SEED_POOLS.erpSpecs` 中会跨行业串味的五金/劳保规格模板（`500g/瓶`、`100双/盒`、`25mm×50m`、`DN25标准型`、`M8×30mm`、`600×400×280mm`）替换为通用中性规格（`标准规格A`、`标准规格B`、`通用型S`、`通用型M`、`通用型L`、`常规套装`）。重新实例化后 `semiconductor-fab-yield` 种子泄漏从 `16` 处降至 `0` 处。
2. **`[R11-FIXED][维度6 表单负数即时钳制]`** `apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx`：在 `field.type === 'number'` 渲染处增加 `allowNegative = /temp|delta|offset|variance|diff|adjust|change/i.test(field.key)` 判断，非负业务数值输入自动附带 `min={0}` 并在 `onChange` 中即时钳制负数归零。

## 4. 遗留开放缺口与后续带入
### 必须补
- `[R11][维度12 实机环境复核]` 本轮新建实例 `/tmp/overnight-round-11` 的 PC 1440×900 与 H5 390×844 + Reset Data 动态走查因沙箱 Chromium `ERR_BLOCKED_BY_ADMINISTRATOR` 拦截 `127.0.0.1`，需在可访问本地环回的运行环境中补跑并附截图回执。
### 建议增强
- `[R08/R09/R10/R11][维度4/9 数值单位格式化]` `surfaceManifest.gen.ts` 中 `yieldRatePct` 标签仍为 `成品收率百分数`，建议补齐 `%` 后缀与金额空格格式。
- `[R10/R11][维度9 侧边栏品牌与图表横轴截断]` 待实机浏览器环境可用后核查并治理局部截断。
- `[R02–R11][维度1/7 首页图表差异化与看板拖拽]` 首页柱状图各实体条数差异化与看板卡片拖拽流转状态。

## 5. 产物与可追溯链接
- 蓝图：`overnight-lab/blueprints/semiconductor-fab-yield.blueprint.json`
- 报告：`overnight-lab/rounds/round-11.md`
- 脚手架改动：`scripts/lib/compose-seed-compiler.mjs`、`apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx`
- 实例化产物：`/tmp/overnight-round-11`（PC 14 静态页、H5 1775 模块）

## 6. 下一轮计划 Round 12 方向（含第 4 次阶段复盘）
- 目标：完成 R10–R12 的 Stage 4 阶段复盘 **`overnight-lab/reviews/review-04.md`**，并按新规执行「定期瘦身插件」：
  a) 死代码、重复代码、重叠校验脚本扫描；
  b) `/reflect` → `/correct` → `/no-prose` 减法审查，清理已被机器门禁覆盖或无收益的冗余提示词与过期规则。
- 业务攻克：继续收敛 `yieldRatePct` 数值单位后缀格式化、侧边栏品牌区与柱状图横轴截断，并在支持 `127.0.0.1` 的 Chromium 环境中补齐双端实机与 Reset Data 证据。
