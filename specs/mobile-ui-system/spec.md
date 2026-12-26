# Mobile UI System Specification

## 1. Visual Hierarchy & Surface Architecture

The mobile workspace operates on four clear tonal layers mapped to `--m-surface-*` tokens and canonical aliases (`--m-canvas`, `--m-surface`, `--m-inset`) across Light and Dark themes:

1. Page Canvas (`--m-surface-page` / `--m-canvas`) for scrollable content backgrounds.
2. Primary Card (`--m-surface-card` / `--m-surface`) for grouped lists, detail blocks, and cell groups.
3. Inset Region (`--m-surface-inset` / `--m-inset`) for nested metadata, summary wells, and read-only callouts.
4. Elevated Layer (`--m-surface-elevated`) for modal dialogs, bottom sheets, action sheets, and toasts.

Desktop preview wraps the mobile viewport (`#mobile-viewport`) inside a solid matte black (`#000000`) bezel with zero outer metallic gradients and renders the bottom home bar (`data-testid="device-home-indicator"`) via `apps/h5-mobile/src/device/DeviceStatusBar.tsx`. All global stage controls live outside the bezel in `DeviceToolbar.tsx`, including the compact top color dropdown sharing the 8 canonical Ant Design palettes (`#0d65e8` blue default, `#f5222d` red, `#fa541c` volcano, `#faad14` gold, `#13c2c2` cyan, `#52c41a` green, `#2f54eb` geekblue, `#722ed1` purple) with PC Admin.

## 2. Token Tiers (`apps/h5-mobile/src/index.css`)

| Category | Tokens | Light | Dark |
| :--- | :--- | :--- | :--- |
| Surface | `--m-surface-page` / `--m-surface-card` / `--m-surface-inset` / `--m-surface-elevated` | `#f5f6f8` / `#ffffff` / `#f2f4f7` / `#ffffff` | `#191b1f` / `#22252b` / `#2a2e36` / `#22252b` |
| Surface Aliases | `--m-canvas` / `--m-surface` (`--m-surface-1`) / `--m-inset` (`--m-surface-2`) / `--m-surface-3` | `var(--m-surface-page)` / `var(--m-surface-card)` / `var(--m-surface-inset)` / `#f0f2f5` | `var(--m-surface-page)` / `var(--m-surface-card)` / `var(--m-surface-inset)` / `#333841` |
| Chrome & Immersive | `--m-chrome-bg` / `--m-immersive-bg` | `#ffffff` / `#191b1f` | `#191b1f` / `#191b1f` |
| Text | `--m-text-primary` / `secondary` / `tertiary` / `disabled` | `#1f2329` / `#646a73` / `#8b919a` / `#b8bdc5` | `#e5e8ec` / `#9ba2ad` / `#6e7681` / `#555d68` |
| Border & Divider | `--m-border-default` / `--m-border` / `--m-border-subtle` / `--m-border-strong` / `--m-divider` | `rgb(31 35 41 / 8%)` / `var(--m-border-default)` / `var(--m-border-default)` / `rgb(31 35 41 / 14%)` / `rgb(31 35 41 / 6%)` | `rgb(255 255 255 / 12%)` / `var(--m-border-default)` / `var(--m-border-default)` / `rgb(255 255 255 / 18%)` / `rgb(255 255 255 / 8%)` |
| Brand (Default Blue) | `--brand-primary` / `hover` / `active` / `soft` / `border` | `#0d65e8` / `#2575f0` / `#0952c2` / `#ebf3fe` / `#b8d3fa` | `#2e7cf6` / `#2575f0` / `#0952c2` / `color-mix(in srgb, var(--brand-primary) 20%, #22252a)` / `color-mix(in srgb, var(--brand-primary) 44%, #2a2e35)` |
| Status | `--h5-danger` / `warning` / `success` (`*-soft`) | `#f5222d` (`#fff1f0`) / `#fa8c16` (`#fff7e6`) / `#52c41a` (`#f6ffed`) | `#f5222d` (`#2a1215`) / `#fa8c16` (`#2b2111`) / `#52c41a` (`#162312`) |
| Radius | `--m-radius-tag` / `control` / `card` / `container` / `sheet` / `pill` | `4px` / `6px` / `8px` / `12px` / `16px` / `999px` | Same |
| Z-Index | `--m-z-content` / `sticky` / `overlay` / `dialog` / `action-sheet` / `toast` | `1` / `10` / `100` / `110` / `120` / `200` | Same |
| Typography | `--text-2xs` / `xs` / `11` / `sm` / `13` / `base` / `md` / `lg` / `xl` / `2xl` / `3xl` / `4xl` | `9px` / `10px` / `11px` / `12px` / `13px` / `14px` / `15px` / `16px` / `20px` / `24px` / `30px` / `44px` | Same |

## 3. Component State Matrix (`shadcn/ui + vaul + Radix Sheet + useIsMobile`)

Banned dependencies and patterns: `@ui-sdk/*`, `antd-mobile`, `vant`, and bespoke inline-styled primitives without `cva` + design tokens.

| Component | Key Variants & States | Touch Target & Contract |
| :--- | :--- | :--- |
| `MobileButton` | `shadcn/ui` + `cva`: `primary`, `default`, `danger`, `ghost`; `loading`, `disabled`, active press | `min-h-[44px]`, `data-mobile-interactive="true"` |
| `MobileNavBar` | `components/mobile/ui/MobileNavBar.tsx`: strictly centered L2 title (`absolute inset-x-12`) when `onBack` is provided | `h-11` (`44px`), `min-h-[44px] min-w-[44px]` back button |
| `MobileTabBar` | `components/mobile/ui/MobileTabBar.tsx`: unified 4-tab L1 bottom bar (`工作台 / 消息 / 待办 / 我的`), clean active color state without blue dot indicator | `min-h-[50px]` per tab, `safe-pb`, `tabular-nums` badge |
| `MobileCellGroup` / `MobileCell` | `title`, `description`, `extra`, `chevron`, interactive pressable cell | `min-h-[44px]`, `12px` group radius, `1px` dividers |
| `MobileInput` | `label`, `placeholder`, `value`, `onChange`, `error`, `disabled`, `readOnly`, IME guard | `min-h-[44px]`, calls `ensureElementVisible` on focus |
| `MobileDialog` | Modal confirmation, nested above sheets, focus trap, Escape LIFO close, focus restore | Radix Dialog, portals into `#mobile-overlay-root` |
| `MobileBottomSheet` | `heightMode: content \| half \| full`, scrollable body, handle & scroll-safe drag dismiss, keyboard inset | `vaul` Drawer + `GestureController` + `MobileViewportManager` |
| `MobileSideSheet` | Narrow-screen directory drawer and contextual side panels driven by `useIsMobile` | Radix `Sheet`, portals into `#mobile-overlay-root` |
| `MobileActionSheet` | Discrete single-tap menu, `destructive` tone, separated Cancel button, zero drag gesture | Radix Dialog, portals into `#mobile-overlay-root` |
| `MobileToastHost` | Non-modal toast stack via `useMobileToast()` | Rendered inside `#mobile-overlay-root`, `.mobile-overlay-surface` |

## 4. H5 v43 44-Template Stitch V3 Architecture & Spec Traceability

H5 v43 completes the **Stitch V3 44-template architecture** (`TPL-01`..`TPL-44`), registered in `contracts/mobile-ui-registry.json` (`v3Architecture.schemaVersion = "3.0.0"`) with **15 first-class domains (`dom-01`..`dom-15`), 44 master templates (`P0=22`, `P1=13`, `P2=9`), and 28 `l2States`**. All legacy out-of-catalog views and `apps/h5-mobile/src/components/mobile/archetypes/*` wrappers have been removed. Under the Blind Visual Parity benchmark (`specs/mobile-ui-system/sharpen-h5-90pct-parity.md`), **44/44 Stitch V3 screens achieve `>= 90/100` visual parity** against official Stitch HTML/PNG references.

| Domain ID | Domain Label | Template IDs | Catalog Page IDs | Wave |
| :--- | :--- | :--- | :--- | :--- |
| `dom-01` | 认证与租户 | `TPL-01`..`TPL-03` | `login`, `otp-verify`, `workspace-bind` | P0 |
| `dom-02` | 工作台与门户 | `TPL-04`..`TPL-06` | `workspace`, `ops-portal`, `profile` | P0 |
| `dom-03` | 消息与协同 | `TPL-07`..`TPL-09`, `TPL-23` | `im-list`, `im-chat`, `notifications`, `chat-settings` | P0 / P1 |
| `dom-04` | 任务与审批 | `TPL-10`, `TPL-14` | `inbox`, `approval-action` | P0 |
| `dom-05` | 搜索与发现 | `TPL-11`..`TPL-12` | `search-guide`, `search` | P0 |
| `dom-06` | 详情与阅读 | `TPL-13`, `TPL-15`..`TPL-16` | `detail`, `entity`, `rich-article` | P0 |
| `dom-07` | 基础表单与选择 | `TPL-17`..`TPL-20` | `workflow-form`, `entity-picker`, `outbound-form`, `photo-picker` | P0 |
| `dom-08` | 反馈与异常 | `TPL-21`..`TPL-22` | `result-status`, `exception-recovery` | P0 |
| `dom-09` | 复杂列表与视图 | `TPL-24`..`TPL-27` | `category-browser`, `az-directory`, `masonry-feed`, `frozen-table` | P1 |
| `dom-10` | 复杂表单与树选 | `TPL-28`..`TPL-31` | `org-tree-picker`, `multi-tab-form`, `wizard-form`, `questionnaire-form` | P1 |
| `dom-11` | 日程文件与设置 | `TPL-32`..`TPL-35` | `calendar-shift`, `file-drive`, `file-preview`, `settings-help` | P1 |
| `dom-12` | 扫码与现场采集 | `TPL-36`..`TPL-39` | `single-scan`, `batch-scan-split`, `checkin`, `capture` | P2 |
| `dom-13` | 经营分析 | `TPL-40` | `insights` | P2 |
| `dom-14` | 商业支付与凭证 | `TPL-41`..`TPL-43` | `cashier-checkout`, `plan-entitlements`, `digital-pass` | P2 |
| `dom-15` | 实时音视频 | `TPL-44` | `av-meeting` | P2 |

Desktop preview renders a persistent left directory rail (`MobileCatalogRail.tsx`) on wide screens and switches via `useIsMobile` to a narrow-screen cascading dropdown on compact viewports.

| Spec ID | Surface | Primary Route | Domain / Category | QA Check ID |
| --- | --- | --- | --- | --- |
| US-09A | H5 Mobile | / | 工作台与门户 | H5-01 |
| US-09B | H5 Mobile | / | 任务与审批 | H5-02 |
| US-09C | H5 Mobile | / | 详情与阅读 | H5-03 |

## 5. Behavioral Invariants

- **Overlay Stacking**: `OverlayProvider` tracks open modal depth. Whenever `stackCount > 0`, the background app wrapper receives `aria-hidden="true"` and `inert`, restoring when `stackCount === 0`.
- **Gesture Disambiguation**: `GestureController` records `startOrigin` (`handle` or `body`), `startScrollTop`, `currentScrollTop`, `deltaY`, and `isComposing`. Body gestures beginning at `startScrollTop > 0` remain native scrolls for their entire lifetime even if scrolled to `0`.
- **Keyboard Viewport Safety**: `MobileViewportManager` listens to `window.visualViewport` (`resize`, `scroll`) and `mobile-visual-viewport-change` custom events, exposing `keyboardInset`, `isKeyboardOpen`, and `ensureElementVisible`.
- **Dual-Namespace Safe Reset**: `demo_factory_h5_prefs_v1` persists `brand`, `theme`, and `desktopMode`. `demo_factory_h5_demo_data_v1` persists business records. `resetAllData()` clears only business data, increments `resetEpoch`, and preserves stage preferences.
- **Pilot Fold Geometry**: On `device-fold` (`740x844`), `InboxView` displays side-by-side Master (`inbox-master-pane`) and Detail (`inbox-detail-pane`) panes with live selection updates.

## 6. H5 White-Box & Anti-Handwritten Protocol (Aligned with ai-designer 00.base)

All H5 implementation code must adhere to the following machine-verified anti-handwritten invariants (`scripts/verify-h5-ui-hygiene.mjs`, Gates H14–H18):

- **Canonical White-Box Primitives Only (`H14`)**: Canonical white-box primitives live ONLY in `apps/h5-mobile/src/components/ui/*` (wrapping Radix/Vaul/CVA). No `.tsx` file outside `src/components/ui/*` may render raw `<button>`, `<input>`, `<select>`, `<textarea>`, or `<div onClick={...}>`.
- **Token Bridge & 10-Tier Semantic Type Scale (`H15`, `H17`)**: All colors, the semantic type scale (`--text-2xs` 9px floor up to `--text-4xl`, interactive controls `>= 12px`), 4px spacing grid, and radius tokens must be bridged into `apps/h5-mobile/tailwind.config.ts` (empty `extend: {}` is forbidden). Hardcoded Tailwind palette classes (`bg-white`, `bg-slate-*`, `text-slate-*`, `border-slate-*`, `bg-blue-*`, `text-blue-*`, `bg-[#...]`, `text-[#...]`, `border-[#...]`) are banned across `views/`, `components/mobile/`, and `qa/`.
- **Zero Static Inline Styles & Zero Hardcoded CSS `font-size` / `!important` (`H15`)**: Static inline style keys (`color`, `backgroundColor`, `borderColor`, `borderRadius`, `fontSize`, `boxShadow`, `zIndex`) inside `style={{...}}` are forbidden across TSX files outside `src/components/ui/` and `src/device/DevicePreview.tsx` (dynamic runtime `transform`, `width`, `height`, `minHeight`, `maxHeight` remain permitted). In `apps/h5-mobile/src/index.css`, raw numeric `font-size` values (`px`, `rem`, `em`, `%`), any font size `< 9px`, and `!important` are forbidden.
- **Full-Repo Overlay Containment (`H16`)**: Zero `fixed inset-0`, `fixed inset-x-0`, or `className="... fixed ..."` jailbreaks inside any file under `apps/h5-mobile/src/views/` or `apps/h5-mobile/src/components/mobile/` (including `overlays/` and `ui/`). All in-phone overlays must use `absolute` inside `#mobile-overlay-root` or a Vaul/Radix Portal container scoped to `#mobile-overlay-root`.
- **Zero Dead Dependencies & Unreferenced Components (`H18`)**: Every `@radix-ui/*` and `vaul` dependency declared in `apps/h5-mobile/package.json` must be imported by at least one `.ts`/`.tsx` file under `apps/h5-mobile/src/`. Every component file in `src/components/mobile/ui/` and `src/components/mobile/overlays/` (excluding `index.ts`) must be referenced/imported somewhere else in `apps/h5-mobile/src/`.

## 7. Direction 3 Collaborative Minimalist Baseline (`apps/h5-mobile/DESIGN.md`)

`apps/h5-mobile/DESIGN.md` is the canonical H5 visual baseline for **Direction 3 (Jira / Notion / Todoist Mobile Calibration)**, enforced automatically by Gate `H19` in `scripts/verify-h5-ui-hygiene.mjs`:

- **Crisp Radius Hierarchy**: `--m-radius-tag: 4px`, `--m-radius-control: 6px`, `--m-radius-card: 8px`, `--m-radius-container: 12px`, `--m-radius-sheet: 16px`, `--m-radius-pill: 999px`.
- **Compact Spacing & Hairlines**: `4px` base grid with `page-x: 12px`, `card-gap: 12px`, `card-padding: 12px`, `section-title-gap: 8px`, and `1px` hairline borders (`rgb(31 35 41 / 8%)` Light, `rgb(255 255 255 / 12%)` Dark) instead of heavy drop shadows.
- **Charcoal Dark Canvas**: Dark mode locks `--m-surface-page` to charcoal `#191b1f` (elevating through `#22252b` surface, `#2a2e36` inset, `#333841` surface-3) — pure black `#000000` and generic navy are forbidden.
- **Component Heights**: `navbar: 44px`, `tabbar: 50px`, `button-primary: 44px`, `button-secondary: 32px-36px`, `input: 44px`, `textarea-min: 88px`, `list-item-single: 48px`, `list-item-double: 56px`, `segmented: 36px`, `tag: 20px-22px`, `sheet-max-height: 85%`, `dialog-width: 86%`.
- **Type Scale**: `9px` hard floor (`--text-2xs`) through `44px` (`--text-4xl`), `>= 12px` interactive controls, `tabular-nums` for amounts/IDs/KPIs.

## 8. 15-Domain Archetype Completeness & V3 Registry Contract (Gates H20 & H22)

`apps/h5-mobile/src/components/mobile/MobileCatalogRail.tsx` and `contracts/mobile-ui-registry.json` (`archetypeCoverage` + `v3Architecture`) enforce both the 10-archetype foundation (`H20`) and the full 44-template Stitch V3 registry (`H22`):

- **Gate `H20`**: `contracts/mobile-ui-registry.json` declares `archetypeCoverage` covering all 10 required archetype IDs (`messaging_im`, `notification_center`, `home_workbench`, `list_workflow`, `detail_record`, `form_entity_picker`, `media_photo_picker`, `search_discovery`, `result_exception`, `profile_portal`) with existing view files on disk; `MobileCatalogRail.tsx` defines `>= 8` categories (currently 15 domains `dom-01`..`dom-15`) and exports `resolveCatalogNavigation`.
- **Gate `H22`**: `v3Architecture.schemaVersion` must be `"3.0.0"`, defining exactly **15 unique domains**, **44 unique masters** (`TPL-01`..`TPL-44`) with verified `componentFile` paths on disk, exact wave counts (`P0=22`, `P1=13`, `P2=9`), **28 unique `l2States`**, and zero oversized inline base64 image payloads (`> 10000` chars).

## 9. Global Full-Bleed L1/L2 Shell & Unified 4-Tab Bar (Gate H21)

In H5 v43, **both L1 and L2 views** render inside the unconditional `0px` full-bleed `<main>` container in `apps/h5-mobile/src/components/mobile/AppShell.tsx` (`fullBleed={true}`, `hideNavBar={true}` from `App.tsx`) so every Stitch V3 screen paints its own top header flush beneath `DeviceStatusBar`.

- **Unified 4-Tab L1 Bottom Bar**: `App.tsx` defines `b2bTabs` as **`工作台` (`workspace`) / `消息` (`im-list`) / `待办` (`inbox`, with `pendingApprovals` badge) / `我的` (`profile`)**.
- **L1-Visible Secondary Routes (`isL1Secondary`)**: `ops-portal`, `calendar-shift`, `file-drive`, and `im-list` keep `isSecondary={false}` and `showTabs={true}` so the 4-tab bottom bar remains visible.
- **L2 Navigation Isolation**: All other secondary views pass `isSecondary={true}` (`data-shell-level="L2"`), hiding the global `MobileNavBar` and `MobileTabBar`. Inside L2 views, `components/mobile/ui/MobileNavBar.tsx` renders a strictly centered title (`absolute inset-x-12`) when `onBack` is present.
- **Clean Active Tab State**: `components/mobile/ui/MobileTabBar.tsx` indicates the active tab strictly via brand tint and semibold label weight, with zero invented blue dot beneath the active label.
- **Brand-Accented Steppers & Progress Tracks**: All brand-accented steppers and progress tracks (`WizardFormView`, `MobileSteps`) must bind completed circles, labels, and connector lines to `var(--brand-primary)` / `var(--brand-primary-soft)` rather than hardcoded green/blue classes so global theme palette switching stays cohesive.
- **Gate `H21`**: Verifies `data-shell-level` on `AppShell.tsx`, conditional suppression of global header and `MobileTabBar` when `isSecondary` is `true`, and suppression of native `::-webkit-search-cancel-button` in `apps/h5-mobile/src/index.css`.

## 10. Permanent Shift-Left Verification Wall (Gates H23-C, H24, H25)

In addition to `H1`–`H22`, the following permanent static hygiene gates in `scripts/verify-h5-ui-hygiene.mjs` lock H5 v43 visual parity and prevent silent CSS/Tailwind regressions:

| Gate ID | Name | Machine-Verified Invariant |
| :--- | :--- | :--- |
| `H23-A` | Underline Tab Cleanliness | Forbids combining `border-b-2` with 4-sided `border-[var(--brand-primary)]` (must use `border-0 border-b-2 border-b-[var(--brand-primary)]`). |
| `H23-B` | Zero In-Screen Demo Triggers | Forbids in-screen demo trigger labels (`模拟错误`, `模拟异常`, `模拟失败`). |
| `H23-C` | Unconditional `0px` L1/L2 Flush & Home Indicator | Verifies `AppShell.tsx` enforces zero outer padding (`p-*`/`px-*`/`py-*`/`pt-*`/`pb-*`/`pl-*`/`pr-*`) and `overflow-hidden` on `<main>` unconditionally for both L1 and L2 (and/or whenever `isSecondary` is `true`), paired with the `data-testid="device-home-indicator"` bar in `DeviceStatusBar.tsx`. |
| `H24` | Zero Undefined CSS Custom Properties | Scans all `.css` and TSX/TS sources under `apps/h5-mobile/src/` and fails if any `var(--...)` reference (excluding `--tw-*`) is not defined in `index.css` or another CSS file. Guarantees `--m-border-subtle`, `--m-surface`, `--m-inset`, and all aliases resolve cleanly in both Light and Dark themes. |
| `H25` | Zero Undefined Semantic Tailwind Color & Bare Numeric Font-Size Classes | AST-parses `apps/h5-mobile/tailwind.config.ts` (`colors` + `fontSize` whitelists) and blocks BOTH undefined semantic Tailwind color classes (e.g., `text-primary-foreground`, which silently strips contrast like `text-white` on dark/brand buttons) AND undefined bare numeric font-size classes (e.g., `text-10`, `text-12`) that silently inherit `16px`. |

## Acceptance Criteria

- 所有 H5 交互原语与弹层基于白盒 `shadcn/ui + vaul Drawer + Radix Sheet + useIsMobile` 构建，零 `@ui-sdk/*`、`antd-mobile`、`vant` 依赖及无 `cva`/令牌的内联手写原语。
- H5 v43 完整交付 **44 张 Stitch V3 标准模板 (`TPL-01`..`TPL-44`)**（15 大域、P0=22/P1=13/P2=9、28 个 `l2States`），已清除历史目录外旧页与 `archetypes/*` 包装层，并达成 **44/44 盲评视觉还原度 `>= 90/100`**。
- `apps/h5-mobile/src/index.css` 与本规范第 2 节 Token 表 100% 对齐，显式定义 `--m-border-subtle`、`--m-surface`、`--m-inset` 等 Light/Dark 全量变量并通过门禁 `H24`。
- `AppShell.tsx` 强制 L1 与 L2 无条件 `0px` 全出血 `<main>`，`DeviceStatusBar.tsx` 渲染 `device-home-indicator`，`MobileNavBar.tsx` 二级页标题严格居中，`MobileTabBar.tsx` 采用纯净激活态（无底部蓝点）并统一呈现 L1 底部 4 Tab (`工作台 / 消息 / 待办 / 我的`)，通过门禁 `H21` 与 `H23-C`。
- 永久左移防线完整启用门禁 `H22`、`H23-A/B/C`、`H24`（零未定义 CSS 自定义属性）与 `H25`（零未定义语义 Tailwind 颜色类，杜绝 `text-primary-foreground` 剥离 `text-white`）。
- 顶部紧凑色板下拉与 PC 共享 8 套标准 Ant Design 品牌色，点击重置数据仅清空业务数据并保留主题偏好。
- 所有可点击控件热区 `>= 44px`，弹层严格限定在 `#mobile-overlay-root` 内且支持焦点陷阱与 `Escape` 逐层关闭。
- `apps/h5-mobile/DESIGN.md` 与 `apps/h5-mobile/src/index.css` 严格锁定 Direction 3 基线（`8px` 卡片圆角、`6px` 控件圆角、`4px` 标签圆角、`#191b1f` 炭黑暗色画布及 `44px` 主按钮触控高度），并通过门禁 `H19`。
