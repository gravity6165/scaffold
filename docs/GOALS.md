# 量化目标与健康度评分卡（GOALS）

北极星目标：将 `demo-factory-scaffold` 升级为确定性的「访谈纪要 → ~90% 完成度双端静态交互 Demo」编译器。本文件与 `docs/design-principles.md` 为单一事实来源，所有目标均需对应可复现的自动化检测命令与不可回退底线。

## 冲突裁决优先级（Conflict Priority Order）

与 `docs/design-principles.md` 严格一致：

1. **权限与状态正确性（RBAC / `activeDept` / Reset）**
2. **文案数据真实度（零英文 key / 零 `-01` 假枚举 / 零话术）**
3. **模板骨架冻结与条件形态正确性**
4. **新行业一次通过率**
5. **验证耗时**

## 目标矩阵（G1–G8）

| 目标 ID | 指标名称 | 权重 | 检测命令 | 当前基线（实测） | 目标值 | 不可回退底线 |
| --- | --- | --- | --- | --- | --- | --- |
| **G1** | 蓝图一次编译通过率 | 15 | `node scripts/verify-domain-blueprints.mjs && node scripts/verify-domain-modeling-srp.mjs` | 4 个蓝图 + `shared-capabilities.json` 通过（37 原型 / 11 双端能力 / 44 移动 / 38 PC）；建模 SRP 4/4 通过 | 100% 蓝图与盲测样例一次编译+构建通过 | >= 100%（既有 4 个蓝图零失败） |
| **G2** | 权限与状态正确性 | 20 | `node scripts/verify-gate-integrity.mjs` + 浏览器实测 RBAC / `activeDept` / Reset | 门禁完整性 `total=41, collected=36, accepted=5` 通过；运行时 RBAC 与重置数据待浏览器探针持续覆盖 | fail-closed `activeDept`+`activeRole` 与 Reset Data 100% 通过 | 禁止任何越权可见或重置残留 |
| **G3** | 渲染态零污染率 | 20 | `node scripts/verify-seed-domain-purity.mjs && node scripts/verify-no-comments.mjs` | 种子域纯度 `checked=8 failed=0`（361ms）；零注释检查 `343 files clean`（229ms） | 0 英文 camelCase key、0 `-01` 假枚举、0 裸像素标签、0 对客话术 | `verify-seed-domain-purity` 0 失败 & `verify-no-comments` 0 违规 |
| **G4** | 模板骨架冻结与形态合规率 | 15 | `node scripts/verify-archetype-runtime-parity.mjs` + `contracts/form-container-thresholds.json` | PC 15 canonical + 22 别名 = 37 映射（2 个降级告警：`scenario-gantt`、`scenario-timeline`）；H5 9 canonical + 35 别名 = 44 映射；阈值契约存在 | PC 弹窗/抽屉严格单列、PC 模板骨架冻结 100%；H5 无条件长表单同页分组折叠，仅 `hasConditionalBranch` 切 `TPL-30` 向导 | 0 个未声明原型映射、0 个违规多列弹窗/抽屉 |
| **G5** | 双端对称与免刷新联动率 | 10 | `node scripts/verify-qa-hud-parity.mjs` | PC+H5 HUD 对称通过，31 个 `data-testid` 令牌与持久化 `localStorage` 键校验通过（122ms） | HUD 100% 对称 + `storage`/`BroadcastChannel` 跨端免刷新联动 | `verify-qa-hud-parity` 0 失败 |
| **G6** | 对客自助导览完成度 | 5 | `scripts/build-preview-hub.mjs` 存在性及导览产物检查 | `scripts/build-preview-hub.mjs` 已就位；3–5 步零话术对客导览与确认清单导出待补齐 | 3–5 步零话术自助导览 + 客户对齐清单导出可用 | 严禁出现销售话术、内部术语或裸像素尺寸 |
| **G7** | 全量门禁全绿率 | 10 | `node scripts/run-verify-gate.mjs --full && npm run verify:self-test` | 单项静态探针 7/7 全部 PASS（本次健康度聚合脚本 100/100） | `run-verify-gate --full` + `verify:self-test` = 100% | 关键静态门禁 0 跳过、0 静默失败 |
| **G8** | 验证效率 | 5 | `node scripts/demo-health-score.mjs` | 7 项核心探针合计耗时约 2.0s（`verify-domain-blueprints` 711ms、`verify-seed-domain-purity` 522ms、其余均 < 250ms） | 健康度聚合 `<= 5000ms`；增量静态门禁 `<= 15000ms` | 健康度聚合 `<= 10000ms` |

## 评分计算说明

运行一键只读健康度评分卡：

```bash
node scripts/demo-health-score.mjs
node scripts/demo-health-score.mjs --json
```

- 综合健康分按 G1–G8 权重加权求和（满分 100）。
- 每项探针均为只读执行，不修改业务实例或脚手架文件。
- 当任一检查探针失败或缺失关键单一事实来源文件时，脚本返回非零退出码（`1`）。
