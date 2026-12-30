---
name: formal-verify-react-hooks-order
description: Formal static invariant verifier for React Rules of Hooks call-order safety across all PC Admin and H5 Mobile components in demo-factory-scaffold. Use whenever editing UniversalSurfaceEngine.tsx, UniversalMobileEngine.tsx, App.tsx, or any React component under apps/pc-admin/src or apps/h5-mobile/src to prove zero React Error #300 regressions across all render branches.
---

# Formal Verify: React Hook Call-Order Invariant

## Property and Harm

- **Invariant**: Within every top-level React component under `apps/pc-admin/src` and `apps/h5-mobile/src`, every React Hook (`useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`, `useContext`, `useReducer`, `useLayoutEffect`, `useSyncExternalStore`, etc.) executes unconditionally before the first early `return` and outside all control-flow branches (`if`, `else`, `for`, `while`, `switch`, `try`, `catch`).
- **Harm prevented**: Violating this invariant causes React's fiber hook list to shrink or shift when a component transitions between view modes (such as `list -> create`, `list -> detail`, or `authorized -> unauthorized`), crashing the page with `Minified React error #300` into `apps/pc-admin/src/app/error.tsx`（「页面加载异常」）.

## Tool and Rationale

- **Tool**: `scripts/verify-react-hooks-order.mjs` (registered as a mandatory kernel gate in `scripts/lib/gate-registry.mjs` and `.github/workflows/pr-ci-gate.yml`).
- **Why this tool**: `apps/pc-admin` and `apps/h5-mobile` do not ship ESLint, and `tsc --noEmit` checks types rather than hook control-flow order. A zero-dependency lexical scope-stack verifier runs directly on Node 22/24 in ~330ms across all 270 `.ts`/`.tsx` files with zero external packages and zero false positives on nested callbacks (`useMemo(() => { return ... })`, `useEffect(() => { return () => ... })`).

## One-Command Verification

```bash
node scripts/verify-react-hooks-order.mjs --self-test && node scripts/verify-react-hooks-order.mjs
```

Also executed automatically as part of `npm run verify:kernel`.

## Real Counterexample (RED -> GREEN Proof)

- **RED (commit `ec6e411`)**: `BlueprintEntityPageInner` in `apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx` returned early at L2076 (`isRouteUnauthorized`), L2515/L2537/L2561 (`!isOverlayFormMode` full-page create/edit form), and L2854 (`viewMode === 'detail'`), then called `extraActiveFilterCount = useMemo(...)` at L2898. Transitioning from list to any full-page create form skipped L2898 and threw React Error `#300`.
- **RED (second catch)**: `apps/h5-mobile/src/App.tsx` returned early at L22 (`ACTIVE_BLUEPRINT_BUNDLE !== null`) before calling `useH5Store()` and 9 `useState()` hooks at L24–L34.
- **GREEN**: Moving `extraActiveFilterCount` above L2075 and splitting `LegacyTemplateApp` in `App.tsx` yields `0 violations across 270 files`.

## Coverage Record & Sync Commit

- **Covered paths**:
  - `apps/pc-admin/src/**/*.ts`, `apps/pc-admin/src/**/*.tsx` (including `components/runtime/UniversalSurfaceEngine.tsx`)
  - `apps/h5-mobile/src/**/*.ts`, `apps/h5-mobile/src/**/*.tsx` (including `App.tsx`, `views/runtime/UniversalMobileEngine.tsx`)
- **Last verified base commit**: `ec6e411` + `fix/hooks-order-e2e-shift-left` (270 files scanned, 0 violations).
- **When to update**: If you introduce a new React 19+ hook name not in `HOOK_NAMES` or add a new app workspace directory, update `HOOK_NAMES` / `dirs` in `scripts/verify-react-hooks-order.mjs`, prove a scratch violation fails (RED), revert the scratch change (GREEN), and bump this sync commit.

## Honest Scope Bounds

- **Verified**: Top-level `function ComponentName(...)` and `const ComponentName = (...) => { ... }` declarations across `apps/pc-admin/src` and `apps/h5-mobile/src`, checking built-in React hooks against early returns and control-flow branches while ignoring `return` statements inside nested arrow/function callbacks.
- **Not covered**: Custom hooks (`useFoo()`) defined in userland and invoked conditionally, or inline anonymous components created inside `React.memo(...)` / `forwardRef(...)` expressions without a top-level PascalCase declaration. Pair this static check with `verify-scaffold-runtime` for full browser behavioral coverage.
