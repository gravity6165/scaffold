# Round 01 — 汽车零部件离散制造 MES 报工与节拍异常处置系统

## 1. 本轮概览

- **轮次**：`round-01`
- **日期**：`2026-12-25`
- **业务实例**：汽车零部件离散制造 MES 报工与节拍异常处置系统（`auto-parts-mes`）
- **系统类型**：`MES/QMS`
- **所属行业**：`汽车零部件离散制造`
- **复杂度**：`复杂`
- **蓝图文件**：`overnight-lab/blueprints/auto-parts-mes.blueprint.json`

## 2. 量化评分与质量基线

- **综合得分**：`5.0 / 10`
- **正向表现**：
  - 浏览器运行时 **0 console errors / 0 page errors**。
  - 编译器类型修复后 **clean build** 通过。
  - H5 L2 审批闭环链路打通且可用。
- **主要扣分项**：
  - 跨领域种子数据串味（非膳食域出现月子中心药膳灶/排露调理方案）。
  - `/dashboard` 与 `/approvals` 路由克隆单一实体，未正确分发/聚合。
  - 表单缺失必填/负数/超长校验且存在字段输入类型错配。
  - RBAC 按钮可见性未按角色隔离（无权角色仍可点击操作按钮）。
  - 界面残留原始英文标识（`active`、`line_operator`）。

## 3. 本轮已完成修复（Scaffold Self-Evolution）

1. **编译器与类型生成修复**（`scripts/compose-from-blueprint.mjs`，commit `db0fee7`）：
   - 树形父节点支持可空类型（`parentNodeId?: string | null`）。
   - `types.gen.ts` 自动补齐 `id: string` 及结构字段。
   - `versionNo` 统一为 `string` 类型。
   - `seedDictionary` 支持模糊匹配查找（fuzzy lookup）。
2. **跨领域种子隔离与界面本地化修复**：
   - 消除非膳食域中的跨领域月子中心种子泄漏（`1号药膳灶` / `产后第1周排露调理方案`）。
   - 修复 `/dashboard` 分析页路由分发。
   - 完成 `active` 状态中文化，并修复 KPI `其他状态` 汇总口径计算错误。
   - RBAC 越权拦截 Toast 提示改为中文角色名称。

## 4. 遗留开放缺口（带入 Round 02+）

### 必须补
1. **[维度2 表单与复杂交互 / 对应台账维度6]**：`StepWizardShell` 与 `FormPageShell` 缺失必填/负数/超长校验，且存在字段输入类型错配（`原因` 误渲染为 `type="date"`）。
2. **[维度5 权限与多角色 / 对应台账维度3]**：PC `/approvals` 与 H5 `待办` 对无权角色未隐藏或禁用 `同意`/`驳回`/`编辑`/`删除` 按钮；H5 角色切换未同步过滤工作台应用与待办计数。
3. **[维度3 流程与状态机 / 对应台账维度2、3]**：终态记录（`已完工`/`已批准`）仍暴露 `编辑`/`删除`；`/approvals` 路由未聚合全实体待审批箱而错克隆单一实体。
4. **[维度1/4 页面与列表 / 对应台账维度4、9]**：`production_line` 树表 `全部收起` 未折叠行；`StepWizardShell` 按钮截断为 `新增生产工`；字段标签重名（多个 `单据编号`/`名称`/`数量`）。

### 建议增强
1. **[维度4 看板与批量 / 对应台账维度7]**：看板支持拖拽流转与更丰富的卡片业务字段摘要；`list-card-grid` 增加封面/图标视觉层次。
2. **[维度6 模拟数据 / 对应台账维度5]**：首页柱状图各实体样本数差异化分布（避免全为 12 条）。
3. **[维度8/11 可观测与路由 / 对应台账维度12]**：增加语义 `data-testid` / `data-density` 挂钩，`/master/` 空路径提供索引或重定向。

## 5. 产物与可追溯链接

- 蓝图文件：`overnight-lab/blueprints/auto-parts-mes.blueprint.json`
- 编译器提交：`db0fee7`（`scripts/compose-from-blueprint.mjs`）
- 实验台账：`overnight-lab/ledger.json`
- 缺口池：`overnight-lab/gaps-backlog.md`
- 演进路线图：`overnight-lab/ROADMAP.md`

## 6. 下一轮计划（Round 02）

- **目标业务域**：**办公协同 OA/BPM + 工程总包进度款审批与合同变更**
- **复杂度**：中等至复杂
- **重点验证目标**：
  - 多级审批流转与终态锁定
  - 金额校验（必填、非负、精度/超限）
  - 附件取证流程
  - 权限隔离与跨端按钮/工作台过滤
