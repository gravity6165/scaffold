# Executable Task Breakdown 001 Core Foundation

## Phase 1 Setup and Spec Layer

- [x] T-001 Create root `package.json`, `.specify/memory/constitution.md`, and `contracts/dual-end-contract.json`
- [x] T-002 Author `specs/001-core-foundation/spec.md`, `plan.md`, `tasks.md`, and wallboard stage contracts

## Phase 2 PC Admin and Isolated Wallboard (`apps/pc-admin`)

- [x] T-003 [P] Configure Next.js 14 static export, Tailwind 3, and Ant Design v5 `--control-*` `globals.css`
- [x] T-004 [P] Build shared UI primitives (`Button`, `Input`, `Select`, `Badge`, `Drawer`, `DataTable`, `CrudWorkspace`, `PageHeader`)
- [x] T-005 Implement reactive store `src/store/demoStore.tsx` backed by `dual-end-contract.json`, `localStorage`, and auto audit logging
- [x] T-006 Implement 6 core modules (`/org`, `/menus`, `/roles`, `/users`, `/audit`, `/profile`) inside `(admin)` route group
- [x] T-007 Implement 4 Scenario View Showcases (`/templates/kanban`, `/templates/calendar`, `/templates/gantt`, `/templates/timeline`)
- [x] T-008 Implement isolated zero-interaction 16:9 HQ Command Wallboard at `(wallboard)/wallboard`
- [x] T-009 Implement PC `?qa=1` `src/qa/qaStorage.ts` and `src/qa/QaReviewHud.tsx`

## Phase 3 H5 Mobile Dual Surface (`apps/h5-mobile`)

- [x] T-010 [P] Configure Vite 5 + React 18 + Tailwind 3 with `world-internal` and `world-external` tokens
- [x] T-011 Build `MobileShell` 390x780 frame with external demo rail and 3-tier Flex bottom-bar container
- [x] T-012 Implement Staff H5 (`world-internal`) workbench, direct-to-form, org/user lookup, audit stream, profile, and in-flow Client Preview trigger
- [x] T-013 Implement Client H5 (`world-external`) theme-ready shell, member overview, and client profile
- [x] T-014 Implement H5 `?qa=1` symmetric `src/qa/qaStorage.ts` and `src/qa/QaReviewHud.tsx`

## Phase 4 QA Manifest and Automated Verification Gates (`scripts/`)

- [x] T-015 Build `scripts/generate-qa-manifest.mjs` generating `apps/pc-admin/public/qa-review.html` and `apps/h5-mobile/public/qa-review.html`
- [x] T-016 Build all verification scripts with `--self-test` probes and `scripts/run-verify-gate.mjs`
- [x] T-017 Run `npm run build`, `npm run qa:manifest`, `npm run verify:self-test`, `npm run verify`, and `npm run verify:browser` until 100% green

## Phase 5 US-10 Supply Chain Purchase Requisition

- [x] T-018 Add `menu-requisition`, role bindings, and 4 seed `purchaseRequisitions` records to `contracts/dual-end-contract.json`
- [x] T-019 Register `ClipboardList` in `AdminShell.tsx` and implement K3Cloud state machine actions with audit logging in `demoStore.tsx`
- [x] T-020 Build PC Admin `/requisitions` workspace with `CrudWorkspace`, `DataTable`, Create Drawer, and Detail Workflow Drawer
- [x] T-021 Add `purchaseRequisitions` state, `createH5Requisition`, direct-to-form page, and status list to Staff H5 (`world-internal`)
- [x] T-022 Add `PC-08` and `H5-05` to QA checklists, regenerate manifests, and pass all verification gates
