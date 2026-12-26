# Agent Spec Template

## Overview

写明业务目标、目标角色、核心闭环与明确不包含的边界。所有表述使用可核验的业务语言，禁止出现占位词。

## 1. 业务域与页面原型归属表

| Spec ID | Surface | Primary Route | Kingdee Archetype | Menu Group | QA Check ID |
| --- | --- | --- | --- | --- | --- |
| `<DOM-01>` | `PC Admin` | `/<module-path>` | `列表页` | `列表页` | `PC-01` |
| `<DOM-02>` | `PC Admin` | `/<module-path>/new` | `表单页` | `表单页` | `PC-01` |
| `<DOM-03>` | `H5 Mobile` | `/<h5-path>` | `详情页` | `详情页` | `H5-01` |

## 2. 组件与注册表契约表

所有界面元素必须直接引用白盒注册表与官方原语（`shadcn/ui`、`vaul` Drawer、Radix `Sheet`、`SegmentedFilter`、`SpecChart`），禁止手写临时内联样式原语或手绘 SVG 图表。

| 区域 | 组件/原语名称 | 来源路径或包 | 约束与禁用项 |
| --- | --- | --- | --- |
| 筛选栏 | `SegmentedFilter` / `Input` | `apps/pc-admin/src/components/ui/` | 统一 `32px` 高度，禁止散落自定义按钮组 |
| 表格 | `DataTable` | `apps/pc-admin/src/components/ui/table.tsx` | 默认可见列 `<= 9`，操作列右固定 |
| 图表 | `SpecChart` | ECharts 封装组件 | 严禁手写 SVG 折线图、柱状图、饼图 |
| H5 弹层 | `vaul` Drawer / Radix `Sheet` | `apps/h5-mobile/src/components/ui/` | 强制挂载 `#mobile-overlay-root`，结合 `useIsMobile` 分支 |

## 3. 首屏布局骨架与密度约束

| 端与视口 | 栅格与列数 | 固定栏与滚动容器 | 控件高度与点击热区 | 间距令牌 |
| --- | --- | --- | --- | --- |
| PC (`1440x900`) | 筛选栏 + 指标卡(可选) + 单一主列表；表单 3 列白卡分组 | `AdminShell` `h-screen overflow-hidden` 独立侧栏滚动；表单底部 sticky 操作栏 | `32px` (`--control-height`)，`14px` 正文字号，`6px` 圆角 | `--layout-gap` 统一卡片与模块间距 |
| H5 (`390x780`) | 三段式 Flex 容器（顶栏 / 主体滚动 / 底部固定栏） | `min-h-0 flex-1 overflow-y-auto`，禁止 `fixed bottom-0` | `>= 44px` 最小点击热区，防遮挡 `visualViewport` 适配 | `--m-surface-*` 与 `--m-radius-*` |

## 4. 状态流转与重置数据矩阵

| 状态 | 触发条件 | 界面表现 | 可执行操作与恢复路径 |
| --- | --- | --- | --- |
| Normal | 正常加载且存在记录 | 展示真实业务数据与状态圆点徽标 | 支持筛选、新建、编辑、跳转详情 |
| Empty | 无匹配记录或首次清空 | 展示精简空状态图标与一句引导文案 | 提供清除筛选或主操作新建按钮 |
| Loading | 异步请求 `> 200ms` | 使用 `SkeletonBlock` / `SkeletonTable` / `LoadingSpinner` | 禁止闪烁，低于 `200ms` 不展示骨架 |
| Error | 校验失败或请求异常 | 保留用户输入，行内或顶部语义色提示 | 支持原地重试，禁止丢失表单草稿 |
| Reset Data | 点击工具栏重置数据 | 仅清理 `demo_factory_h5_demo_data_v1` 并递增 `resetEpoch` | 保留主题色、亮暗模式与设备形态偏好 |

## 5. 双端数据契约字段表

| Entity | Key Fields | Cardinality | PC 展示与编辑规则 | H5 同步规则 |
| --- | --- | --- | --- | --- |
| `<EntityName>` | `id`, `code`, `status`, `updatedAt` | `1:1` 或 `1:N` | `1:N` 主从单据强制独立 `/new`、`/edit`、`/detail` 全页路由 | 使用 `H5DocumentFormShell` + `H5LineCardList` 可重复卡片 |

## 6. 可机检验收标准与门禁映射

## Acceptance Criteria

| 标准编号 | 验收维度 | 断言条件（DOM / 视口 / 对比度 / 行为） | 对应门禁脚本 |
| --- | --- | --- | --- |
| `AC-01` | 路由与契约一致性 | 表格内每条路由在 `dual-end-contract.json` 与磁盘 `page.tsx` 双向对齐 | `scripts/verify-spec-sync.mjs` |
| `AC-02` | 领域模型与反扁平化 | `1:N` 单据具备 `lineItemsSchema` 且 `>= 2` 条种子明细，禁止在 `Drawer` 内嵌 `EditableSubTable` | `scripts/verify-domain-model.mjs` |
| `AC-03` | 视觉密度与文案卫生 | PC `32px` / H5 `44px` 热区达标，零代码注释，零禁止文案与内部术语 | `scripts/verify-pc-ui-hygiene.mjs` / `verify-no-comments.mjs` |
| `AC-04` | 主题与暗黑模式对比度 | 8 套 Ant Design 品牌色与暗黑模式无 `luminance > 0.65` 亮块且对比度达标 | `scripts/verify-browser-real.mjs` |
