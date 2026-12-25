# Round 04 — 电商仓配波次拣货与动态库存盘点系统

## 1. 本轮概览

- **轮次**：`round-04`
- **日期**：`2026-12-25`
- **业务实例**：电商仓配波次拣货与动态库存盘点系统（`wms-wave-picking`）
- **系统类型**：`WMS/TMS`
- **所属行业**：`电商仓配与冷链履约`
- **复杂度**：`复杂`
- **角色集合（4）**：`warehouse_supervisor`（仓配主管）、`wave_picker`（拣货员）、`inventory_auditor`（库存盘点员）、`dispatch_coordinator`（发运调度员）
- **业务实体（7）**：
  - `warehouse_bin`（`tree-table`）
  - `sku_inventory_lot`（`list-card-grid`）
  - `picking_wave`（`step-wizard`）
  - `short_pick_exception`（`scenario-kanban`）
  - `cycle_count_order`（`advanced-detail` + `attachments`）
  - `outbound_shipment`（`list-crud`）
  - `carrier_manifest`（`list-crud`）
- **蓝图文件**：`overnight-lab/blueprints/wms-wave-picking.blueprint.json`
- **一次性构建结果（One-Shot Build）**：**SECOND CONSECUTIVE FIRST-TRY PASS**（连续第二轮首次尝试全通）
  - `npm run instantiate`：`204ms`，生成 `10` 个 PC 页面、`26` 个 Zone-0 锁定项
  - 3 项目标门禁 + PC `next build`（`14/14` 静态页面）+ H5 `tsc && vite build` 全部退出码 `0`，零编译错误

## 2. 量化评分与质量基线

- **综合得分**：`7.8 / 10`（较 Round 03 的 `6.2 / 10` 大幅提升 **+1.6**；轨迹：`5.0 -> 5.0 -> 6.2 -> 7.8`）
- **Round 03 回归验证通过项**：
  - 全量 `10` 个 PC 路由与 H5（`390x844`）保持 **0 console errors**、**0 React hydration `#418` errors**、**0 `pageerror`s**、**0 horizontal overflow**。
  - 全部 `7` 个 PC 业务路由 **0 `业务字段`**、**0 重复 `编号`/`金额` 表头**；H5 L3 详情页 **0 原始英文 `snake_case` 键名**。
  - `/approvals` 完整聚合全部 4 个工作流模块（`picking_wave` `2`、`short_pick_exception` `3`、`cycle_count_order` `2`、`outbound_shipment` `2` = 共 `9` 条）；`/dashboard` Quick Launch `审批中心` 角标动态同步（`9 -> 7`）。
  - 默认视图精准匹配：`picking_wave` 与 `outbound_shipment` 默认 `列表视图`，`short_pick_exception` 默认 `看板视图`，`sku_inventory_lot` 默认 `卡片视图`，`warehouse_bin` 默认 `tree-table`。
  - `StepWizardShell` 成功拦截空 Step 1 下的 Step 2/3 步骤头直跳及 `-999` 负数量输入；PC `重置数据` -> `确认重置` 干净恢复变更后的审批计数（`9 -> 8 -> reload -> 8 -> 9`）。
- **本轮新暴露并推动升级的问题**：
  - 只读角色（如 `wave_picker`）行级/新建按钮未完全隐藏（`编辑`/`删除`/`新增`）。
  - 主数据终态（`discontinued`/`inactive`/`archived`/`retired`/`scrapped`）锁定守卫需补齐。
  - 详情流转视图缺少可交互附件取证上传面板（`count_evidence_photos`）。
  - `tree-table` 节点点击未联动筛选当前节点及其后代节点（`warehouse_bin`）。
  - 主数据状态枚举（`available`/`frozen`/`near_expiry`/`locked`/`maintenance`/`suspended` 等）中文映射不全。
  - Mock 种子人员字段启发式规则存在误判，导致 `主责盘点员`/`指派拣货员`/`波次下发主管` 被填入单据编号。

## 3. 本轮已完成修复（Scaffold Self-Evolution）

1. **RBAC 行级与新建操作守卫**：
   - 对只读权限角色（如 `wave_picker`）隐藏列表与行级 `编辑` / `删除` / `新增` 按钮，消除越权操作入口。
2. **主数据终态锁定守卫**：
   - 为 `discontinued`、`inactive`、`archived`、`retired`、`scrapped` 等主数据终态补齐锁定校验，防止终态记录被继续编辑或删除。
3. **详情视图交互式附件取证上传面板**：
   - 在工作流详情视图补齐可交互附件上传面板（覆盖 `cycle_count_order` 的 `count_evidence_photos` 现场盘点取证场景）。
4. **树表节点点击联动筛选**：
   - 为 `warehouse_bin` 的 `tree-table` 增加节点点击筛选能力，自动筛选当前节点及其后代节点数据。
5. **主数据状态中文化字典扩展**：
   - 跨编译器与 PC / H5 运行时扩展状态中文字典，覆盖 `available`、`frozen`、`near_expiry`、`locked`、`maintenance`、`suspended` 等主数据状态。
6. **Mock 种子人员姓名启发式修正**：
   - 修复种子生成器对人员字段的识别规则，避免 `主责盘点员`、`指派拣货员`、`波次下发主管` 等字段误填单据编号。

## 4. 遗留开放缺口（带入 Round 05+）

### 必须补
1. **[维度3 PC 路由与侧边栏 RBAC 门控]**：PC 路由与侧边栏导航需对齐 `pcRoutes.gen.ts` 中的 `roles` 声明（例如对无权限角色隐藏 `/approvals` 侧边栏入口）。
2. **[维度5/10 H5 独立模式]**：脱离外置 `DevicePreview` 时，H5 `我的` Tab 仍缺少应用内角色切换器与 `重置数据` 入口。
3. **[维度4/9 表格列去重与状态筛选 Tab 上限]**：PC 表格中冗余的 `编号` + 领域业务编码双列需去重；工作流状态筛选 Tab 限制为 4 个状态，隐藏了后续状态。
4. **[维度3/9 `/approvals` 行元数据丰富度]**：审批中心表格行需展示真实的 `负责人`、`更新时间` 及业务标题，替代当前的 `-` 占位符和重复单据编号。

### 建议增强
1. **[维度6 拟真数据]**：Mock 种子跨字段算术一致性及首页柱状图各实体计数差异化。
2. **[维度1/7 看板拖拽]**：看板卡片支持拖拽流转。

## 5. 产物与可追溯链接

- 蓝图文件：`overnight-lab/blueprints/wms-wave-picking.blueprint.json`
- 实验台账：`overnight-lab/ledger.json`
- 缺口池：`overnight-lab/gaps-backlog.md`
- 演进路线图：`overnight-lab/ROADMAP.md`

## 6. 下一轮计划（Round 05）

- **目标业务域**：**CRM/SRM/OMS 商业管理 — 医疗器械 B2B 经销商授权、返利阶梯与临床招投标线索跟进**（`medtech-crm-srm`）
- **复杂度**：`复杂`
- **重点验证目标**：
  - 多阶段销售漏斗（multi-stage sales funnel）
  - 返利阶梯计算（rebate tier calculation）
  - 经销商资质附件取证（dealer qualification attachments）
  - 回归验证 Round 04 的 RBAC 行级守卫、附件上传面板与主数据状态中文化升级效果
