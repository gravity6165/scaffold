# PC Entity CRUD, Forms & Detail Transitions

## Sub-features

- List route navigation & filter tab switching (`BlueprintListFilterToolbar`)
- Full-page / wizard create form (`FormPageShell` / `StepWizardShell`, `!isOverlayFormMode`)
- Overlay create form (`modal` / `drawer`, `isOverlayFormMode`)
- Empty-submit negative validation probe & positive record creation
- Record detail view (`^查看$`), inline edit (`^编辑$`), workflow transition, and return to list (`返回`)

## How to get to it (user POV)

Open PC Admin (`/`), click any business module link in the left sidebar (for example `/shift-reports/`), click `新增` / `新建` / `发起` / `登记` to open the create form, and click `查看` on any table row to inspect details and trigger workflow actions.

## Driving it with playwright-cli

```bash
node scripts/run-pwcli-proofshot-eval.mjs --instance /tmp/e2e-inst-probe --out /tmp/e2e-shots/after --label probe
```
Observable passing state in `report.json`:
- `pc_route_no_crash:*` = `true` on every visited route
- `dynamic_form_open_healthy:*` = `true` on every route with a create button (both full-page and overlay)
- `dynamic_form_empty_submit_no_crash:*` = `true`
- `dynamic_form_submit:*` = `true` and `dynamic_form_roundtrip_no_crash:*` = `true`
- `dynamic_detail_open_healthy:*` = `true`, `dynamic_detail_edit_no_crash:*` = `true`, `dynamic_detail_roundtrip_no_crash:*` = `true`
- `zero_console_errors` = `true`

## Gotchas

- Overlay forms (`modal`/`drawer`) stay in the list render path and do NOT hit the early `return` at `if (!isOverlayFormMode)` in `UniversalSurfaceEngine.tsx`. Testing only an overlay form will hide React Error `#300` on full-page forms and detail views.
- Never accept `detailSnap.yaml.length > 0` without running `detectRuntimeCrashMarkers(yaml)`; Next.js `error.tsx`（「页面加载异常」）still has non-empty YAML.
