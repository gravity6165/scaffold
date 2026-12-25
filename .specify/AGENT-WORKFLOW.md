# Spec-First and Bidirectional Spec-Audit Agent Workflow

This document defines the mandatory 5-step Spec-Driven Anti-Drift Protocol for every **Add**, **Modify**, or **Delete** request in this repository. No production code, contract entry, route file, or QA item may be changed before the specification is updated and the drift gate fails as expected.

## The 5-Step Spec-Driven Anti-Drift Protocol

### Step 1: Spec-First

Before touching any source file under `apps/`, `contracts/`, or `scripts/`:

1. Instantiate the structured templates under `.specify/templates/`:
   - `.specify/templates/spec-template.md` (mandatory 6-table SPEC: 业务域与页面原型归属表、组件与注册表契约表、首屏布局骨架与密度约束、状态流转与重置数据矩阵、双端数据契约字段表、可机检验收标准与门禁映射)
   - `.specify/templates/plan-template.md` (disjoint parallel wave ownership, dependency check, shift-left gates)
   - `.specify/templates/tasks-template.md` (1-to-1 verifiable task checklist)
2. Update `specs/<feature>/spec.md`, `specs/<feature>/plan.md`, and `specs/<feature>/tasks.md`.
3. For **Additions**, add the new user story, acceptance scenarios, and explicit 1-to-1 rows to the **Spec Traceability Matrix** (`| Spec ID | Surface | Primary Route | QA Check ID |`).
4. For **Modifications**, update the affected acceptance scenarios, route mappings, or QA Check IDs in `spec.md` first.
5. For **Deletions**, remove the user story or acceptance scenario and **delete the corresponding row(s)** from the **Spec Traceability Matrix**.

### Step 1.2: Spec Quality Gate

Before advancing to implementation, run `node scripts/verify-spec-sync.mjs` to execute Spec Quality Lint on every `specs/*/spec.md` and `.specify/templates/*.md`:

- All 3 templates (`spec-template.md`, `plan-template.md`, `tasks-template.md`) must exist and contain their mandatory structural headings.
- Zero vague placeholder tokens (`TBD`, `TODO`, `待定`, `待补充`, `Lorem ipsum`) are permitted in any `specs/*/spec.md`.
- Every `specs/*/spec.md` must contain a non-empty traceability/prototype table and an acceptance criteria section.
- Fix any Spec Quality Lint failure **before** writing any feature code.

### Step 1.5: `/validate` Domain Modeling

Strictly between Step 1 (Spec-First) and Step 3 (Implementation), validate the domain model before writing UI pages:

1. **Machine Gate**: Run `node scripts/verify-domain-model.mjs` to enforce 1:N master-detail anti-flattening on transactional documents (`合同|订单|入库单|出库单|请购|采购单|结算|盘点|报销|开票` must declare `entityKind`, `cardinality: '1:N'`, `lineItemsSchema`, and `>= 2` seed line items unless explicitly waived in `modelingWaivers`), the **1:N Full-Page Iron Law** (every 1:N master-detail form MUST use dedicated full-page `/new` & `/detail` routes via `DomainMasterDetailPage` / `FormPageShell`, NEVER `<Drawer>`), and collection-record list-first anti-inversion (menu roots must render a list, not a bare `FormPageShell`/`StepWizardShell`).
2. **Zero-Context Modeling Red-Team Audit**: Spawn a fresh read-only auditor given only `spec.md` and `contracts/*.json` to challenge flattened 1:1 transactional schemas, relabeled documents disguised as master entities, missing multi-row seeds, Drawer-only 1:N editing, and inverted form-first menu roots.

### Step 2: Red-Gate Proof

Run the spec-sync gate immediately after editing the spec and **before writing any code**:

```bash
node scripts/verify-spec-sync.mjs
```

Confirm that the command exits non-zero and prints the exact drift expected for the change:

- For **Additions**: forward miss errors reporting the new route missing from `contracts/dual-end-contract.json` or disk `page.tsx`, and the new QA Check ID missing from `qaStorage.ts` / `qa-review.html`.
- For **Deletions**: reverse orphan errors reporting the lingering menu route in `contracts/dual-end-contract.json`, lingering `page.tsx` on disk, or lingering QA Check ID in `qaStorage.ts`.

If the gate stays green after a structural spec change, the spec update is incomplete.

### Step 3: Fresh Scoped Implementation

Delegate the actual implementation to a **fresh worker** given **only**:

- The updated `spec.md` section and Traceability Matrix rows.
- The exact target file paths allowed to be modified.
- The concrete acceptance criteria and cleanup scope.

Implementation rules:

- Keep `contracts/dual-end-contract.json`, PC routes (`apps/pc-admin/src/app/(admin)`), H5 surfaces (`apps/h5-mobile`), and `qaStorage.ts` strictly aligned with `spec.md`.
- **1:N Full-Page Iron Law**: 1:N master-detail forms MUST use dedicated full-page `/new` & `/detail` routes via `DomainMasterDetailPage` / `FormPageShell`, NEVER `<Drawer>`. Both `verify-pc-ui-hygiene.mjs` and `verify-domain-model.mjs` hard-block `<EditableSubTable` inside `<Drawer>`.
- **Stable Persistent QA `localStorage`**: QA storage keys MUST be stable and unversioned (no `_v4`/`_v5`/`_v6`/`_v7` suffix rotation) so user QA acceptance history persists across deploys.
- **Wave-0 Shared Contract & Store First**: Before fanning out parallel workers to build bespoke pages, always land the shared contract JSON, store types/actions, `compile-crud-pages.mjs` output, and QA manifest on disk first so parallel page workers compile against one frozen contract without TypeScript signature drift.
- **Typed Cross-Route Handoff Contract**: All cross-route state handoffs must go through the centralized typed helper (`@/lib/handoff`) using validated URL query parameters with safe defaults and fallback views for missing or unknown IDs.
- For **Deletions**, remove every orphaned artifact: route directory and `page.tsx`, menu entry in `contracts/dual-end-contract.json`, unused contract fields/role `menuIds`, and retired QA checklist items in `qaStorage.ts`.
- Follow all repository hygiene invariants (zero code comments in `.ts`, `.tsx`, `.js`, `.mjs`, `.css`; global UI copy wall; Ant Design v5 token discipline).

### Step 4: Bidirectional Green Gate

Regenerate QA manifests and run the full verification suite until every gate passes 100%:

```bash
npm run qa:manifest && npm run verify:self-test && npm run verify && npm run verify:browser
```

This verifies:

- Forward coverage: every PC route and QA Check ID in `spec.md` exists in the contract, on disk, in `qaStorage.ts`, and in `public/qa-review.html`.
- Reverse orphan checks: zero undocumented menu routes in `dual-end-contract.json`, zero undocumented `page.tsx` files under `(admin)`, and zero undocumented QA Check IDs in `qaStorage.ts`.
- Self-test negative probes, static UI/copy/comment gates, and real browser verification.

### Step 5: Fresh Read-Only Spec Audit

For any multi-file change or behavioral modification, run a **fresh read-only auditor** with **only**:

- The updated `specs/<feature>/spec.md`.
- The full `git diff` of the change.

The auditor must have zero prior-conversation context and independently verify every behavioral acceptance criterion, confirming that no undocumented behavior, leftover orphan, or regression slipped through.

## 标准需求变更触发提示词

将以下提示词直接复制到任意新会话中，替换括号内需求内容即可启动完整的防漂移工作流：

```text
请严格遵循 `.specify/AGENT-WORKFLOW.md` 与 `.specify/memory/constitution.md` 第 7 节的 5 步 Spec-First 与双向审计协议执行本次【新增 / 修改 / 删除】需求：

需求描述：
<在这里写清楚要新增、修改或删除的业务能力、页面路由、角色权限或 QA 验收项>

执行顺序（不得跳步）：
1. Spec-First：先修改 `specs/001-core-foundation/spec.md`（及对应 `plan.md`、`tasks.md`）。若为删除需求，必须先从 Traceability Matrix 移除对应行。
2. Red-Gate Proof：写任何代码前先运行 `node scripts/verify-spec-sync.mjs`，展示预期的红灯报错（新增报 forward miss，删除报 reverse orphan）。
3. Fresh Scoped Implementation：仅根据更新后的 spec 章节、目标文件清单与验收标准进行最小范围实现；若为删除，同步清理路由文件、`dual-end-contract.json` 菜单与残留引用、`qaStorage.ts` 验收项。遵守零代码注释与 UI 文案墙规范。
4. Bidirectional Green Gate：运行 `npm run qa:manifest && npm run verify:self-test && npm run verify && npm run verify:browser`，确保全部 100% 绿灯。
5. Fresh Read-Only Spec Audit：若涉及多文件或行为变更，启动仅读取 `spec.md` 与 `git diff` 的只读审计，逐条核对验收标准并报告任何残留风险或未覆盖项。
```
