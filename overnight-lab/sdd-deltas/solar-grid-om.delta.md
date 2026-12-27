# SDD Delta — solar-grid-om (光伏电站运维与逆变器派单平台)

- Probe Batch: P3 Blind Batch B (disjoint from Wave 2 & P2)
- Industry: Renewable Energy / Utility-Scale Solar O&M
- `requiresLedger`: `false` (field maintenance dispatch & curtailment governance)

## 1. Roles
- `om_director` (运维总监): PC + H5 — approve curtailment & high-loss dispatch overrides
- `dispatcher` (值班调度员): PC + H5 — triage inverter alarms, create/assign fault work orders
- `field_tech` (巡检技师): H5 + PC — execute on-site repair, upload thermography photos

## 2. Core Entities
- `solar_inverter` (master, 1:1): 逆变器台账 (`inverterCode`, `stationName`, `capacityKw`, `arrayZone`, `installStatus`, `lastMaintainAt`)
- `fault_dispatch` (transaction, 1:1): 故障派单 (`dispatchNo`, `inverterCode`, `alarmCode`, `lossEstimateKwh`, `assignedTech`, `faultPhotoUrl`, `resolutionNote`)
- `curtailment_order` (transaction, 1:1): 限电调度令 (`orderNo`, `stationName`, `gridReason`, `targetPowerKw`, `windowStart`, `windowEnd`, `approvalComment`)

## 3. State Machines & Hard Gates
- `fault_dispatch`: `draft -> pending_review -> submitted -> completed` (plus `rejected`, `cancelled` as terminal)
- `curtailment_order`: `draft -> pending_approval -> active -> closed` (plus `cancelled` as terminal)
- Hard Rule: `lossEstimateKwh > 5000` requires `om_director` approval before dispatch closure.
- Hard Rule: `faultPhotoUrl` attachment is mandatory before technician submits `fault_dispatch`.
- Hard Rule: `curtailment_order` must not overlap active orders on the same station window.

## 4. Surfaces
- PC Admin: `/admin/inverters`, `/admin/dispatches`, `/admin/curtailments`
- H5 Mobile: alarm intake, photo upload repair completion, director curtailment approval
