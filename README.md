# demo-factory-scaffold

基于物理骨架与蓝图契约的双端演示应用脚手架（`apps/pc-admin` 管理端与 `apps/h5-mobile` 移动端），配套静态契约门禁与独立端到端验收流程。

## 在线预览站

https://scaffold-preview.pages.dev/

## 项目核心机制

- **物理骨架优先（Zone-0）**：直接挂载 `apps/pc-admin` 与 `apps/h5-mobile`，不从空白 UI 仓库重新搭建。
- **蓝图与契约驱动**：通过 `blueprints/<slug>.blueprint.json` 与 `contracts/` 声明实体拓扑、表单容器阈值与双端运行契约。
- **生成与验收分离**：独立对抗审查最多执行 3 轮，仅拦截中危（Medium）及以上问题，清零即放行。

## 统一校验入口

```bash
# 本地与远程 PR CI 100% 对齐的统一硬门禁
npm run ci:local

# 极简内核门禁与健康度评分
npm run verify:kernel
npm run health

# 真实生成实例双端浏览器端到端验收
npm run eval:e2e -- --instance <dir> --out <shots> --label <name>
```

## 单一事实来源文档

- 执行索引与命令清单：`AGENTS.md`
- 设计原则与冲突裁决：`docs/design-principles.md`
- 量化目标与健康度：`docs/GOALS.md`
- 对抗式审计清单：`docs/adversarial-audit-checklist.md`
- PR 证据交卷表模板：`.github/pull_request_template.md`
