---
name: verify-scaffold-runtime
description: End-to-end runtime verification skill for demo-factory-scaffold (PC Admin Next.js static export + H5 Mobile Vite SPA). Use before merging any PR or deploying Cloudflare Pages instances to prove every PC route, full-page/overlay create form, detail view, edit flow, workflow transition, and H5 workbench/reset-data journey runs with zero React ErrorBoundary crashes and zero silent swallows.
---

# Verify Scaffold Runtime

Drives a freshly instantiated dual-end demo (`apps/pc-admin` + `apps/h5-mobile`) through real browser interactions using `scripts/run-pwcli-proofshot-eval.mjs` and `@playwright/cli`.

## Launch

1. Instantiate a target blueprint into an isolated temp directory:
   ```bash
   node scripts/instantiate-demo.mjs --blueprint tests/fixtures/blueprints/fixture-standard.blueprint.json --out /tmp/e2e-inst-probe
   ```
2. Build both static outputs:
   ```bash
   npm --prefix /tmp/e2e-inst-probe/apps/pc-admin run build
   npm --prefix /tmp/e2e-inst-probe/apps/h5-mobile run build
   ```
3. Ready condition: both `/tmp/e2e-inst-probe/apps/pc-admin/out/index.html` and `/tmp/e2e-inst-probe/apps/h5-mobile/dist/index.html` exist.

## Doctor

Before driving the browser, run the zero-network static & self-test doctor:
```bash
npm run verify:kernel
node scripts/verify-react-hooks-order.mjs --self-test
node scripts/verify-human-naming.mjs --self-test
npm run eval:e2e:self-test
```
All 10 kernel gates and all E2E oracle self-tests must pass before trusting any browser run.

## Drive

Run the unified dual-end evaluator against the built instance:
```bash
node scripts/run-pwcli-proofshot-eval.mjs \
  --instance /tmp/e2e-inst-probe \
  --out /tmp/e2e-shots/after \
  --label <slug> \
  --video
```
The evaluator enforces four non-negotiable runtime invariants across every discovered PC route (never stopping after the first overlay modal):
- **Zero ErrorBoundary Oracle**: every navigation and click asserts absence of `页面加载异常`, `请尝试重新加载当前页面`, `Minified React error`, and `Unhandled Runtime Error`.
- **No Silent Swallow on Create**: clicking `新增|发起|登记|新建` with `0` form controls or an ErrorBoundary fails hard (`dynamic_form_open_healthy`).
- **Archetype Matrix Coverage**: tests both overlay (`modal`/`drawer`) and full-page (`FormPageShell`/`StepWizardShell`) forms, including an empty-submit negative validation probe, positive fill + wizard `下一步` + submit, and `list -> create -> list` roundtrip.
- **Detail + Edit + Workflow Roundtrip**: clicking `^查看$` asserts a healthy non-crash detail view, probes `^编辑$` and workflow action buttons, and verifies `返回` back to list without React `#300`.
- **Human-First Dual-End Naming Oracle**: PC brand title conforms to `1..6 chars + 系统/平台` (`<=8` chars) and H5 top header `headerTitle` is strictly `4` human-readable characters with zero overflow/wrap (`h5_header_title_not_4_chars`).

## Evidence

Artifacts are written to `--out` (for example `/tmp/e2e-shots/after/`):
- `report.json` (pass/fail ledger for every route, form archetype, detail view, H5 pre-audit, and console error check)
- `*-01-home.png`, `*-02-fullpage-form.png` / `*-02-overlay-form.png`, `*-04-detail.png`, `*-05-h5-home.png`, `*-06-h5-list.png`, `*-07-h5-detail.png`, `*-08-h5-approval.png`
- Optional `.webm` video when `--video` is passed

Proof artifacts survive teardown because cleanup only removes `/tmp/e2e-inst-probe` and Playwright scratch workdirs, never `--out`.

## Cleanup

Remove only the temporary instantiated build directory after verification completes:
```bash
rm -rf /tmp/e2e-inst-probe
```
Never kill unrelated browser processes by name; `run-pwcli-proofshot-eval.mjs` closes its own `cli` session and CDP bridge in `finally`.

## Helpers

- `scripts/run-pwcli-proofshot-eval.mjs`: full dual-end E2E driver and `--self-test` mutation oracle.
- `scripts/verify-react-hooks-order.mjs`: static pre-flight gate preventing React Error `#300` before build.
- Feature map index: [`features/README.md`](features/README.md).
