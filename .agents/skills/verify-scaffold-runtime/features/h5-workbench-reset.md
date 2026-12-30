# H5 Mobile Workbench, L2 Dual-Tab & Reset Data

## Sub-features

- H5 390x844 workbench tile grid (`<= 4` Chinese chars, single-line, zero overflow)
- L2 entity screen dual-tab switching (`l2-tab-create` / `l2-tab-history`) with bottom tab bar hidden
- Record detail screen zero raw camelCase or fake `-01`/`-02` enum leakage
- Todo approval queue (`待办` -> `签批/处理`)
- Single `重置数据` (Reset Data) button resetting runtime state cleanly

## How to get to it (user POV)

Open H5 Mobile (`/h5/` at `390x844`), tap a business tile in the workbench, switch between create and history tabs, tap a record card to inspect details, open `待办` to process an approval, and tap `重置数据` in the top shell to reset demo state.

## Driving it with playwright-cli

Covered automatically in the H5 phase of:
```bash
node scripts/run-pwcli-proofshot-eval.mjs --instance /tmp/e2e-inst-probe --out /tmp/e2e-shots/after --label probe
```
Observable passing state in `report.json`:
- `h5_issue80_detail_no_raw_leaks` = `true`
- `h5_pre_audit_gate` = `true` (`resetButtonCount === 1`, `l2TabBarVisible === false`, zero wrapped tiles)
- `h5_route_ok:*` = `true` across discovered routes

## Gotchas

- `apps/h5-mobile/src/App.tsx` must dispatch between `<UniversalMobileEngine />` and `<LegacyTemplateApp />` without calling hooks after an early `return`.
