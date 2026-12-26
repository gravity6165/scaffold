# Implementation Plan 001 Core Foundation

## Architecture Summary

- Workspace root managed by npm workspaces (`apps/pc-admin`, `apps/h5-mobile`).
- Shared domain contract at `contracts/dual-end-contract.json` imported directly by both apps for deterministic static export and zero backend dependency.
- Persistent browser state backed by `localStorage` under namespace `demo_factory_v1` with cross-tab `BroadcastChannel` sync and one-click Reset Data.

## PC Admin Console (`apps/pc-admin`)

- Stack: Next.js 14.2 (`output: 'export'`, `trailingSlash: true`), React 18.3, Tailwind CSS 3.4, Lucide Icons.
- Ant Design v5 CSS variable layer in `src/app/globals.css` (`--control-height: 32px`, `--control-font-size: 14px`, `--control-radius: 6px`).
- Shared primitives in `src/components/ui/`: `Button`, `Input`, `Select`, `Badge`, `Card`, `Dialog`, `Drawer`, `DataTable`, `CrudWorkspace`, `PageHeader`.
- App Router Route Group `(admin)` hosts the 6 core RBAC/Org modules, 4 Scenario View Showcase pages, and `?qa=1` `QaReviewHud`.
- App Router Route Group `(wallboard)` hosts `/wallboard` with a bare zero-interaction layout completely isolated from PC shell and QA HUD.

## H5 Mobile (`apps/h5-mobile`)

- Stack: Vite 5.4, React 18.3, Tailwind CSS 3.4, Lucide Icons.
- `MobileShell`: Desktop 390x780 phone frame with external right-side demo rail (Portal Switcher, Org Switcher, Role/User Switcher, Reset Data).
- `world-internal` (Staff H5): Workbench, Direct-to-Form Quick Request, Org & Staff Directory, Audit Stream, Personal Profile, and in-flow Client Preview trigger card.
- `world-external` (Client H5): Skin-ready neutral client shell with Member Home, Placeholder Service Cards, and Client Profile.
- All bottom-bar views strictly use 3-tier Flex layout (`fixed inset-0 flex h-full flex-col overflow-hidden`).
- Symmetric `?qa=1` `QaReviewHud` with identical `data-testid` contract as PC Admin.

## Verification Gates (`scripts/`)

1. `verify-no-comments.mjs` (zero comments in code files + `--self-test`).
2. `verify-copy-wall.mjs` (zero forbidden punctuation/SLA in UI strings + `--self-test`).
3. `verify-pc-ui-hygiene.mjs` (AntD v5 32px/14px tokens, <= 9 columns, sticky right action column, zero KPI helper text + `--self-test`).
4. `verify-menu-srp.mjs` (one primary entity per menu + `--self-test`).
5. `verify-qa-hud-parity.mjs` (100% symmetric `data-testid` across PC and H5 + `--self-test`).
6. `verify-spec-sync.mjs` (verifies `spec.md` US-01..US-09 routes and QA check IDs exist in contract, routes, and manifest + `--self-test`).
7. `verify-wallboard.mjs` (static invariants + headless Chromium 1920x1080 and 3840x2160 visual check).
8. `verify-h5-browser.mjs` (headless Chromium 390x844 zero horizontal overflow + zero bottom-bar occlusion + Reset Data verification).
