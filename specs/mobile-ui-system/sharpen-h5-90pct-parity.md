# Sharpened Execution Spec — H5 44-Screen >=90% Blind Visual Parity Remediation

## 1. Non-Negotiable Principle
**Stitch UI 100% Priority (`一律以 Stitch UI 图 100% 优先`)**: Whenever legacy Demo OS UI chrome or old E2E DOM expectations conflict with the official Stitch HTML/PNG (`/tmp/stitch-refs/TPL-XX.html` and `/tmp/stitch-refs/TPL-XX.png`), the Stitch design wins 100%. Delete bloated legacy DOM and rewrite cleanly from scratch; adapt conflicting E2E assertions in `scripts/verify-browser-real.mjs` and `scripts/verify-screen-srp.mjs` during final gate convergence rather than polluting Stitch screens with legacy chrome.

## 2. Exact Wave Plan (Clearing All 29 Screens < 90 pts)
- **Wave 1 — Global Shell + 10 Severe Screens (43–80 pts)**:
  - `W1-Shell`: `MobileNavBar.tsx` (strictly centered L2 title), `MobileTabBar.tsx` (remove invented blue dot below active label), `AppShell.tsx` & `App.tsx` (make ALL L1 views full-bleed `0px` outer padding with `hideNavBar={true}` so every L1 screen renders its own Stitch top bar flush under `DeviceStatusBar`; enable L1 `showTabs={true}` on `ops-portal`, `calendar-shift`, `file-drive`, `im-list`).
  - `W1-A`: `TPL-01` (`LoginView.tsx`), `TPL-04` (`WorkspaceView.tsx`), `TPL-05` (`v3/OpsPortalView.tsx`).
  - `W1-B`: `TPL-06` (`ProfileView.tsx`), `TPL-10` (`InboxView.tsx`), `TPL-12` (`SearchView.tsx`), `TPL-13` (`DetailView.tsx`).
  - `W1-C`: `TPL-15` (`EntityCardView.tsx`), `TPL-17` (`WorkflowFormView.tsx`), `TPL-40` (`InsightsView.tsx`).
- **Wave 2 — 11 Medium-Drift Screens (76–89 pts) + Gate Convergence**:
  - `W2-A`: `TPL-07` (`v3/ImListView.tsx`), `TPL-09` (`NotificationsView.tsx`), `TPL-19` (`OutboundOrderFormView.tsx`), `TPL-20` (`PhotoPickerView.tsx`), `TPL-21` (`ResultStatusView.tsx`), `TPL-22` (`v3/ExceptionRecoveryView.tsx`).
  - `W2-B`: `TPL-23` (`v3/ChatSettingsView.tsx`), `TPL-26` (`v3/MasonryFeedView.tsx`), `TPL-27` (`v3/FrozenTableView.tsx`), `TPL-32` (`v3/CalendarShiftView.tsx`), `TPL-33` (`v3/FileDriveView.tsx`).
  - `W2-C`: `TPL-34` (`v3/FilePreviewView.tsx`), `TPL-35` (`SettingsHelpView.tsx`), `TPL-36` (`v3/SingleScanView.tsx`), `TPL-38` (`CheckinView.tsx`), `TPL-39` (`CaptureView.tsx`).
  - `W2-Gates`: Re-align `scripts/verify-screen-srp.mjs`, `scripts/verify-demo-os.mjs`, and `scripts/verify-browser-real.mjs` to the pure Stitch screens without weakening H1–H24 hygiene, no-comments, copy-wall, or framed parity gates.
- **Wave 3 — Blind Visual Re-Judge Loop**:
  - Re-capture framed `@2x` screenshots of all 29 remediated screens into `/tmp/h5-rendered-44-v2/`.
  - Dispatch 3 parallel read-only Blind Visual Re-Judges scoring every remediated screen against `/tmp/stitch-refs/TPL-XX.png` & `.html`.
  - Confirm ALL 44/44 screens `>= 90` pts, run all 5 verification commands (`tsc`, `verify:self-test`, `verify`, `build:h5`, `verify:browser`), and deploy to Cloudflare Pages.

## 3. Hard Coding Worker Rules (MANDATORY)
1. **Read Stitch Source First**: Before editing `TPL-XX`, read `/tmp/stitch-refs/TPL-XX.html` (and `/tmp/stitch-audit/judge-*.json` entry for `TPL-XX`) plus `DESIGN.md` v2.1. Match layout, section count, alignment, pill/radius shape, icon style, and copy rhythm 1:1.
2. **Rebuild From Scratch**: Keep ONLY the exported component name, Props interface, and store hooks needed to compile. Delete legacy bloat (`InboxPerspectiveLists` clutter, visible `下拉刷新` pill button, `待我审批` KPI strip on `WorkspaceView`, invented 3-col demo persona cards on `LoginView`, invented AI boxes on `DetailView`, etc.).
3. **Edge-to-Edge Flush**: Every view root is `flex h-full min-h-0 flex-col bg-[var(--m-canvas)]` (or `bg-m-immersive text-white` for dark FULL views), top navbar/header is `shrink-0` flush with `0px` margin, scrollable body is `scrollbar-none min-h-0 flex-1 overflow-y-auto`, sticky footer (when in Stitch) is `shrink-0` flush with `0px` margin.
4. **Hygiene Wall (Gates H1–H24)**:
   - ZERO code comments (`//`, `/* */`, `{/* */}`) anywhere.
   - ZERO raw `<button>` or `<input>` in `src/views/` (use shadcn `<Button>`, `<Input>`, `<Textarea>`, `MobileNavBar`, `MobileButton`).
   - ZERO hardcoded `bg-white`, `bg-[#...]`, `text-slate-*`, `rounded-[...]` in `src/views/`; use ONLY CSS variables defined in `apps/h5-mobile/src/index.css` (Gate H24).
   - ZERO forbidden UI copy punctuation (`()`, `（）`, `[]`, `【】`, `:`, `：`, `·`, `—`, `--`, `SLA`, `核销码`, `核销链接`).
   - Underline tabs MUST use `border-0 border-b-2 border-b-[var(--brand-primary)]` (Gate H23-A).
