# Dual-End Human Naming (PC `<=6+系统/平台` & H5 `4-Char`)

## Sub-features

- **PC Admin Sidebar Brand Title**: Displays `blueprint.name` (`1..6 chars + 系统/平台`, max 8 chars total) cleanly on a single line without wrapping or truncating.
- **H5 Mobile Top Header Title**: Displays `blueprint.mobileName` (strictly `4` human-readable Chinese characters) aligned in the 390px mobile header with zero overflow or wrapping.
- **Preview Hub Card Title**: Displays the concise PC `name` and exposes `mobileTitle` without leaking raw `<slug>` or 20-character Agent descriptions.

## How to get to it (user POV)

1. Open the instantiated PC Admin home page at `1440x900` and inspect the top-left sidebar brand title.
2. Open the instantiated H5 Mobile home page at `390x844` and inspect the mobile workbench top header title and browser `<title>`.

## Driving it with @playwright/cli

Run the unified evaluator against the freshly instantiated and built demo:

```bash
node scripts/verify-human-naming.mjs --self-test && node scripts/verify-human-naming.mjs
node scripts/run-pwcli-proofshot-eval.mjs --instance /tmp/e2e-inst-probe --out /tmp/e2e-shots/naming --label <slug>
```

Observable end state proving it works:
- `verify-human-naming.mjs` exits `0` across all active blueprints and runtime sources.
- In `report.json`, `h5PreAudit.ok === true` with zero `h5_header_title_not_4_chars` and zero `header_title_overflow` issues, and `h5PreAudit.headerTitle` has exact length `4`.
- In `*-01-home.png` (PC) and `*-05-h5-home.png` (H5), the PC sidebar shows `XXXXXX系统`/`XXXXXX平台` (`<=8` chars) and the H5 top bar shows the 4-character `mobileName` on a single line.

## Gotchas

- Legacy blueprints that only set `shortName` (6 chars) without `mobileName` (4 chars) will fail both static compilation (`compose-from-blueprint.mjs`) and browser H5 pre-audit (`h5_header_title_not_4_chars`). Always populate both `name` (`<=6+系统/平台`) and `mobileName` (exact `4` chars) in the blueprint rather than patching generated instances.
