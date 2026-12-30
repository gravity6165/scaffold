---
name: formal-verify-human-naming
description: Formal pre-flight naming rulebook and deterministic invariant verifier for human-first dual-end project naming in demo-factory-scaffold (PC name <=6 chars + 系统/平台; H5 mobileName === 4 human-readable chars). Use whenever authoring or reviewing any blueprint JSON, proposing a new industry demo, or editing AdminShell.tsx, UniversalMobileEngine.tsx, instantiate-demo.mjs, compose-from-blueprint.mjs, or build-preview-hub.mjs.
---

# Formal Verify: Human-First Dual-End Project Naming

## Pre-Flight Rules (Human-Readability Conventions)

Every demo, PC Admin screen, and H5 Mobile screen is built **for human readers and customers**, never for Agents. Before generating or editing any blueprint, apply these pre-flight conventions:

1. **Separate Recognition from Definition (NASA / COVID Rule)**:
   - Titles in sidebars, headers, preview cards, and chat proposals are **recognition handles** (instant 0.5-second scan), not full business specifications.
   - Move detailed multi-clause business scope (roles, workflows, industry edge cases) into `description` or `domain.scope`, never into `name` or `mobileName`.
2. **Real Brand or Plain Business Name (No Fake AI Suffixes)**:
   - When the user provides a real customer brand or store name, use that brand name within the length bound.
   - When no brand is provided (blind tests or generic industry demos), use plain, everyday Chinese business words (e.g., `理赔作业系统` / `保险理赔`, `宠物医院系统` / `宠物医院`).
   - Do **not** invent cheesy AI brand suffixes (`XX通`, `XX云`, `XX宝`, `智XX`) or dump raw English slugs (`auto-service-shop`).
3. **Human-Readable 4-Char Mobile Name**:
   - The 4-character H5 `mobileName` must read naturally aloud to a non-technical user (e.g., `宠物医院` rather than cryptic abbreviations like `宠医寄养`).

## Formal Invariant & Harm Prevented

- **Invariant 1 (PC / Project Name)**: For every active blueprint under `blueprints/*.blueprint.json` and `overnight-lab/blind-tests/*.blueprint.json`, `blueprint.name` is non-empty, contains zero whitespace or slug punctuation (`-`, `_`, `/`), ends with `系统` or `平台`, has a stem of `1..6` Unicode characters (`>= 1` CJK char), and has total length `3..8` characters.
- **Invariant 2 (H5 Mobile Name)**: `blueprint.mobileName` is non-empty, contains zero whitespace or slug punctuation, has **exact length `4`** Unicode characters, and contains `>= 2` CJK characters.
- **Invariant 3 (Dual-End Runtime & Compiler Wiring)**:
  - `apps/pc-admin/src/components/AdminShell.tsx` resolves `brandTitle` from `blueprintBundle.manifest.name` before `shortName`.
  - `apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx` resolves `getWorkspaceTitle` from `bundle.manifest.mobileName` before `shortName` / `shortTitle`.
  - `scripts/instantiate-demo.mjs` forwards `mobileName` into `ACTIVE_BLUEPRINT_BUNDLE.manifest` and H5 `<title>`.
  - `scripts/compose-from-blueprint.mjs` and `scripts/verify-formal-invariants.mjs` invoke `validateHumanNaming`.
- **Harm prevented**: Without mechanical enforcement, Agents repeatedly write 12–21 character specification strings into `blueprint.name` and omit `mobileName`, causing PC sidebar truncation, H5 header crowding/wrapping, and cognitive overload for human reviewers and clients.

## Tool and Rationale

- **Tool**: `scripts/verify-human-naming.mjs` (registered in `KERNEL_GATES` in `scripts/lib/gate-registry.mjs` and as `human-naming-self-test` in `scripts/run-ci-local.mjs`).
- **Why this tool**: Length bounds, suffix grammar, character classes, and runtime wiring are 100% decidable properties over JSON and source AST/text. A zero-dependency Node ESM verifier runs in `< 100ms` on every `npm run verify:kernel`, `npm run ci:local`, and blueprint compilation (`compose-from-blueprint.mjs`) with zero external dependencies and deterministic counterexamples.

## One-Command Verification

```bash
node scripts/verify-human-naming.mjs --self-test && node scripts/verify-human-naming.mjs
```

Also executed automatically inside `npm run verify:kernel`, `npm run ci:local`, and `node scripts/verify-formal-invariants.mjs`.

## Real Counterexample (RED -> GREEN Proof)

- **RED (base commit `54d761a`)**: Running `node scripts/verify-human-naming.mjs` before fixing the codebase failed with **25 real violations**:
  - 4 wiring gaps (`AdminShell.tsx` preferred `shortName` over `name`, `UniversalMobileEngine.tsx` did not read `mobileName`, `instantiate-demo.mjs` did not forward `mobileName`, `compose-from-blueprint.mjs` did not enforce `validateHumanNaming`).
  - All 7 active blueprints had 10–15 character PC names (`健康与车险理赔作业系统`, `保险客服工单协同系统`, `企业进销存全链路双端系统`, `月子中心膳食管理系统`, `汽车快修与美容养护门店系统`, `社区家政保洁与居家照护派单系统`, `宠物医院诊疗与寄养管理系统`) and lacked `mobileName`.
- **GREEN**: Updating runtime wiring, compiler enforcement, and all 34 active blueprints (`blueprints/`, `overnight-lab/blind-tests/`, `overnight-lab/blueprints/`) yields `PASS verify-human-naming (34 blueprints + dual-end runtime wiring verified)` and `9/9` self-test fixtures passing.

## Coverage Record & Sync Commit

- **Covered paths**:
  - `blueprints/*.blueprint.json`
  - `overnight-lab/blind-tests/*.blueprint.json`
  - `overnight-lab/blueprints/*.blueprint.json`
  - `apps/pc-admin/src/components/AdminShell.tsx`
  - `apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx`
  - `scripts/instantiate-demo.mjs`
  - `scripts/compose-from-blueprint.mjs`
  - `scripts/verify-formal-invariants.mjs`
  - `scripts/run-pwcli-proofshot-eval.mjs` (`validateH5PreAudit` strict 4-char runtime DOM assertion)
- **Last verified base commit**: `54d761a` + `feat/human-naming-gates-and-skills`.
- **When to update**: If a new blueprint directory or new runtime shell is added, add its path to `collectBlueprintFiles` / `verifyHumanNamingSources` in `scripts/verify-human-naming.mjs`, prove a scratch violation fails (RED), revert the scratch violation (GREEN), and bump this sync commit.

## Honest Scope Bounds

- **Mechanically verified**: Character counts (`1..6 + 系统/平台` for PC, exact `4` chars for H5), suffix grammar, absence of whitespace/slug punctuation, CJK presence, blueprint compiler rejection, runtime source wiring, and live H5 header 4-char DOM assertion via `run-pwcli-proofshot-eval.mjs`.
- **Not mechanically verified**: Semantic naturalness or tone quality (e.g., whether a 4-char Chinese phrase sounds natural to a human vs awkwardly abbreviated, or whether a brand name matches a customer's real company). Enforce those using the Pre-Flight Rules above and human review during blueprint design.
