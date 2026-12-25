# Session Sync & DemoPlaybookRunner Specification

## 1. Scope & Goals

This specification defines:
1. The authoritative dual-end session synchronization protocol for PC Admin and H5 Mobile clients connected via a shared `?session=<id>` URL parameter, backed by Cloudflare Durable Objects (`DEMO_SESSIONS`).
2. The declarative `DemoPlaybookRunner` contract bound to `src/generated/demo-scripts.config.gen.json`, mapping each scripted step to exact PC and H5 routes, roles, narration, and deterministic `statePreset` execution rules.

## 2. Session Identification & Local Fallback

- **Query parameter**: `?session=<id>`
- **Validation regex**: `/^[a-zA-Z0-9-]{4,32}$/` (`SESSION_ID_REGEX`)
- **Random generator format**: `fs-xxxxxx` (lowercase alphanumeric suffix, 6 characters, always valid against `SESSION_ID_REGEX`).
- **Fallback rule**:
  - When `?session=` is absent or fails `SESSION_ID_REGEX`, clients MUST default to single-device local mode (`localStorage`, key `industrial_field_service_state_v1`) with `SyncConnectionMode = 'local'`.
  - Local mode MUST deliver zero regression to offline UX: no network calls, no error banners, and full read/write state transitions via `runtimeStore.ts`.
- **Cross-session isolation**:
  - Each validated `sessionId` maps deterministically to an isolated Durable Object instance via `env.DEMO_SESSIONS.idFromName(sessionId)`.
  - State, `revision`, `updatedAt`, and WebSocket fan-out are strictly scoped to that Durable Object instance. No reads, writes, or broadcasts may cross session boundaries.

## 3. Authoritative Data Model

```ts
interface PersistedSessionState {
  activeRole: RoleId;
  entities: BlueprintSeedState;
  auditLogs: AuditLogItem[];
  fieldEvidence: Record<string, FieldEvidenceRecord>;
}

interface SessionStateEnvelope {
  sessionId: string;
  revision: number;
  updatedAt: string;
  state: PersistedSessionState | null;
}
```

- `revision` starts at `0` for an uninitialized session (`state: null`).
- Every accepted state mutation (`PUT` or `POST /reset`) increments `revision` by `1` (minimum `1`).
- `updatedAt` is an ISO 8601 UTC timestamp string assigned by the authoritative Durable Object.

## 4. HTTP + WebSocket API Contract

### 4.1 `GET /health`
Returns service liveness metadata.
- **Response `200 OK`**:
  ```json
  {
    "ok": true,
    "service": "industrial-fs-session-sync",
    "timestamp": "2026-12-25T08:00:00.000Z"
  }
  ```

### 4.2 `GET /api/sessions/:id/state`
Fetches the current authoritative state envelope for the session.
- **Validation**: `:id` must match `/^[a-zA-Z0-9-]{4,32}$/`. Return `400` if invalid.
- **Response `200 OK`**:
  ```json
  {
    "sessionId": "fs-a1b2c3",
    "revision": 3,
    "updatedAt": "2026-12-25T08:00:00.000Z",
    "state": { "activeRole": "dispatcher", "entities": {}, "auditLogs": [], "fieldEvidence": {} }
  }
  ```
  When the session has never been written, `revision` is `0` and `state` is `null`.

### 4.3 `PUT /api/sessions/:id/state`
Optimistically updates authoritative session state using `baseRevision` concurrency control.
- **Request body**:
  ```json
  {
    "baseRevision": 3,
    "state": { "activeRole": "engineer", "entities": {}, "auditLogs": [], "fieldEvidence": {} },
    "clientId": "h5-tab-01"
  }
  ```
- **Conflict path (`baseRevision !== currentRevision`)**:
  - Do NOT mutate authoritative state, `revision`, or `updatedAt`.
  - Do NOT broadcast to WebSockets.
  - **Response `409 Conflict`**:
    ```json
    {
      "ok": false,
      "error": "VERSION_CONFLICT",
      "sessionId": "fs-a1b2c3",
      "revision": 4,
      "updatedAt": "2026-12-25T08:01:00.000Z",
      "state": { "activeRole": "dispatcher", "entities": {}, "auditLogs": [], "fieldEvidence": {} }
    }
    ```
- **Success path (`baseRevision === currentRevision`)**:
  - Increment `revision` by `1`, set `updatedAt` to current ISO timestamp, and persist `state` atomically.
  - Broadcast `{ type: "STATE_UPDATE", sessionId, revision, updatedAt, state, clientId }` to all connected WebSockets in the session.
  - **Response `200 OK`**:
    ```json
    {
      "ok": true,
      "sessionId": "fs-a1b2c3",
      "revision": 4,
      "updatedAt": "2026-12-25T08:01:00.000Z",
      "state": { "activeRole": "engineer", "entities": {}, "auditLogs": [], "fieldEvidence": {} }
    }
    ```

### 4.4 `POST /api/sessions/:id/reset`
Atomically replaces the authoritative session state (e.g., demo reset or playbook preset initialization).
- **Request body**:
  ```json
  {
    "state": { "activeRole": "dispatcher", "entities": {}, "auditLogs": [], "fieldEvidence": {} },
    "clientId": "pc-tab-01"
  }
  ```
- **Behavior**:
  - Replaces `state` atomically.
  - Increments `revision` by `1` (minimum `1`, i.e., `Math.max(1, currentRevision + 1)`).
  - Updates `updatedAt` to current ISO timestamp.
  - Broadcasts `{ type: "SESSION_RESET", sessionId, revision, updatedAt, state, clientId }` to all connected WebSockets in the session.
- **Response `200 OK`**:
  ```json
  {
    "ok": true,
    "sessionId": "fs-a1b2c3",
    "revision": 5,
    "updatedAt": "2026-12-25T08:02:00.000Z",
    "state": { "activeRole": "dispatcher", "entities": {}, "auditLogs": [], "fieldEvidence": {} }
  }
  ```

### 4.5 `GET /api/sessions/:id/ws`
Upgrades the connection to a WebSocket bound to the session's Durable Object.
- **Server -> Client messages**:
  - On connect (sent immediately): `{ type: "SYNC_HELLO", sessionId, revision, updatedAt, state }`
  - On `PUT` success: `{ type: "STATE_UPDATE", sessionId, revision, updatedAt, state, clientId }`
  - On `POST /reset` success: `{ type: "SESSION_RESET", sessionId, revision, updatedAt, state, clientId }`
  - On heartbeat reply: `{ type: "PONG" }`
- **Client -> Server messages**:
  - Heartbeat probe: `{ type: "PING" }` -> server responds `{ type: "PONG" }`
- **Disconnect fallback**:
  - On WebSocket disconnect or close, clients MUST transition `SyncConnectionMode` to `'polling'`, automatically poll `GET /api/sessions/:id/state` every `2000ms`, and attempt WebSocket reconnection in parallel.
  - On successful reconnect and receipt of `SYNC_HELLO`, clients stop HTTP polling and transition back to `'websocket'`.

## 5. Connection Mode State Machine

`SyncConnectionMode = 'local' | 'connecting' | 'websocket' | 'polling' | 'error'`

| Mode | Condition |
| --- | --- |
| `local` | `?session=` absent or invalid; local `localStorage` only. |
| `connecting` | Valid session id present; initial HTTP fetch / WebSocket handshake in flight. |
| `websocket` | WebSocket open and receiving live `SYNC_HELLO` / `STATE_UPDATE` / `SESSION_RESET`. |
| `polling` | WebSocket unavailable or disconnected; polling `GET /api/sessions/:id/state` every `2000ms` while reconnecting. |
| `error` | Unrecoverable request/validation failure (e.g., invalid session endpoint or fatal network error after retries). |

## 6. DemoPlaybookRunner Declarative Contract

`DemoPlaybookRunner` binds directly to `src/generated/demo-scripts.config.gen.json` and maps each step to exact verified routes in `src/generated/pcRoutes.gen.ts` and `src/generated/h5Routes.gen.ts`.

### 6.1 Script Coverage & Step-to-Route Mapping

#### `standard-repair-loop` (全链路标准维修闭环 — 5 steps)

| `stepId` | Role | Primary Surface | PC Route (`pcRoutes.gen.ts`) | H5 Route (`h5Routes.gen.ts`) | `statePreset` |
| --- | --- | --- | --- | --- | --- |
| `SRL-01` | `customer` | `H5` | `/fault-reports` | `/fault-reports/new` | `fault_report.status = submitted` |
| `SRL-02` | `dispatcher` | `PC` | `/fault-reports` | `/orders` | `work_order.status = dispatched` |
| `SRL-03` | `engineer` | `H5` | `/work-orders/detail` | `/work-orders/checkin` | `work_order.status = on_site` |
| `SRL-04` | `engineer` | `H5` | `/work-orders/detail` | `/work-orders/execute` | `work_order.status = pending_acceptance` |
| `SRL-05` | `customer` | `H5` | `/service-records` | `/orders/detail` | `work_order.status = completed` |

#### `exception-escalation-loop` (缺件挂起与超时升级闭环 — 5 steps)

| `stepId` | Role | Primary Surface | PC Route (`pcRoutes.gen.ts`) | H5 Route (`h5Routes.gen.ts`) | `statePreset` |
| --- | --- | --- | --- | --- | --- |
| `EEL-01` | `engineer` | `H5` | `/spare-parts/requisitions` | `/work-orders/parts` | `work_order.status = waiting_parts` |
| `EEL-02` | `dispatcher` | `PC` | `/work-orders/kanban` | `/approvals` | `work_order.status = escalated` |
| `EEL-03` | `dispatcher` | `PC` | `/work-orders/detail` | `/approvals` | `work_order.status = dispatched` |
| `EEL-04` | `engineer` | `H5` | `/work-orders/detail` | `/recovery` | `work_order.status = pending_acceptance` |
| `EEL-05` | `customer` | `H5` | `/service-records` | `/orders/detail` | `work_order.status = completed` |

### 6.2 Role Alignment, Narration & Deterministic `statePreset` Rules

1. **Role alignment**: Entering a step sets the active view role to `step.role` (`customer`, `dispatcher`, or `engineer`) and navigates PC/H5 to the corresponding route from `getPlaybookStepTarget(step.stepId)`.
2. **Narration display**: The runner renders `step.action` (operator instruction) and `step.narration` (presenter talking point) verbatim from `demo-scripts.config.gen.json` alongside step index progress (e.g., `1 / 5`).
3. **Deterministic `statePreset` execution**:
   - `statePreset` values follow `<entity>.<field> = <value>` syntax (e.g., `work_order.status = waiting_parts`).
   - Applying a step preset MUST produce a deterministic target snapshot independent of prior ad-hoc user clicks, preserving `?session=<id>` isolation.
   - In synchronized session mode, applying a step preset commits via `POST /api/sessions/:id/reset` (or `PUT` with matching `baseRevision`) so both PC and H5 converge on the exact same `revision` and `state`.
   - In local mode, applying a step preset updates `localStorage` directly with no network dependency.
4. **Fallback route target**: If an unknown `stepId` is passed to `getPlaybookStepTarget`, it returns a safe default target (`pcRoute: '/'`, `h5Route: '/'`, `role: 'dispatcher'`, `surface: 'PC'`).

## Acceptance Criteria

1. **Real-time WebSocket sync & polling fallback**: With a valid `?session=<id>`, PC Admin and H5 Mobile connect to `GET /api/sessions/:id/ws`, receive `SYNC_HELLO` on open, and converge on `STATE_UPDATE` / `SESSION_RESET` mutations without manual refresh. On WebSocket disconnect, clients transition to `'polling'`, poll `GET /api/sessions/:id/state` every `2000ms`, and transition back to `'websocket'` upon reconnect.
2. **Cross-session isolation**: Distinct validated `sessionId` values resolve to isolated Durable Object instances (`env.DEMO_SESSIONS.idFromName(sessionId)`); reads, writes, `revision` counters, `updatedAt` timestamps, and WebSocket broadcasts never leak across sessions. When `?session=` is absent or fails `SESSION_ID_REGEX`, clients operate in isolated `'local'` (`localStorage`) mode with zero network requests.
3. **Optimistic lock (`409 VERSION_CONFLICT`)**: `PUT /api/sessions/:id/state` with a stale `baseRevision` (`baseRevision !== currentRevision`) returns HTTP `409` with `error: 'VERSION_CONFLICT'` and the authoritative `{ sessionId, revision, updatedAt, state }`, performs no state/revision mutation, and emits no WebSocket broadcast.
4. **Single-session atomic reset**: `POST /api/sessions/:id/reset` atomically replaces only the target session's `state`, increments `revision` by `1` (minimum `1`), sets a fresh ISO 8601 `updatedAt`, and broadcasts `SESSION_RESET` exclusively to WebSockets connected to that session.
5. **PC QR SVG + URL parity**: The PC Admin session-sharing UI renders a valid inline SVG QR code whose encoded payload matches the exact current synchronized URL containing the validated `?session=<id>` parameter generated via `buildSessionUrl`.
6. **10-step `DemoPlaybookRunner` walkthrough**: All 10 steps across `standard-repair-loop` (`SRL-01`–`SRL-05`) and `exception-escalation-loop` (`EEL-01`–`EEL-05`) execute end-to-end with verified PC/H5 route mapping, role alignment, verbatim narration, and deterministic `statePreset` convergence, producing zero console errors, zero uncaught page errors, and zero Copy Wall violations.

