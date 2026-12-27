# AGENTS.md

本文件是本仓库所有会话与子代理的权威执行入口。启动新业务 Demo 或模块变更时，请同步遵循 `.specify/memory/constitution.md` 与 `docs/sharpened-workflow-prompt.md`。

## 主会话硬边界

主会话只负责以下职责:
- 需求讨论、边界澄清与方案设计
- 向执行子代理委派明确范围的任务
- 运行只读验证命令与查看精简结果
- 执行独立审计并向操作者汇报决策选项

主会话严禁执行以下操作:
- 直接编写或修改源码、脚本、样式、契约 JSON 或规范文档
- 将大段实现日志、全量构建输出或冗长表格塞入主会话上下文

## 执行子代理边界

每个执行子代理在启动时必须满足以下约束:
- 提示词首行必须为 `Read /working_dir/c_ac4d5fffcd40172c/skills/user/poteto-mode/worker.md before anything else.`（或当前运行环境中 `worker.md` 的绝对路径）
- 仅拥有任务明确分配的文件写权限，不得越界修改未分配文件
- 严格遵守任务给出的硬约束与架构规则，不自行增加额外评审回合或范围外改动
- 在返回精简摘要前，先完成指定验证命令并汇报退出码

## Physical-Skeleton-First 四步标准工作流

所有新业务 Demo、模块、页面或功能变更必须严格按以下顺序推进:

### Step 0: 物理挂载锁定骨架（Zone-0）
- 严禁从零创建空白 UI 仓库；必须物理克隆/挂载 `demo-factory-scaffold/apps/pc-admin` 与 `demo-factory-scaffold/apps/h5-mobile` 作为锁定骨架。

### Step 1: 领域重塑 -> Blueprint v2.1 与不变量建模
- 产出现实领域 `blueprints/<slug>.blueprint.json` 与 `blueprints/<slug>.rules.json`，完整声明:
  - 实体拓扑（`1:1` / `1:N` / `1:N:M` / `tree` / `effective-dated` / `batch-aggregation`）
  - `1:N` / `1:N:M` 非空 `subTables[]` 与对应 `pcBindings` 绑定
  - `attachments[]` 中 `required: true` 项必须有阻断守卫或业务规则
  - `effective-dated` 实体声明 `temporalMode` 且禁用破坏性 `cascade` 删除
  - `tree` 实体声明 `treeConfig.parentField`
  - `when` 条件规则 AST/表达式合法且引用真实字段
  - `requiresLedger` 明确台账边界

### Step 2: 拓扑感知种子数据与锁定骨架槽位绑定
- **Topology-Aware Seed**: 每个业务列表至少 `12` 行真实业务种子数据。
- **PC 管理后台红线**:
  - **List-First（Gate P10）**: 业务菜单入口必须默认落在列表（`DataTable`），严禁 `<form>` / `<EditableSubTable>` 与主列表同屏平铺；新增/编辑/详情使用独立表单/详情模式并保存写回列表。
  - **单页单表或 Tabs 分栏（Gate P11）**: 同一页面组件严禁出现 `>= 2` 个未包裹在 `<Tabs>/<TabsContent>` 内的 `<DataTable>`/`<table>`。
  - **零 AI 工程解释横幅与默认标准间距（Gate P12）**: 严禁 `动态分锅引擎`、`引擎实时`、`自动重算`、`由蓝图自动生成` 等 AI 味横幅；默认密度令牌为 `'standard'`（非 `'compact'`）。
- **H5 移动端红线（Gate H26）**:
  - 100% 纯净 Stitch V3 骨架槽位填充，严禁在手机屏幕画布内注入 `role-switcher` / `clock-toggle` 等伪 App Chrome（调试控件只能置于外框之外）。
  - L2 视图（`ApprovalActionView`、`DetailView`、`WorkflowFormView`、`MultiTabSubtableFormView`、`BatchScanSplitView`、`OutboundOrderFormView`、`QuestionnaireFormView`）严禁渲染 `MobileTabBar` 或 4-tab 底部导航栏。

### Step 3: 跨实例统一门禁与真实浏览器验收
部署前必须对目标实例目录执行并全部通过:
```bash
node scripts/verify-blueprint-model.mjs --blueprint blueprints/<slug>.blueprint.json
node scripts/verify-business-invariants.mjs --blueprint blueprints/<slug>.blueprint.json
node scripts/verify-pc-ui-hygiene.mjs --target <instance_dir>
node scripts/verify-h5-ui-hygiene.mjs --target <instance_dir>
node scripts/verify-template-reuse.mjs
```
并执行真实 Chromium Playwright E2E 验证默认密度 `'standard'`、列表->独立表单->写回列表、无未分栏双表及 L2 零底栏。

## Archetype Selection & Copy Budget Matrix

设计或新增任何 PC / H5 页面前，必须先查阅 `contracts/archetype-registry.json`（含 `copyBudget` 与每个原型的 `whenToUse` / `whenNotToUse` / `selectionCriteria`）以及 `contracts/mobile-ui-registry.json`（含 `workbenchNavigationPolicy`），严禁将所有业务场景退化为单一基础表格（`list-crud`）。

### 文案预算（Copy Budget）
| 约束项 | 上限 | 适用范围 |
| --- | --- | --- |
| `pcMenuMaxChars` | `<= 8` 字 | PC 侧栏菜单标题 |
| `pcCreateButtonMaxChars` | `<= 8` 字 | PC 顶部新建/主按钮文案 |
| `h5GridTileMaxChars` | `<= 5` 字 | H5 4 列宫格入口标签 |
| `h5GridMaxTilesBeforeLeftRail` | `<= 8` 个 | H5 4 列宫格最大入口数（超出必须切换左栏分类） |

### 页面原型强制选型矩阵（PC）
| 业务场景 / 量化触发条件 | 必选 Archetype | 禁止误选 |
| --- | --- | --- |
| 扁平单表 CRUD、无封面图、无图表、抽屉字段 `<= 6` | `list-crud` | `tree-table` / `dashboard-analytics` |
| `topology === 'tree'` 或含父子层级分类 | `tree-table` | `list-crud` |
| 封面图目录、商品、食谱、门店卡片 | `list-card-grid`（筛选分面 `>= 5` 用 `list-filter-sidebar`） | `list-crud` |
| 阶段流转、批次/工单泳道看板（3–6 列） | `scenario-kanban` | `list-crud` |
| 高频行内调价、配额批量改值（可编辑列 `<= 5`） | `list-inline-edit` | `form-master-detail` |
| 1:N 动态明细单据（`subTables.length >= 1`） | `form-master-detail` | 抽屉表单 / `form-basic` |
| 多阶段顺序校验或 `fieldCount >= 10`（强顺序） | `step-wizard`（Excel/CSV 导入用 `import-wizard`） | `form-basic` / `form-grouped-anchor` |
| 长表单 `fieldCount >= 10`、多区块自由跳转 | `form-grouped-anchor` | `step-wizard` |
| 系统配置、全局参数、业务规则分栏保存 | `form-settings-tabs` | `form-basic` / `form-master-detail` |
| 审批流转进度条、`subTables.length >= 2`、`effective-dated` | `advanced-detail` | `detail-basic` / `detail-drawer-preview` |
| 单实体 360° 档案（摘要头 + KPI + 多标签只读明细） | `entity-profile` | `detail-basic` |
| 运营 KPI、趋势监控、报表分析（`ResponsiveChartBox` 真图） | `dashboard-analytics` | `list-crud`（严禁纯列表冒充分析） |
| 角色待办队列 + 快捷入口工作台 | `dashboard-workbench` | `dashboard-analytics` |
| 扫码核销/凭证验券（纯 SVG 二维码/条形码） | `voucher-verify` | `detail-basic`（严禁纯文本核销码） |

### H5 工作台导航选型（`mobile-ui-registry.json`）
| 导航模式 | 必选条件（`whenToUse`） | 禁止条件（`whenNotToUse`） |
| --- | --- | --- |
| `grid-4col` | `visibleTiles <= 8` 且 `maxLabelChars <= 5` | `visibleTiles > 8` 或任一标签 `> 5` 字会导致换行/截断 |
| `left-rail-category` | `visibleTiles > 8` 或任一标签 `> 5` 字 | `visibleTiles <= 4` 的极简单一分组入口 |

### Good vs. Bad 视觉与交互对照
| 维度 | Good（推荐） | Bad（禁止） |
| --- | --- | --- |
| 顶部栏拥挤 | 单行精简：标题 + `<= 1` 个填充主按钮 + 次要操作收起 | 堆叠多排按钮、长副标题横幅与无休止胶囊标签 |
| H5 宫格 vs 左栏 | `<= 8` 项且 `<= 5` 字用 `grid-4col`；超出切 `left-rail-category` | `10+` 个入口强塞 4 列宫格导致换行/截断 |
| 卡片墙膨胀 | 主列表默认 `DataTable`，KPI 按需启用且克制（无自动计数卡） | 到处嵌套卡片、无依据铺满大号数字卡片墙 |
| AI 交互形态 | 嵌入式推荐/草稿/校对与明确 `human_action` 审批确认 | 把核心业务流做成漂浮聊天气泡代替结构化界面 |
| 空状态处理 | 简洁图标 + 一句状态说明 + 单个明确下一步动作 | 大段解释文案、伪造演示数据或死胡同空白屏 |

## 主题与交互底线

- `AdminShell` 必须保留 Ant Design 8 色品牌切换（`#1677ff`、`#f5222d`、`#fa541c`、`#faad14`、`#13c2c2`、`#52c41a`、`#2f54eb`、`#722ed1`）与浅色/深色模式切换。
- 状态徽章（`StatusBadge`）统一使用 Ant Design 圆点状态指示（无背景胶囊与边框，`data-status-badge="dot"`）。
- `AdminShell` 侧栏一级分组默认全部展开（`data-sidebar-group` + `data-expanded`），禁用部分展开白名单 `DEFAULT_EXPANDED_GROUPS`。
- 顶部品牌 Logo 与双端 Favicon（PC `public/favicon.svg` + `src/app/icon.svg`、H5 `public/favicon.svg`）统一使用纯矢量 SVG 几何图形，禁用单字符文字徽标与 `<text>` 元素。
- 详情流转进度（`AdvancedDetailShell`）与 `StepWizardShell` 统一跟随 `var(--brand-primary)` 主题变量，禁用硬编码 `emerald-` 类名；所有宽幅折线、面积与柱状图通过 `ResponsiveChartBox` 动态渲染。
- `apps/pc-admin` 全部交互原子组件统一采用官方 `shadcn/ui` 单文件源码并严格校准至 Ant Design v5/v6 基准，严禁出现 `@ui-sdk`。
- 可见 JSX 文案遵守文案墙规则，代码文件保持零注释。

## 部署红线

以下操作必须暂停并等待操作者明确批准，任何会话或子代理不得自行执行:
- 部署到 Cloudflare Pages 或其他线上环境
- 删除持久化数据或执行不可逆的共享分支强推
- 向运行环境之外发送消息或写入外部共享资源
