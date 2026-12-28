import type { ConditionExpr } from './evaluateCondition';
import type { DomainCrudRow, TreeNodeItem } from '@/components/archetypes';

export type UniversalTopology =
  | '1:1'
  | '1:N'
  | '1:N:M'
  | 'tree'
  | 'effective-dated'
  | 'batch-aggregation';

export type UniversalFieldType =
  | 'text'
  | 'number'
  | 'select'
  | 'date'
  | 'boolean'
  | 'textarea';

export interface UniversalFieldSchema {
  key: string;
  label: string;
  type: UniversalFieldType;
  options?: string[];
  placeholder?: string;
  required?: boolean;
  defaultValue?: string | number | boolean;
  visibleWhen?: ConditionExpr;
  requiredWhen?: ConditionExpr;
  readOnlyWhen?: ConditionExpr;
}

export interface UniversalSubTableColumnSchema {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'select';
  options?: string[];
  width?: string;
}

export interface UniversalSubTableSchema {
  key: string;
  label: string;
  minRows?: number;
  maxRows?: number;
  summaryKey?: string;
  summaryLabel?: string;
  columns: UniversalSubTableColumnSchema[];
}

export interface UniversalAttachmentSchema {
  key: string;
  label: string;
  required?: boolean;
  accept?: string;
  maxCount?: number;
}

export interface UniversalTransitionSchema {
  key: string;
  label: string;
  nextStatus: string;
  guardWhen?: ConditionExpr;
  variant?: 'primary' | 'default' | 'danger';
}

export interface UniversalVersionSnapshot {
  version: string;
  effectiveFrom: string;
  effectiveTo?: string;
  status: string;
  values: Record<string, unknown>;
}

export interface UniversalEntitySchema {
  key: string;
  label: string;
  topology: UniversalTopology;
  temporalMode?: 'current' | 'effective-dated';
  backHref?: string;
  fields: UniversalFieldSchema[];
  subTables?: UniversalSubTableSchema[];
  attachments?: UniversalAttachmentSchema[];
  transitions?: UniversalTransitionSchema[];
  versions?: UniversalVersionSnapshot[];
  treeNodes?: TreeNodeItem[];
}

export interface UniversalSubTableRow {
  id: string;
  [key: string]: string | number;
}

export interface UniversalAttachmentRecord {
  id: string;
  name: string;
  size: number;
  type: string;
}

export interface UniversalSubmitPayload {
  values: Record<string, unknown>;
  subTables: Record<string, UniversalSubTableRow[]>;
  attachments: Record<string, UniversalAttachmentRecord[]>;
}

export interface UniversalSurfaceEngineProps {
  schema: UniversalEntitySchema;
  initialValues?: Record<string, unknown>;
  initialSubTableRows?: Record<string, UniversalSubTableRow[]>;
  initialAttachments?: Record<string, UniversalAttachmentRecord[]>;
  initialRows?: DomainCrudRow[];
  readOnly?: boolean;
  className?: string;
  onSubmit?: (payload: UniversalSubmitPayload) => void;
  onTransition?: (transition: UniversalTransitionSchema, payload: UniversalSubmitPayload) => void;
  onSaveDraft?: (payload: UniversalSubmitPayload) => void;
}

export interface BatchGroupSummaryRow {
  id: string;
  groupKey: string;
  count: number;
  total: number;
}

export interface VersionRowItem {
  id: string;
  version: string;
  effectiveFrom: string;
  effectiveTo: string;
  status: string;
  archivedAt: string;
}

export interface PendingApprovalRow {
  id: string;
  entityKey: string;
  entityLabel: string;
  recordId: string;
  displayCode?: string;
  title: string;
  owner: string;
  status: string;
  updatedAt: string;
}

