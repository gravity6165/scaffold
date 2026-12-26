# Round 08 — 智能硬件新产品研发立项与试产评审系统

## 1. 本轮概览

- **轮次**：`round-08`
- **日期**：`2026-12-25`
- **业务实例**：智能硬件新产品研发立项与试产评审系统（`hardware-plm-pms`）
- **系统类型**：`PMS/PLM`
- **所属行业**：`消费电子与智能硬件研发制造`
- **复杂度**：`复杂`
- **角色集合（4）**：`rd_director`（研发总监）、`project_manager`（项目经理）、`hardware_engineer`（硬件工程师）、`npi_quality_engineer`（试产质量工程师）
- **业务实体（7）**：
  - `bom_assembly_node`（`tree-table`）
  - `component_library_item`（`list-card-grid`）
  - `rd_project_milestone`（`scenario-kanban`）
  - `ecn_change_order`（`advanced-detail` + `attachments`）
  - `pilot_run_review`（`step-wizard`，RBAC 受限，排除 `hardware_engineer`）
  - `prototype_defect_ticket`（`list-crud` + `attachments`）
  - `compliance_cert_standard`（`list-crud`）
- **蓝图文件**：`overnight-lab/blueprints/hardware-plm-pms.blueprint.json`
- **一次性构建结果（One-Shot Build）**：**SIXTH CONSECUTIVE FIRST-TRY PASS**（连续第六轮首次尝试全通）
  - `npm run instantiate`：`186ms`，生成 `10` 个 PC 页面、`26` 个 Zone-0 锁定项
  - 3 项目标门禁 + PC `next build`（`14/14` 静态页面）+ H5 `tsc && vite build` 全部退出码 `0`，零编译错误

## 2. 量化评分与质量基线

- **综合得分**：`8.4 / 10`（较 Round 07 的 `8.2 / 10` 回升 **+0.2**；全 8 轮轨迹：`5.0 -> 5.0 -> 6.2 -> 7.8 -> 8.3 -> 8.5 -> 8.2 -> 8.4`；PC & H5 全端 `0` console errors、`0` `pageerror`s、`0` 资源加载失败、`0` 水平溢出）
- **Round 07 升级项实时回归验证通过**：
  - **ZERO React Hydration `#418` 错误**：在全部 4 个角色 × 4 个路由重载及 H5 端实现零 `#418` 水合错误。
  - **全量 PC 直接路由 RBAC 守卫通过**：`hardware_engineer` 角色下，`/pilot-run-reviews` 与 `/approvals` 在侧边栏隐藏，且直接通过 URL 访问时被正确拦截并显示 `访问受限`。
  - **H5 新建表单 100% 中文化通过**：`整机多级物料结构树` 与 `新增工程变更通知单` 全部 `10` 个字段均渲染中文标签，`0` 原始 camelCase 键名。
  - **`取证附件` 与 `StepWizard` 守卫通过**：`/ecn-change-orders` 验证 `取证附件` 页签切换 + 文件上传 + 重载持久化；`/pilot-run-reviews` 验证 `StepWizard` 顺序跳转守卫。
- **本轮新暴露并完成根因修复的问题**：
  - `obsolete` BOM 节点此前缺失中文翻译与 `TERMINAL_STATUS_SET` 终态锁定（P0：淘汰节点仍显示可点击的 `编辑` 按钮），且 `deprecated`/`released`/`analyzing`/`verifying` 未汉化。
  - H5 `待办` 列表跨实体状态标签存在冲突（如 `待总监立项审` 与 `待总监终审冻结` 互相覆盖）；H5 L3 详情页暴露了原始技术字段 `parentId`、`level`、`path`。
  - `compose-from-blueprint.mjs` 存在跨领域种子泄漏（月子中心 `28天尊享套系` 与冷链 `批次效期不足三分之二`），`month` 优先级低于 `plan`（导致 `plannedMonth` 误生成），以及 `title`/`site`/`factory` 回退为 `备注说明已核实`。

## 3. 本轮已完成修复（Scaffold Self-Evolution）

1. **状态字典、终态锁与 H5 实体作用域状态解析**：
   - 新增 `obsolete: '已淘汰'` 及 `deprecated`/`released`/`analyzing`/`verifying` 中文化映射，并将 `obsolete`/`deprecated` 加入 `TERMINAL_STATUS_SET`（修复 P0 淘汰 BOM 节点未锁 `编辑` 的缺陷）。
   - 在 H5 `待办` 实现按实体作用域隔离的状态标签查找（消除跨实体状态标签碰撞，如 `待总监立项审` vs `待总监终审冻结`）。
   - 在 H5 L3 详情页屏蔽 `parentId`/`level`/`path` 原始技术行。
2. **跨领域种子隔离与启发式规则修复**：
   - 清理 `compose-from-blueprint.mjs` 中残留的跨领域种子泄漏（移除产后 `28天尊享套系` 与冷链 `批次效期不足三分之二`）。
   - 修正 `month` 对 `plan` 的匹配优先级（确保 `plannedMonth` 生成 `"2026-12"`）。
   - 防止 `title`/`site`/`factory` 字段回退到 `备注说明已核实`。

## 4. 遗留开放缺口（带入 Round 09+）

### 建议增强
1. **[维度5/6 拟真数据算术一致性]**：Mock 种子跨字段算术一致性（如 `yieldRatePct = Math.round(goodQty / plannedQty * 100)` / `total = qty * price`）。
2. **[维度1/7 首页图表差异化与看板拖拽]**：首页柱状图各实体条数差异化，以及泳道看板支持拖拽流转状态。
3. **[维度6/9 数值单位格式化与负数即时截断]**：PC 端表头/单元格补齐数值单位格式化（`%`、`元`、`天`），以及 `StepWizard` 数字输入框负数即时钳制（clamping）。

## 5. 产物与可追溯链接

- 蓝图文件：`overnight-lab/blueprints/hardware-plm-pms.blueprint.json`
- 实验台账：`overnight-lab/ledger.json`
- 缺口池：`overnight-lab/gaps-backlog.md`
- 演进路线图：`overnight-lab/ROADMAP.md`

## 6. 下一轮计划（Round 09 + Stage Review 03）

- **目标业务域**：**数据分析与 BI 预警平台 — 集团多业态经营指标监控、异常阈值预警与整改督办闭环**（`enterprise-bi-alerting`）
- **复杂度**：`复杂`
- **阶段目标**：完成 **9/9** 全系统家族矩阵覆盖，并输出 **Stage Review 03（`review-03.md`）**。
- **重点验证目标**：
  - 回归验证 Round 08 的 `obsolete`/`deprecated` 终态锁、H5 实体作用域状态标签与零跨领域种子泄漏
  - 验证 BI 预警阈值、多业态指标聚合与整改督办闭环
  - 汇总 Rounds 07–09 形成 `review-03.md` 并完成 9/9 矩阵收官
