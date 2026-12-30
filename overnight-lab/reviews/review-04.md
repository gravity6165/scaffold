# Stage Review 04 Overnight Lab 阶段复盘与定期瘦身报告

> 覆盖范围 `round-10` 至 `round-12`，汇总 Stage 4 深度压测成果、12 轮成熟度画像，并执行满 3 轮「定期瘦身插件」（死代码与重叠脚本扫描 + `/reflect` → `/correct` → `/no-prose` 减法审查）。

## 1. Stage 4 覆盖矩阵（`round-10` 至 `round-12`）

| 阶段 | 轮次 | 业务实例 | 系统家族 | 行业 | 复杂度 | 首次构建 | 综合得分 | 报告 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Stage 4 | `round-10` | `biopharma-gmp-release` | `MES/QMS` | 生物医药与无菌制剂GMP生产 | 极复杂 | 通过 `216ms` | `8.5 / 10` | `rounds/round-10.md` |
| Stage 4 | `round-11` | `semiconductor-fab-yield` | `MES/QMS/BI预警` | 半导体晶圆制造与特种气体管理 | 极复杂 | 通过 `207ms` | 待实机复核（静态 26/26 全绿） | `rounds/round-11.md` |
| Stage 4 | `round-12` | `maritime-port-tms` | `WMS/TMS/EAM` | 海运港口与集装箱多式联运 | 极复杂 | 通过 `227ms` | `9.0 / 10` | `rounds/round-12.md` |

- 累计覆盖：`12` 轮、`12` 个不重复行业，全 `9/9` 核心系统家族已覆盖完毕，并连续 `10` 轮保持零手改首次构建 `100%` 通过（实例化耗时稳定在 `156ms–227ms`）。

## 2. Stage 4 核心突破与高频缺口 Top 5

### 本阶段根治的高危共性缺口
1. **跨字段算术与区间不变量（R10）**：`reconcileSeedRecordInvariants` 彻底消灭 `goodQty > plannedQty`、收率不匹配与 `minTempC >= maxTempC` 反转区间。
2. **PC `/dashboard` 全量 RBAC 过滤（R10）**：`canRoleViewEntity` 覆盖首页 KPI、柱状图、状态图与待我审批表格。
3. **跨行业五金/劳保种子串味清零（R11）**：`compose-seed-compiler.mjs` 替换 `erpSpecs` 中的 `100双/盒`、`M8×30mm`、`DN25标准型`，R11/R12 均实现 `0` 串味。
4. **表单非负数值即时钳制（R11）**：`UniversalSurfaceEngine.tsx` 为非温差/偏移类数字输入自动注入 `min={0}` 与 `onChange` 钳制。
5. **虚拟源实机走查与回滚保险丝闭环（R12）**：用 `mountVirtualOrigin` 解决沙箱 `127.0.0.1` 拦截，且纯手机画布门禁在 20 秒内自动拦截误改并触发回滚。

### 当前高频遗留缺口 Top 5
1. `scripts/` 下存在 `9` 个未接入统一门禁或 `package.json` 的孤立/重叠脚本，维护面偏散。
2. 数值单位后缀展示格式化（如 `百分数` 未统一为 `%`、金额与单位间距）。
3. 首页柱状图各实体条数差异化与看板拖拽流转交互。
4. 侧边栏长品牌名与柱状图横轴标签在极端中文长度下的截断优化。
5. `AGENTS.md` 与 `REVIEW.md` 中部分已被 26 项机器门禁硬拦的规则仍有少量文字重复。

## 3. 脚手架 12 维能力成熟度画像（Stage 4 收官）
- **高成熟度（稳定 9/10）**：编译产物与类型安全、零手改实例化与 Zone-0 锁定、双端 UI 卫生与纯手机画布、全链路 RBAC 与终态保护、种子算术与跨行业隔离。
- **中成熟度（7.5–8.5/10）**：数值单位与排版细腻度、复杂看板拖拽与图表分布差异化、脚本资产收敛度。

## 4. 定期瘦身插件体检结果（每满 3 轮必检）

### 体检 A：死代码 / 重复代码 / 重叠校验脚本扫描（`fallow:audit` 思路）
- 扫描范围：`scripts/*.mjs` 全量 `41` 个脚本（其中 `verify-*.mjs` 共 `29` 个）。
- 接入状态：`25` 个校验脚本已由 `scripts/run-verify-gate.mjs` 统一编排（连同 Critic 共 `26` 项门禁）；其余 `4` 个 `verify-*.mjs`（`verify-blueprint-model.mjs`、`verify-browser-real.mjs`、`verify-from-base-ref.mjs`、`verify-silent.mjs`）为独立入口。
- 孤立/零引用候选清单（共 `9` 个，未被 `run-verify-gate.mjs`、`package.json` 或其他脚本引用）：
  - `scripts/build-handoff.mjs`
  - `scripts/build-preview-hub.mjs`
  - `scripts/compile-crud-pages.mjs`
  - `scripts/evals-report-tools.mjs`
  - `scripts/generate-instance-plan.mjs`
  - `scripts/scaffold-page.mjs`
  - `scripts/select-template.mjs`
  - `scripts/verify-from-base-ref.mjs`
  - `scripts/verify-silent.mjs`
- 处置建议：下一轮优先核查 `compile-crud-pages.mjs`、`scaffold-page.mjs`、`select-template.mjs` 与现有 `compose-from-blueprint.mjs` 是否功能重叠，确认无外部工作流调用后归档或清理；`verify-silent.mjs` 与 `build-handoff.mjs` 被 `AGENTS.md` 文档引用，保留或显式挂入 `package.json`。

### 体检 B：`/reflect` → `/correct` → `/no-prose` 减法审查
- 规模体检：`AGENTS.md` 当前 `48` 行（远低于 `120` 行上限，精简度良好），`REVIEW.md` 当前 `101` 行。
- `/reflect` 复盘信号：
  1. Round 11 中直接使用 `http://127.0.0.1:<port>` 在沙箱 Chromium 触发 `ERR_BLOCKED_BY_ADMINISTRATOR`；Round 12 切换为 `mountVirtualOrigin`（`http://pc.local` / `http://h5.local`）后 100% 稳定通过。
  2. Round 12 误判 H5 `390×844` 缺少重置按钮，实际这是 `verify-batch3-h5` 刻意保护的「纯手机画布」设计（重置按钮固定位于外框 `DeviceToolbar`）。
- `/correct` 固化建议：过夜探针脚本统一以 `mountVirtualOrigin` 为标准模板，且 H5 验证分双视角——`390×844` 验纯手机画布渲染与底栏流转，`1280×900` 验外框 `重置数据` 与角色切换。
- `/no-prose` 可删减冗余清单（已被机器门禁 100% 兜底，无需在多处文档重复长段描述）：
  1. `AGENTS.md` 第 25–26 行与 `REVIEW.md` 重复列举的 P10/P11/P12/H26 细节，已由 `verify-pc-ui-hygiene.mjs`、`verify-h5-ui-hygiene.mjs` 和 `verify-batch3-h5.mjs` 强制拦截，可压缩为指向门禁名的一行索引。
  2. `AGENTS.md` 中的 `verify-no-comments.mjs` / `verify-copy-wall.mjs` 说明在 `npm run verify` 输出中已自解释，无需扩展额外口头说明。

## 5. 下阶段重点攻克方向（Stage 5 / Round 13–15）
1. 执行体检 A/B 识别出的脚本去重与文档微瘦身，保持 26 项核心门禁 100% 全绿。
2. 补齐百分比与金额单位后缀格式化，并持续以全新行业极复杂蓝图压测双端体验。
