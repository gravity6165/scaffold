# Sharpened Execution Spec — H5 44-Screen Full Stitch Rebuild & Legacy Wipe

## 1. Objective & Scope
Replace all remaining 33 hand-written H5 screens in `apps/h5-mobile` with clean, from-scratch implementations compiled directly from `DESIGN.md` v2.1 and `stitch-prompts-v3-p0.md` / `stitch-prompts-v3-p1.md` / `stitch-prompts-v3-p2.md`, then delete the 4 legacy out-of-catalog views (`BizOrderFormView.tsx`, `ClientPreviewView.tsx`, `LedgerListView.tsx`, `VerifyView.tsx`) and obsolete legacy `archetypes` / unused routes so 100% of the live app is pure 44-template Stitch UI.

## 2. Three-Stage Sequential Execution Plan
- **Stage 1 (Wave P0 — 12 Screens)**: `TPL-03`, `TPL-07`, `TPL-08`, `TPL-11`, `TPL-14`, `TPL-15`, `TPL-16`, `TPL-18`, `TPL-19`, `TPL-20`, `TPL-21`, `TPL-22`. (3 parallel workers x 4 disjoint files).
- **Stage 2A (Wave P1 — 13 Screens)**: `TPL-23` through `TPL-35`. (3 parallel workers x 4-5 disjoint files).
- **Stage 2B (Wave P2 — 8 Screens)**: `TPL-36`, `TPL-37`, `TPL-38`, `TPL-39`, `TPL-41`, `TPL-42`, `TPL-43`, `TPL-44`. (2 parallel workers x 4 disjoint files).
- **Stage 3 (Legacy Wipe & Final Gate Lock)**: Delete `BizOrderFormView.tsx`, `ClientPreviewView.tsx`, `LedgerListView.tsx`, `VerifyView.tsx` + unused `archetypes` templates + stale routes/tests referencing them; update `App.tsx`, `SecondaryViewRouter.tsx`, `MobileCatalogRail.tsx`, `contracts/mobile-ui-registry.json`, and `scripts/verify-browser-real.mjs` so 100% of routes map to the 44 Stitch templates.

## 3. Agent Working Mode & Hard Engineering Invariants
Every worker MUST obey these non-negotiable rules:
1. **Rebuild From Scratch**: Read the target file first ONLY to preserve its exact exported TypeScript component name, Props interface, store hooks, and any `data-testid` attributes required by `scripts/verify-browser-real.mjs`. Then rewrite the entire JSX layout cleanly from the corresponding section of `stitch-prompts-v3-p{0,1,2}.md` and `DESIGN.md` v2.1. Never patch old cramped wrappers.
2. **Zero Invented Chrome**: Render ONLY the elements, cards, tabs, and actions specified in the Stitch prompt. NEVER invent decorative badges, extra helper tip cards, or in-screen demo buttons (`模拟错误状态`, `模拟异常`, `模拟失败`).
3. **Edge-to-Edge L2 / FULL Shell Compliance (Gate H23-C)**:
   - Root container MUST be `flex h-full min-h-0 flex-col` with `bg-[var(--m-canvas)]` (or `bg-m-immersive text-white` on dark FULL screens `TPL-36`, `TPL-37`, `TPL-44`).
   - Top `<MobileNavBar>` MUST be a `shrink-0` direct child with zero outer margin, default `aria-label="返回"` back button when `onBack` is provided.
   - Scroll body MUST be `scrollbar-none min-h-0 flex-1 overflow-y-auto` with inner horizontal/vertical padding matching the Stitch prompt (`px-3 py-3` or `px-4 py-4`).
   - Sticky bottom bar (when specified) MUST be a `shrink-0` direct child with `bg-[var(--m-chrome-bg)] border-t border-[var(--m-border-subtle)] px-3 py-2.5` and zero outer margin.
4. **Underline Tabs Rule (Gate H23-A)**: Never combine `border-b-2` with 4-sided `border-[var(--brand-primary)]`. Always use `border-0 border-b-2 border-b-[var(--brand-primary)]` with `variant="ghost"`.
5. **Hygiene & Token Wall (Gates H1–H23)**:
   - ZERO code comments (`//`, `/* */`, `{/* */}`) anywhere (`verify-no-comments.mjs`).
   - ZERO raw `<button>` or `<input>` in `src/views/`; use shadcn `<Button>` / `<Input>` / `<Textarea>` or `MobileButton` / `MobileNavBar`.
   - ZERO hardcoded `bg-white`, `bg-[#...]`, `text-slate-*`, `rounded-[...]` in `src/views/`; use semantic tokens (`bg-[var(--m-canvas)]`, `bg-[var(--m-surface)]`, `bg-[var(--m-chrome-bg)]`, `bg-[var(--m-surface-inset)]`, `text-[var(--m-text-primary)]`, `text-[var(--m-text-secondary)]`, `text-[var(--m-text-tertiary)]`, `border-[var(--m-border-subtle)]`, `bg-[var(--brand-primary)]`, `bg-[var(--brand-primary-soft)]`, `text-[var(--brand-primary)]`, `rounded-lg`, `rounded-md`, `rounded`).
   - ZERO forbidden UI punctuation (`()`, `（）`, `[]`, `【】`, `:`, `：`, `·`, `—`, `--`, `SLA`, `核销码`, `核销链接`) (`verify-copy-wall.mjs`). Keep numeric values in `tabular-nums`.
   - Keep every modified view file concise and cleanly structured (target <= 320 lines per view).

## 4. Standardized Subagent Prompt Template
Each worker receives:
- Assigned `TPL-XX` list and exact file paths (strictly disjoint from sibling workers).
- Path to this spec (`specs/mobile-ui-system/sharpen-h5-full-rebuild.md`), `DESIGN.md`, and the exact `stitch-prompts-v3-p{0,1,2}.md` file.
- Instruction to verify `npx tsc --noEmit -p apps/h5-mobile/tsconfig.json` before reporting back (main session runs full `verify`, `build:h5`, `verify:browser`, framed `@2x` visual inspection, and Cloudflare Pages deploy after each stage merges).
