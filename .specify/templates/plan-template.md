# Technical Plan Template

## 并行波次与文件归属

多代理并行实施时必须划定互不重叠的文件所有权边界，禁止多个波次同时写入同一文件。

| 波次 | 负责人/角色 | 允许修改的文件范围 | 严禁触碰的文件 | 产出目标 |
| --- | --- | --- | --- | --- |
| Wave 0 | 契约与底座 | `contracts/*.json`, 共享 store 与类型 | 业务页面实现 | 冻结单据结构、菜单分组与 QA 清单 |
| Wave 1A | PC Admin 实现 | `apps/pc-admin/src/app/(admin)/<module>/**` | `apps/h5-mobile/**`, `.specify/**` | 完成路由、原语绑定与交互 |
| Wave 1B | H5 Mobile 实现 | `apps/h5-mobile/src/**` | `apps/pc-admin/**`, `.specify/**` | 完成白盒 `shadcn/ui + vaul` 视图 |
| Wave 1C | 规范与门禁 | `.specify/**`, `specs/**`, `scripts/verify-spec-sync.mjs` | 应用源码与契约 | 完成文档与自检门禁同步 |

## 依赖与前置条件校验

| 依赖项 | 检查方式 | 预期状态 | 失败处理 |
| --- | --- | --- | --- |
| 规范模板完整性 | `node scripts/verify-spec-sync.mjs` | 6 张必填表齐备且无占位词 | 先补齐 `spec.md` 再开工 |
| 领域模型校验 | `node scripts/verify-domain-model.mjs` | 无扁平化 `1:N` 与表单倒置 | 修正 `lineItemsSchema` 与全页路由 |
| 注册表依赖 | 检查 `package.json` | 无 `@ui-sdk/*`、`antd-mobile`、`vant` | 立即替换为白盒原语 |
| 前置波次冻结 | `tsc --noEmit` / 构建检查 | 零类型错误 | 阻塞下游并行波次并先修复 |

## 左移门禁与验证计划

| 阶段 | 执行命令 | 通过标准 | 失败阻断策略 |
| --- | --- | --- | --- |
| 写代码前（红灯证明） | `node scripts/verify-spec-sync.mjs` | 明确报出预期 `FORWARD MISS` 或 `REVERSE ORPHAN` | 若未红灯则补全 Traceability Matrix |
| 静态门禁自测 | `node scripts/verify-spec-sync.mjs --self-test` | 退出码为 `0` 且正负探针全通过 | 修复门禁逻辑后复测 |
| 双端全量验收 | `npm run qa:manifest && npm run verify:self-test && npm run verify` | 零错误通过所有静态与契约门禁 | 修复具体报错文件，禁止跳过门禁 |
| 真实浏览器验收 | `npm run verify:browser` | 视口、热区、暗黑对比度与 ECharts 渲染全绿 | 修复样式或交互回归 |
