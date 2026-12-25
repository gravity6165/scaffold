# Demo Factory Scaffold Gaps Backlog

> 用于沉淀 Overnight Lab 多行业/多系统压力测试中暴露的脚手架缺口，按 12 个评估维度持续追踪。

## 12 个评估维度

1. **蓝图 Schema 表达力**：拓扑（`tree` / `1:N` / `1:N:M` / `effective-dated` / `batch-aggregation`）、条件规则、附件与时间语义是否够用。
2. **原型分发与路由准确度**：`compose-from-blueprint.mjs` 是否将不同业务实体精准分发到匹配的 PC / H5 Archetype。
3. **状态机与权限闭环**：多角色流转、条件分支、退回重提、终态可达性与 RBAC 权限校验是否完整。
4. **字段中文与文案预算**：字段标签 100% 中文、PC 菜单 ≤ 8 字、新建按钮 ≤ 8 字、H5 宫格磁贴 ≤ 5 字。
5. **种子数据真实度**：`seedDictionary` 注入后的行业名词、人员姓名、编码规则、关联外键是否逼真且无串味。
6. **主从子表与复杂表单**：`1:N` / `1:N:M` 明细编辑、汇总计算、吸底操作栏与分步向导校验是否稳健。
7. **批量聚合与看板流转**：`batch-aggregation` 汇总守恒、泳道看板拖拽状态变更、批量操作体验。
8. **附件取证与扫码防错**：现场拍照、多图必填拦截、扫码核验交互在双端是否贯通。
9. **PC 端 UI 卫生与密度**：列表首屏、宽表 ≤ 9 列、KPI 卡片纯净、无多余 Filler 文案与嵌套弹窗。
10. **H5 移动端体验与对齐**：带壳预览沉浸感、底部 Tab、单职责工作台磁贴与 PC 端契约对称。
11. **编译产物与类型安全**：`compose-from-blueprint.mjs`、`instantiate-demo.mjs`、TypeScript 编译与静态检查零报错。
12. **自动化回归与可观测性**：验证门禁覆盖率、失败定位清晰度与跨轮次回归可追溯性。

---

## 必须补

<!-- 记录阻断编译、破坏闭环或严重失真的缺口 -->
- `[R02][维度4/6 表单与表格]` 表头与向导表单存在重复泛型标签（多个 `编号`/`金额`/`业务字段`），需优先直读蓝图 `field.label` 而非二次泛化映射。
- `[R02][维度5 移动端角色切换]` H5 `我的` 或独立预览模式下缺少可直接切换角色的控件（目前依赖外置 `DevicePreview` 右侧面板）。
- `[R02][维度1/4 树表与看板]` 树表缺少行级展开/折叠交互，部分看板状态列计数与筛选统计不一致，PC 存在 React hydration `#418` 警告需排查。

## 建议增强

<!-- 记录体验打磨、表达力提升或效率优化建议 -->
- `[R02][维度6 拟真数据]` 子表金额汇总联动（如 `netPayableAmount = appliedAmount - retentionDeducted`），首页柱状图各实体条数差异化。
- `[R02][维度4 看板交互]` 看板卡片支持拖拽流转。

## 已修复归档（Round 02）

- `[R02-FIXED][台账维度11]` 编译器 `scripts/compose-from-blueprint.mjs`：对无 `stateMachine` 的 `master` 实体尊重蓝图声明的 `status` 字段 `enum` 取值（commit `d8ec348`）。
- `[R02-FIXED][台账维度2、3]` 多阶段审批聚合（`listPendingApprovals` / `decideApproval`）+ 专用跨实体 PC `/approvals` 待办箱（`BlueprintApprovalCenterPage`）。
- `[R02-FIXED][台账维度6]` `StepWizardShell` 与 `FormPageShell` 补齐真实表单校验（`min=0`、`maxLength=100`、必填校验、负数金额拦截）。
- `[R02-FIXED][台账维度3、4、10]` RBAC 审批按钮守卫、终态记录 `编辑`/`删除` 抑制、扩展中文状态与 H5 详情页字段中文化本地化。

## 已修复归档（Round 01）

- `[R01-FIXED][台账维度11]` 树节点父级可空类型（`parentNodeId?: string | null`）、`types.gen.ts` 自动补齐 `id: string` 与结构字段、`versionNo` 统一为 `string`、`seedDictionary` 模糊匹配（`scripts/compose-from-blueprint.mjs`，commit `db0fee7`）。
- `[R01-FIXED][台账维度2、4、5]` 跨领域月子中心种子隔离（消除 `1号药膳灶` / `产后第1周排露调理方案`）、`/dashboard` 分析页路由分发、`active` 状态中文化与 KPI `其他状态` 口径修正、RBAC 拦截 Toast 中文角色名。
