import type React from 'react';

export type ArchetypeId =
  | 'form-master-detail'
  | 'editable-subtable'
  | 'step-wizard'
  | 'advanced-detail'
  | 'split-master-detail'
  | 'result-status'
  | 'tree-table'
  | 'calendar-month-day';

export type ArchetypeSurface = 'page' | 'section' | 'modal' | 'drawer';

export interface ArchetypeMeta {
  id: ArchetypeId | string;
  entity: string;
  surface: ArchetypeSurface | string;
}

export interface FormSectionSpec {
  id: string;
  title: string;
  description?: string;
  extra?: React.ReactNode;
  content: React.ReactNode;
}

export interface FormPageShellProps {
  meta: ArchetypeMeta;
  title: string;
  subtitle?: never;
  description?: never;
  backHref?: string;
  backLabel?: string;
  statusBadge?: React.ReactNode;
  headerActions?: React.ReactNode;
  errorBanner?: React.ReactNode;
  sections: FormSectionSpec[];
  footerLeft?: React.ReactNode;
  footerActions: React.ReactNode;
  className?: string;
}

export interface EditableSubTableColumn<Row> {
  key: string;
  title: string;
  width?: string;
  align?: 'left' | 'center' | 'right';
  render: (row: Row, index: number) => React.ReactNode;
}

export interface EditableSubTableProps<Row extends { id: string }> {
  meta: ArchetypeMeta;
  columns: EditableSubTableColumn<Row>[];
  rows: Row[];
  minRows?: number;
  maxRows?: number;
  addLabel?: string;
  removeLabel?: string;
  emptyText?: string;
  onAddRow: () => void;
  onRemoveRow: (id: string, index: number) => void;
  summary?: React.ReactNode;
  className?: string;
}

export interface WizardStepItem {
  key: string;
  title: string;
  description?: string;
}

export interface StepWizardShellProps {
  meta: ArchetypeMeta;
  title: string;
  subtitle?: string;
  orientation?: 'horizontal' | 'vertical';
  steps: WizardStepItem[];
  currentIndex: number;
  onStepClick?: (index: number) => void;
  headerExtra?: React.ReactNode;
  errorBanner?: React.ReactNode;
  children: React.ReactNode;
  footerLeft?: React.ReactNode;
  footerActions: React.ReactNode;
  className?: string;
}

export interface DetailMetaItem {
  label: string;
  value: React.ReactNode;
}

export interface DetailWorkflowStep {
  key: string;
  title: string;
  subtitle?: string;
  status: 'finish' | 'process' | 'wait' | 'error';
}

export interface DetailTabItem {
  key: string;
  label: string;
  badge?: string | number;
  content: React.ReactNode;
}

export interface AdvancedDetailShellProps {
  meta: ArchetypeMeta;
  title: string;
  subtitle?: never;
  description?: never;
  code?: string;
  backHref?: string;
  backLabel?: string;
  statusBadge?: React.ReactNode;
  headerActions?: React.ReactNode;
  headerMeta: DetailMetaItem[];
  statusSteps?: DetailWorkflowStep[];
  tabs: DetailTabItem[];
  activeTabKey?: string;
  defaultTabKey?: string;
  onTabChange?: (key: string) => void;
  className?: string;
}

export interface SplitListItem {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  badge?: React.ReactNode;
}

export interface SplitMasterDetailShellProps {
  meta: ArchetypeMeta;
  title?: string;
  searchValue: string;
  searchPlaceholder?: string;
  onSearchChange: (value: string) => void;
  listHeaderExtra?: React.ReactNode;
  items: SplitListItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  emptyListText?: string;
  detailContent: React.ReactNode;
  className?: string;
}

export type ResultStatusMode = 'result' | 'exception';

export type ResultStatusTone = 'success' | 'waiting' | 'warning' | 'error' | '403' | '404' | '500';

export interface ResultStatusShellProps {
  meta: ArchetypeMeta;
  mode: ResultStatusMode;
  tone: ResultStatusTone;
  title: string;
  subtitle?: string;
  extraContent?: React.ReactNode;
  actions: React.ReactNode;
  className?: string;
}

export interface FormFieldProps {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

export interface FormGridProps {
  columns?: 1 | 2 | 3;
  children: React.ReactNode;
  className?: string;
}

export interface TreeNodeItem {
  id: string;
  label: string;
  badge?: string | number;
  children?: TreeNodeItem[];
}

export interface TreeTableShellProps {
  meta: ArchetypeMeta;
  title: string;
  treeTitle?: string;
  treeSearchPlaceholder?: string;
  treeSearchValue?: string;
  onTreeSearchChange?: (value: string) => void;
  treeNodes: TreeNodeItem[];
  selectedTreeId: string;
  onSelectTreeNode: (id: string) => void;
  actions?: React.ReactNode;
  kpis?: Array<{ label: string; value: string | number }>;
  filters?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export interface CheckableTreeLeaf {
  id: string;
  label: string;
  meta?: string;
}

export interface CheckableTreeGroup {
  id: string;
  label: string;
  children: CheckableTreeLeaf[];
}

export interface CheckableTreeProps {
  groups: CheckableTreeGroup[];
  checkedIds: string[];
  onChange: (nextLeafIds: string[]) => void;
  className?: string;
}

export interface CalendarEventItem {
  id: string;
  date: string;
  slot: string;
  title: string;
  owner: string;
  orgName: string;
}

export interface CalendarMonthDayViewProps {
  meta: ArchetypeMeta;
  events: CalendarEventItem[];
  initialDate?: string;
  className?: string;
}
