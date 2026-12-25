# Round 05 — 医疗器械B2B经销商授权与临床招投标系统

## 1. 本轮概览

- **轮次**：`round-05`
- **日期**：`2026-12-25`
- **业务实例**：医疗器械B2B经销商授权与临床招投标系统（`medtech-crm-srm`）
- **系统类型**：`CRM/SRM/OMS`
- **所属行业**：`医疗器械B2B渠道与临床招投标`
- **复杂度**：`复杂`
- **角色集合（4）**：`channel_director`（渠道总监）、`sales_rep`（区域销售代表）、`compliance_officer`（合规专员）、`rebate_accountant`（返利核算专员）
- **业务实体（7）**：
  - `region_territory`（`tree-table`）
  - `dealer_profile`（`list-card-grid`）
  - `clinical_tender_lead`（`scenario-kanban`）
  - `dealer_auth_application`（`advanced-detail` + `attachments`）
  - `rebate_settlement_order`（`step-wizard`）
  - `hospital_demo_order`（`list-crud`）
  - `medical_device_sku`（`list-crud`）
- **蓝图文件**：`overnight-lab/blueprints/medtech-crm-srm.blueprint.json`
- **一次性构建结果（One-Shot Build）**：**THIRD CONSECUTIVE FIRST-TRY PASS**（连续第三轮首次尝试全通）
  - `npm run instantiate`：`181ms`，生成 `10` 个 PC 页面、`26` 个 Zone-0 锁定项
  - 3 项目标门禁 + PC `next build`（`14/14` 静态页面）+ H5 `tsc && vite build` 全部退出码 `0`，零编译错误

## 2. 量化评分与质量基线

- **综合得分**：`8.3 / 10`（较 Round 04 的 `7.8 / 10` 提升 **+0.5**；轨迹：`5.0 -> 5.0 -> 6.2 -> 7.8 -> 8.3`，**ZERO P0 defects**）
- **Round 04 升级项实时回归验证通过**：
  - PC 与 H5 全端 **0 原始英文状态码**（`可用` / `临期预警` / `已停产` / `已冻结` / `已停用` / `待审核` / `已暂停` 全部干净中文化）。
  - `/master/region-territories` 树节点点击筛选准确返回当前节点及其后代节点（`RT-01` -> `4` 行，`RT-07` -> `2` 行）。
  - `取证附件` Tab 正确渲染 `经营许可与授权扫描件` 及可交互 `<input type="file">`，且终态记录（`已生效授权` / `已驳回申请`）正确隐藏上传输入框。
  - RBAC 行级与新建守卫生效：`sales_rep` 在只读模块上隐藏 `新增` / `编辑` / `删除` 按钮；终态主数据记录（`已停产` / `已停用`）正确隐藏 `编辑` / `删除`。
- **本轮新暴露并完成根因修复的问题**：
  - 切换角色并刷新页面后出现 React `#418` hydration mismatch。
  - PC 侧边栏与 `/approvals` 缺少路由级 RBAC 门控（`sales_rep` 仍可访问 `/approvals`）。
  - H5 独立 `我的` Tab 缺少应用内交互式角色切换器与 `重置演示数据` 入口。
  - Mock 种子日期字段检测失效（`effectiveDate` / `expiryDate` 被填入 `备注说明已核实`），以及编码字段误命中人员启发式正则（`leadCode` 误匹配 `lead`）。
  - `取证附件` 上传结果未通过 store 持久化。
  - `/approvals` 缺少真实 `owner` / `updatedAt` / `title` 元数据，PC 表格存在 `编号` 冗余列，工作流状态筛选 Tab 上限过低。

## 3. 本轮已完成修复（Scaffold Self-Evolution）

1. **Hydration 后角色同步与路由级 RBAC 门控**：
   - 改为 hydration 后同步 `localStorage` 角色状态，彻底修复角色切换并 reload 后的 React `#418` mismatch。
   - 补齐 PC 侧边栏与 `/approvals` 路由级 RBAC 门控（`sales_rep` 被拦截且不可访问 `/approvals`）。
   - 在 H5 独立 `我的` Tab 补齐应用内交互式角色切换器与 `重置演示数据` 入口。
2. **种子生成精度、持久化附件与审批/列表体验升级**：
   - 增强种子日期字段识别（`effectiveDate` / `expiryDate` 生成 ISO 日期，不再落入 `备注说明已核实`）。
   - 增加编码 vs 人员守卫（`leadCode` 不再误匹配 `lead` 人员正则）。
   - 将 `取证附件` 上传接入 store 实现持久化。
   - 为 `/approvals` 补齐真实 `owner` / `updatedAt` / `title` 元数据。
   - PC 表格去除冗余 `编号` 列。
   - 放开工作流状态筛选 Tab 数量上限（支持最多 `7` 个状态）。

## 4. 遗留开放缺口（带入 Round 06+）

### 必须补
1. **[维度3 非草稿态提单角色编辑锁]**：提单角色在非草稿审批态下仍可编辑单据（如 `sales_rep` 在 `dealer_auth_application` 处于 `pending_director_approval` 时仍可编辑）。
2. **[维度6 `step-wizard` 中间步骤头跳转守卫]**：需拦截在未访问 Step 2 的情况下从 Step 1 直接点击步骤头跳至 Step 3。
3. **[维度4/5 树侧边栏中文节点名展示]**：`tree-table` 左侧树节点需展示中文名称（如 `华东大区`），替代原始编码（如 `RT-20261225-01`）。

### 建议增强
1. **[维度5/6 拟真数据]**：Mock 种子跨字段算术一致性及首页柱状图各实体计数差异化。
2. **[维度1/7 看板拖拽]**：看板卡片支持拖拽流转。

## 5. 产物与可追溯链接

- 蓝图文件：`overnight-lab/blueprints/medtech-crm-srm.blueprint.json`
- 实验台账：`overnight-lab/ledger.json`
- 缺口池：`overnight-lab/gaps-backlog.md`
- 演进路线图：`overnight-lab/ROADMAP.md`

## 6. 下一轮计划（Round 06 + Stage Review 02）

- **目标业务域**：**设备资产与维保 EAM/CMMS — 新能源风电与光伏场站设备台账、预防性巡检计划与故障抢修备件领用**（`renewables-eam-cmms`）
- **复杂度**：`复杂`
- **阶段复盘**：紧随 Round 06 输出 **Stage Review 02（`overnight-lab/reviews/review-02.md`）**，汇总 Rounds 04–06 的覆盖度、构建稳定性与脚手架自演进成果。
- **重点验证目标**：
  - 非草稿态提单角色编辑锁校验
  - `step-wizard` 顺序步骤跳转守卫
  - 树侧边栏中文节点名渲染
  - 回归验证 Round 05 的路由级 RBAC、H5 `我的` Tab 角色切换与重置数据、持久化 `取证附件` 及 7 状态筛选 Tab
