# demo-factory-scaffold

基于物理骨架与蓝图契约的双端演示应用脚手架（`apps/pc-admin` 管理端与 `apps/h5-mobile` 移动端），配套静态契约门禁与独立端到端验收流程。

## 在线预览站

在浏览器中直接打开以下地址查看在线预览：

https://scaffold-preview.pages.dev/

## 项目核心机制

- **物理骨架优先（Zone-0）**：直接挂载 `apps/pc-admin`（PC 管理端）与 `apps/h5-mobile`（H5 移动端），不从空白 UI 仓库重新搭建。
- **蓝图与契约驱动**：通过 `blueprints/<slug>.blueprint.json` 与 `.rules.json` 声明实体拓扑、子表绑定、附件校验、时态模式、树结构、条件规则与账本边界；界面遵循 `contracts/archetype-registry.json`、`contracts/mobile-ui-registry.json` 与 `contracts/form-container-thresholds.json`。
- **双端交互约束**：PC 端默认列表优先（List-First）、单表或标签页呈现、标准密度；H5 端保持纯 Stitch V3 插槽填充，二级页面不渲染底部导航栏。
- **生成与验收分离**：代码/实例生成方不得自行签收最终端到端结果，须由独立只读验收方运行动态浏览器检查与截图核验。

## 常用校验命令

```bash
# 完整门禁校验（静默模式 / 原始输出）
node scripts/verify-silent.mjs
npm run verify

# 门禁自检
npm run verify:self-test

# 蓝图模型与业务不变量校验
node scripts/verify-blueprint-model.mjs --blueprint blueprints/<slug>.blueprint.json
node scripts/verify-business-invariants.mjs --blueprint blueprints/<slug>.blueprint.json

# PC / H5 界面规范检查
node scripts/verify-pc-ui-hygiene.mjs --target <instance_dir>
node scripts/verify-h5-ui-hygiene.mjs --target <instance_dir>

# 种子数据域纯净度与原型/表单阈值一致性检查
node scripts/verify-seed-domain-purity.mjs
node scripts/verify-archetype-runtime-parity.mjs --self-test

# 真实生成实例端到端验收（独立验收方执行）
npm run eval:e2e -- --instance <dir> --out <shots> --label <name>

# 模板复用与脚手架浏览器端到端检查
node scripts/verify-template-reuse.mjs
npm run verify:browser
```

## 参考文档

- 执行契约与边界：`AGENTS.md`
- 评审标准、原型矩阵与防坑清单：`REVIEW.md`
- 真实端到端验收协议：`docs/real-e2e-verification-protocol.md`
- 表单容器阈值契约：`contracts/form-container-thresholds.json`
