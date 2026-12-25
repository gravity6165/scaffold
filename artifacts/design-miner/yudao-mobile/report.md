# Clean-Room Design Mining Report: `yudaocode/yudao-ui-admin-uniapp`

## Provenance
- **Repository**: `https://github.com/yudaocode/yudao-ui-admin-uniapp`
- **Commit**: `b8ff432a312177a295301b7d8ff8303d92657e31` (`2026-12-23 21:31:08 +0800`)
- **Acquisition**: Shallow read-only clone (`git clone --depth 1`) in `/tmp/yudao-ui-admin-uniapp`
- **Clean-room status**: Abstract IA rules, state machines, timing constants, and gap analysis only. Zero source code, brand names, logos, or assets copied into `demo-factory-scaffold`.

## Static IA / SRP Audit (`scripts/design-miner/mine-ia-structure.mjs`)
- **Target**: `/tmp/yudao-ui-admin-uniapp/src`
- **Total scanned Vue/TS files**: `3,065`
- **Subpackages (`src/pages-*`)**: `21` (`ai`, `bpm`, `core`, `crm`, `erp`, `fms`, `hrm`, `im`, `infra`, `iot`, `mall`, `member`, `mes`, `mp`, `oa`, `pay`, `pms`, `report`, `statistics`, `system`, `wms`)
- **Archetype breakdown**: `unknown`: 2496, `form`: 538, `detail`: 15, `launcher`: 7, `analytics`: 5, `inbox`: 4
- **SRP violations**: `1`
  - `src/pages-oa/attendance/report/components/month-report.vue` (`analytics` contains forbidden `tile-grid`)
- **Shared list component adoption (`<z-paging>`)**: `515` files

## 4 Extracted Dynamic State Machines

### FSM 1 — TabBar & Workbench IA
- **Sources**: `pages.config.ts:1-24`, `src/tabbar/config.ts:9-150`, `src/tabbar/index.vue:26-165`, `src/pages/index/index.vue:1-70`, `src/pages/index/index.ts:15-194`, `src/pages/index/components/menu-section.vue:1-88`, `src/pages/index/components/menu-grid.vue:10-63`, `src/pages/contact/index.vue:1-100`, `src/pages/message/index.vue:1-180`, `src/pages/user/index.vue:1-235`
- **Bottom TabBar (5 tabs, `CUSTOM_TABBAR_WITH_CACHE`)**:
  1. `pages/index/index` — Workbench launcher (search, non-H5 QR scan, user header, banner, menu tree)
  2. `pages/bpm/index` — 5-tab BPM inbox (`todo`, `revision`, `done`, `my`, `copy`) with lazy-mounted `loadedTabs` `Set` + `v-show`
  3. `pages/contact/index` — Org tree drill-down with breadcrumb + ActionSheet (`mobile` call / `email` copy)
  4. `pages/message/index` — Notification list with unread dot, search form, mark-read, confirm-gated mark-all-read, detail popup
  5. `pages/user/index` — Profile card, permission-gated tenant-visit picker, account/support cells, confirm-gated logout
- **Dimensions & guards**: `50px` bar height, `20px` custom icon (`24px` native), `12px` custom label (`10px` native), badge cap `99+` (`dot` or numeric), double-tap no-op guard, `prevIdx` rollback on nav failure.
- **Workbench menu engine**: 3-level tree (`group -> subGroup -> menu`), default **4 columns**, 2-line label clamp, 4 switchable layout modes (`section`, `accordion`, `sidebar` default, `tabs`) persisted under `workbenchMenuLayout`. Items with `onlyPc` route to a PC-only notice page and are excluded from recent menus. `recentMenus` is updated only inside the navigation `success` callback. Cross-tab query params pass through `globalData` (`setTabParams` / `getAndClearTabParams`) because `switchTab` drops URL queries.

### FSM 2 — BPM Approval Flow
- **Sources**: `src/pages/bpm/index.vue:21-75`, `src/pages/bpm/modules/todo-list.vue:18-129`, `src/pages-bpm/process-instance/detail/index.vue:24-289`, `src/pages-bpm/process-instance/detail/modules/operation-button.vue:44-441`, `src/pages-bpm/process-instance/detail/audit/index.vue:42-566`, `src/utils/constants/biz-bpm-enum.ts:42-67`, `src/utils/index.ts:253-255`
- **Action slots**:
  - Right primary buttons (max **2**): `REJECT` (`2`, danger plain), `APPROVE` (`1`, primary base), or `PROCESS_START_CANCEL` (`9`, primary plain) when current user is starter and process is not ended.
  - Left icon buttons (max **2**): ordered from `COMMENT` (`0`), `TRANSFER` (`3`), `COPY` (`7`), `DELEGATE` (`4`), `ADD_SIGN` (`5`), `RETURN` (`6`), plus `DELETE_SIGN` (`8`) when `children.length > 0`.
  - Overflow: **ActionSheet** (`moreOperations`) once `leftOperations.length >= 2`.
- **Flow & safety mechanisms**:
  - `detail` -> 4 sub-tabs (`detail`, `progress`, `comment`, `diagram` [PC-only notice]).
  - Snapshots `revisionId` onto audit query (`fromDetail=true`) so stale detail views cannot submit against a superseded revision.
  - Debounces next-approval-node lookup by **300ms** on form change and discards out-of-order responses via active-promise identity check.
  - Guards submission against in-flight/failed attachments (`attachmentUploadingCount` counter; **5 MB** max, **10** files max, **500** chars reason max).
  - Locks `formLoading=true` before async validation/flush; on success keeps it locked until the **500ms** delayed `navigateBackPlus` completes.
  - Emits `bpm:processInstance:reload` and `bpm:task:reload` on success to refresh mounted list tabs.

### FSM 3 — HTTP Request Interceptor & Auth/Error Recovery
- **Sources**: `src/http/interceptor.ts:15-136`, `src/http/http.ts:12-225`, `src/http/tools/enum.ts:6-73`
- **Request interceptor**: query serialization -> external URL check (skips auth/tenant headers) -> default **60,000ms** timeout -> `Bearer` token injection (except whitelist `/login`, `/refresh-token`, `/system/tenant/get-id-by-name` or `isToken: false`) -> `tenant-id` / `visit-tenant-id` positive-ID validation -> optional request/response payload encryption.
- **401 recovery & queue**:
  - Triggers on HTTP `401` or business code `401`.
  - Uses single-flight `refreshing` lock and `taskQueue` replay (`Promise.allSettled` with `__isRefreshTokenRetry: true`).
  - Infinite-loop guards: skips if `loginExpiredHandling` active, if `__isRefreshTokenRetry` already set, if URL is `/refresh-token`, or if not double-token mode / no `refreshToken`.
  - Fatal expiry: hides toast, shows session-expired toast, logs out, waits **2,000ms**, then redirects to login with `?redirect=<encodedFullPath>`.
- **Error mapping & notable gap**: Success business codes are `0` and `200`. Non-object 2xx, business errors, HTTP errors (`400/401/403/404/408/500/501/502/503/504/505`), and network failures all trigger `uni.showToast` (unless `hideErrorToast`) and reject. There is **no automatic retry/backoff** for network timeouts and **no modal escalation** for critical errors.

### FSM 4 — Pagination List (`z-paging`) Lifecycle
- **Sources**: `pages.config.ts:18-19`, `src/pages/message/index.vue:37-174`, `src/pages/bpm/modules/todo-list.vue:18-127`
- **Shared configuration across 515 files**: `:fixed="false"`, `class="min-h-0 flex-1"`, `:default-page-size="10"`, `:refresher-enabled="true"`, `:inside-more="true"`, `:loading-more-default-as-loading="true"`.
- **State transitions**:
  - `initial_loading` -> `loaded_has_more` / `no_more` / `empty` via `completeByTotal(data.list, data.total)`
  - `initial_loading` / `loading_more` -> `error_retry` via `complete(false)` (exposes built-in retry tap)
  - `loaded_has_more` -> `refreshing` (pull-down or `reload()` from search/reset/event bus)
  - `loaded_has_more` -> `loading_more` (scroll bottom) -> `loaded_has_more` or `no_more`

## Top Actionable Gaps vs `demo-factory-scaffold/apps/h5-mobile`
1. **P0 — BPM action overflow & revision guard**: `DetailView.tsx` only has Reject (bottom sheet) and Approve. Add optional left-slot icons + `MobileActionSheet` overflow for transfer/delegate/return/comment and pass a revision token.
2. **P0 — Submit lock & 500ms post-submit transition**: Formalize `idle -> validating -> submitting -> success_locked -> back_and_refresh` and keep the button locked during post-submit toast delay to prevent double-taps.
3. **P1 — TabBar micro-guards**: Keep our leaner 4-tab layout (`工作台/待办/经营/我的`), but adopt the `99+` badge cap, double-tap no-op guard, and cross-tab param handoff.
4. **P1 — Reusable pagination FSM**: `InboxView.tsx` and `LedgerListView.tsx` use static arrays; add a clean-room pagination hook (`initial_loading / loaded / refreshing / loading_more / no_more / empty / error_retry`) for realistic QA states.
5. **P1 — Reference HTTP 401 refresh FSM + modal escalation**: Provide a clean-room 401 single-flight queue contract for backend handoffs, and escalate blocking errors to modals instead of toast-only (matching `design-knowledge/feedback-rhythm.json`).
6. **P2 — `onlyPc` menu fallback & post-success recent tracking**: Add optional `onlyPc` notice route and record recent menus strictly after successful navigation.

## Deliverables
- `design-knowledge/mined-patterns/yudao-mobile-ia-fsm.json`
- `artifacts/design-miner/yudao-mobile/report.md`
