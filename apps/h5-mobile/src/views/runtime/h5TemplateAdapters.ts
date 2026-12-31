import type {
  ApprovalFlowNode,
  ApprovalItem,
  ApprovalStatus
} from '../../store/h5Store';
import type {
  BlueprintEntitySchema,
  BlueprintRecord,
  BlueprintRuntimeStore
} from './blueprintRuntimeStore';
import { formatH5FieldValue, resolveH5FieldLabel } from './fieldDisplayHelpers';

export interface H5DetailFieldRow {
  label: string;
  value: string;
}

export interface H5DetailSubTableBlock {
  id: string;
  label: string;
  rows: Array<Array<H5DetailFieldRow>>;
}

export interface H5DetailAttachment {
  name: string;
  size?: string;
}

export interface AdaptedBlueprintDetail {
  item: ApprovalItem;
  title: string;
  rows: H5DetailFieldRow[];
  subTables: H5DetailSubTableBlock[];
  attachments: H5DetailAttachment[];
  isPending: boolean;
}

export interface AdaptedInboxEntry {
  item: ApprovalItem;
  entityKey: string;
  recordId: string;
  canApprove: boolean;
}

function readStringField(record: BlueprintRecord, keys: readonly string[]): string {
  for (const key of keys) {
    const val = record[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return '';
}

function readAmountField(record: BlueprintRecord): number {
  for (const [key, val] of Object.entries(record)) {
    if (typeof val === 'number' && Number.isFinite(val) && /amount|total|price|budget|cost|fee|money/i.test(key)) {
      return val;
    }
  }
  return 0;
}

function readRecordStatus(record: BlueprintRecord): string {
  const raw = record.status ?? record.state ?? record.approvalStatus ?? '';
  return typeof raw === 'string' ? raw : '';
}

function mapRawStatusToApprovalStatus(raw: string, isPending: boolean): ApprovalStatus {
  if (isPending) return '待审批';
  if (/reject|denied|fail|驳回|拒绝/i.test(raw)) return '已驳回';
  if (/return|back|退回/i.test(raw)) return '已退回';
  if (/withdraw|cancel|撤回|作废/i.test(raw)) return '已撤回';
  if (/approv|pass|done|complete|finish|close|已通过|已批准|已完成/i.test(raw)) return '已完成';
  if (/draft|草稿/i.test(raw)) return '草稿';
  if (/progress|review|pending|submit|审批中|待审|处理中/i.test(raw)) return '审批中';
  return '已完成';
}

function resolveRecordTitle(record: BlueprintRecord, fallback: string): string {
  return (
    readStringField(record, ['title', 'name', 'subject', 'orderName', 'projectName', 'docNo', 'code']) ||
    fallback
  );
}

function buildFlowNodes(
  store: BlueprintRuntimeStore,
  entityKey: string,
  record: BlueprintRecord,
  applicant: string,
  activeRoleLabel: string,
  isPending: boolean,
  status: ApprovalStatus
): ApprovalFlowNode[] {
  const createdAt = readStringField(record, ['createdAt', 'updatedAt']) || '今天';
  const relatedLogs = store
    .getSnapshot()
    .auditLogs.filter((log) => log.entityKey === entityKey && log.recordId === record.id);
  const nodes: ApprovalFlowNode[] = [
    {
      id: `${record.id}-node-start`,
      role: '发起申请',
      person: applicant,
      status: 'done',
      time: createdAt
    }
  ];
  if (isPending || status === '待审批' || status === '审批中') {
    nodes.push({
      id: `${record.id}-node-current`,
      role: '当前审批',
      person: activeRoleLabel,
      status: 'current',
      time: '处理中'
    });
    nodes.push({
      id: `${record.id}-node-archive`,
      role: '办结归档',
      person: '系统流转',
      status: 'pending',
      time: '待到达'
    });
  } else {
    const latest = relatedLogs[0];
    nodes.push({
      id: `${record.id}-node-done`,
      role: status === '已驳回' ? '驳回终止' : '审批完成',
      person: latest?.role || activeRoleLabel,
      status: 'done',
      time: latest?.timestamp || readStringField(record, ['updatedAt']) || '已完成'
    });
  }
  return nodes;
}

export function adaptBlueprintRecordToDetailProps(params: {
  store: BlueprintRuntimeStore;
  entity: BlueprintEntitySchema;
  record: BlueprintRecord;
  resolveStatus?: (status: string) => string;
  entityFieldLabels?: Readonly<Record<string, string>>;
  entityFieldValueLabels?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  activeRoleLabel: string;
}): AdaptedBlueprintDetail {
  const { store, entity, record, resolveStatus, entityFieldLabels, entityFieldValueLabels, activeRoleLabel } = params;
  const entityKey = String(entity.key ?? entity.id ?? '');
  const entityLabel = entity.label ?? entityKey;
  const subTablesMeta = Array.isArray(entity.subTables) ? entity.subTables : [];
  const isPending = store
    .listPendingApprovals()
    .some((item) => item.entityKey === entityKey && item.record.id === record.id);
  const rawStatus = readRecordStatus(record);
  const mappedStatus = mapRawStatusToApprovalStatus(rawStatus, isPending);

  const declaredFields = Array.isArray(entity.fields) ? entity.fields : [];
  const declaredFieldKeys = new Set(
    declaredFields
      .map((field) => (typeof field === 'string' ? field : field.name))
      .filter(Boolean)
  );
  const hasDeclaredFields = declaredFieldKeys.size > 0;
  const syntheticMetaKeys = new Set(['parentId', 'level', 'path']);
  const subTableKeys = new Set(subTablesMeta.map((sub) => sub.id).filter(Boolean));

  const rows: H5DetailFieldRow[] = Object.entries(record)
    .filter(([key]) => {
      if (key === 'versionHistory' || key === 'attachments' || subTableKeys.has(key)) {
        return false;
      }
      if (hasDeclaredFields && syntheticMetaKeys.has(key) && !declaredFieldKeys.has(key)) {
        return false;
      }
      return true;
    })
    .map(([key, val]) => ({
      label: resolveH5FieldLabel(key, entity, entityFieldLabels),
      value: formatH5FieldValue(val, key, resolveStatus, entityFieldValueLabels)
    }));

  const subTables: H5DetailSubTableBlock[] = subTablesMeta.map((sub) => {
    const rawRows = Array.isArray(record[sub.id]) ? (record[sub.id] as Record<string, unknown>[]) : [];
    return {
      id: sub.id,
      label: sub.label || sub.name || sub.id,
      rows: rawRows.map((row) =>
        Object.entries(row)
          .slice(0, 4)
          .map(([k, v]) => ({
            label: resolveH5FieldLabel(k, entity, entityFieldLabels, sub.fields),
            value: formatH5FieldValue(v, k, resolveStatus, entityFieldValueLabels)
          }))
      )
    };
  });

  const attachments: H5DetailAttachment[] = Array.isArray(record.attachments)
    ? record.attachments.map((att, idx) => ({
        name: typeof att === 'string' ? att : `业务附件 ${idx + 1}`
      }))
    : [];

  const applicant =
    readStringField(record, ['applicant', 'createdBy', 'owner', 'operator', 'requester']) || activeRoleLabel;
  const department =
    readStringField(record, ['department', 'deptName', 'orgName', 'warehouseName', 'workshopName']) || entityLabel;
  const createdAt = readStringField(record, ['updatedAt', 'createdAt']) || '今天';
  const code = readStringField(record, ['code', 'docNo', 'orderNo', 'waveNo']) || record.id;

  const item: ApprovalItem = {
    id: `${entityKey}::${record.id}`,
    code,
    title: resolveRecordTitle(record, entityLabel),
    department,
    applicant,
    direction: isPending ? 'pending_me' : 'initiated',
    assignee: activeRoleLabel,
    ccList: [],
    flowNodes: buildFlowNodes(store, entityKey, record, applicant, activeRoleLabel, isPending, mappedStatus),
    amount: readAmountField(record),
    budgetStatus: '',
    supplierStatus: '',
    riskLevel: 'low',
    agentTier: 'L1',
    agentSummary: '',
    status: mappedStatus,
    decisionNote: '',
    createdAt,
    revisionId: 1,
    auditTrail: [
      {
        id: `${record.id}-audit-0`,
        actor: applicant,
        roleTitle: department,
        action: '发起提交',
        fromStatus: '草稿',
        toStatus: mappedStatus,
        note: '',
        time: createdAt
      }
    ],
    formDetail: readStringField(record, ['reason', 'remark', 'description', 'summary'])
  };

  return {
    item,
    title: `${entityLabel}详情`,
    rows,
    subTables,
    attachments,
    isPending
  };
}

export function adaptBlueprintStoreToInboxEntries(params: {
  store: BlueprintRuntimeStore;
  entityLabels?: Readonly<Record<string, string>>;
  entities: readonly BlueprintEntitySchema[];
  activeRoleLabel: string;
}): AdaptedInboxEntry[] {
  const { store, entityLabels, entities, activeRoleLabel } = params;
  const pendingSet = new Set(
    store
      .listPendingApprovals()
      .filter((item) => store.canRoleDecideApproval(item.entityKey, item.record.id))
      .map((item) => `${item.entityKey}::${item.record.id}`)
  );
  const allPendingSet = new Set(
    store.listPendingApprovals().map((item) => `${item.entityKey}::${item.record.id}`)
  );

  const entries: AdaptedInboxEntry[] = [];
  for (const entity of entities) {
    const entityKey = String(entity.key ?? entity.id ?? '');
    if (!entityKey) continue;
    const entityLabel = entityLabels?.[entityKey] || entity.label || entityKey;
    const records = store.listRecords(entityKey);
    for (const record of records) {
      const compositeId = `${entityKey}::${record.id}`;
      const canApprove = pendingSet.has(compositeId);
      const isAnyPending = allPendingSet.has(compositeId);
      const rawStatus = readRecordStatus(record);
      const mappedStatus = mapRawStatusToApprovalStatus(rawStatus, canApprove || isAnyPending);
      const applicant =
        readStringField(record, ['applicant', 'createdBy', 'owner', 'operator', 'requester']) || activeRoleLabel;
      const department =
        readStringField(record, ['department', 'deptName', 'orgName', 'warehouseName', 'workshopName']) || entityLabel;
      const createdAt = readStringField(record, ['updatedAt', 'createdAt']) || '今天';
      const code = readStringField(record, ['code', 'docNo', 'orderNo', 'waveNo']) || record.id;

      const item: ApprovalItem = {
        id: compositeId,
        code,
        title: resolveRecordTitle(record, entityLabel),
        department,
        applicant,
        direction: canApprove ? 'pending_me' : isAnyPending ? 'cc' : 'initiated',
        assignee: activeRoleLabel,
        ccList: isAnyPending && !canApprove ? [activeRoleLabel] : [],
        flowNodes: [],
        amount: readAmountField(record),
        budgetStatus: '',
        supplierStatus: '',
        riskLevel: 'low',
        agentTier: 'L1',
        agentSummary: '',
        status: mappedStatus,
        decisionNote: '',
        createdAt,
        revisionId: 1,
        auditTrail: [
          {
            id: `${record.id}-inbox-0`,
            actor: applicant,
            roleTitle: department,
            action: '发起提交',
            fromStatus: '草稿',
            toStatus: mappedStatus,
            note: '',
            time: createdAt
          }
        ]
      };
      entries.push({
        item,
        entityKey,
        recordId: record.id,
        canApprove
      });
    }
  }

  return entries.sort((a, b) => Number(b.canApprove) - Number(a.canApprove));
}
