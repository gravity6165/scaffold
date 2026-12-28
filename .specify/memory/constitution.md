# Project Constitution

## 1. Purpose and Scope

This repository is an industry-agnostic Spec-Driven Dual-End Demo Factory Scaffold. **AI 负责实现，产品判断与审美决策由人主导。** Every new business domain or feature change begins in `specs/<id>-<feature>/spec.md`, flows through `plan.md`, Step 1.5 `/validate` Domain Modeling, and `contracts/dual-end-contract.json`, and converges across three surfaces:

1. PC Admin Console (`apps/pc-admin`, Next.js 14 static export `out/`).
2. Frontline Staff H5 (`apps/h5-mobile`, `world-internal` inside `MobileShell` 390x780).
3. External Client H5 (`apps/h5-mobile`, `world-external` inside `MobileShell` 390x780).

## 2. Spec-Driven Convergence Rules

- `spec.md` is the single source of truth for WHAT and WHY in pure business language.
- `contracts/dual-end-contract.json` is the single source of truth for shared entities, roles, menus, `subRoutes`, statuses, and audit actions.
- `contracts/archetype-registry.json` is the authoritative registry of Enterprise UI Archetypes, container boundaries, H5 parity mappings, and external Playwright conformance checks.
- Whenever `spec.md` changes, run spec-to-code convergence to update `plan.md`, `tasks.md`, `contracts/dual-end-contract.json`, PC, H5, and `public/qa-review.html`, then pass `npm run verify`.

## 3. PC Admin Architecture and Ant Design v5 Density

- All UI controls bind to CSS custom properties in `globals.css`: `--control-height: 32px`, `--control-height-sm: 24px`, `--control-height-lg: 40px`, `--control-font-size: 14px`, `--control-font-size-lg: 16px`, `--control-radius: 6px`, `--control-padding-x-button: 15px`, `--control-padding-x-input: 11px`.
- Single-Responsibility Menus: one primary entity per sidebar menu and strictly one list per tab (single-table-per-menu, or Tab-isolated when a page renders `>= 2` tables). Sub-pages such as `/<entity>/new` and `/<entity>/detail` register in parent menu `subRoutes` without polluting the sidebar, and static export uses query parameters (`?id=...`) rather than dynamic `[id]` path segments.
- Wide-table hygiene: default visible columns <= 9, conditional column selector only when total columns > 9, single-layer horizontal scroll, right-aligned sticky action column (`w-px whitespace-nowrap`), borderless text-link row actions (zero filled row action pills or generic `详情处理` buttons), clickable first-column ID linking to detail view, zero KPI helper text, zero filler `CardDescription`.
- Zero subtitles: omit `subtitle=` props on `PageHeader`, `FormPageShell`, `AdvancedDetailShell`, and `StepWizardShell` (business intent belongs in the page title or empty state, never filler subtitles).
- Independent sidebar scroll: `AdminShell` uses `h-screen` + `overflow-hidden` so the left navigation sidebar remains pinned independently when the main content viewport scrolls.

### 3.1 Enterprise UI Archetype & Form Container Matrix

- Lightweight Drawer or Modal: strictly <= 6 flat fields and zero sub-tables.
- Basic or Grouped Full-Page Form (`FormPageShell`): >= 7 flat fields or multi-group configuration, using 3-column white group cards, top-aligned labels, and a sticky bottom action bar.
- Master-Detail 1-to-N Document Form (`FormPageShell` + `EditableSubTable`): any document with header + 1-to-N line items MUST use a dedicated full page (`/<entity>/new`), dynamic row add/remove (`minRows >= 1`), live totals, and a sticky bottom action bar. Flattening 1-to-N lines into a single-row Drawer is strictly forbidden.
- Step Wizard Form (`StepWizardShell`): multi-stage sequential flows using `orientation: 'horizontal' | 'vertical'` with step validation guards.
- Advanced Workflow Detail (`AdvancedDetailShell`): summary header card, horizontal status stepper, and tabbed detail/audit panels.
- Split Master-Detail (`SplitMasterDetailShell`): searchable narrow left list + wide right detail pane.
- Result and Exception (`ResultStatusShell`): centered result card (`success`, `warning`, `error`) or canvas-level exception (`403`, `404`, `500`) with recovery actions.
- Every business page using an archetype shell emits `data-archetype` and canonical `data-slot` hooks so automated Playwright conformance tests inherit automatically.


### 3.2 Shift-Left Quality Invariants

- **Step 1.5 `/validate` Domain Modeling**: Before implementation, verify transactional documents (`合同|订单|入库单|出库单|请购|采购单|结算|盘点|报销|开票`) use `entityKind` + `cardinality: '1:N'` + `lineItemsSchema` with `>= 2` seed line items (1:N master-detail anti-flattening), and collection-record/document menu roots render a list (`DataTable`/`DomainCrudPage`/`CrudWorkspace`) rather than a bare form (list-first anti-inversion).
- **1:N Full-Page Iron Law**: Every 1:N master-detail form MUST use dedicated full-page `/<entity>/new` and `/<entity>/detail` routes composed via `DomainMasterDetailPage` / `FormPageShell` + `EditableSubTable`. Rendering `<EditableSubTable` inside `<Drawer>` is strictly banned and hard-blocked by both `verify-pc-ui-hygiene.mjs` and `verify-domain-model.mjs` balanced JSX AST ancestor-stack checks.
- **Read-Only Blueprint Detail Pages**: Pure blueprint detail pages (`/templates/detail-workflow`, `/templates/split-pane`) MUST be strictly read-only views (no state-mutating workflow or status-toggle buttons, no inline `<input>`/`<select>`/`<textarea>`). Business workflow detail pages may carry workflow actions.
- **Anti-Truncation Detail Field Layout**: Detail summary and description fields on BOTH PC (`AdvancedDetailShell`) and H5 (`H5DetailShell`) MUST use vertical stacked label-above-value layout with `break-words whitespace-normal` (never `truncate` or `flex justify-between` single-line collision), allowing arbitrarily long labels and values without truncation.
- **PageHeader Height Parity**: `PageHeader` MUST enforce `min-h-[var(--control-height)]` so pages without right-side action buttons (e.g., `/audit`) match the exact pixel height of pages with 32px action buttons (e.g., `/users`).
- **Drawer Backdrop & Escape Dismiss**: Every PC `Drawer` and H5 `H5ActionSheet` MUST dismiss when clicking outside the drawer panel on the backdrop overlay (with `stopPropagation` on the panel) and on pressing `Escape`.
- **Minimal Left-Arrow Return**: `FormPageShell` and `AdvancedDetailShell` MUST expose `data-slot="back-arrow"` as a minimal left-arrow icon without bordered `返回列表` buttons.
- **Calendar 3-View Standard**: Scheduling calendars (`CalendarMonthDayView`) MUST default to Month view and support Month, Week (7-day Mon-Sun hourly grid), and Day views.
- **Blueprint Showcase Catalog**: The root route `/` (`业务类型样式总览`) and `/templates/catalog` make all registered PC and H5 archetypes discoverable with category filtering and direct navigation links.
- **Stable Persistent QA `localStorage` & Iconized Controls**: Dual-end QA storage keys (`QA_STORAGE_KEYS.manifestState` and `QA_STORAGE_KEYS.inbox`) MUST use stable unversioned keys (forbid `_v4`/`_v5`/`_v6`/`_v7` volatile key rotation) so user QA acceptance history is never wiped on deploy. Both PC & H5 `QaReviewHud` MUST skip already-passed items (`status !== 'pass'`), display terminal completion text `验收完毕`, omit `qa-hud-overview`, never attach `cursor-grab` on status counters, provide a one-click reset action, and use icon buttons with hover tooltips for collapse/expand, reset, copy, and exit.
- **H5 Detail Page Minimalism**: Staff H5 detail views (`H5DetailShell`) MUST omit redundant bottom action bars when top-left back navigation already suffices.
- **Decoupled Archetype Catalog Law**: Every archetype on `/` MUST point to a dedicated `/templates/*` route, NEVER reusing starter pages (`/users`, `/org`, `/roles`, `/menus`, `/audit`).
- **3-Mode Master-Detail Separation Law**: 1:N Master-Detail pages MUST separate `new` (blank `FormPageShell`), `edit` (`FormPageShell` with read-only `data-slot="edit-identity-bar"`), and `detail` (`AdvancedDetailShell` with Descriptions grid + workflow rail + read-only `DataTable` — NEVER disabled inputs).
- **Interactive Visualization Law**: Calendar, Gantt, Kanban, and Timeline templates MUST implement real interactive operations and transitions (drag/drop, pointer drag/resize, scale/layout toggles, inline create/edit), never static shells.
- **Spec-Driven Business KPI Law**: Every business list MUST declare domain-specific `kpiMetrics` in its Spec/Contract (or explicitly omit KPIs); hardcoding generic `记录总数 / 已办结项 / 待跟进项 / 覆盖分类` across businesses is strictly banned.
- **QR/Barcode-Only Voucher Law**: Any verification/redemption voucher MUST use a rendered QR code or Barcode with scan verification; text `核销码` (any digit length) and `核销链接` are strictly banned.
- **Enterprise Shell Foundation Law**: `AdminShell` MUST provide collapsible sidebar rail (`sidebar-collapse-toggle`), dynamic breadcrumbs (`header-breadcrumbs`), multi-tab bar (`multi-tab-bar`), and command palette (`command-palette-trigger`).
- **Ant Design 8-Color Theme + Light/Dark Mode Law**: `AdminShell` MUST expose `theme-switcher-trigger` (selecting across the 8 canonical Ant Design brand palettes: `#1677ff` blue, `#f5222d` red, `#fa541c` volcano, `#faad14` gold, `#13c2c2` cyan, `#52c41a` green, `#2f54eb` geekblue, `#722ed1` purple via `data-brand`) and `theme-mode-toggle` (switching light/dark mode via `data-theme="dark"`). `globals.css` MUST define `[data-theme="dark"]` tokens and all 8 Ant Design brand hex codes, enforced by Gate G in `verify-pc-ui-hygiene.mjs` and verified end-to-end by `verify-browser-real.mjs`.
- **Gate J — Status Dot Badge, All-Expanded Sidebar & Pure-Vector Brand/Favicon Law (v14)**: `StatusBadge` in `primitives.tsx` MUST render an Ant Design Status Dot Badge (`data-status-badge="dot"`, 6px `h-1.5 w-1.5` semantic dot, zero background pill or border); `AdminShell.tsx` MUST expand all level-1 sidebar groups by default (forbid partial `DEFAULT_EXPANDED_GROUPS`, emit `data-sidebar-group` and `data-expanded`) and render a crisp vector icon brand logo (`data-brand-logo="icon"`, forbid `.slice(0, 1)` letter fallback); PC (`public/favicon.svg`, `src/app/icon.svg`) and H5 (`public/favicon.svg`) favicons MUST be pure-vector SVGs with zero `<text>` elements.
- **Gate K — Theme-Synced Flow Progress, Hidden Sidebar Scrollbar & True 100% Responsive Charts Law (v15)**: `AdvancedDetailShell.tsx` `statusSteps` MUST use `var(--brand-primary)` for `finish` & `process` nodes and `finish` connector lines (forbid `bg-emerald-` / `border-emerald-`); `AdminShell.tsx` sidebar `<nav>` MUST use `scrollbar-none` (`data-sidebar-nav="true"`, forbid `scrollbar-thin`) backed by `.scrollbar-none` (`scrollbar-width: none` and `::-webkit-scrollbar`) in `globals.css`; wide line/area/bar/funnel SVG charts MUST use `ResponsiveChartBox.tsx` (`ResizeObserver` + `data-responsive-chart="true"`) with dynamic `viewBox` width and zero `preserveAspectRatio="xMidYMid meet"` or `max-h-[` letterboxing.
- **Gate L — Theme-Synced StepWizardShell, RichTextEditor, Multi-Select Batch List & Loading Primitives Law (v16)**: `StepWizardShell.tsx` MUST use `var(--brand-primary)` and `var(--brand-primary-soft)` for done circles, active backgrounds, and done connector lines (forbid `bg-emerald-`, `border-emerald-`, `bg-blue-50`); `RichTextEditor.tsx` MUST expose `data-richtext-editor="true"` with theme-synced toolbar state and preview toggle; at least one admin list page MUST wire `<DataTable selectable batchActions={...} />`; and `primitives.tsx` MUST export `LoadingSpinner` (`data-loading-spinner="true"`), `SkeletonBlock` (`data-skeleton="true"`), `SkeletonCardGrid`, `SkeletonTable`, and `Button` `loading` prop.

- **Gate M — Official shadcn/ui & Ant Design v5/v6 Token Wall (v17)**: `apps/pc-admin/components.json` and `apps/pc-admin/src/lib/utils.ts` MUST exist; `apps/pc-admin/package.json` MUST depend on `@radix-ui/react-dialog`, `@radix-ui/react-slot`, `class-variance-authority`, `clsx`, `tailwind-merge`, and `sonner`, and MUST NOT contain `@ui-sdk` (ZERO `@ui-sdk` imports in `apps/pc-admin/src/`). Official single-file atomic components (`button.tsx`, `input.tsx`, `card.tsx`, `table.tsx`, `sheet.tsx`, `alert-dialog.tsx`, `tabs.tsx`, `checkbox.tsx`, `skeleton.tsx`, `sonner.tsx`) MUST exist under `apps/pc-admin/src/components/ui/`. `globals.css` MUST declare `--control-height: 32px`, `--control-font-size: 14px`, `--control-radius: 6px`, `--radius-surface: 8px`, `--antd-card-padding: 24px`, `--antd-table-cell-padding-y: 12px`, `--antd-table-cell-padding-x: 16px`, and bridge `--primary: var(--brand-primary)`. H5 overlays MUST remain inside `absolute inset-0` to prevent `document.body` portal leaks outside `MobileShell`.
- **Gate N — Dark Mode Readiness & Contrast Wall (v18)**: `globals.css` under `[data-theme="dark"]` MUST define dark semantic overrides for pastel backgrounds (`bg-emerald-50`, `bg-amber-50`, `bg-blue-50`, `bg-rose-50`, `bg-red-50`, `bg-slate-200`), semantic borders (`border-emerald-200`, `border-amber-200`, `border-blue-200`), and dark semantic text (`text-emerald-700`, `text-amber-700`, `text-blue-700`, `text-rose-700`). `verify-browser-real.mjs` MUST run a multi-page Chromium dark-mode bright-slab (`luminance > 0.65` on visible non-primary/non-dot boxes `>= 80x28`) and WCAG contrast (`ratio < 3.0`) audit across core routes and all three import-wizard steps.
- **PC Admin 8-Group Canonical Taxonomy (63 Menus)**: PC Admin sidebar navigation MUST organize menus into exactly 8 canonical groups from `contracts/dual-end-contract.json` (`CANONICAL_MENU_GROUPS` in `demoStore.tsx`): `总览与系统` (14), `列表与台账` (11), `详情与流程` (7), `表单与向导` (7), `视图与排程` (11), `智能协作` (4), `结果与异常` (5), and `基础组件` (4). Legacy `扩展场景` is removed, and all existing `/templates/*` URL paths remain immutable.
- **ECharts-Only Chart Standard (v33)**: All analytical and business charts across both the 7-page `数据图表` suite (`/templates/charts-bar`, `/templates/charts-line`, `/templates/charts-combo`, `/templates/charts-pie`, `/templates/charts-gauge`, `/templates/charts-radar-funnel`, `/templates/charts-relation`) and `/templates/dashboard-analytics` MUST render through the unified `SpecChart` (ECharts) wrapper. Hand-coded SVG charts are strictly prohibited.

## 4. H5 Mobile Dual-Surface and Ergonomics

- Strict surface separation via `world-internal` (staff blue/white) and `world-external` (client warm neutral).
- Desktop preview wrapped in 390x780 `MobileShell`; all demo simulation triggers live outside the phone frame on the right rail.
- Every bottom-bar view uses three-tier Flex layout (`fixed inset-0 flex h-full flex-col overflow-hidden` with `shrink-0` header, `min-h-0 flex-1 overflow-y-auto` body, `shrink-0` footer). Never use `fixed bottom-0` inside a transformed phone frame.
- Staff action cards include direct in-flow Client Preview triggers.
- PC 1-to-N Master-Detail forms mirror on H5 via `H5DocumentFormShell` + `H5LineCardList` repeatable cards (`data-slot="subtable-row"`), never horizontal desktop tables.

## 5. Human-in-the-Loop QA and Automated Gates

- Symmetric `?qa=1` `QaReviewHud` on PC Admin and H5 Mobile with `public/qa-review.html` synced via `localStorage` and `BroadcastChannel`. Default URLs without `?qa=1` render zero QA UI.
- Global UI Copy Wall: zero brackets/parentheses, zero colons in UI copy, zero middle dots, zero long dashes, zero `SLA` wording, and zero internal technical/buzzword jargon (`字段`, `枚举`, `接口`, `状态机`, `契约`, `落盘`, `组件`, `渲染`, `赋能`, `抓手`, `闭环`, `沉淀`, `链路`, `CRUD`, `Demo`) on visible JSX text.
- Zero code comments in `.ts`, `.tsx`, `.js`, `.mjs`, `.css`.
- Every permanent verification script in `scripts/` must include `--self-test` negative probes.

## 7. Spec-First and Bidirectional Audit Protocol

Every **Add**, **Modify**, or **Delete** change must follow the mandatory protocol documented in `.specify/AGENT-WORKFLOW.md`:

1. **Spec-First**: Instantiate `.specify/templates/spec-template.md`, `plan-template.md`, and `tasks-template.md` and update `specs/<feature>/spec.md`, `plan.md`, and `tasks.md` before editing code. For deletions, remove the corresponding row(s) from the Traceability Matrix first.
1.5. **`/validate` Domain Modeling**: Run `node scripts/verify-domain-model.mjs` and a Zero-Context Modeling Red-Team Audit to reject flattened 1:1 transactional docs and inverted form-first collection roots before implementation.
2. **Red-Gate Proof**: Run `node scripts/verify-spec-sync.mjs` before coding and confirm it fails with the exact expected forward miss or reverse orphan drift while passing Spec Quality Lint on every modified spec.
3. **Fresh Scoped Implementation**: Implement via a fresh worker scoped only to the updated spec section, target file paths, and acceptance criteria, cleaning up all deleted routes, menus, contract fields, and QA items.
4. **Bidirectional Green Gate**: Run `npm run qa:manifest && npm run verify:self-test && npm run verify && npm run verify:browser` until all checks pass 100%.
5. **Fresh Read-Only Spec Audit**: For multi-file or behavior changes, run a fresh read-only auditor given only `spec.md` and `git diff` to verify behavioral acceptance criteria without prior-conversation bias.

## Agent Execution Boundary

- 权威执行入口为仓库根目录的 `AGENTS.md`，可复用四阶段提示词模板位于 `docs/sharpened-workflow-prompt.md`。
- 主会话严格限定于需求讨论、方案设计、子代理委派、只读校验与独立审计，禁止直接编辑源码、脚本、样式、契约或规范文件，也禁止在主上下文堆积大段实现日志。
- 执行子代理必须以 `worker.md` 前言启动，严格限定在所分配的文件作用域内完成改动并先通过本地类型检查与验证命令，再返回精简摘要。
- 新业务模块统一执行四阶段流程: 需求输入与边界澄清、生成模块规范与差异化指标、调用 `node scripts/select-template.mjs "<需求描述>"` 匹配模板、运行全量验证墙与真实浏览器验收。
- Cloudflare Pages 部署、数据删除与共享外部写入必须暂停并等待操作者明确批准。

## Mobile UI Constitution

- **White-Box v33 Stack (`shadcn/ui + vaul + Radix Sheet + useIsMobile`)**: Every mobile primitive, overlay, and business view uses local white-box `shadcn/ui` components backed by `vaul` Drawer, Radix `Sheet`, `cva` variants, semantic `--m-*` / `--brand-*` tokens, and `useIsMobile` responsive branching. `@ui-sdk/*`, `antd-mobile`, `vant`, and bespoke inline-styled primitives without `cva` + design tokens are strictly prohibited.
- **Kingdee Mobile 5-Category Taxonomy & Directory Switcher**: Mobile typical pages map strictly to 5 Kingdee-aligned categories: `首页`, `列表页`, `表单页`, `详情页`, `个人中心页`. Preview navigation uses a desktop left directory rail on wide viewports and a narrow-screen cascading dropdown on compact viewports.
- **Stage Frame Isolation & Unified 8-Palette Color Dropdown**: Desktop preview renders a pure matte black (`#000000`) frame with zero metallic rim gradients. Global stage controls (device form switch, compact top color dropdown sharing the exact 8 canonical Ant Design palettes `#1677ff`, `#f5222d`, `#fa541c`, `#faad14`, `#13c2c2`, `#52c41a`, `#2f54eb`, `#722ed1` with PC Admin, light/dark toggle, reset data) live outside the frame in `DeviceToolbar.tsx`. Business views never duplicate global stage controls.
- **Dual-Namespace Safe Reset**: Preferences (`demo_factory_h5_prefs_v1`: `brand`, `theme`, `desktopMode`) are isolated from demo business data (`demo_factory_h5_demo_data_v1`). Calling `resetAllData()` clears only business data, increments monotonic `resetEpoch`, and preserves stage preferences.
- **Radix / Vaul Overlay Discipline**: `MobileDialog`, `MobileBottomSheet` (`vaul` Drawer), Radix `Sheet`, and `MobileActionSheet` portal strictly into `#mobile-overlay-root`, enforce focus trap, Escape LIFO dismissal, focus restoration, and background `aria-hidden="true"` / `inert` isolation.
- **Gesture & Viewport Safety**: Only `MobileBottomSheet` binds `GestureController`, never dismissing mid-scroll when `startOrigin === 'body' && startScrollTop > 0`. Inputs and sheets consume `MobileViewportManager` (`visualViewport` + `mobile-visual-viewport-change`) so keyboard insets never obscure focused controls.
- **Frozen Registry**: All Wave 1 primitives and overlays are registered in `contracts/mobile-ui-registry.json` (`frozenVersion: "1.0.0"`, `wave1Frozen: true`).

## Page-Level SRP & Feedback Rhythm

- **Platform IA & SRP Rules**: Mobile navigation and screen composition must follow `design-knowledge/ia-srp-rules.json` (bottom TabBar 2–5 items, recommended <= 4, labels 2–6 chars; `launcher` screens limited to 1 widget family with 4-column tile grid and zero KPI cards, alert feeds, or inline forms).
- **Feedback Rhythm**: Loading, toast, and form feedback timing must follow `design-knowledge/feedback-rhythm.json` (suppress loaders below 200ms, spinner 200–5000ms, determinate above 5000ms, toast 2000ms default, lock primary CTA on submit, preserve user input on retryable error).
- **Screen IA Contracts**: Every core mobile screen maps to one mutually exclusive contract in `design-knowledge/screen-ia-contracts/` (`workbench-launcher`, `inbox-action-list`, `analytics-overview`, `record-detail`, `single-biz-form`), enforced by `scripts/verify-screen-srp.mjs`.
