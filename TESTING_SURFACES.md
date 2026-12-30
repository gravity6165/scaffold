# Testing Surfaces & Verification Contract

本契约定义 `demo-factory-scaffold` 仓库的三层验证面与明确不测区，避免门禁无限膨胀、拖慢每轮开发循环，同时兜住真实线上白屏与核心逻辑回归。

## 1. Tier 0：每轮对话必跑内核门禁（预算 ≤ 3.5s）

- **触发时机**：每次修改脚手架或蓝图后、提交前，由 Agent 或开发者本地运行。
- **入口命令**：`npm run verify:kernel`
- **当前实测基线（2026-12-30）**：`9/9` 脚本，总大小 `90.4 KiB`，3 次实测中位耗时 **`1,748 ms`**（远低于 `3,500 ms` 红线）。
- **覆盖范围**：
  1. `verify-no-comments.mjs`（禁注释红线）
  2. `verify-domain-invariants.mjs`（领域与契约不变量）
  3. `verify-template-freeze.mjs`（模板骨架冻结）
  4. `verify-seed-domain-purity.mjs`（种子数据防跨行业串味）
  5. `verify-qa-hud-parity.mjs`（双端 QA HUD 对齐）
  6. `verify-gate-integrity.mjs`（门禁注册与结构化防膨胀棘轮）
  7. `verify-monolith-boundaries.mjs`（单文件巨石边界）
  8. `verify-demo-os.mjs`（H5 Demo OS 壳体契约）
  9. `verify-react-hooks-order.mjs`（React Hooks 调用顺序静态不变量，防 `#300` 崩溃）

## 2. Tier 1：PR CI 阻断门禁（合入 `main` 前必绿）

- **触发时机**：每个面向 `main` 的 Pull Request（`.github/workflows/pr-ci-gate.yml`）。
- **组成**：
  - `arch-mechanical-checks`：`verify-pr-evidence.mjs` + `npm run ci:local`（全部机械检查、自测、`tsc --noEmit`、`build:pc`、`build:h5`）。当前 16 项机械检查串行基线 **`57.57 s`**，其中 `verify-blind-tests-compile.mjs` 单项占 **`48.25 s`（83.8%）**，其余 15 项合计仅 **`9.32 s`**。
  - `runtime-e2e-node22`：实例化代表蓝图并驱动 `@playwright/cli` 全路由遍历，强制校验整页新增表单 / 弹窗表单、空提交探针、详情 / 编辑 / 流转 / 返回往返，零 `error.tsx` 崩溃与零控制台报错。
- **原则**：
  - 测试外部行为与核心不变量，不锁死易变的内部 HTML/CSS 实现细节。
  - 严禁在未提供突变击杀证明（先红后绿）前新增或删改阻断门禁。

## 3. Tier 2：合后线上烟雾巡检 + 自动止血（选定方案 A）

- **触发时机**：`.github/workflows/deploy-cloudflare-pages.yml` 完成 `scaffold-preview.pages.dev` 发布后自动执行。
- **校验链路**：
  1. 等待线上 `buildSha` 收敛（≤ 90s）。
  2. 全量 27 个业务实例 + 模板库 HTTP `200` 拨测。
  3. 4～5 个代表实例真实浏览器巡检：首页与核心业务列表、点击「新增/新建/发起/登记」打开整页表单后输入框 `>= 1`、根节点高度 `> 200px`、零「页面加载异常」/ `Minified React error`、零英文 key 泄漏。
- **防误报与防死循环熔断**：
  - 首次失败后等待 `20s` 重试 1 次；二次确认真崩才触发止血。
  - **止血策略（方案 A）**：自动把 Cloudflare Pages 秒切回上一个健康 `deployment_id` + 自动开回滚 PR。
  - **熔断器**：30 分钟冷却期 + 同提交 SHA 最多触发 1 次回滚，防止无限循环。

## 4. 明确不测区（Out of Scope / Do-Not-Add）

以下内容严禁引入本仓库验证循环，避免重资产维护负担：
- **不引入外部重型测试/Lint 框架**：不安装 ESLint、Jest、Vitest、TLA+、Bend 或云端计算机操控沙盒。
- **不锁死营销页/总控台像素排版**：不写死脆性 CSS class 名或 DOM 层级正则来阻断构建。
- **不做无安全网的盲删**：任何现役 `PLUGIN_PACKS` 门禁在删除前必须先切 `WARN-ONLY` 采集误报率并用突变样本验证击杀率。
- **不靠拍脑袋调并发**：CI/Cloudflare Pages 并发度（`-P 2/3/4/6`）与分片策略必须以同机实测耗时、峰值内存与 `0 OOM` 对比表为准。
