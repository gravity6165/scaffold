---
version: "1.0"
name: "Demo Factory H5 — Collaborative Minimalist"
direction: "Direction 3 (Jira / Notion / Todoist Mobile Calibration)"
colors:
  light:
    page: "#F5F6F8"
    surface: "#FFFFFF"
    inset: "#F7F8FA"
    surface-3: "#F0F2F5"
    text-primary: "#1F2329"
    text-secondary: "#646A73"
    text-tertiary: "#8B919A"
    border: "rgb(31 35 41 / 8%)"
    divider: "rgb(31 35 41 / 6%)"
    primary: "#1677FF"
    success: "#52C41A"
    warning: "#FA8C16"
    danger: "#F5222D"
  dark:
    page: "#191B1F"
    surface: "#22252A"
    inset: "#2A2E35"
    surface-3: "#333841"
    text-primary: "#E5E8EC"
    text-secondary: "#9BA2AD"
    text-tertiary: "#6E7681"
    border: "rgb(255 255 255 / 12%)"
    divider: "rgb(255 255 255 / 8%)"
radius:
  tag: 4px
  control: 6px
  card: 8px
  container: 12px
  sheet: 16px
  pill: 999px
typography:
  scale: "10px/14px through 24px/32px Chinese mobile scale"
  hard-floor: 9px
  interactive-min: 12px
  numeric-variant: tabular-nums
  steps:
    micro: "10px / 14px"
    caption: "11px / 16px"
    control: "12px / 18px"
    meta: "13px / 18px"
    body: "14px / 22px"
    body-lg: "15px / 22px"
    title: "16px / 24px"
    heading: "20px / 28px"
    display: "24px / 32px"
spacing:
  page-x: 12px
  card-gap: 12px
  card-padding: 12px
  section-title-gap: 8px
  grid: 4px
components:
  navbar: 44px
  tabbar: 50px
  button-primary: 44px
  button-secondary: 32px-36px
  input: 44px
  textarea-min: 88px
  list-item-single: 48px
  list-item-double: 56px
  segmented: 36px
  tag: 20px-22px
  sheet-max-height: 85%
  dialog-width: 86%
---

## Overview

Demo Factory H5 follows **Direction 3 — Modern Collaborative Minimalist**, calibrated after Jira, Notion, and Todoist mobile apps. The visual language favors crisp geometry (`8px` card radius, `6px` controls, `4px` tags), compact `12px` rhythm, hairline `1px` borders instead of heavy drop shadows, and a neutral charcoal dark canvas (`#191B1F`) over pure black or saturated navy.

All primitives remain white-box `shadcn/ui + vaul + Radix` components bridged through CSS variables in `apps/h5-mobile/src/index.css` and `apps/h5-mobile/tailwind.config.ts`.

## Color & Surface Hierarchy

Four tonal layers separate content without visual clutter:

| Layer | Role | Light | Dark |
| :--- | :--- | :--- | :--- |
| Page Canvas | Scrollable viewport background | `#F5F6F8` | `#191B1F` |
| Surface | Primary cards, cell groups, navbars | `#FFFFFF` | `#22252A` |
| Inset | Nested metadata wells, subtle inputs | `#F7F8FA` | `#2A2E35` |
| Surface 3 | Skeletons, active press, pressed pills | `#F0F2F5` | `#333841` |

- **Text ink**: `#1F2329` / `#646A73` / `#8B919A` in Light; `#E5E8EC` / `#9BA2AD` / `#6E7681` in Dark.
- **Hairlines**: `border: rgb(31 35 41 / 8%)` and `divider: rgb(31 35 41 / 6%)` in Light; `border: rgb(255 255 255 / 12%)` and `divider: rgb(255 255 255 / 8%)` in Dark.
- **Semantic accents**: Primary `#1677FF`, Success `#52C41A`, Warning `#FA8C16`, Danger `#F5222D`. Brand switching overrides only `--brand-primary*` tokens.

## Typography

- **Scale**: `10px/14px` through `24px/32px` tuned for Chinese mobile scannability (`PingFang SC`, `SF Pro Text`, `Microsoft YaHei`).
- **Hard floor**: `9px` (`--text-2xs`) maximum density limit; never render text below `9px`.
- **Interactive minimum**: All buttons, tabs, segmented items, and form controls must be `>= 12px`.
- **Numeric alignment**: Apply `tabular-nums` (`font-variant-numeric: tabular-nums`) to all amounts, record IDs, dates, counts, and KPI values.

## Component Dimensions

| Component | Locked Dimension | Notes |
| :--- | :--- | :--- |
| Navbar | `44px` | Single-row header, hairline bottom divider |
| Tabbar | `50px` | Plus safe-area bottom inset |
| Button (Primary) | `44px` | Full touch target (`button-primary: 44px`) |
| Button (Secondary) | `32px–36px` | Compact inline/card action |
| Input | `44px` | `ensureElementVisible` on focus |
| Textarea | `>= 88px` | Multi-line note/reason input |
| List Item (Single) | `48px` | Single title row + trailing extra/chevron |
| List Item (Double) | `56px` | Title + secondary metadata row |
| Segmented Control | `36px` | Pill/6px inner thumb |
| Tag / Status Badge | `20px–22px` | `4px` radius (`--m-radius-tag`) |
| Bottom Sheet | `max-height: 85%` | `16px` top radius, scoped to `#mobile-overlay-root` |
| Dialog | `width: 86%` | `12px` container radius, centered inside phone viewport |

## Elevation & Borders

- **Light mode**: Prefer `1px solid var(--m-border-default)` hairline borders and `1px solid var(--m-divider)` internal separators; keep shadows subtle and reserved for floating overlays.
- **Dark mode**: Zero card drop shadows (`box-shadow: none`). Distinguish depth strictly via tonal stepping (`#191B1F` -> `#22252A` -> `#2A2E35` -> `#333841`) paired with `rgb(255 255 255 / 12%)` borders and `8%` dividers.
- **Corner hierarchy**: `tag: 4px` < `control: 6px` < `card: 8px` < `container: 12px` < `sheet: 16px` < `pill: 999px`.

## Do's and Don'ts

**Do**
- Use `8px` radius on cards, `6px` on interactive controls, and `4px` on tags/badges.
- Keep horizontal page padding at `12px`, card gaps at `12px`, card padding at `12px`, and section-title gaps at `8px` on a `4px` grid.
- Use charcoal `#191B1F` for dark page canvas and `#22252A` for dark cards.
- Preserve `44px` touch targets on primary buttons, inputs, and navbar controls.
- Apply `tabular-nums` on every KPI, currency amount, ID, and timestamp.

**Don't**
- Don't use oversized consumer radii (`12px–16px` on routine cards or `20px–26px` on sheets).
- Don't use pure black (`#000000`) or deep navy (`#111318`) as the dark mode canvas.
- Don't substitute heavy box shadows for `1px` hairline borders in lists and cards.
- Don't render interactive control labels below `12px` or any text below `9px`.
- Don't bypass `apps/h5-mobile/src/index.css` tokens with raw hex classes or static inline styles.
