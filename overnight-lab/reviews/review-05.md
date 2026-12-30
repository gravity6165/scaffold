# Stage Review 05 — Rounds 13–15 阶段复盘与定期瘦身插件体检

- **复盘日期**：`2026-12-29`
- **覆盖轮次**：`round-13`（航空机务 `aviation-mro-fleet`，`9.1/10`）、`round-14`（乳制品冷链 `coldchain-dairy-erp`，`9.2/10`）、`round-15`（电网变电站 `power-grid-substation-eam`，`9.2/10`）

## 1. 已覆盖业务类型统计

- **累计完成轮次**：`15` 轮，**连续 `13` 轮零手改首次构建全通**（Round 03–15）。
- **系统家族覆盖**：`9 / 9` 全部覆盖并进入跨系统极复杂深度压测（本阶段新增 `EAM/CMMS/QMS`、`ERP/QMS/WMS`、`EAM/BI预警/OA` 复合场景）。
- **已覆盖行业数**：`15` 个不重复行业（汽车零部件、建筑总包、跨境贸易、电商冷链、医疗器械、新能源场站、连锁零售、智能硬件、综合商业集团、生物医药 GMP、半导体晶圆、海运港口、民航机务、乳制品冷链、电力电网变电站）。
- **得分演进**：`5.0 → 5.0 → 6.2 → 7.8 → 8.3 → 8.5 → 8.2 → 8.4 → 8.8 → 8.5 → 待验证(R11) → 9.0 → 9.1 → 9.2 → 9.2`。

## 2. 本阶段高频缺口 Top 5 与收敛情况

1. **双端数值单位后缀缺失与死代码函数（维度 4/9/10）** — 已在 Round 14 根治（`surfaceHelpers.ts` 唯一 `splitNumericUnitLabel` + `formatFieldCellValue`，PC/H5 同步接线，Round 15 跨行业实机泛化验证 `2℃`/`6℃`）。
2. **历史遗留零引用脚本堆积（维度 12）** — 已在 Round 13 安全清理 `scripts/generate-instance-plan.mjs`（`-157` 行），本阶段全仓脚本由 `41` 降至 `40`。
3. **跨行业种子串味与负数边界（维度 5/6）** — Round 11–15 连续 5 轮实现 `0` 五金/产后/跨行业种子串味与 `0` 原始 camelCase 泄漏。
4. **首页柱状图各实体条数分布趋同（维度 1/7）** — 建议增强，转入 Stage 6 优先优化。
5. **看板拖拽流转与多实体批量操作（维度 7）** — 建议增强，转入 Stage 6 深化。

## 3. 脚手架能力成熟度画像（12 维）

| 能力维度 | 阶段评分 | 现状摘要 |
| --- | --- | --- |
| 1. 蓝图 Schema 表达力 | 9.2 / 10 | `tree`/`1:N`/`1:N:M`/看板/向导全覆盖，v2.1 校验拦截精准 |
| 2. 原型分发与路由准确度 | 9.3 / 10 | 37 PC / 44 H5 母版映射全通，零手改路由生成稳定 |
| 3. 状态机与权限闭环 | 9.4 / 10 | 全路由 RBAC 守卫、非草稿锁、终态锁、/dashboard 全量权限隔离 |
| 4. 字段中文与文案预算 | 9.4 / 10 | 100% 中文标签 + Round 14 双端数值单位（`℃`/`%`/`元`/`万元`）格式化 |
| 5. 种子数据真实度 | 9.2 / 10 | 算术不变量 + 区间不变量 + `0` 跨行业串味 |
| 6. 主从子表与复杂表单 | 9.0 / 10 | 非负即时钳制 + 向导顺序跳步拦截已固化 |
| 7. 批量聚合与看板流转 | 8.3 / 10 | 看板展示完整，待补充拖拽/快捷流转体验 |
| 8. 附件取证与扫码防错 | 9.1 / 10 | 持久化附件上传与 `重置数据` 同步清空已验证 |
| 9. PC 端 UI 卫生与密度 | 9.5 / 10 | 100% 通过 Gates A-Q + P10-P12，`0` 水平溢出 |
| 10. H5 移动端体验与对齐 | 9.4 / 10 | 纯手机画布 + `390×844` 4 底栏 + `1280×900` 外框重置全链路 `0` 报错 |
| 11. 编译产物与类型安全 | 9.6 / 10 | 连续 13 轮零手改首次构建全通，`317` 文件零注释 |
| 12. 自动化回归与可观测性 | 9.5 / 10 | `ALL 26 GATES PASSED` + 虚拟源真实 Chromium 探针常态化 |

## 4. 满 3 轮定期瘦身插件体检（Lean Plugin）

### (a) 死代码、重复代码与重叠校验脚本扫描（`fallow:audit` 思路）
- **脚本总数**：`scripts/*.mjs` 共 `40` 个（较 `review-04` 减少 1 个已清理死脚本 `generate-instance-plan.mjs`）。
- **零代码引用候选（仅 4 个）**：
  - `scripts/build-preview-hub.mjs`（88 行）：Cloudflare 预览中心构建器，独立 CLI 入口，**保留**。
  - `scripts/select-template.mjs`（164 行）：经全仓核查被 `.specify/memory/constitution.md` 与 `specs/002-template-selection-workflow/spec.md` 显式引用，**保留**。
  - `scripts/compile-crud-pages.mjs`（116 行）与 `scripts/scaffold-page.mjs`（218 行）：仅在历史单页生成工作流中使用，未挂入 `package.json` 或 `run-verify-gate.mjs`，列为下一阶段人工确认后可归档候选。
- **本阶段消除的重复代码**：Round 14 清除了 `UniversalSurfaceEngine.tsx` 与 `surfaceHelpers.ts` 中重复的 `splitNumericUnitLabel` 正则定义，统一收口至 `surfaceHelpers.ts` 单一实现。

### (b) `/reflect` → `/correct` → `/no-prose` 减法审查
- **Reflect（本阶段复盘）**：Round 14 首次重构 `splitNumericUnitLabel` 时触发 `verify-p2-polish-gates.mjs` 静态正则守卫，验证了机器门禁对关键能力的强保护；同时暴露出文档规则无需重复描述已由 `verify-p2-polish-gates`、`verify-batch3-h5` 与 `verify-no-comments` 100% 强制执行的具体细节。
- **Correct（左移与固化）**：数值单位格式化已下沉到 `surfaceHelpers.ts` 与双端运行时组件，并在 `coldchain-dairy-erp` 与 `power-grid-substation-eam` 两套独立行业上均通过真实浏览器 DOM 校验。
- **No-Prose（规则文档瘦身状态）**：
  - `AGENTS.md` 保持 **48 行**（高密度硬规则索引，无冗余长篇说教）。
  - `REVIEW.md` 保持 **101 行**（已收敛，无膨胀）。
  - 结论：当前规则文档处于精简健康区间，无需额外增删条款，继续严控 `AGENTS.md <= 60 行`。

## 5. 下阶段（Stage 6：Rounds 16–18）重点攻克方向

1. **首页柱状图实体数据量差异化**：让不同业务实体按业务量级生成自然分布的记录数，提升 `/dashboard` 可视化说服力。
2. **看板单卡快捷状态流转与多实体批量操作**：提升中后台高频批处理真实交互深度。
3. **继续核查并归档零引用历史脚本**（`compile-crud-pages.mjs` / `scaffold-page.mjs`），保持脚手架轻量化。
