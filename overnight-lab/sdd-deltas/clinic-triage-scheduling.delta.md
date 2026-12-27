# SDD Delta Spec: 口腔连锁多诊室排班与AI初诊分诊平台 (`clinic-triage-scheduling`)

- **Probe ID**: `P2-A1`
- **Slug**: `clinic-triage-scheduling`
- **System Family**: 医疗门诊预约排班与 AI 辅助分诊（全新，与既有 13 蓝图、Round 01–10 及 Wave 2 十行业零重合）
- **Primary Stress Axes**: 多角色串联审批、诊室日历排班 (`calendar-month-day`)、AI 辅助初诊分诊 (`agent-chat` / `agent-approvals`)、Atlas 三分类 `interactionContract`

## 1. 业务背景与目标

连锁口腔门诊每天需在多院区、多诊室、多专科医师间完成初诊分诊、椅位排班与跨诊室转诊审批。本探针验证脚手架在**日历排班视图 + AI 分诊建议 + 人工复核门禁**三者叠加时能否一次性编译、生成并通过全量门禁与 Playwright 真实 DOM 检查。

## 2. 角色与边界 (RBAC)

| Role ID | 角色名称 | 端侧 | 核心职责 | 越权红线 |
| --- | --- | --- | --- | --- |
| `clinic_director` | 门诊院长 | PC + H5 | 全量排班审批、特需加号放行、分诊规则复核 | 终态预约不可回退为草稿 |
| `triage_nurse` | 分诊护士 | PC + H5 | 录入主诉、发起 AI 初诊建议、执行分诊复核 | 不可单独审批特需加号 |
| `dentist` | 执业医师 | PC + H5 | 查看个人诊室日程、确认接诊或发起转诊 | 不可修改他人排班与院长审批记录 |

## 3. 核心实体与拓扑

1. `dental_chair` (诊室椅位, `entityKind: master`, `topology: 1:1`, `aggregateRoot: true`)
   - 属性：`chairCode`, `branchName`, `specialty`, `equipStatus`, `nextSterilizeAt`, `remark`
2. `chair_schedule` (排班预约, `entityKind: transaction`, `topology: 1:1`, `aggregateRoot: true`)
   - 属性：`bookingNo`, `patientName`, `chairCode`, `slotDate`, `slotWindow`, `doctorName`, `visitType`, `approvalReason`
   - 状态机：`draft` → `pending_confirm` → `confirmed` → `completed`（异常分支：`cancelled`）
3. `triage_case` (AI初诊分诊单, `entityKind: transaction`, `topology: 1:1`, `aggregateRoot: true`)
   - 属性：`caseNo`, `patientName`, `symptomSummary`, `aiSuggestedSpecialty`, `aiUrgencyScore`, `reviewerNote`, `attachmentUrl`（`required: true` 影像附件守卫）
   - 状态机：`intake` → `ai_triaged` → `nurse_reviewed` → `assigned`（异常分支：`escalated`）

## 4. Atlas `interactionContract` 行为契约

| 步骤 | 分类 | 动作 | 验收标准 (Given / When / Then) |
| --- | --- | --- | --- |
| S1 | `ai_capability` | `classify` + `recommend` | Given 新建主诉分诊单，When 触发初诊分析，Then 输出推荐专科与紧急度评分，不直接改动排班表。 |
| S2 | `human_action` | `review_approve` + `edit_override` | Given 分诊单处于 `ai_triaged`，When 分诊护士复核或改判专科，Then 必须留存复核意见后方可进入 `nurse_reviewed`。 |
| S3 | `system_gate` | `enforce_rbac` + `state_transition` | Given `dentist` 尝试审批 `pending_confirm` 特需预约，When 校验权限，Then 拒绝状态流转并写入审计记录。 |

## 5. 双端页面映射契约

- **PC 端**:
  - `/dashboard` (`dashboard-analytics`) — 门诊运行总览（接诊量、椅位周转、待审特需）
  - `/dental-chair` (`list-crud`) — 诊室椅位台账
  - `/chair-schedule` (`calendar-month-day`) — 诊室排班日历视图
  - `/triage-case` (`agent-approvals`) — AI 初诊分诊复核台
  - `/triage-assistant` (`agent-chat`) — AI 分诊协同助手
- **H5 端**:
  - `/` (`app-launcher`) — 门诊移动工作台
  - `/chair-schedule` (`todo-task-list`) — 今日排班与加号待办
  - `/triage-case` (`todo-task-list`) — 分诊复核队列
  - `/dental-chair` (`todo-task-list`) — 椅位状态查询

## 6. 行为验收标准 (AC)

1. **AC-1（One-Shot 编译）**: 蓝图通过 `verify-blueprint-model.mjs` 与 `verify-business-invariants.mjs`，无拓扑/状态机/RBAC 死路。
2. **AC-2（非退化模板）**: PC `pcBindings` 显式映射 `calendar-month-day`、`agent-approvals`、`agent-chat`，不得全部退化为 `list-crud`。
3. **AC-3（隔离构建）**: 通过 `instantiate-demo.mjs` 生成独立实例并完成 PC/H5 编译与 `tsc --noEmit` 验证（如遇脚手架缺口则原样记录，不手改实例）。
4. **AC-4（真实 DOM 与无障碍基线）**: 通过 `verify-silent.mjs` 26 门禁、`verify-interaction-keyframes.mjs` 与 `run-autonomous-critic.mjs` 二进制 `PASS/FAIL` 评分。
