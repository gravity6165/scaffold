import type {
  AgentTier,
  AlertItem,
  ApprovalItem,
  ApprovalStatus,
  RiskLevel
} from '../../store/h5Store';
import type { MobileTagTone } from '../../components/mobile';

export type InboxFilter = 'all' | 'pending' | 'done' | 'grants';
export type InboxSegment = 'pending_me' | 'initiated' | 'history' | 'alerts';

export interface InboxViewProps {
  onOpenDetail: (item: ApprovalItem) => void;
  onRequestReject: (item: ApprovalItem) => void;
  onOpenAlertSheet?: (alert: AlertItem) => void;
  initialSegment?: InboxSegment;
  items?: ApprovalItem[];
  activeActorName?: string;
}

export const AGENT_TAG_TEXT: Record<AgentTier, string> = {
  L1: 'L1 建议',
  L2: 'L2 草稿',
  L3: 'L3 授权'
};

export const TRANSFER_CANDIDATES = [
  { id: 'col-1', name: '沈亦安', role: '华东运营经理' },
  { id: 'col-2', name: '周景深', role: '物流调度主管' },
  { id: 'col-3', name: '许嘉宁', role: '门店巡检负责人' },
  { id: 'col-4', name: '苏晴', role: '综合事务专员' }
];

export const CONTEXT_LINES = [
  '门店历史七日耗材消耗曲线显示周末客流高峰较工作日均值高出百分之三十八',
  '本次补货清单已与华东中心仓实时库存核对确认无重复申报记录',
  '预算科目处于季度可控区间剩余额度满足紧急调拨与常规运营需求',
  '合作供应商近十二个月履约准点率保持百分之九十六以上无质量投诉',
  '系统已校验单价与年度框架协议保持一致未触发异常价格波动提示',
  '批准后将自动生成分拨单并同步推送门店负责人与仓储调度专员',
  '若需补充用途说明请在下方填写审批备注并在弹窗确认后完成提交',
  '所有审批操作与备注内容均会记录在企业操作审计台账中便于追溯'
];

export function isTerminalStatus(status: ApprovalStatus): boolean {
  return status === '已完成' || status === '已批准' || status === '已驳回' || status === '已撤回';
}

export function getInitiatedRank(status: ApprovalStatus): number {
  if (status === '已退回') return 0;
  if (status === '审批中') return 1;
  if (status === '待审批') return 2;
  return 3;
}

export function getProgressBadgeText(status: ApprovalStatus): string {
  if (status === '已退回') return '已退回 待修改';
  if (status === '审批中') return '审批中';
  if (status === '待审批') return '待审批';
  if (status === '已完成') return '已完成';
  if (status === '已批准') return '已批准';
  if (status === '已驳回') return '已驳回';
  if (status === '已撤回') return '已撤回';
  return status;
}

export function getProgressTagTone(status: ApprovalStatus): MobileTagTone {
  if (status === '已退回' || status === '已驳回') return 'danger';
  if (status === '已完成' || status === '已批准') return 'success';
  if (status === '已撤回') return 'neutral';
  return 'brand';
}

export function getDotClass(severity: RiskLevel): string {
  if (severity === 'high') {
    return 'm-status-dot m-status-dot-high';
  }
  if (severity === 'medium') {
    return 'm-status-dot m-status-dot-medium';
  }
  return 'm-status-dot m-status-dot-low';
}

export function getPillClass(severity: RiskLevel, status: AlertItem['status']): string {
  if (status !== '待处理') {
    return 'm-pill-done';
  }
  if (severity === 'high') {
    return 'm-pill-high';
  }
  if (severity === 'medium') {
    return 'm-pill-medium';
  }
  return 'm-pill-low';
}
