export type PcRuntimeKind =
  | 'table'
  | 'tree'
  | 'kanban'
  | 'card-grid'
  | 'calendar'
  | 'overview'
  | 'approvals'
  | 'assistant'
  | 'result'
  | 'wizard'
  | 'settings'
  | 'modal'
  | 'drawer'
  | 'standard'
  | 'detail'
  | 'map';

export interface PcArchetypeDispatchEntry {
  kind: PcRuntimeKind;
  tier: 'canonical' | 'alias';
  renderer: string;
}

export const PC_ARCHETYPE_DISPATCH: Record<string, PcArchetypeDispatchEntry> = {
  'list-crud': { kind: 'table', tier: 'canonical', renderer: 'DataTable' },
  'tree-table': { kind: 'tree', tier: 'canonical', renderer: 'TreeTableShell' },
  'form-master-detail': { kind: 'standard', tier: 'canonical', renderer: 'FormPageShell' },
  'step-wizard': { kind: 'wizard', tier: 'canonical', renderer: 'StepWizardShell' },
  'advanced-detail': { kind: 'detail', tier: 'canonical', renderer: 'AdvancedDetailShell' },
  'split-master-detail': { kind: 'table', tier: 'alias', renderer: 'SplitMasterDetailShell' },
  'calendar-month-day': { kind: 'calendar', tier: 'canonical', renderer: 'CalendarMonthDayView' },
  'result-status': { kind: 'result', tier: 'canonical', renderer: 'ResultStatusShell' },
  'scenario-kanban': { kind: 'kanban', tier: 'canonical', renderer: 'KanbanBoard' },
  'scenario-gantt': { kind: 'calendar', tier: 'alias', renderer: 'CalendarMonthDayView' },
  'scenario-timeline': { kind: 'detail', tier: 'alias', renderer: 'AdvancedDetailShell' },
  'dashboard-analytics': { kind: 'overview', tier: 'canonical', renderer: 'BlueprintOverviewPage' },
  'dashboard-workbench': { kind: 'overview', tier: 'alias', renderer: 'BlueprintOverviewPage' },
  'list-card-grid': { kind: 'card-grid', tier: 'canonical', renderer: 'CardGrid' },
  'list-horizontal': { kind: 'card-grid', tier: 'alias', renderer: 'CardGrid' },
  'list-filter-sidebar': { kind: 'table', tier: 'alias', renderer: 'DataTable' },
  'list-grouped': { kind: 'table', tier: 'alias', renderer: 'DataTable' },
  'form-settings-tabs': { kind: 'settings', tier: 'canonical', renderer: 'FormPageShell' },
  'form-grouped-anchor': { kind: 'standard', tier: 'alias', renderer: 'FormPageShell' },
  'auth-login': { kind: 'result', tier: 'alias', renderer: 'ResultStatusShell' },
  'detail-drawer-preview': { kind: 'drawer', tier: 'canonical', renderer: 'Drawer' },
  'voucher-verify': { kind: 'detail', tier: 'alias', renderer: 'AdvancedDetailShell' },
  'list-inline-edit': { kind: 'table', tier: 'alias', renderer: 'DataTable' },
  'file-manager': { kind: 'card-grid', tier: 'alias', renderer: 'CardGrid' },
  'import-wizard': { kind: 'wizard', tier: 'alias', renderer: 'StepWizardShell' },
  'form-basic': { kind: 'modal', tier: 'canonical', renderer: 'Dialog' },
  'detail-basic': { kind: 'detail', tier: 'alias', renderer: 'AdvancedDetailShell' },
  'components-metrics': { kind: 'overview', tier: 'alias', renderer: 'BlueprintOverviewPage' },
  'components-charts': { kind: 'overview', tier: 'alias', renderer: 'BlueprintOverviewPage' },
  'components-forms': { kind: 'standard', tier: 'alias', renderer: 'FormPageShell' },
  'components-richtext': { kind: 'standard', tier: 'alias', renderer: 'FormPageShell' },
  'agent-chat': { kind: 'assistant', tier: 'canonical', renderer: 'BlueprintAssistantPage' },
  'agent-approvals': { kind: 'approvals', tier: 'canonical', renderer: 'BlueprintOverviewPage' },
  'helpdesk-inbox': { kind: 'approvals', tier: 'alias', renderer: 'BlueprintOverviewPage' },
  'entity-profile': { kind: 'detail', tier: 'alias', renderer: 'AdvancedDetailShell' },
  'billing-center': { kind: 'table', tier: 'alias', renderer: 'DataTable' },
  'developer-keys': { kind: 'settings', tier: 'alias', renderer: 'FormPageShell' },
  'map-site-finder': { kind: 'map', tier: 'canonical', renderer: 'MapSiteFinderPage' }
};

export function lookupPcArchetypeDispatch(archetypeId: string | undefined): PcArchetypeDispatchEntry | null {
  if (!archetypeId) return null;
  const key = archetypeId.trim().toLowerCase();
  return PC_ARCHETYPE_DISPATCH[key] ?? null;
}
