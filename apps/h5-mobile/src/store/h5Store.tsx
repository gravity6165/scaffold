import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import seedContract from '@contracts/dual-end-contract.json';

export type BrandKey =
  | 'blue'
  | 'red'
  | 'volcano'
  | 'gold'
  | 'cyan'
  | 'green'
  | 'geekblue'
  | 'purple';

export type ThemeMode = 'light' | 'dark';
export type DesktopDeviceMode = 'device-slab' | 'device-fold';
export type AgentTier = 'L1' | 'L2' | 'L3';
export type RiskLevel = 'low' | 'medium' | 'high';
export type ApprovalStatus =
  | '草稿'
  | '待审批'
  | '审批中'
  | '已退回'
  | '已完成'
  | '已批准'
  | '已驳回'
  | '已撤回';
export type ApprovalDirection = 'pending_me' | 'initiated' | 'cc';
export type GenericRecordStatus = '审批中' | '已通过' | '已归档';
export type FlowTier = 'direct' | 'execution' | 'approval';
export type DemoPersonaId = 'initiator' | 'manager' | 'finance';

export interface DemoPersona {
  id: DemoPersonaId;
  name: string;
  roleTitle: string;
  department: string;
}

export const DEMO_PERSONAS: DemoPersona[] = [
  { id: 'initiator', name: '苏晴', roleTitle: '门店店长', department: '旗舰店运营' },
  { id: 'manager', name: '陈总监', roleTitle: '运营经理', department: '华东大区' },
  { id: 'finance', name: '周明', roleTitle: '财务主管', department: '财务结算中心' }
];

export type AuditTrailAction =
  | '发起提交'
  | '审批通过'
  | '退回修改'
  | '修改重提'
  | '主动撤回'
  | '转办他人'
  | '加签协办'
  | '驳回终止';

export interface AuditTrailEntry {
  id: string;
  actor: string;
  roleTitle: string;
  action: AuditTrailAction;
  fromStatus: ApprovalStatus;
  toStatus: ApprovalStatus;
  note: string;
  time: string;
}

export interface PushNotificationItem {
  id: string;
  title: string;
  summary: string;
  time: string;
  targetApprovalId?: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
}

export interface ApprovalFlowNode {
  id: string;
  role: string;
  person: string;
  status: 'done' | 'current' | 'pending';
  time: string;
  note?: string;
}

export interface GenericRecordItem {
  id: string;
  code: string;
  title: string;
  category: string;
  subject: string;
  amount: number;
  status: GenericRecordStatus;
  applicant: string;
  createdAt: string;
}

export interface BrandPreset {
  id: BrandKey;
  label: string;
  hex: string;
}

export const BRAND_PRESETS: BrandPreset[] = [
  { id: 'blue', label: '拂晓蓝', hex: '#1677ff' },
  { id: 'red', label: '薄暮红', hex: '#f5222d' },
  { id: 'volcano', label: '火山橘', hex: '#fa541c' },
  { id: 'gold', label: '日暮黄', hex: '#faad14' },
  { id: 'cyan', label: '明青', hex: '#13c2c2' },
  { id: 'green', label: '极光绿', hex: '#52c41a' },
  { id: 'geekblue', label: '极客蓝', hex: '#2f54eb' },
  { id: 'purple', label: '酱紫', hex: '#722ed1' }
];

export interface H5GenericLineItem {
  id: string;
  itemName: string;
  spec: string;
  quantity: number;
  unitPrice: number;
  targetDate: string;
}

export interface H5GenericSubmission {
  id: string;
  code: string;
  category: string;
  title: string;
  status: '待处理' | '审批中' | '已完成' | '已退回';
  orgId: string;
  ownerId: string;
  createdDate: string;
  remark: string;
  lines: H5GenericLineItem[];
}

export interface ApprovalItem {
  id: string;
  code: string;
  title: string;
  department: string;
  applicant: string;
  direction: ApprovalDirection;
  assignee: string;
  ccList: string[];
  flowNodes: ApprovalFlowNode[];
  amount: number;
  budgetStatus: string;
  supplierStatus: string;
  riskLevel: RiskLevel;
  agentTier: AgentTier;
  agentSummary: string;
  status: ApprovalStatus;
  decisionNote: string;
  createdAt: string;
  decidedAt?: string;
  revisionId: number;
  flowTier?: FlowTier;
  auditTrail?: AuditTrailEntry[];
  currentNodeIndex?: number;
  returnReason?: string;
  formDetail?: string;
}

export interface AlertItem {
  id: string;
  title: string;
  department: string;
  severity: RiskLevel;
  metricText: string;
  agentTier: AgentTier;
  agentDraft: string;
  status: '待处理' | '已处置';
  createdAt: string;
  resolutionNote?: string;
}

export interface AgentGrantItem {
  id: string;
  name: string;
  tier: AgentTier;
  scopeText: string;
  enabled: boolean;
  lastUpdated: string;
}

export interface VerifyRecordItem {
  id: string;
  token: string;
  title: string;
  holderName: string;
  storeName: string;
  status: '待核销' | '已核销';
  createdAt: string;
  verifiedAt?: string;
}

export interface ClientServiceItem {
  id: string;
  title: string;
  category: '预约服务' | '尊享套餐' | '增值体验';
  price: number;
  duration: string;
  tag: string;
  availableSlots: number;
  summary: string;
}

export interface ClientOrderItem {
  id: string;
  voucherToken: string;
  serviceId: string;
  serviceTitle: string;
  storeName: string;
  amount: number;
  status: '待使用' | '已完成';
  date: string;
}

export interface ClientFeedbackItem {
  id: string;
  author: string;
  rating: number;
  content: string;
  reply: string;
  createdAt: string;
}

export interface FieldCaptureItem {
  id: string;
  category: '巡检异常' | '客户现场' | '设备报修' | '交接记录';
  title: string;
  note: string;
  photos: string[];
  voiceText: string;
  createdAt: string;
}

export type CheckinStatus = '未出发' | '已到场' | '已完成';

export interface FieldCheckinItem {
  id: string;
  title: string;
  location: string;
  assignee: string;
  status: CheckinStatus;
  updatedAt: string;
}

export interface EntityFollowupItem {
  id: string;
  author: string;
  note: string;
  createdAt: string;
}

export interface EntityProfileItem {
  id: string;
  name: string;
  roleOrTier: string;
  orgName: string;
  phoneMasked: string;
  status: '活跃' | '跟进中' | '待回访';
  recentDealAmount: number;
  tags: string[];
  followups: EntityFollowupItem[];
}

export interface H5Prefs {
  brand: BrandKey;
  theme: ThemeMode;
  desktopMode: DesktopDeviceMode;
}

export interface H5DemoData {
  organizations: typeof seedContract.organizations;
  menus: typeof seedContract.menus;
  roles: typeof seedContract.roles;
  users: typeof seedContract.users;
  auditLogs: typeof seedContract.auditLogs;
  clientProfile: typeof seedContract.clientProfile;
  submissions: H5GenericSubmission[];
  records: GenericRecordItem[];
  approvals: ApprovalItem[];
  alerts: AlertItem[];
  agentGrants: AgentGrantItem[];
  verifyRecords: VerifyRecordItem[];
  clientServices: ClientServiceItem[];
  clientOrders: ClientOrderItem[];
  clientFeedbacks: ClientFeedbackItem[];
  fieldCaptures: FieldCaptureItem[];
  fieldCheckins: FieldCheckinItem[];
  entityProfiles: EntityProfileItem[];
  portal: 'staff' | 'client';
  activeUserId: string;
  activeOrgId: string;
  recentTileIds: string[];
  tabParams: Record<string, string> | null;
  notifications: PushNotificationItem[];
  activePersonaId: DemoPersonaId;
  isLoggedIn: boolean;
  reducedMotion: boolean;
}

export interface H5State extends H5DemoData, H5Prefs {}

export const PREFS_STORAGE_KEY = 'demo_factory_h5_prefs_v1';
export const DEMO_DATA_STORAGE_KEY = 'demo_factory_h5_demo_data_v1';

function nowText(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function todayDate(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function buildDefaultSubmissions(): H5GenericSubmission[] {
  const defaultOrgId = seedContract.users[2]?.orgId || seedContract.organizations[0].id;
  const defaultOwnerId = seedContract.users[2]?.id || seedContract.users[0].id;
  return [
    {
      id: 'sub-001',
      code: 'WF-20261220-001',
      category: '通用审批',
      title: '季度资源协同申请',
      status: '审批中',
      orgId: defaultOrgId,
      ownerId: defaultOwnerId,
      createdDate: '2026-12-20',
      remark: '多行通用明细流转记录',
      lines: [
        {
          id: 'subl-001-1',
          itemName: '标准协作终端授权',
          spec: '年度版',
          quantity: 10,
          unitPrice: 280,
          targetDate: '2026-12-28'
        },
        {
          id: 'subl-001-2',
          itemName: '现场培训支持服务',
          spec: '标准场次',
          quantity: 2,
          unitPrice: 1200,
          targetDate: '2026-12-30'
        }
      ]
    },
    {
      id: 'sub-002',
      code: 'WF-20261218-002',
      category: '事项核验',
      title: '巡检标准复核记录',
      status: '已完成',
      orgId: defaultOrgId,
      ownerId: defaultOwnerId,
      createdDate: '2026-12-18',
      remark: '移动端列表与详情钻取记录',
      lines: [
        {
          id: 'subl-002-1',
          itemName: '基础规范复核项',
          spec: '常规检查',
          quantity: 1,
          unitPrice: 0,
          targetDate: '2026-12-19'
        }
      ]
    }
  ];
}

function buildDefaultRecords(): GenericRecordItem[] {
  return [
    {
      id: 'rec-001',
      code: 'BD-20261223-001',
      title: '华东中心仓耗材补货申请',
      category: '采购申请',
      subject: '华东中心仓 A区货位',
      amount: 18600,
      status: '审批中',
      applicant: '林致远',
      createdAt: '2026-12-23 09:20'
    },
    {
      id: 'rec-002',
      code: 'BD-20261222-002',
      title: '一号店季度设备维护申报',
      category: '明细申报',
      subject: '示例门店一号 接待区',
      amount: 9400,
      status: '已通过',
      applicant: '苏晴',
      createdAt: '2026-12-22 15:10'
    },
    {
      id: 'rec-003',
      code: 'BD-20261220-003',
      title: '二号店开业物料验收归档',
      category: '向导填报',
      subject: '示例门店二号 展示区',
      amount: 5200,
      status: '已归档',
      applicant: '许嘉宁',
      createdAt: '2026-12-20 11:30'
    }
  ];
}

function buildDefaultApprovals(): ApprovalItem[] {
  return [
    {
      id: 'apr-001',
      code: 'AP-20261223-001',
      title: '华东门店旺季耗材紧急补货单',
      department: '旗舰店运营',
      applicant: '苏晴',
      direction: 'pending_me',
      assignee: '陈总监',
      ccList: ['周明', '许嘉宁'],
      flowNodes: [
        { id: 'n1', role: '发起人', person: '苏晴', status: 'done', time: '2026-12-23 09:20', note: '提交补货清单与预算依据' },
        { id: 'n2', role: '部门复核', person: '陈总监', status: 'current', time: '待处理', note: '等待运营经理复核金额' },
        { id: 'n3', role: '财务终审', person: '周明', status: 'pending', time: '待处理' }
      ],
      amount: 28600,
      budgetStatus: '预算内剩余142000',
      supplierStatus: '认证供应商正常履约',
      riskLevel: 'medium',
      agentTier: 'L2',
      agentSummary: '近七日消耗较上月上升百分之三十四，建议批准补货以保障周末营业库存',
      status: '待审批',
      decisionNote: '',
      createdAt: '2026-12-23 09:20',
      revisionId: 1,
      flowTier: 'approval',
      currentNodeIndex: 1,
      formDetail: '华东旗舰店旺季纸品与消毒耗材补充采购，共计二十四箱，预计周末前送达',
      auditTrail: [
        {
          id: 'at-001-1',
          actor: '苏晴',
          roleTitle: '门店店长',
          action: '发起提交',
          fromStatus: '草稿',
          toStatus: '待审批',
          note: '提交补货清单与预算依据',
          time: '2026-12-23 09:20'
        }
      ]
    },
    {
      id: 'apr-002',
      code: 'AP-20261223-002',
      title: '一号店新员工岗位培训采购',
      department: '旗舰店运营',
      applicant: '苏晴',
      direction: 'pending_me',
      assignee: '陈总监',
      ccList: ['周明'],
      flowNodes: [
        { id: 'n1', role: '发起人', person: '苏晴', status: 'done', time: '2026-12-23 08:45', note: '附讲师档案与排班表' },
        { id: 'n2', role: '部门复核', person: '陈总监', status: 'current', time: '待处理', note: '等待审批确认' },
        { id: 'n3', role: '财务终审', person: '周明', status: 'pending', time: '待处理' }
      ],
      amount: 6400,
      budgetStatus: '预算内剩余28500',
      supplierStatus: '历史合作讲师档案正常',
      riskLevel: 'low',
      agentTier: 'L1',
      agentSummary: '培训人数与排班记录匹配，费用低于季度均值百分之十二',
      status: '待审批',
      decisionNote: '',
      createdAt: '2026-12-23 08:45',
      revisionId: 1,
      flowTier: 'approval',
      currentNodeIndex: 1,
      formDetail: '十二名新员工上岗标准化实操培训课程采购，含讲师费用与教材印制',
      auditTrail: [
        {
          id: 'at-002-1',
          actor: '苏晴',
          roleTitle: '门店店长',
          action: '发起提交',
          fromStatus: '草稿',
          toStatus: '待审批',
          note: '附讲师档案与排班表',
          time: '2026-12-23 08:45'
        }
      ]
    },
    {
      id: 'apr-003',
      code: 'AP-20261222-003',
      title: '跨区临时调拨运输费追加',
      department: '华东大区',
      applicant: '苏晴',
      direction: 'initiated',
      assignee: '周明',
      ccList: ['陈总监', '林致远'],
      flowNodes: [
        { id: 'n1', role: '发起人', person: '苏晴', status: 'done', time: '2026-12-22 17:30', note: '发起跨区调拨费用追加' },
        { id: 'n2', role: '部门复核', person: '陈总监', status: 'done', time: '2026-12-22 18:10', note: '运营确认急需调拨' },
        { id: 'n3', role: '财务终审', person: '周明', status: 'current', time: '待处理', note: '待财务核定追加预算' }
      ],
      amount: 15200,
      budgetStatus: '接近预警线剩余4100',
      supplierStatus: '承运方准点率百分之九十六',
      riskLevel: 'high',
      agentTier: 'L3',
      agentSummary: '本次追加后将触发华北物流预算提醒，建议附注调拨原因后由负责人复核',
      status: '待审批',
      decisionNote: '',
      createdAt: '2026-12-22 17:30',
      revisionId: 2,
      flowTier: 'approval',
      currentNodeIndex: 2,
      formDetail: '临时跨区冷链调拨车辆费用追加申请，已由陈总监复核通过',
      auditTrail: [
        {
          id: 'at-003-1',
          actor: '苏晴',
          roleTitle: '门店店长',
          action: '发起提交',
          fromStatus: '草稿',
          toStatus: '待审批',
          note: '发起跨区调拨费用追加',
          time: '2026-12-22 17:30'
        },
        {
          id: 'at-003-2',
          actor: '陈总监',
          roleTitle: '运营经理',
          action: '审批通过',
          fromStatus: '待审批',
          toStatus: '审批中',
          note: '运营确认急需调拨',
          time: '2026-12-22 18:10'
        }
      ]
    },
    {
      id: 'apr-004',
      code: 'AP-20261221-004',
      title: '二号店巡检终端续费单',
      department: '示例门店二号',
      applicant: '苏晴',
      direction: 'cc',
      assignee: '周明',
      ccList: ['陈总监', '许嘉宁'],
      flowNodes: [
        { id: 'n1', role: '发起人', person: '苏晴', status: 'done', time: '2026-12-21 10:15', note: '提交年度续费清单' },
        { id: 'n2', role: '部门复核', person: '陈总监', status: 'done', time: '2026-12-21 10:40', note: '同意年度续费标准' },
        { id: 'n3', role: '财务终审', person: '周明', status: 'done', time: '2026-12-21 11:02', note: '按年度续费标准通过并归档' }
      ],
      amount: 3200,
      budgetStatus: '年度预算内已核定',
      supplierStatus: '官方服务商自动续约',
      riskLevel: 'low',
      agentTier: 'L1',
      agentSummary: '终端在线率百分之九十九，续费单价与去年一致',
      status: '已完成',
      decisionNote: '按年度续费标准通过并归档',
      createdAt: '2026-12-21 10:15',
      decidedAt: '2026-12-21 11:02',
      revisionId: 3,
      flowTier: 'approval',
      currentNodeIndex: 2,
      formDetail: '二号店三台手持巡检终端年度授权续费',
      auditTrail: [
        {
          id: 'at-004-1',
          actor: '苏晴',
          roleTitle: '门店店长',
          action: '发起提交',
          fromStatus: '草稿',
          toStatus: '待审批',
          note: '提交年度续费清单',
          time: '2026-12-21 10:15'
        },
        {
          id: 'at-004-2',
          actor: '陈总监',
          roleTitle: '运营经理',
          action: '审批通过',
          fromStatus: '待审批',
          toStatus: '审批中',
          note: '同意年度续费标准',
          time: '2026-12-21 10:40'
        },
        {
          id: 'at-004-3',
          actor: '周明',
          roleTitle: '财务主管',
          action: '审批通过',
          fromStatus: '审批中',
          toStatus: '已完成',
          note: '按年度续费标准通过并归档',
          time: '2026-12-21 11:02'
        }
      ]
    },
    {
      id: 'apr-005',
      code: 'AP-20261220-005',
      title: '门店灯箱物料制作报销单',
      department: '旗舰店运营',
      applicant: '苏晴',
      direction: 'initiated',
      assignee: '苏晴',
      ccList: ['陈总监', '周明'],
      flowNodes: [
        { id: 'n1', role: '发起人', person: '苏晴', status: 'done', time: '2026-12-20 14:10', note: '提交灯箱安装结算申请' },
        { id: 'n2', role: '部门复核', person: '陈总监', status: 'pending', time: '已退回', note: '请补充供应商对账单与现场验收图' },
        { id: 'n3', role: '财务终审', person: '周明', status: 'pending', time: '待处理' }
      ],
      amount: 4800,
      budgetStatus: '预算内剩余19600',
      supplierStatus: '广告物料合作方待核验',
      riskLevel: 'low',
      agentTier: 'L1',
      agentSummary: '缺少验收影像凭据，建议补充后重新提交',
      status: '已退回',
      decisionNote: '请补充供应商对账单与现场验收图',
      returnReason: '请补充供应商对账单与现场验收图',
      createdAt: '2026-12-20 14:10',
      revisionId: 2,
      flowTier: 'approval',
      currentNodeIndex: 0,
      formDetail: '旗舰店外立面灯箱季度更换制作费用',
      auditTrail: [
        {
          id: 'at-005-1',
          actor: '苏晴',
          roleTitle: '门店店长',
          action: '发起提交',
          fromStatus: '草稿',
          toStatus: '待审批',
          note: '提交灯箱安装结算申请',
          time: '2026-12-20 14:10'
        },
        {
          id: 'at-005-2',
          actor: '陈总监',
          roleTitle: '运营经理',
          action: '退回修改',
          fromStatus: '待审批',
          toStatus: '已退回',
          note: '请补充供应商对账单与现场验收图',
          time: '2026-12-20 15:25'
        }
      ]
    }
  ];
}

function buildDefaultAlerts(): AlertItem[] {
  return [
    {
      id: 'alt-001',
      title: '一号店基础耗材库存偏低',
      department: '示例门店一号',
      severity: 'high',
      metricText: '预计可用1.5天',
      agentTier: 'L2',
      agentDraft: '已生成标准补货草稿二十箱，预计明日上午十点送达，确认后转入采购待办',
      status: '待处理',
      createdAt: '2026-12-23 09:05'
    },
    {
      id: 'alt-002',
      title: '二号店午间客流等候时长上升',
      department: '示例门店二号',
      severity: 'medium',
      metricText: '均值上升22%',
      agentTier: 'L1',
      agentDraft: '建议从晚班调配一名机动员工提前一小时到岗支援接待',
      status: '待处理',
      createdAt: '2026-12-23 08:30'
    },
    {
      id: 'alt-003',
      title: '三号店能耗峰值连续两天偏高',
      department: '示例门店三号',
      severity: 'low',
      metricText: '超出均值8%',
      agentTier: 'L1',
      agentDraft: '巡检记录显示闭店后照明回路延迟关闭半小时，建议核对定时开关',
      status: '待处理',
      createdAt: '2026-12-22 21:15'
    }
  ];
}

function buildDefaultAgentGrants(): AgentGrantItem[] {
  return [
    {
      id: 'grant-l1',
      name: '经营摘要与异常解读',
      tier: 'L1',
      scopeText: '允许自动读取指标并生成解释建议，不执行写入操作',
      enabled: true,
      lastUpdated: '2026-12-20 09:00'
    },
    {
      id: 'grant-l2',
      name: '补货草稿与工单起草',
      tier: 'L2',
      scopeText: '允许起草申请与分派方案，必须经人工确认后提交',
      enabled: true,
      lastUpdated: '2026-12-21 14:20'
    },
    {
      id: 'grant-l3',
      name: '高金额与预算越界代审',
      tier: 'L3',
      scopeText: '涉及预算预警或外部付款事项，仅限本人逐单授权执行',
      enabled: false,
      lastUpdated: '2026-12-22 11:10'
    }
  ];
}

function buildDefaultVerifyRecords(): VerifyRecordItem[] {
  return [
    {
      id: 'vrf-001',
      token: 'VC-20261223-8812',
      title: '尊享服务体验凭证',
      holderName: '陆清和',
      storeName: '示例门店一号',
      status: '待核销',
      createdAt: '2026-12-23 09:10'
    },
    {
      id: 'vrf-002',
      token: 'VC-20261222-6504',
      title: '常规到店接待凭证',
      holderName: '顾知夏',
      storeName: '示例门店二号',
      status: '已核销',
      createdAt: '2026-12-22 14:00',
      verifiedAt: '2026-12-22 14:18'
    }
  ];
}

function buildDefaultClientServices(): ClientServiceItem[] {
  return [
    {
      id: 'srv-001',
      title: '尊享到店深度咨询',
      category: '预约服务',
      price: 298,
      duration: '60分钟',
      tag: '热门预约',
      availableSlots: 6,
      summary: '资深顾问一对一方案梳理，含专属报告解读与后续跟进建议'
    },
    {
      id: 'srv-002',
      title: '季度维保尊享套餐',
      category: '尊享套餐',
      price: 1280,
      duration: '90分钟',
      tag: '季度优选',
      availableSlots: 4,
      summary: '覆盖三次上门检测与两次远程诊断，保障现场设备稳定运行'
    },
    {
      id: 'srv-003',
      title: '年度会员礼遇焕新包',
      category: '尊享套餐',
      price: 2680,
      duration: '120分钟',
      tag: '权益升级',
      availableSlots: 3,
      summary: '含优先预约通道与全年四次专人回访，支持跨门店通用兑换'
    },
    {
      id: 'srv-004',
      title: '新客专享体验礼遇',
      category: '增值体验',
      price: 168,
      duration: '45分钟',
      tag: '限时体验',
      availableSlots: 8,
      summary: '首次到店即可体验标准接待流程，结束后生成电子凭证记录'
    }
  ];
}

function buildDefaultClientOrders(): ClientOrderItem[] {
  return [
    {
      id: 'ord-001',
      voucherToken: 'MB-20261223-9021',
      serviceId: 'srv-001',
      serviceTitle: '尊享到店深度咨询',
      storeName: '示例门店一号',
      amount: 298,
      status: '待使用',
      date: '2026-12-24 14:30'
    },
    {
      id: 'ord-002',
      voucherToken: 'MB-20261220-4418',
      serviceId: 'srv-004',
      serviceTitle: '新客专享体验礼遇',
      storeName: '示例门店二号',
      amount: 168,
      status: '已完成',
      date: '2026-12-20 10:00'
    }
  ];
}

function buildDefaultClientFeedbacks(): ClientFeedbackItem[] {
  return [
    {
      id: 'fb-001',
      author: '陆清和',
      rating: 5,
      content: '到店接待非常顺畅，凭证出示后马上就安排好了咨询时段，顾问讲解很细致',
      reply: '感谢您的肯定，我们会持续保持一号店的接待效率与服务质量',
      createdAt: '2026-12-21 16:40'
    },
    {
      id: 'fb-002',
      author: '顾知夏',
      rating: 4,
      content: '整体体验很好，希望周末下午能再增加两个可预约时段方便错峰前往',
      reply: '已记录您的时段需求，门店排班表将在下周补充周末下午机动号源',
      createdAt: '2026-12-20 18:15'
    }
  ];
}

function buildDefaultFieldCaptures(): FieldCaptureItem[] {
  return [
    {
      id: 'cap-001',
      category: '巡检异常',
      title: '二号门温湿度显示偏高',
      note: '午间客流高峰时段门口读数偏高，建议调大新风档位并晚间复查',
      photos: ['门厅仪表实拍'],
      voiceText: '二号门新风面板显示二十六度，已通知值班人员现场复核',
      createdAt: '2026-12-23 11:20'
    },
    {
      id: 'cap-002',
      category: '客户现场',
      title: '示例门店一号展示区回访',
      note: '物料摆放整齐，引导牌清晰可见，客户反馈签到过程顺畅',
      photos: ['展区全景图', '签到台近景'],
      voiceText: '一号店现场秩序良好，新投放引导牌识别度高',
      createdAt: '2026-12-22 15:10'
    }
  ];
}

function buildDefaultFieldCheckins(): FieldCheckinItem[] {
  return [
    {
      id: 'chk-001',
      title: '华东示范园区二号门例行巡检',
      location: '华东示范园区二号门',
      assignee: '苏晴',
      status: '已到场',
      updatedAt: '2026-12-23 09:40'
    },
    {
      id: 'chk-002',
      title: '示例门店一号设备季度维护',
      location: '上海市徐汇区漕河泾园区A座',
      assignee: '沈亦安',
      status: '未出发',
      updatedAt: '2026-12-23 08:50'
    },
    {
      id: 'chk-003',
      title: '示例门店二号开业物料验收',
      location: '杭州市西湖区科技园B座',
      assignee: '许嘉宁',
      status: '已完成',
      updatedAt: '2026-12-22 17:15'
    }
  ];
}

function buildDefaultEntityProfiles(): EntityProfileItem[] {
  return [
    {
      id: 'ent-001',
      name: '陆清和',
      roleOrTier: '尊享会员',
      orgName: '示例门店一号',
      phoneMasked: '139****9001',
      status: '活跃',
      recentDealAmount: 2680,
      tags: ['高复购', '周末预约', '华东重点'],
      followups: [
        {
          id: 'fu-001',
          author: '苏晴',
          note: '已确认周四下午到店咨询时段，提前预留一号接待室',
          createdAt: '2026-12-22 14:20'
        }
      ]
    },
    {
      id: 'ent-002',
      name: '林致远',
      roleOrTier: '大区负责人',
      orgName: '华东大区',
      phoneMasked: '138****8002',
      status: '跟进中',
      recentDealAmount: 28600,
      tags: ['内部协作', '耗材补货', '优先级高'],
      followups: [
        {
          id: 'fu-002',
          author: '陈明远',
          note: '旺季耗材补货方案已核对库存消耗速率，待审批通过后安排直发',
          createdAt: '2026-12-23 09:30'
        }
      ]
    },
    {
      id: 'ent-003',
      name: '顾知夏',
      roleOrTier: 'VIP客户',
      orgName: '示例门店二号',
      phoneMasked: '138****8006',
      status: '待回访',
      recentDealAmount: 1280,
      tags: ['套餐续约', '错峰需求'],
      followups: [
        {
          id: 'fu-003',
          author: '许嘉宁',
          note: '客户希望了解季度维保套餐周末下午新增号源安排',
          createdAt: '2026-12-21 17:05'
        }
      ]
    }
  ];
}

function buildInitialPrefs(): H5Prefs {
  return {
    brand: 'blue',
    theme: 'light',
    desktopMode: 'device-slab'
  };
}

function buildInitialDemoData(): H5DemoData {
  return {
    organizations: structuredClone(seedContract.organizations),
    menus: structuredClone(seedContract.menus),
    roles: structuredClone(seedContract.roles),
    users: structuredClone(seedContract.users),
    auditLogs: structuredClone(seedContract.auditLogs),
    clientProfile: structuredClone(seedContract.clientProfile),
    submissions: buildDefaultSubmissions(),
    records: buildDefaultRecords(),
    approvals: buildDefaultApprovals(),
    alerts: buildDefaultAlerts(),
    agentGrants: buildDefaultAgentGrants(),
    verifyRecords: buildDefaultVerifyRecords(),
    clientServices: buildDefaultClientServices(),
    clientOrders: buildDefaultClientOrders(),
    clientFeedbacks: buildDefaultClientFeedbacks(),
    fieldCaptures: buildDefaultFieldCaptures(),
    fieldCheckins: buildDefaultFieldCheckins(),
    entityProfiles: buildDefaultEntityProfiles(),
    portal: 'staff',
    activeUserId: seedContract.users[2].id,
    activeOrgId: seedContract.users[2].orgId,
    recentTileIds: [],
    tabParams: null,
    notifications: [],
    activePersonaId: 'initiator',
    isLoggedIn: true,
    reducedMotion: false
  };
}

function extractDemoData(state: H5State): H5DemoData {
  return {
    organizations: state.organizations,
    menus: state.menus,
    roles: state.roles,
    users: state.users,
    auditLogs: state.auditLogs,
    clientProfile: state.clientProfile,
    submissions: state.submissions,
    records: state.records,
    approvals: state.approvals,
    alerts: state.alerts,
    agentGrants: state.agentGrants,
    verifyRecords: state.verifyRecords,
    clientServices: state.clientServices,
    clientOrders: state.clientOrders,
    clientFeedbacks: state.clientFeedbacks,
    fieldCaptures: state.fieldCaptures,
    fieldCheckins: state.fieldCheckins,
    entityProfiles: state.entityProfiles,
    portal: state.portal,
    activeUserId: state.activeUserId,
    activeOrgId: state.activeOrgId,
    recentTileIds: state.recentTileIds,
    tabParams: state.tabParams,
    notifications: state.notifications,
    activePersonaId: state.activePersonaId,
    isLoggedIn: state.isLoggedIn,
    reducedMotion: state.reducedMotion
  };
}

function buildInitial(): H5State {
  return {
    ...buildInitialDemoData(),
    ...buildInitialPrefs()
  };
}

function readStoredPrefs(): H5Prefs {
  const base = buildInitialPrefs();
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) {
      return base;
    }
    const parsed = JSON.parse(raw) as Partial<H5Prefs>;
    return {
      brand: BRAND_PRESETS.some((p) => p.id === parsed.brand) ? (parsed.brand as BrandKey) : base.brand,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      desktopMode: parsed.desktopMode === 'device-fold' ? 'device-fold' : 'device-slab'
    };
  } catch {
    return base;
  }
}

function readStoredDemoData(): H5DemoData {
  const base = buildInitialDemoData();
  try {
    const raw = window.localStorage.getItem(DEMO_DATA_STORAGE_KEY);
    if (!raw) {
      return base;
    }
    const parsed = JSON.parse(raw) as Partial<H5DemoData>;
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.organizations)) {
      return base;
    }
    const hydratedApprovals = Array.isArray(parsed.approvals)
      ? parsed.approvals.map((item, idx) => {
          const fallback = base.approvals[idx] || base.approvals[0];
          return {
            ...fallback,
            ...item,
            direction: item.direction || fallback.direction,
            assignee: item.assignee || fallback.assignee,
            ccList: Array.isArray(item.ccList) ? item.ccList : fallback.ccList,
            flowNodes: Array.isArray(item.flowNodes) ? item.flowNodes : fallback.flowNodes,
            auditTrail: Array.isArray(item.auditTrail) ? item.auditTrail : fallback.auditTrail,
            flowTier: item.flowTier || fallback.flowTier || 'approval',
            currentNodeIndex: typeof item.currentNodeIndex === 'number' ? item.currentNodeIndex : fallback.currentNodeIndex,
            revisionId: typeof item.revisionId === 'number' && Number.isFinite(item.revisionId) ? item.revisionId : 1
          };
        })
      : base.approvals;
    const validPersonaId = DEMO_PERSONAS.some((p) => p.id === parsed.activePersonaId)
      ? (parsed.activePersonaId as DemoPersonaId)
      : 'initiator';
    return {
      ...base,
      ...parsed,
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : base.submissions,
      records: Array.isArray(parsed.records) ? parsed.records : base.records,
      approvals: hydratedApprovals,
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : base.alerts,
      agentGrants: Array.isArray(parsed.agentGrants) ? parsed.agentGrants : base.agentGrants,
      verifyRecords: Array.isArray(parsed.verifyRecords) ? parsed.verifyRecords : base.verifyRecords,
      clientServices: Array.isArray(parsed.clientServices) ? parsed.clientServices : base.clientServices,
      clientOrders: Array.isArray(parsed.clientOrders) ? parsed.clientOrders : base.clientOrders,
      clientFeedbacks: Array.isArray(parsed.clientFeedbacks) ? parsed.clientFeedbacks : base.clientFeedbacks,
      fieldCaptures: Array.isArray(parsed.fieldCaptures) ? parsed.fieldCaptures : base.fieldCaptures,
      fieldCheckins: Array.isArray(parsed.fieldCheckins) ? parsed.fieldCheckins : base.fieldCheckins,
      entityProfiles: Array.isArray(parsed.entityProfiles) ? parsed.entityProfiles : base.entityProfiles,
      recentTileIds: Array.isArray(parsed.recentTileIds)
        ? parsed.recentTileIds.filter((id): id is string => typeof id === 'string').slice(0, 4)
        : base.recentTileIds,
      tabParams:
        parsed.tabParams && typeof parsed.tabParams === 'object' && !Array.isArray(parsed.tabParams)
          ? (parsed.tabParams as Record<string, string>)
          : null,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : base.notifications,
      activePersonaId: validPersonaId,
      isLoggedIn: typeof parsed.isLoggedIn === 'boolean' ? parsed.isLoggedIn : true,
      reducedMotion: typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : false
    };
  } catch {
    return base;
  }
}

export interface H5CreateSubmissionLineInput {
  itemName: string;
  spec?: string;
  quantity: number;
  unitPrice: number;
  targetDate: string;
}

export interface H5CreateSubmissionInput {
  category: string;
  title: string;
  remark: string;
  lines: H5CreateSubmissionLineInput[];
}

export interface AddFieldCaptureInput {
  category: FieldCaptureItem['category'];
  title: string;
  note: string;
  photos: string[];
  voiceText: string;
}

export interface AddRecordInput {
  title: string;
  category: string;
  subject: string;
  amount: number;
  status?: GenericRecordStatus;
}

export interface CreateApprovalInput {
  title: string;
  department?: string;
  category?: string;
  amount: number;
  detail: string;
  flowTier?: FlowTier;
}

export interface ResubmitApprovalInput {
  title?: string;
  amount?: number;
  formDetail?: string;
  note?: string;
}

interface H5ContextValue {
  state: H5State;
  desktopMode: DesktopDeviceMode;
  resetEpoch: number;
  isEpochCurrent: (capturedEpoch: number) => boolean;
  submittingId: string | null;
  activeUser: H5State['users'][number];
  activeRole: H5State['roles'][number];
  activeOrg: H5State['organizations'][number];
  activePersona: DemoPersona;
  setActivePersona: (id: DemoPersonaId) => void;
  isLoggedIn: boolean;
  loginDemo: (personaId?: DemoPersonaId) => void;
  logoutDemo: () => void;
  reducedMotion: boolean;
  setReducedMotion: (val: boolean) => void;
  activePushBanner: PushNotificationItem | null;
  triggerPushBanner: (payload: Omit<PushNotificationItem, 'id' | 'time'>) => void;
  dismissPushBanner: () => void;
  recentTileIds: string[];
  tabParams: Record<string, string> | null;
  recordRecentTile: (id: string) => void;
  setTabParams: (params: Record<string, string> | null) => void;
  consumeTabParams: () => Record<string, string> | null;
  setBrand: (brand: BrandKey) => void;
  setTheme: (theme: ThemeMode) => void;
  setDesktopMode: (mode: DesktopDeviceMode) => void;
  setPortal: (portal: 'staff' | 'client') => void;
  setActiveUserId: (id: string) => void;
  setActiveOrgId: (id: string) => void;
  createApproval: (payload: CreateApprovalInput) => ApprovalItem;
  advanceApproval: (id: string, note?: string) => boolean;
  returnApproval: (id: string, reason: string) => boolean;
  resubmitApproval: (id: string, updates: ResubmitApprovalInput) => boolean;
  withdrawApproval: (id: string, reason?: string) => boolean;
  addSignApproval: (id: string, targetPerson: string, reason: string) => boolean;
  approveItem: (id: string, note?: string) => boolean;
  rejectItem: (id: string, note?: string) => boolean;
  transferApproval: (id: string, targetPerson: string, reason: string) => boolean;
  addRecord: (input: AddRecordInput) => GenericRecordItem;
  acknowledgeAlert: (id: string, note?: string) => boolean;
  toggleAgentGrant: (id: string) => void;
  scanVerifyVoucher: (id: string) => boolean;
  bookClientService: (serviceId: string) => boolean;
  submitClientFeedback: (rating: number, content: string) => boolean;
  addFieldCapture: (input: AddFieldCaptureInput) => boolean;
  advanceCheckinStatus: (id: string) => boolean;
  addEntityFollowup: (entityId: string, note: string) => boolean;
  submitQuickOrgReport: (title: string, note: string) => void;
  createSubmission: (input: H5CreateSubmissionInput) => { ok: boolean; error?: string };
  updateStaffProfile: (name: string, phone: string, title: string) => void;
  updateClientProfile: (name: string, phone: string) => void;
  resetAllData: () => void;
  resetDemoData: () => void;
  resetData: () => void;
}

const H5Context = createContext<H5ContextValue | null>(null);

export function H5StoreProvider({ children }: { children: React.ReactNode }) {
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const submittingRef = useRef<string | null>(null);
  const [resetEpoch, setResetEpoch] = useState<number>(0);
  const resetEpochRef = useRef<number>(0);
  const [activePushBanner, setActivePushBanner] = useState<PushNotificationItem | null>(null);

  const [state, setState] = useState<H5State>(() => ({
    ...readStoredDemoData(),
    ...readStoredPrefs()
  }));
  const tabParamsRef = useRef<Record<string, string> | null>(state.tabParams);

  useEffect(() => {
    tabParamsRef.current = state.tabParams;
  }, [state.tabParams]);

  useEffect(() => {
    document.documentElement.setAttribute('data-brand', state.brand);
    document.documentElement.setAttribute('data-theme', state.theme);
  }, [state.brand, state.theme]);

  useEffect(() => {
    try {
      const prefs: H5Prefs = {
        brand: state.brand,
        theme: state.theme,
        desktopMode: state.desktopMode
      };
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      return;
    }
  }, [state.brand, state.theme, state.desktopMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DEMO_DATA_STORAGE_KEY, JSON.stringify(extractDemoData(state)));
    } catch {
      return;
    }
  }, [state]);

  const activeUser = state.users.find((u) => u.id === state.activeUserId) || state.users[0];
  const activeRole = state.roles.find((r) => r.id === activeUser.roleId) || state.roles[0];
  const activeOrg = state.organizations.find((o) => o.id === state.activeOrgId) || state.organizations[0];
  const activePersona = DEMO_PERSONAS.find((p) => p.id === state.activePersonaId) || DEMO_PERSONAS[0];

  const isEpochCurrent = useCallback((capturedEpoch: number) => {
    return resetEpochRef.current === capturedEpoch;
  }, []);

  const triggerPushBanner = useCallback((payload: Omit<PushNotificationItem, 'id' | 'time'>) => {
    const item: PushNotificationItem = {
      ...payload,
      id: `push-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      time: nowText()
    };
    setActivePushBanner(item);
    setState((prev) => ({
      ...prev,
      notifications: [item, ...prev.notifications].slice(0, 30)
    }));
  }, []);

  const dismissPushBanner = useCallback(() => {
    setActivePushBanner(null);
  }, []);

  const setActivePersona = useCallback((id: DemoPersonaId) => {
    if (!DEMO_PERSONAS.some((p) => p.id === id)) {
      return;
    }
    setState((prev) => ({ ...prev, activePersonaId: id }));
  }, []);

  const loginDemo = useCallback((personaId?: DemoPersonaId) => {
    setState((prev) => ({
      ...prev,
      isLoggedIn: true,
      activePersonaId:
        personaId && DEMO_PERSONAS.some((p) => p.id === personaId) ? personaId : prev.activePersonaId
    }));
  }, []);

  const logoutDemo = useCallback(() => {
    setState((prev) => ({ ...prev, isLoggedIn: false }));
    setActivePushBanner(null);
  }, []);

  const setReducedMotion = useCallback((val: boolean) => {
    setState((prev) => ({ ...prev, reducedMotion: val }));
  }, []);

  const setBrand = useCallback((brand: BrandKey) => {
    setState((prev) => ({ ...prev, brand }));
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const setDesktopMode = useCallback((desktopMode: DesktopDeviceMode) => {
    setState((prev) => ({ ...prev, desktopMode }));
  }, []);

  const setPortal = useCallback((portal: 'staff' | 'client') => {
    setState((prev) => ({ ...prev, portal }));
  }, []);

  const setActiveUserId = useCallback((id: string) => {
    setState((prev) => {
      const found = prev.users.find((u) => u.id === id);
      return {
        ...prev,
        activeUserId: id,
        activeOrgId: found ? found.orgId : prev.activeOrgId
      };
    });
  }, []);

  const setActiveOrgId = useCallback((id: string) => {
    setState((prev) => ({ ...prev, activeOrgId: id }));
  }, []);

  const recordRecentTile = useCallback((id: string) => {
    const cleanId = id.trim();
    if (!cleanId) {
      return;
    }
    setState((prev) => {
      const nextRecent = [cleanId, ...prev.recentTileIds.filter((item) => item !== cleanId)].slice(0, 4);
      return { ...prev, recentTileIds: nextRecent };
    });
  }, []);

  const setTabParams = useCallback((params: Record<string, string> | null) => {
    tabParamsRef.current = params;
    setState((prev) => ({ ...prev, tabParams: params }));
  }, []);

  const consumeTabParams = useCallback((): Record<string, string> | null => {
    const current = tabParamsRef.current;
    tabParamsRef.current = null;
    if (current !== null) {
      setState((prev) => (prev.tabParams === null ? prev : { ...prev, tabParams: null }));
    }
    return current;
  }, []);

  const createApproval = useCallback(
    (payload: CreateApprovalInput): ApprovalItem => {
      const stamp = nowText();
      const ts = Date.now();
      const isDirect = payload.flowTier === 'direct';
      const seq = String(state.approvals.length + 1).padStart(3, '0');
      const code = `AP-${todayDate().replace(/-/g, '')}-${seq}`;
      const cleanTitle = payload.title.trim() || '新建业务申请';
      const cleanDetail = payload.detail.trim() || '移动端发起的业务审批单';
      const cleanDept = payload.department?.trim() || activePersona.department;
      const initialStatus: ApprovalStatus = isDirect ? '已完成' : '待审批';
      const flowNodes: ApprovalFlowNode[] = isDirect
        ? [
            { id: `n-${ts}-1`, role: '发起人', person: activePersona.name, status: 'done', time: stamp, note: cleanDetail },
            { id: `n-${ts}-2`, role: '直办归档', person: activePersona.name, status: 'done', time: stamp, note: '直办即结已归档' }
          ]
        : [
            { id: `n-${ts}-1`, role: '发起人', person: activePersona.name, status: 'done', time: stamp, note: cleanDetail },
            { id: `n-${ts}-2`, role: '部门复核', person: '陈总监', status: 'current', time: '待处理', note: '等待运营经理复核' },
            { id: `n-${ts}-3`, role: '财务终审', person: '周明', status: 'pending', time: '待处理' }
          ];
      const auditEntry: AuditTrailEntry = {
        id: `at-${ts}-1`,
        actor: activePersona.name,
        roleTitle: activePersona.roleTitle,
        action: '发起提交',
        fromStatus: '草稿',
        toStatus: initialStatus,
        note: cleanDetail,
        time: stamp
      };
      const created: ApprovalItem = {
        id: `apr-${ts}`,
        code,
        title: cleanTitle,
        department: cleanDept,
        applicant: activePersona.name,
        direction: 'initiated',
        assignee: isDirect ? activePersona.name : '陈总监',
        ccList: ['陈总监', '周明'],
        flowNodes,
        amount: Number.isFinite(payload.amount) ? payload.amount : 0,
        budgetStatus: '预算内可用',
        supplierStatus: '标准档案核验通过',
        riskLevel: payload.amount >= 15000 ? 'high' : payload.amount >= 5000 ? 'medium' : 'low',
        agentTier: payload.amount >= 15000 ? 'L2' : 'L1',
        agentSummary: isDirect ? '低风险直办事项已完成归档记录' : '已匹配三级审批链路并推送待办通知',
        status: initialStatus,
        decisionNote: isDirect ? '直办即结已完成' : '',
        createdAt: stamp,
        decidedAt: isDirect ? stamp : undefined,
        revisionId: 1,
        flowTier: payload.flowTier || 'approval',
        currentNodeIndex: isDirect ? 1 : 1,
        formDetail: cleanDetail,
        auditTrail: [auditEntry]
      };
      const pushItem: PushNotificationItem = {
        id: `push-${ts}`,
        title: '已提交审批单',
        summary: cleanTitle,
        time: stamp,
        targetApprovalId: created.id,
        tone: isDirect ? 'success' : 'info'
      };
      setActivePushBanner(pushItem);
      setState((prev) => {
        const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
        const logEntry = {
          id: `aud-${ts}`,
          time: stamp,
          actorName: activePersona.name,
          actorRole: activePersona.roleTitle,
          orgName: org.name,
          module: '移动审批',
          action: '发起提交',
          target: code,
          summary: cleanTitle,
          result: '成功'
        };
        return {
          ...prev,
          approvals: [created, ...prev.approvals],
          notifications: [pushItem, ...prev.notifications].slice(0, 30),
          auditLogs: [logEntry, ...prev.auditLogs]
        };
      });
      return created;
    },
    [activePersona.department, activePersona.name, activePersona.roleTitle, state.approvals.length]
  );

  const advanceApproval = useCallback(
    (id: string, note?: string): boolean => {
      const current = state.approvals.find((a) => a.id === id);
      if (!current || (current.status !== '待审批' && current.status !== '审批中')) {
        return false;
      }
      const stamp = nowText();
      const ts = Date.now();
      const cleanNote = (note || '').trim() || '核验无误同意通过';
      let pushPayload: PushNotificationItem | null = null;

      setState((prev) => {
        const target = prev.approvals.find((a) => a.id === id);
        if (!target || (target.status !== '待审批' && target.status !== '审批中')) {
          return prev;
        }
        const persona = DEMO_PERSONAS.find((p) => p.id === prev.activePersonaId) || DEMO_PERSONAS[0];
        const currentIdx = target.flowNodes.findIndex((n) => n.status === 'current');
        const nextNodes = target.flowNodes.map((node, idx) => {
          if (idx === currentIdx) {
            return { ...node, status: 'done' as const, time: stamp, note: cleanNote };
          }
          return node;
        });
        const nextPendingIdx = nextNodes.findIndex((n, idx) => idx > currentIdx && n.status === 'pending');
        const hasNext = nextPendingIdx !== -1;
        if (hasNext) {
          nextNodes[nextPendingIdx] = {
            ...nextNodes[nextPendingIdx],
            status: 'current',
            time: '待处理'
          };
        }
        const nextStatus: ApprovalStatus = hasNext ? '审批中' : '已完成';
        const nextAssignee = hasNext ? nextNodes[nextPendingIdx].person : persona.name;
        const nextNodeIndex = hasNext ? nextPendingIdx : nextNodes.length - 1;
        const auditEntry: AuditTrailEntry = {
          id: `at-${ts}`,
          actor: persona.name,
          roleTitle: persona.roleTitle,
          action: '审批通过',
          fromStatus: target.status,
          toStatus: nextStatus,
          note: cleanNote,
          time: stamp
        };
        const pushItem: PushNotificationItem = {
          id: `push-${ts}`,
          title: hasNext ? '审批已推进至下一节点' : '审批已完成归档',
          summary: target.title,
          time: stamp,
          targetApprovalId: target.id,
          tone: 'success'
        };
        pushPayload = pushItem;
        const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
        const logEntry = {
          id: `aud-${ts}`,
          time: stamp,
          actorName: persona.name,
          actorRole: persona.roleTitle,
          orgName: org.name,
          module: '移动审批',
          action: '审批通过',
          target: target.code,
          summary: `${nextStatus} ${target.title}`,
          result: '成功'
        };
        return {
          ...prev,
          approvals: prev.approvals.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: nextStatus,
                  assignee: nextAssignee,
                  decisionNote: cleanNote,
                  decidedAt: hasNext ? item.decidedAt : stamp,
                  flowNodes: nextNodes,
                  currentNodeIndex: nextNodeIndex,
                  auditTrail: [...(item.auditTrail || []), auditEntry],
                  revisionId: (item.revisionId ?? 1) + 1
                }
              : item
          ),
          notifications: [pushItem, ...prev.notifications].slice(0, 30),
          auditLogs: [logEntry, ...prev.auditLogs]
        };
      });

      if (pushPayload) {
        setActivePushBanner(pushPayload);
      } else {
        triggerPushBanner({
          title: '审批状态已更新',
          summary: current.title,
          targetApprovalId: current.id,
          tone: 'success'
        });
      }
      return true;
    },
    [state.approvals, triggerPushBanner]
  );

  const returnApproval = useCallback(
    (id: string, reason: string): boolean => {
      const current = state.approvals.find((a) => a.id === id);
      if (!current || (current.status !== '待审批' && current.status !== '审批中')) {
        return false;
      }
      const cleanReason = reason.trim() || '请补充相关凭证后重新提交';
      const stamp = nowText();
      const ts = Date.now();
      const pushItem: PushNotificationItem = {
        id: `push-${ts}`,
        title: '审批单已退回修改',
        summary: current.title,
        time: stamp,
        targetApprovalId: current.id,
        tone: 'warning'
      };
      setActivePushBanner(pushItem);
      setState((prev) => {
        const target = prev.approvals.find((a) => a.id === id);
        if (!target || (target.status !== '待审批' && target.status !== '审批中')) {
          return prev;
        }
        const persona = DEMO_PERSONAS.find((p) => p.id === prev.activePersonaId) || DEMO_PERSONAS[0];
        const nextNodes = target.flowNodes.map((node) =>
          node.status === 'current'
            ? { ...node, status: 'pending' as const, time: '已退回', note: cleanReason }
            : node
        );
        const auditEntry: AuditTrailEntry = {
          id: `at-${ts}`,
          actor: persona.name,
          roleTitle: persona.roleTitle,
          action: '退回修改',
          fromStatus: target.status,
          toStatus: '已退回',
          note: cleanReason,
          time: stamp
        };
        const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
        const logEntry = {
          id: `aud-${ts}`,
          time: stamp,
          actorName: persona.name,
          actorRole: persona.roleTitle,
          orgName: org.name,
          module: '移动审批',
          action: '退回修改',
          target: target.code,
          summary: cleanReason,
          result: '成功'
        };
        return {
          ...prev,
          approvals: prev.approvals.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: '已退回',
                  assignee: item.applicant,
                  returnReason: cleanReason,
                  decisionNote: cleanReason,
                  flowNodes: nextNodes,
                  currentNodeIndex: 0,
                  auditTrail: [...(item.auditTrail || []), auditEntry],
                  revisionId: (item.revisionId ?? 1) + 1
                }
              : item
          ),
          notifications: [pushItem, ...prev.notifications].slice(0, 30),
          auditLogs: [logEntry, ...prev.auditLogs]
        };
      });
      return true;
    },
    [state.approvals]
  );

  const resubmitApproval = useCallback(
    (id: string, updates: ResubmitApprovalInput): boolean => {
      const current = state.approvals.find((a) => a.id === id);
      if (!current || current.status !== '已退回') {
        return false;
      }
      const stamp = nowText();
      const ts = Date.now();
      const cleanNote = (updates.note || '').trim() || '已按意见补充材料并重新提交';
      const nextTitle = (updates.title || '').trim() || current.title;
      const pushItem: PushNotificationItem = {
        id: `push-${ts}`,
        title: '已修改重提审批单',
        summary: nextTitle,
        time: stamp,
        targetApprovalId: current.id,
        tone: 'info'
      };
      setActivePushBanner(pushItem);
      setState((prev) => {
        const target = prev.approvals.find((a) => a.id === id);
        if (!target || target.status !== '已退回') {
          return prev;
        }
        const persona = DEMO_PERSONAS.find((p) => p.id === prev.activePersonaId) || DEMO_PERSONAS[0];
        const nextNodes: ApprovalFlowNode[] = [
          { id: `n-${ts}-1`, role: '发起人', person: target.applicant, status: 'done', time: stamp, note: cleanNote },
          { id: `n-${ts}-2`, role: '部门复核', person: '陈总监', status: 'current', time: '待处理', note: '等待重新复核' },
          { id: `n-${ts}-3`, role: '财务终审', person: '周明', status: 'pending', time: '待处理' }
        ];
        const auditEntry: AuditTrailEntry = {
          id: `at-${ts}`,
          actor: persona.name,
          roleTitle: persona.roleTitle,
          action: '修改重提',
          fromStatus: '已退回',
          toStatus: '待审批',
          note: cleanNote,
          time: stamp
        };
        const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
        const logEntry = {
          id: `aud-${ts}`,
          time: stamp,
          actorName: persona.name,
          actorRole: persona.roleTitle,
          orgName: org.name,
          module: '移动审批',
          action: '修改重提',
          target: target.code,
          summary: nextTitle,
          result: '成功'
        };
        return {
          ...prev,
          approvals: prev.approvals.map((item) =>
            item.id === id
              ? {
                  ...item,
                  title: nextTitle,
                  amount: typeof updates.amount === 'number' && Number.isFinite(updates.amount) ? updates.amount : item.amount,
                  formDetail: updates.formDetail !== undefined ? updates.formDetail : item.formDetail,
                  status: '待审批',
                  assignee: '陈总监',
                  returnReason: undefined,
                  decisionNote: '',
                  flowNodes: nextNodes,
                  currentNodeIndex: 1,
                  auditTrail: [...(item.auditTrail || []), auditEntry],
                  revisionId: (item.revisionId ?? 1) + 1
                }
              : item
          ),
          notifications: [pushItem, ...prev.notifications].slice(0, 30),
          auditLogs: [logEntry, ...prev.auditLogs]
        };
      });
      return true;
    },
    [state.approvals]
  );

  const withdrawApproval = useCallback(
    (id: string, reason?: string): boolean => {
      const current = state.approvals.find((a) => a.id === id);
      if (!current || (current.status !== '待审批' && current.status !== '审批中' && current.status !== '已退回')) {
        return false;
      }
      const cleanReason = (reason || '').trim() || '发起人主动撤回申请';
      const stamp = nowText();
      const ts = Date.now();
      const pushItem: PushNotificationItem = {
        id: `push-${ts}`,
        title: '已撤回审批单',
        summary: current.title,
        time: stamp,
        targetApprovalId: current.id,
        tone: 'info'
      };
      setActivePushBanner(pushItem);
      setState((prev) => {
        const target = prev.approvals.find((a) => a.id === id);
        if (!target || (target.status !== '待审批' && target.status !== '审批中' && target.status !== '已退回')) {
          return prev;
        }
        const persona = DEMO_PERSONAS.find((p) => p.id === prev.activePersonaId) || DEMO_PERSONAS[0];
        const auditEntry: AuditTrailEntry = {
          id: `at-${ts}`,
          actor: persona.name,
          roleTitle: persona.roleTitle,
          action: '主动撤回',
          fromStatus: target.status,
          toStatus: '已撤回',
          note: cleanReason,
          time: stamp
        };
        const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
        const logEntry = {
          id: `aud-${ts}`,
          time: stamp,
          actorName: persona.name,
          actorRole: persona.roleTitle,
          orgName: org.name,
          module: '移动审批',
          action: '主动撤回',
          target: target.code,
          summary: cleanReason,
          result: '成功'
        };
        return {
          ...prev,
          approvals: prev.approvals.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: '已撤回',
                  decidedAt: stamp,
                  decisionNote: cleanReason,
                  auditTrail: [...(item.auditTrail || []), auditEntry],
                  revisionId: (item.revisionId ?? 1) + 1
                }
              : item
          ),
          notifications: [pushItem, ...prev.notifications].slice(0, 30),
          auditLogs: [logEntry, ...prev.auditLogs]
        };
      });
      return true;
    },
    [state.approvals]
  );

  const addSignApproval = useCallback(
    (id: string, targetPerson: string, reason: string): boolean => {
      const cleanPerson = targetPerson.trim();
      if (!cleanPerson) {
        return false;
      }
      const current = state.approvals.find((a) => a.id === id);
      if (!current || (current.status !== '待审批' && current.status !== '审批中')) {
        return false;
      }
      const cleanReason = reason.trim() || '邀请同事加签协办核验';
      const stamp = nowText();
      const ts = Date.now();
      const pushItem: PushNotificationItem = {
        id: `push-${ts}`,
        title: '已发起加签协办',
        summary: `${current.title} 协办人 ${cleanPerson}`,
        time: stamp,
        targetApprovalId: current.id,
        tone: 'info'
      };
      setActivePushBanner(pushItem);
      setState((prev) => {
        const target = prev.approvals.find((a) => a.id === id);
        if (!target || (target.status !== '待审批' && target.status !== '审批中')) {
          return prev;
        }
        const persona = DEMO_PERSONAS.find((p) => p.id === prev.activePersonaId) || DEMO_PERSONAS[0];
        const currentIdx = target.flowNodes.findIndex((n) => n.status === 'current');
        const newNode: ApprovalFlowNode = {
          id: `n-as-${ts}`,
          role: '加签协办',
          person: cleanPerson,
          status: 'current',
          time: '待处理',
          note: cleanReason
        };
        const updatedNodes: ApprovalFlowNode[] = [];
        let inserted = false;
        target.flowNodes.forEach((node, idx) => {
          if (idx === currentIdx && !inserted) {
            updatedNodes.push(newNode);
            updatedNodes.push({ ...node, status: 'pending', time: '待处理' });
            inserted = true;
          } else {
            updatedNodes.push(node);
          }
        });
        if (!inserted) {
          updatedNodes.push(newNode);
        }
        const auditEntry: AuditTrailEntry = {
          id: `at-${ts}`,
          actor: persona.name,
          roleTitle: persona.roleTitle,
          action: '加签协办',
          fromStatus: target.status,
          toStatus: '审批中',
          note: `加签至 ${cleanPerson} ${cleanReason}`,
          time: stamp
        };
        const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
        const logEntry = {
          id: `aud-${ts}`,
          time: stamp,
          actorName: persona.name,
          actorRole: persona.roleTitle,
          orgName: org.name,
          module: '移动审批',
          action: '加签协办',
          target: target.code,
          summary: `加签至 ${cleanPerson}`,
          result: '成功'
        };
        return {
          ...prev,
          approvals: prev.approvals.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: '审批中',
                  assignee: cleanPerson,
                  flowNodes: updatedNodes,
                  auditTrail: [...(item.auditTrail || []), auditEntry],
                  revisionId: (item.revisionId ?? 1) + 1
                }
              : item
          ),
          notifications: [pushItem, ...prev.notifications].slice(0, 30),
          auditLogs: [logEntry, ...prev.auditLogs]
        };
      });
      return true;
    },
    [state.approvals]
  );

  const decideApproval = useCallback(
    (id: string, nextStatus: '已批准' | '已驳回', note?: string): boolean => {
      if (submittingRef.current === id) {
        return false;
      }
      const current = state.approvals.find((a) => a.id === id);
      if (!current || (current.status !== '待审批' && current.status !== '审批中')) {
        return false;
      }
      submittingRef.current = id;
      setSubmittingId(id);

      const stamp = nowText();
      const ts = Date.now();
      const cleanNote = (note || '').trim() || (nextStatus === '已批准' ? '移动端确认同意' : '移动端驳回终止');
      const pushItem: PushNotificationItem = {
        id: `push-${ts}`,
        title: nextStatus === '已批准' ? '审批单已批准' : '审批单已驳回',
        summary: current.title,
        time: stamp,
        targetApprovalId: current.id,
        tone: nextStatus === '已批准' ? 'success' : 'danger'
      };
      setActivePushBanner(pushItem);

      setState((prev) => {
        const target = prev.approvals.find((a) => a.id === id);
        if (!target || (target.status !== '待审批' && target.status !== '审批中')) {
          return prev;
        }
        const actor = prev.users.find((u) => u.id === prev.activeUserId) || prev.users[0];
        const role = prev.roles.find((r) => r.id === actor.roleId) || prev.roles[0];
        const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
        const persona = DEMO_PERSONAS.find((p) => p.id === prev.activePersonaId) || DEMO_PERSONAS[0];
        const auditAction: AuditTrailAction = nextStatus === '已批准' ? '审批通过' : '驳回终止';
        const trailEntry: AuditTrailEntry = {
          id: `at-${ts}`,
          actor: persona.name,
          roleTitle: persona.roleTitle,
          action: auditAction,
          fromStatus: target.status,
          toStatus: nextStatus,
          note: cleanNote,
          time: stamp
        };
        const nextApprovals = prev.approvals.map((item) => {
          if (item.id !== id) {
            return item;
          }
          const nextNodes = item.flowNodes.map((node) => {
            if (node.status === 'current') {
              return {
                ...node,
                status: 'done' as const,
                time: stamp,
                note: cleanNote
              };
            }
            if (node.role === '抄送人' && node.status === 'pending' && nextStatus === '已批准') {
              return {
                ...node,
                status: 'done' as const,
                time: stamp,
                note: '已抄送通知'
              };
            }
            return node;
          });
          return {
            ...item,
            status: nextStatus,
            decisionNote: cleanNote,
            decidedAt: stamp,
            flowNodes: nextNodes,
            auditTrail: [...(item.auditTrail || []), trailEntry],
            revisionId: (item.revisionId ?? 1) + 1
          };
        });
        const entry = {
          id: `aud-${ts}`,
          time: stamp,
          actorName: actor.name,
          actorRole: role.name,
          orgName: org.name,
          module: '移动审批',
          action: nextStatus === '已批准' ? '批准执行' : '驳回单据',
          target: target.code,
          summary: `${nextStatus} ${target.title}`,
          result: '成功'
        };
        return {
          ...prev,
          approvals: nextApprovals,
          notifications: [pushItem, ...prev.notifications].slice(0, 30),
          auditLogs: [entry, ...prev.auditLogs]
        };
      });

      window.setTimeout(() => {
        if (submittingRef.current === id) {
          submittingRef.current = null;
          setSubmittingId(null);
        }
      }, 180);

      return true;
    },
    [state.approvals]
  );

  const approveItem = useCallback((id: string, note?: string) => decideApproval(id, '已批准', note), [decideApproval]);
  const rejectItem = useCallback((id: string, note?: string) => decideApproval(id, '已驳回', note), [decideApproval]);

  const transferApproval = useCallback(
    (id: string, targetPerson: string, reason: string): boolean => {
      const cleanPerson = targetPerson.trim();
      if (!cleanPerson) {
        return false;
      }
      const current = state.approvals.find((a) => a.id === id);
      if (!current || (current.status !== '待审批' && current.status !== '审批中')) {
        return false;
      }
      const stamp = nowText();
      const ts = Date.now();
      const cleanReason = reason.trim() || '移动端转派同事协同处理';
      const pushItem: PushNotificationItem = {
        id: `push-${ts}`,
        title: '审批单已转办他人',
        summary: `${current.title} 转办至 ${cleanPerson}`,
        time: stamp,
        targetApprovalId: current.id,
        tone: 'info'
      };
      setActivePushBanner(pushItem);
      setState((prev) => {
        const target = prev.approvals.find((a) => a.id === id);
        if (!target || (target.status !== '待审批' && target.status !== '审批中')) {
          return prev;
        }
        const actor = prev.users.find((u) => u.id === prev.activeUserId) || prev.users[0];
        const role = prev.roles.find((r) => r.id === actor.roleId) || prev.roles[0];
        const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
        const persona = DEMO_PERSONAS.find((p) => p.id === prev.activePersonaId) || DEMO_PERSONAS[0];
        const trailEntry: AuditTrailEntry = {
          id: `at-${ts}`,
          actor: persona.name,
          roleTitle: persona.roleTitle,
          action: '转办他人',
          fromStatus: target.status,
          toStatus: '审批中',
          note: `转办至 ${cleanPerson} ${cleanReason}`,
          time: stamp
        };
        const nextApprovals = prev.approvals.map((item) => {
          if (item.id !== id) {
            return item;
          }
          const transferredNode: ApprovalFlowNode = {
            id: `n-tr-${ts}`,
            role: '转派人',
            person: item.assignee,
            status: 'done',
            time: stamp,
            note: `转派至 ${cleanPerson} ${cleanReason}`
          };
          const updatedNodes: ApprovalFlowNode[] = [];
          let inserted = false;
          for (const node of item.flowNodes) {
            if (node.status === 'current' && !inserted) {
              updatedNodes.push(transferredNode);
              updatedNodes.push({
                ...node,
                person: cleanPerson,
                time: '待处理',
                note: cleanReason
              });
              inserted = true;
            } else {
              updatedNodes.push(node);
            }
          }
          if (!inserted) {
            updatedNodes.push(transferredNode);
          }
          return {
            ...item,
            status: '审批中' as ApprovalStatus,
            assignee: cleanPerson,
            flowNodes: updatedNodes,
            auditTrail: [...(item.auditTrail || []), trailEntry],
            revisionId: (item.revisionId ?? 1) + 1
          };
        });
        const entry = {
          id: `aud-${ts}`,
          time: stamp,
          actorName: actor.name,
          actorRole: role.name,
          orgName: org.name,
          module: '移动审批',
          action: '转派同事',
          target: target.code,
          summary: `转派至 ${cleanPerson}`,
          result: '成功'
        };
        return {
          ...prev,
          approvals: nextApprovals,
          notifications: [pushItem, ...prev.notifications].slice(0, 30),
          auditLogs: [entry, ...prev.auditLogs]
        };
      });
      return true;
    },
    [state.approvals]
  );

  const addRecord = useCallback((input: AddRecordInput): GenericRecordItem => {
    const stamp = nowText();
    const seq = String(state.records.length + 1).padStart(3, '0');
    const record: GenericRecordItem = {
      id: `rec-${Date.now()}`,
      code: `BD-${todayDate().replace(/-/g, '')}-${seq}`,
      title: input.title.trim() || '新建业务单据',
      category: input.category.trim() || '通用申报',
      subject: input.subject.trim() || '默认业务主体',
      amount: Number.isFinite(input.amount) ? input.amount : 0,
      status: input.status || '审批中',
      applicant: activeUser.name,
      createdAt: stamp
    };
    setState((prev) => {
      const actor = prev.users.find((u) => u.id === prev.activeUserId) || prev.users[0];
      const role = prev.roles.find((r) => r.id === actor.roleId) || prev.roles[0];
      const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
      const entry = {
        id: `aud-${Date.now()}`,
        time: stamp,
        actorName: actor.name,
        actorRole: role.name,
        orgName: org.name,
        module: '单据台账',
        action: '新增单据',
        target: record.code,
        summary: `${record.category} ${record.title}`,
        result: '成功'
      };
      return {
        ...prev,
        records: [record, ...prev.records],
        auditLogs: [entry, ...prev.auditLogs]
      };
    });
    return record;
  }, [activeUser.name, state.records.length]);

  const acknowledgeAlert = useCallback((id: string, note?: string): boolean => {
    const existing = state.alerts.find((a) => a.id === id);
    if (!existing || existing.status === '已处置') {
      return false;
    }
    const stamp = nowText();
    const summaryText = (note || '').trim() || '已采纳建议并转入处置跟进';
    setState((prev) => {
      const target = prev.alerts.find((a) => a.id === id);
      if (!target || target.status === '已处置') {
        return prev;
      }
      const actor = prev.users.find((u) => u.id === prev.activeUserId) || prev.users[0];
      const role = prev.roles.find((r) => r.id === actor.roleId) || prev.roles[0];
      const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
      const nextAlerts = prev.alerts.map((item) =>
        item.id === id ? { ...item, status: '已处置' as const, resolutionNote: summaryText } : item
      );
      const entry = {
        id: `aud-${Date.now()}`,
        time: stamp,
        actorName: actor.name,
        actorRole: role.name,
        orgName: org.name,
        module: '异常处置',
        action: '采纳方案',
        target: target.title,
        summary: summaryText,
        result: '成功'
      };
      return {
        ...prev,
        alerts: nextAlerts,
        auditLogs: [entry, ...prev.auditLogs]
      };
    });
    return true;
  }, [state.alerts]);

  const toggleAgentGrant = useCallback((id: string) => {
    const stamp = nowText();
    setState((prev) => {
      const target = prev.agentGrants.find((g) => g.id === id);
      if (!target) {
        return prev;
      }
      const nextEnabled = !target.enabled;
      const actor = prev.users.find((u) => u.id === prev.activeUserId) || prev.users[0];
      const role = prev.roles.find((r) => r.id === actor.roleId) || prev.roles[0];
      const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
      const entry = {
        id: `aud-${Date.now()}`,
        time: stamp,
        actorName: actor.name,
        actorRole: role.name,
        orgName: org.name,
        module: '智能授权',
        action: nextEnabled ? '开启权限' : '收回权限',
        target: target.name,
        summary: `${target.tier}权限已${nextEnabled ? '启用' : '停用'}`,
        result: '成功'
      };
      return {
        ...prev,
        agentGrants: prev.agentGrants.map((g) =>
          g.id === id ? { ...g, enabled: nextEnabled, lastUpdated: stamp } : g
        ),
        auditLogs: [entry, ...prev.auditLogs]
      };
    });
  }, []);

  const scanVerifyVoucher = useCallback((id: string): boolean => {
    const existing = state.verifyRecords.find((v) => v.id === id);
    if (!existing || existing.status === '已核销') {
      return false;
    }
    const stamp = nowText();
    setState((prev) => {
      const target = prev.verifyRecords.find((v) => v.id === id);
      if (!target || target.status === '已核销') {
        return prev;
      }
      const actor = prev.users.find((u) => u.id === prev.activeUserId) || prev.users[0];
      const role = prev.roles.find((r) => r.id === actor.roleId) || prev.roles[0];
      const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
      const entry = {
        id: `aud-${Date.now()}`,
        time: stamp,
        actorName: actor.name,
        actorRole: role.name,
        orgName: org.name,
        module: '现场核销',
        action: '扫码核验',
        target: target.token,
        summary: `完成${target.holderName}的${target.title}核验`,
        result: '成功'
      };
      return {
        ...prev,
        verifyRecords: prev.verifyRecords.map((v) =>
          v.id === id ? { ...v, status: '已核销' as const, verifiedAt: stamp } : v
        ),
        auditLogs: [entry, ...prev.auditLogs]
      };
    });
    return true;
  }, [state.verifyRecords]);

  const submitQuickOrgReport = useCallback((title: string, note: string) => {
    setState((prev) => {
      const actor = prev.users.find((u) => u.id === prev.activeUserId) || prev.users[0];
      const role = prev.roles.find((r) => r.id === actor.roleId) || prev.roles[0];
      const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
      const entry = {
        id: `aud-${Date.now()}`,
        time: nowText(),
        actorName: actor.name,
        actorRole: role.name,
        orgName: org.name,
        module: '移动提报',
        action: '提交记录',
        target: title.trim() || '现场反馈单',
        summary: note.trim() || '移动端提交通用核验记录',
        result: '成功'
      };
      return {
        ...prev,
        auditLogs: [entry, ...prev.auditLogs]
      };
    });
  }, []);

  const createSubmission = useCallback((input: H5CreateSubmissionInput) => {
    const createdDate = todayDate();
    if (!input.title.trim()) {
      return { ok: false, error: '请输入标题' };
    }
    if (!Array.isArray(input.lines) || input.lines.length === 0) {
      return { ok: false, error: '请至少保留一行明细' };
    }
    setState((prev) => {
      const actor = prev.users.find((u) => u.id === prev.activeUserId) || prev.users[0];
      const role = prev.roles.find((r) => r.id === actor.roleId) || prev.roles[0];
      const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
      const stamp = Date.now();
      const seq = String(prev.submissions.length + 1).padStart(3, '0');
      const code = `WF-${createdDate.replace(/-/g, '')}-${seq}`;
      const mappedLines: H5GenericLineItem[] = input.lines.map((line, idx) => ({
        id: `subl-${stamp}-${idx + 1}`,
        itemName: line.itemName.trim(),
        spec: line.spec?.trim() || '标准规格',
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        targetDate: line.targetDate
      }));
      const record: H5GenericSubmission = {
        id: `sub-${stamp}`,
        code,
        category: input.category,
        title: input.title.trim(),
        status: '审批中',
        orgId: prev.activeOrgId,
        ownerId: prev.activeUserId,
        createdDate,
        remark: input.remark.trim(),
        lines: mappedLines
      };
      const entry = {
        id: `aud-${stamp}`,
        time: nowText(),
        actorName: actor.name,
        actorRole: role.name,
        orgName: org.name,
        module: '通用审批',
        action: '移动端提交',
        target: code,
        summary: `提交${input.title.trim()} 共${mappedLines.length}行`,
        result: '成功'
      };
      return {
        ...prev,
        submissions: [record, ...prev.submissions],
        auditLogs: [entry, ...prev.auditLogs]
      };
    });
    return { ok: true };
  }, []);

  const updateStaffProfile = useCallback((name: string, phone: string, title: string) => {
    setState((prev) => {
      const actor = prev.users.find((u) => u.id === prev.activeUserId) || prev.users[0];
      const role = prev.roles.find((r) => r.id === actor.roleId) || prev.roles[0];
      const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
      const nextUsers = prev.users.map((u) => (u.id === actor.id ? { ...u, name, phone, title } : u));
      const entry = {
        id: `aud-${Date.now()}`,
        time: nowText(),
        actorName: name || actor.name,
        actorRole: role.name,
        orgName: org.name,
        module: '个人信息',
        action: '更新资料',
        target: '员工个人档案',
        summary: '移动端更新姓名岗位与手机号',
        result: '成功'
      };
      return {
        ...prev,
        users: nextUsers,
        auditLogs: [entry, ...prev.auditLogs]
      };
    });
  }, []);

  const updateClientProfile = useCallback((name: string, phone: string) => {
    setState((prev) => ({
      ...prev,
      clientProfile: {
        ...prev.clientProfile,
        name,
        phone
      }
    }));
  }, []);

  const bookClientService = useCallback((serviceId: string): boolean => {
    const existing = state.clientServices.find((s) => s.id === serviceId);
    if (!existing) {
      return false;
    }
    const stamp = nowText();
    const tokenSuffix = String(Date.now()).slice(-4);
    const voucherToken = `MB-${todayDate().replace(/-/g, '')}-${tokenSuffix}`;
    setState((prev) => {
      const target = prev.clientServices.find((s) => s.id === serviceId);
      if (!target) {
        return prev;
      }
      const org = prev.organizations.find((o) => o.id === prev.clientProfile.bindOrgId) || prev.organizations[0];
      const nextOrder: ClientOrderItem = {
        id: `ord-${Date.now()}`,
        voucherToken,
        serviceId: target.id,
        serviceTitle: target.title,
        storeName: org.name,
        amount: target.price,
        status: '待使用',
        date: stamp
      };
      const entry = {
        id: `aud-${Date.now()}`,
        time: stamp,
        actorName: prev.clientProfile.name,
        actorRole: prev.clientProfile.level,
        orgName: org.name,
        module: '客户服务',
        action: '预约服务',
        target: voucherToken,
        summary: `预约${target.title}并生成凭证`,
        result: '成功'
      };
      return {
        ...prev,
        clientServices: prev.clientServices.map((s) =>
          s.id === serviceId ? { ...s, availableSlots: Math.max(0, s.availableSlots - 1) } : s
        ),
        clientOrders: [nextOrder, ...prev.clientOrders],
        clientProfile: {
          ...prev.clientProfile,
          activeVouchers: prev.clientProfile.activeVouchers + 1
        },
        auditLogs: [entry, ...prev.auditLogs]
      };
    });
    return true;
  }, [state.clientServices]);

  const submitClientFeedback = useCallback((rating: number, content: string): boolean => {
    const clean = content.trim();
    if (!clean) {
      return false;
    }
    const safeRating = Math.min(5, Math.max(1, Math.round(rating)));
    const stamp = nowText();
    setState((prev) => {
      const nextFeedback: ClientFeedbackItem = {
        id: `fb-${Date.now()}`,
        author: prev.clientProfile.name,
        rating: safeRating,
        content: clean,
        reply: '已收到您的反馈，门店管家将尽快为您跟进处理',
        createdAt: stamp
      };
      const org = prev.organizations.find((o) => o.id === prev.clientProfile.bindOrgId) || prev.organizations[0];
      const entry = {
        id: `aud-${Date.now()}`,
        time: stamp,
        actorName: prev.clientProfile.name,
        actorRole: prev.clientProfile.level,
        orgName: org.name,
        module: '客户服务',
        action: '提交反馈',
        target: `${safeRating}星评价`,
        summary: clean.slice(0, 24),
        result: '成功'
      };
      return {
        ...prev,
        clientFeedbacks: [nextFeedback, ...prev.clientFeedbacks],
        auditLogs: [entry, ...prev.auditLogs]
      };
    });
    return true;
  }, []);

  const addFieldCapture = useCallback((input: AddFieldCaptureInput): boolean => {
    const cleanTitle = input.title.trim();
    if (!cleanTitle) {
      return false;
    }
    const stamp = nowText();
    setState((prev) => {
      const actor = prev.users.find((u) => u.id === prev.activeUserId) || prev.users[0];
      const role = prev.roles.find((r) => r.id === actor.roleId) || prev.roles[0];
      const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
      const nextRecord: FieldCaptureItem = {
        id: `cap-${Date.now()}`,
        category: input.category,
        title: cleanTitle,
        note: input.note.trim() || '现场已完成初步记录',
        photos: input.photos,
        voiceText: input.voiceText.trim(),
        createdAt: stamp
      };
      const entry = {
        id: `aud-${Date.now()}`,
        time: stamp,
        actorName: actor.name,
        actorRole: role.name,
        orgName: org.name,
        module: '现场采集',
        action: '新增记录',
        target: cleanTitle,
        summary: `${input.category} 附件${input.photos.length}张`,
        result: '成功'
      };
      return {
        ...prev,
        fieldCaptures: [nextRecord, ...prev.fieldCaptures],
        auditLogs: [entry, ...prev.auditLogs]
      };
    });
    return true;
  }, []);

  const advanceCheckinStatus = useCallback((id: string): boolean => {
    const current = state.fieldCheckins.find((c) => c.id === id);
    if (!current || current.status === '已完成') {
      return false;
    }
    const nextStatus: CheckinStatus = current.status === '未出发' ? '已到场' : '已完成';
    const stamp = nowText();
    setState((prev) => {
      const target = prev.fieldCheckins.find((c) => c.id === id);
      if (!target || target.status === '已完成') {
        return prev;
      }
      const actor = prev.users.find((u) => u.id === prev.activeUserId) || prev.users[0];
      const role = prev.roles.find((r) => r.id === actor.roleId) || prev.roles[0];
      const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
      const entry = {
        id: `aud-${Date.now()}`,
        time: stamp,
        actorName: actor.name,
        actorRole: role.name,
        orgName: org.name,
        module: '外勤打卡',
        action: nextStatus === '已到场' ? '到场打卡' : '完成任务',
        target: target.title,
        summary: `${target.location} 更新为${nextStatus}`,
        result: '成功'
      };
      return {
        ...prev,
        fieldCheckins: prev.fieldCheckins.map((c) =>
          c.id === id ? { ...c, status: nextStatus, updatedAt: stamp } : c
        ),
        auditLogs: [entry, ...prev.auditLogs]
      };
    });
    return true;
  }, [state.fieldCheckins]);

  const addEntityFollowup = useCallback((entityId: string, note: string): boolean => {
    const cleanNote = note.trim();
    if (!cleanNote) {
      return false;
    }
    const stamp = nowText();
    setState((prev) => {
      const target = prev.entityProfiles.find((e) => e.id === entityId);
      if (!target) {
        return prev;
      }
      const actor = prev.users.find((u) => u.id === prev.activeUserId) || prev.users[0];
      const role = prev.roles.find((r) => r.id === actor.roleId) || prev.roles[0];
      const org = prev.organizations.find((o) => o.id === prev.activeOrgId) || prev.organizations[0];
      const nextFollowup: EntityFollowupItem = {
        id: `fu-${Date.now()}`,
        author: actor.name,
        note: cleanNote,
        createdAt: stamp
      };
      const entry = {
        id: `aud-${Date.now()}`,
        time: stamp,
        actorName: actor.name,
        actorRole: role.name,
        orgName: org.name,
        module: '移动档案',
        action: '新增跟进',
        target: target.name,
        summary: cleanNote.slice(0, 24),
        result: '成功'
      };
      return {
        ...prev,
        entityProfiles: prev.entityProfiles.map((e) =>
          e.id === entityId ? { ...e, followups: [nextFollowup, ...e.followups] } : e
        ),
        auditLogs: [entry, ...prev.auditLogs]
      };
    });
    return true;
  }, []);

  const resetAllData = useCallback(() => {
    submittingRef.current = null;
    setSubmittingId(null);
    setActivePushBanner(null);
    tabParamsRef.current = null;
    resetEpochRef.current += 1;
    setResetEpoch(resetEpochRef.current);
    try {
      window.localStorage.removeItem(DEMO_DATA_STORAGE_KEY);
    } catch {
      void 0;
    }
    setState((prev) => ({
      ...buildInitialDemoData(),
      brand: prev.brand,
      theme: prev.theme,
      desktopMode: prev.desktopMode
    }));
  }, []);

  return (
    <H5Context.Provider
      value={{
        state,
        desktopMode: state.desktopMode,
        resetEpoch,
        isEpochCurrent,
        submittingId,
        activeUser,
        activeRole,
        activeOrg,
        activePersona,
        setActivePersona,
        isLoggedIn: state.isLoggedIn,
        loginDemo,
        logoutDemo,
        reducedMotion: state.reducedMotion,
        setReducedMotion,
        activePushBanner,
        triggerPushBanner,
        dismissPushBanner,
        recentTileIds: state.recentTileIds,
        tabParams: state.tabParams,
        recordRecentTile,
        setTabParams,
        consumeTabParams,
        setBrand,
        setTheme,
        setDesktopMode,
        setPortal,
        setActiveUserId,
        setActiveOrgId,
        createApproval,
        advanceApproval,
        returnApproval,
        resubmitApproval,
        withdrawApproval,
        addSignApproval,
        approveItem,
        rejectItem,
        transferApproval,
        addRecord,
        acknowledgeAlert,
        toggleAgentGrant,
        scanVerifyVoucher,
        bookClientService,
        submitClientFeedback,
        addFieldCapture,
        advanceCheckinStatus,
        addEntityFollowup,
        submitQuickOrgReport,
        createSubmission,
        updateStaffProfile,
        updateClientProfile,
        resetAllData,
        resetDemoData: resetAllData,
        resetData: resetAllData
      }}
    >
      {children}
    </H5Context.Provider>
  );
}

export function useH5Store() {
  const ctx = useContext(H5Context);
  if (!ctx) {
    throw new Error('useH5Store must be used within H5StoreProvider');
  }
  return ctx;
}
