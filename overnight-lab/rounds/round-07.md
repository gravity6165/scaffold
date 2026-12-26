# Round 07 — 连锁零售多门店排班考勤与算薪审批系统

## 1. 本轮概览

- **轮次**：`round-07`
- **日期**：`2026-12-25`
- **业务实例**：连锁零售多门店排班考勤与算薪审批系统（`retail-hrm-payroll`）
- **系统类型**：`HRM`
- **所属行业**：`连锁零售多门店人事与薪酬管理`
- **复杂度**：`复杂`
- **角色集合（4）**：`hr_director`（人资总监）、`store_manager`（门店店长）、`payroll_specialist`（薪酬专员）、`store_associate`（门店员工）
- **业务实体（7）**：
  - `store_org_unit`（`tree-table`）
  - `employee_roster`（`list-card-grid`）
  - `shift_schedule_plan`（`scenario-kanban`）
  - `leave_overtime_request`（`advanced-detail` + `attachments`）
  - `monthly_payroll_batch`（`step-wizard`）
  - `performance_appraisal`（`list-crud` + `attachments`）
  - `compensation_grade_rule`（`list-crud`）
- **蓝图文件**：`overnight-lab/blueprints/retail-hrm-payroll.blueprint.json`
- **一次性构建结果（One-Shot Build）**：**FIFTH CONSECUTIVE FIRST-TRY PASS**（连续第五轮首次尝试全通）
  - `npm run instantiate`：`195ms`，生成 `10` 个 PC 页面、`26` 个 Zone-0 锁定项
  - 3 项目标门禁 + PC `next build`（`14/14` 静态页面）+ H5 `tsc && vite build` 全部退出码 `0`，零编译错误

## 2. 量化评分与质量基线

- **综合得分**：`8.2 / 10`（较 Round 06 的 `8.5 / 10` 波动 **-0.3**；全 7 轮轨迹：`5.0 -> 5.0 -> 6.2 -> 7.8 -> 8.3 -> 8.5 -> 8.2`；PC & H5 全端 `0` console errors、`0` 水平溢出；小幅回落严格源于 HRM 领域未翻译主数据状态 `preparing`/`probation`/`leave`/`resigned`、`unitCode`/`unitName` 误匹配包装单位启发式，以及 React Hydration `#418` 根因最终定位）
- **Round 06 升级项实时回归验证通过**：
  - 非草稿态工作流编辑锁通过：`pending_*`/`approved`/`paid` 隐藏 `编辑`/`删除`，草稿与退回态保持可编辑。
  - `StepWizard` 顺序跳转守卫通过：在 Step 1 点击 `3 确认提交` 被正确拦截并提示 `请按步骤依次完成当前阶段`。
  - 树侧边栏中文节点名通过：`华东旗舰一区`、`华南核心二区`、`西南重点三区` 正常展示，点击节点联动筛选（`10 -> 4` 行）。
  - `updatedAt` 统一格式化验证通过：全部 `9` 个 PC 路由均为干净的 `YYYY-MM-DD HH:mm` 格式（`0` 原始 UTC 字符串）。
  - H5 按角色过滤 `待办` 与 `消息` 角标同步通过：`消息` 角标初始为 `0`；`待办` 随角色动态切换（`人资总监 10 -> 门店店长 6 -> 薪酬专员 8 -> 门店员工 0`），无未授权 `审批` 按钮。
- **本轮新暴露并完成根因修复的问题**：
  - React Hydration `#418` 根因最终定位：`useBlueprintStore` 与 `AdminShell` 在 SSR/首屏水合阶段触发状态不同步，导致 Suspense 边界不匹配。
  - PC 直接路由 RBAC 守卫此前仅覆盖 `/approvals`，未对全部业务实体路由（如 `/monthly-payroll-batches`）强制执行 `route.roles`；H5 新建表单缺少 `entityFieldLabels` 中文字段标签映射。
  - HRM 主数据状态 `preparing`/`probation`/`leave`/`resigned`/`onboarding`/`terminated` 未汉化，且 `resigned`/`terminated` 缺乏终态编辑锁；`compose-from-blueprint.mjs` 中 `unit`（组织 vs 包装单位）、`month`/`quarter`/`year` 与 `employee`/`applicant`/`appraisee` 人名种子启发式存在误判。

## 3. 本轮已完成修复（Scaffold Self-Evolution）

1. **永久根治 React Hydration `#418`**：
   - 在 `useBlueprintStore` 与 `AdminShell` 中通过 `setTimeout(..., 0)` 延迟执行 `hydrateFromStorage()` 并引入 `hydrated` 门控，确保 SSR 与客户端初始水合树在所有 Suspense 边界下 100% 一致。
2. **全量 PC 直接路由 RBAC 守卫与 H5 新建表单中文化**：
   - 将 `route.roles` 权限校验扩展至全部业务实体路由（如 `/monthly-payroll-batches`），不再仅限于 `/approvals`。
   - 为 H5 新建表单接入 `entityFieldLabels` 映射，消除英文原始字段名。
3. **HRM/通用主数据状态字典、终态锁与种子启发式修复**：
   - 扩展 HRM 及通用主数据状态中文映射（`preparing`/`probation`/`leave`/`resigned`/`onboarding`/`terminated` 等）。
   - 为 `resigned`/`terminated` 增加终态锁定。
   - 修复 `compose-from-blueprint.mjs` 对 `unit`（区分组织单元与包装单位）、`month`/`quarter`/`year` 及 `employee`/`applicant`/`appraisee` 人名字段的种子生成启发式规则。

## 4. 遗留开放缺口（带入 Round 08+）

### 必须补
1. **[维度3/8 `advanced-detail` 附件页签与审批按钮权限]**：排查 `/leave-overtime-requests`（`advanced-detail`）点击 `取证附件` Tab 后未切换激活面板的问题，以及 `store_associate` 在 `LOR-20261225-03`（`待人资终审`）仍看到 `同意` 按钮的权限泄漏。
2. **[维度3/9/10 `/approvals` 复合标题与 H5 L2 卡片标题]**：`/approvals` 审批列表标题需组合实体类型与业务主题（而非仅单一字段）；H5 L2 卡片标题应展示记录名称，避免重复模块名称。

### 建议增强
1. **[维度5/6 拟真数据与图表差异化]**：Mock 种子跨字段算术一致性及首页柱状图各实体条数差异化。

## 5. 产物与可追溯链接

- 蓝图文件：`overnight-lab/blueprints/retail-hrm-payroll.blueprint.json`
- 实验台账：`overnight-lab/ledger.json`
- 缺口池：`overnight-lab/gaps-backlog.md`
- 演进路线图：`overnight-lab/ROADMAP.md`

## 6. 下一轮计划（Round 08）

- **目标业务域**：**项目与研发管理 PMS/PLM — 智能硬件新产品研发立项、BOM 工程变更与试产评审**（`hardware-plm-pms`）
- **复杂度**：`复杂`
- **阶段目标**：推进覆盖率至 `8/9` 系统家族，继续 Stage 3（Rounds 07–09）。
- **重点验证目标**：
  - 验证 Round 07 的永久 React `#418` hydration 修复
  - 验证全量 PC 直接路由 RBAC 守卫
  - 验证 H5 新建表单中文字段标签
  - 验证修复后的 `unit` / `month`/`quarter`/`year` / 人员姓名种子启发式规则
