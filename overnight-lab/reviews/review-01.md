# Stage Review 01 — Overnight Lab (Rounds 01–03)

> 覆盖范围：`round-01` ~ `round-03`（前 3 轮多行业蓝图压测与脚手架自演进阶段复盘）

## 1. 已覆盖矩阵（3 / 9 系统家族）

| 轮次 | 业务实例 | 系统家族 | 行业 | 复杂度 | 首次构建 | 综合得分 | 报告 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `round-01` | `auto-parts-mes` | `MES/QMS` | 汽车零部件离散制造 | 复杂 | 失败（修复类型后通过） | `5.0 / 10` | `rounds/round-01.md` |
| `round-02` | `epc-contract-bpm` | `OA/BPM` | 工程总包与建筑施工 | 复杂 | 失败（修复枚举后通过） | `5.0 / 10` | `rounds/round-02.md` |
| `round-03` | `cross-border-erp` | `ERP` | 跨境贸易与供应链分销 | 复杂 | **通过（156ms 实例化 + 全量构建 0 错误）** | **`6.2 / 10`** | `rounds/round-03.md` |

## 2. 演进速度与质量趋势

- **首次构建通过率（First-Try Build Pass Rate）**：从 `0%`（R01、R02）跃升至 **`100%`**（R03：`npm run instantiate` 156ms、10 个 PC 页面、26 个 Zone-0 锁定项、3 项门禁、PC `next build` 14/14 静态页面、H5 `tsc && vite build` 全部退出码 `0`）。
- **UX / QA 综合评分**：`5.0` → `5.0` → **`6.2`**（**+1.2**）。
- **编译器与运行时加固**：累计沉淀 **5 次 git commits** 加固核心编译器与双端运行时。
- **关键跨轮次里程碑**：
  - R01：解决树节点父级可空类型、跨领域月子中心种子隔离、`/dashboard` 分发与中文角色提示。
  - R02：补齐无状态机主数据 `status` 枚举保留、专用 `/approvals` 跨实体审批中心、真实表单校验、RBAC 只读守卫与终态按钮抑制。
  - R03：直读蓝图 `ENTITY_FIELD_LABELS` 消除泛型重名与 H5 原始英文键、补齐主数据状态枚举透传、扩展 `APPROVAL_TO_RE` 聚合全部 4 个模块并同步角标、`list-crud`/`step-wizard`/`advanced-detail` 默认改为 `列表视图`。

## 3. 进入 Round 04–06 的 Top 5 遗留缺口

1. **React hydration `#418` 不匹配**：`/approvals` 及客户端 store 在 SSR hydration 阶段读取状态引发 mismatch。
2. **`StepWizardShell` 步骤跳步绕过校验 + 附件上传面板缺失**：步骤头直跳可绕过 Step 1/2 校验；`customs_declaration` 详情流转视图缺少附件上传面板。
3. **主数据终态守卫与非审批流转 RBAC 守卫**：缺少 `discontinued` / `已停用` 终态守卫；详情页非审批流转缺少 RBAC 校验（例如 `trade_specialist` 流转 `customs_declaration` 草稿）。
4. **H5 独立模式角色切换与数据重置入口**：脱离 `DevicePreview` 外置面板时，H5 `我的` Tab 缺少应用内角色切换器与 `重置数据` 入口。
5. **Mock 种子跨字段算术一致性与图表计数差异化**：如 `cnyAmount = foreignAmount * exchangeRate` 联动计算，以及首页柱状图各实体条数差异化（不再平铺为 12）。

## 4. 下一轮规划（Round 04）

- **目标业务域**：**仓储物流 WMS/TMS + 电商仓配波次拣货与动态库存盘点**（`wms-wave-picking`，复杂度 `复杂`）
- **核心压测重点**：
  - 树表展开/折叠交互（tree-table expand/collapse）
  - 批量波次聚合（batch wave aggregation）
  - 条码/二维码扫码核验（barcode/QR scan verification）
  - 回归验证 Round 03 的 `ENTITY_FIELD_LABELS` 透传与多实体审批聚合升级效果
