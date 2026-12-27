# SDD Delta Spec: 电梯维保现场巡检与应急困人救援工单系统 (`elevator-field-inspection`)

- **Probe ID**: `P2-A3`
- **Slug**: `elevator-field-inspection`
- **System Family**: 特种设备树形资产与 H5 重度现场维保（全新，与既有 13 蓝图、Round 01–10 及 Wave 2 十行业零重合）
- **Primary Stress Axes**: 树形资产拓扑 (`tree` + `treeConfig.parentField`)、H5 现场重度巡检、必传现场拍照/签字凭证 (`required: true`)、SLA 困人救援升级 (`scenario-kanban` / `voucher-verify`)

## 1. 业务背景与目标

电梯维保企业需管理“区域 → 园区 → 楼宇 → 电梯”树形资产档案，由一线维保员在移动端完成半月巡检拍照留痕、签字核销及应急困人救援抢修闭环。本探针重点压测脚手架对 **`tree` 拓扑、`tree-table` 原型、现场拍照/签字必传守卫、H5 重度外勤视图** 的支持度。

## 2. 角色与边界 (RBAC)

| Role ID | 角色名称 | 端侧 | 核心职责 | 越权红线 |
| --- | --- | --- | --- | --- |
| `safety_director` | 安全总监 | PC + H5 | 救援升级督办、超期复检终审、资产停用审批 | 归档工单不可回退 |
| `dispatch_lead` | 维保调度员 | PC + H5 | 派发巡检计划、监看困人救援看板、核验签到 | 不可自行豁免安全必检项 |
| `field_tech` | 现场维保员 | H5 + PC | 扫码签到、上传巡检照片、填写整改记录、应急到场 | 不可关闭高危困人救援终审单 |

## 3. 核心实体与拓扑

1. `elevator_asset` (电梯资产树, `entityKind: master`, `topology: tree`, `aggregateRoot: true`)
   - `treeConfig`: `{ "parentField": "parentAssetId" }`
   - 属性：`assetCode`, `parentAssetId`, `assetName`, `buildingZone`, `installDate`, `nextInspectDue`, `remark`
2. `inspection_order` (现场巡检工单, `entityKind: transaction`, `topology: 1:1`, `aggregateRoot: true`)
   - 属性：`orderNo`, `assetCode`, `techName`, `inspectType`, `sitePhotoUrl`（`required: true` 现场照片守卫）, `signOffNote`, `scheduledAt`
   - 状态机：`assigned` → `on_site` → `submitted` → `verified`（异常分支：`defect_found`）
3. `rescue_ticket` (困人救援工单, `entityKind: transaction`, `topology: 1:1`, `aggregateRoot: true`)
   - 属性：`ticketNo`, `assetCode`, `trappedCount`, `alarmAt`, `arrivedAt`, `rescueReportUrl`（`required: true` 救援记录守卫）, `rootCause`
   - 状态机：`alarmed` → `dispatched` → `on_scene` → `rescued`（异常分支：`escalated`）

## 4. 双端页面映射契约

- **PC 端**:
  - `/dashboard` (`dashboard-analytics`) — 安全运行总览
  - `/elevator-asset` (`tree-table`) — 电梯资产树形台账
  - `/inspection-order` (`voucher-verify`) — 巡检留痕核验台
  - `/rescue-ticket` (`scenario-kanban`) — 困人救援调度看板
- **H5 端**:
  - `/` (`app-launcher`) — 维保外勤工作台
  - `/inspection-order` (`todo-task-list`) — 现场巡检打卡
  - `/rescue-ticket` (`todo-task-list`) — 困人应急抢修
  - `/elevator-asset` (`todo-task-list`) — 电梯档案扫码查询

## 5. 行为验收标准 (AC)

1. **AC-1（树形拓扑与附件守卫）**: `elevator_asset` 包含合法 `treeConfig.parentField`；`inspection_order` 与 `rescue_ticket` 均含 `required: true` 凭证字段。
2. **AC-2（非退化模板）**: PC 端覆盖 `tree-table`、`voucher-verify`、`scenario-kanban`，不退化为 `list-crud`。
3. **AC-3（隔离构建）**: 通过 `instantiate-demo.mjs` 生成独立实例并记录真实编译与类型检查结果。
4. **AC-4（门禁与 Critic）**: 运行 `verify-silent.mjs`、`verify-interaction-keyframes.mjs` 与 `run-autonomous-critic.mjs`，记录原始 One-Shot 良率与缺陷证据。
