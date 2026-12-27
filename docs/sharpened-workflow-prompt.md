# 物理骨架优先（Physical-Skeleton-First）四步工作流提示词

将下方代码块复制到新会话中，替换 `{{...}}` 占位符即可按本仓库最新标准启动新业务 Demo 或模块。

```markdown
先阅读本仓库根目录的 `AGENTS.md` 与 `.specify/memory/constitution.md`，严格执行以下角色边界与 **Physical-Skeleton-First 四步工作流**。

## 角色边界
- 主会话: 只做需求讨论、方案设计、子代理委派、只读校验与独立审计。严禁主会话直接修改源码、脚本、样式、契约 JSON 或规范文档。
- 执行子代理: 每次委派首行必须写 `Read <worker.md 绝对路径> before anything else.`，只赋予本任务明确列出的文件写权限，完成后先跑指定门禁再返回精简摘要。

## 本次业务输入
- 项目/模块名称与目录标识: {{module_name}} / {{module_slug}}
- 业务需求描述: {{requirement_description}}
- 涉及端侧: PC 管理后台 / 员工 H5 / 客户 H5
- 明确不包含的范围: {{out_of_scope}}

## Physical-Skeleton-First 四步铁律

### Step 0: 物理挂载锁定骨架（严禁从零搭建空白 UI 仓库）
- 严禁创建空白 Next.js / Vite 项目或手写裸 `<table />`、裸 `<form />`、手写移动端壳子。
- 必须直接物理克隆/挂载 `demo-factory-scaffold/apps/pc-admin` 与 `demo-factory-scaffold/apps/h5-mobile` 作为 **Zone-0 锁定骨架**。
- 只允许在业务数据、蓝图映射、槽位内容与专属业务视图层做增量填充，严禁篡改骨架令牌、全局壳层与底栏约束。

### Step 1: 领域重塑 -> Blueprint v2.1 与不变量建模
输出 `blueprints/{{module_slug}}.blueprint.json` 与 `blueprints/{{module_slug}}.rules.json`，必须完整声明:
- 实体拓扑（`1:1` / `1:N` / `1:N:M` / `tree` / `effective-dated` / `batch-aggregation`）
- `subTables[]`: 凡 `1:N` / `1:N:M` 实体必须声明非空子表定义，且具备 `>= 1` 个独立列表绑定
- `attachments[]`: 凡声明 `required: true` 的必填附件，必须在状态机转换、业务规则或 `rules.json` 中提供对应的阻断守卫（guard）
- `temporalMode`: 凡 `effective-dated` 实体必须声明版本/生效期模式与非破坏性历史语义（严禁 `deletePolicy: "cascade"`）
- `treeConfig.parentField`: 凡 `tree` 实体必须声明父子层级键
- `when`: 条件规则 AST 或比较表达式必须合法，且引用实体真实存在的字段
- `requiresLedger`: 明确是否需要台账/总账（非 ERP 运营域设为 `false`，严禁混入会计流水实体）

### Step 2: 拓扑感知种子数据填充与锁定骨架槽位绑定
- **Topology-Aware Seed**: 每个业务列表默认种子数据 `>= 12` 行，确保分页、筛选、搜索与空态切换真实可验。
- **PC 管理后台 6 大红线**:
  1. **List-First 铁律（Gate P10）**: 业务菜单入口必须默认落在列表视图（`DataTable`），严禁将 `<form>` 或可编辑 `<EditableSubTable>` 与主列表同屏平铺；新增/编辑/详情必须跳转到独立页面或独立模式并在保存后写回列表。
  2. **标准间距默认（Gate P12）**: 全局默认密度令牌必须为 `'standard'`（严禁默认 `'compact'`）。
  3. **单页单表或 Tabs 分栏（Gate P11）**: 同一页面组件严禁出现 `>= 2` 个未包裹在 `<Tabs>/<TabsContent>` 内的 `<DataTable>`/`<table>`。
  4. **零 AI 工程解释横幅（Gate P12）**: 严禁在展示页出现 `动态分锅引擎`、`引擎实时`、`自动重算`、`由蓝图自动生成` 等 AI 味解释横幅。
  5. **极简克制 UI**: 禁止多余 `CardDescription`、禁止彩色左边框强调条、禁止嵌套弹窗/嵌套卡片、单可视区最多 1 个填充主按钮。
- **H5 移动端 2 大红线（Gate H26）**:
  1. **100% 纯净 Stitch V3 骨架槽位填充**: 严禁在手机屏幕画布内部注入任何编造的悬浮通知条、角色切换器（`role-switcher`）或时间拨盘（`clock-toggle`）——调试工具只能放在手机外框之外的 `DeviceToolbar`。
  2. **L2 二级页零底栏铁律**: `ApprovalActionView`、`DetailView`、`WorkflowFormView`、`MultiTabSubtableFormView`、`BatchScanSplitView`、`OutboundOrderFormView`、`QuestionnaireFormView` 等所有 L2 页面严禁渲染 `MobileTabBar` 或 4-tab 底部导航栏。

### Step 3: 跨实例统一门禁与真实浏览器 E2E 验收
在交付或部署前，必须对**目标业务实例目录**执行以下检查并全部退出码为 0:
```bash
node scripts/verify-blueprint-model.mjs --blueprint blueprints/{{module_slug}}.blueprint.json
node scripts/verify-business-invariants.mjs --blueprint blueprints/{{module_slug}}.blueprint.json
node scripts/verify-pc-ui-hygiene.mjs --target <instance_dir>
node scripts/verify-h5-ui-hygiene.mjs --target <instance_dir>
node scripts/verify-template-reuse.mjs
```
并执行真实 Chromium Playwright E2E，实机验证:
1. PC 默认布局密度为 `'standard'`（非 `'compact'`）。
2. PC 业务入口默认进入列表 -> 点击新增/编辑进入独立表单页 -> 保存后返回并写回列表。
3. PC 单页无未分栏双表、无 AI 工程解释横幅。
4. H5 L2 审批/详情/表单页底部零 TabBar，手机画布内无 `role-switcher` / `clock-toggle` 伪 Chrome。

## 部署与安全红线
- 未经操作者明确批准，禁止部署到 Cloudflare Pages 或任何外部线上环境。
- 未经批准，禁止删除持久化数据、强推共享分支或向外部发送消息。
```

## REHEARSAL 审计模板（实例化 / RSI 交付必附，遵循 Scaffold-Only）
每次试编译、RSI 迭代或门禁验收后，在轮次报告或队列记录中附加以下精简区块：
```markdown
### REHEARSAL
- Used Gold / Archetype: <template/archetype IDs or blueprint slug>
- What Changed: <1-3 concise bullets, scaffold-only>
- What Was Not Tested: <explicit gaps, e.g. live Cloudflare deploy / unbuilt routes>
- Gate Results: <script name -> PASS/FAIL + red->green self-test count>
- Scaffold-Only Check: <confirmed no hand-patched business instances>
```
