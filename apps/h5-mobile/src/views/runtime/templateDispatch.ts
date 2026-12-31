export type H5RuntimeMode =
  | 'workspace'
  | 'list'
  | 'detail'
  | 'form'
  | 'approval'
  | 'messages'
  | 'todo'
  | 'profile'
  | 'result';

export interface H5TemplateDispatchEntry {
  mode: H5RuntimeMode;
  tier: 'canonical' | 'alias';
  capability: string;
}

export const H5_TEMPLATE_DISPATCH: Record<string, H5TemplateDispatchEntry> = {
  'TPL-01': { mode: 'workspace', tier: 'alias', capability: 'auth-login' },
  'TPL-02': { mode: 'workspace', tier: 'alias', capability: 'auth-otp' },
  'TPL-03': { mode: 'workspace', tier: 'alias', capability: 'org-workspace-switch' },
  'TPL-04': { mode: 'workspace', tier: 'canonical', capability: 'app-launcher' },
  'TPL-05': { mode: 'workspace', tier: 'alias', capability: 'ops-portal' },
  'TPL-06': { mode: 'profile', tier: 'canonical', capability: 'profile-center' },
  'TPL-07': { mode: 'messages', tier: 'alias', capability: 'im-conversation-list' },
  'TPL-08': { mode: 'messages', tier: 'alias', capability: 'im-chat-room' },
  'TPL-09': { mode: 'messages', tier: 'canonical', capability: 'notification-center' },
  'TPL-10': { mode: 'todo', tier: 'canonical', capability: 'todo-task-list' },
  'TPL-11': { mode: 'list', tier: 'alias', capability: 'search-hub' },
  'TPL-12': { mode: 'list', tier: 'alias', capability: 'search-results' },
  'TPL-13': { mode: 'detail', tier: 'canonical', capability: 'document-flow-detail' },
  'TPL-14': { mode: 'approval', tier: 'canonical', capability: 'approval-decision' },
  'TPL-15': { mode: 'detail', tier: 'alias', capability: 'entity-360' },
  'TPL-16': { mode: 'detail', tier: 'alias', capability: 'rich-article-reader' },
  'TPL-17': { mode: 'form', tier: 'canonical', capability: 'basic-entry-form' },
  'TPL-18': { mode: 'list', tier: 'alias', capability: 'flat-entity-picker' },
  'TPL-19': { mode: 'form', tier: 'alias', capability: 'line-item-subtable-form' },
  'TPL-20': { mode: 'form', tier: 'alias', capability: 'photo-album-picker' },
  'TPL-21': { mode: 'result', tier: 'canonical', capability: 'operation-result' },
  'TPL-22': { mode: 'result', tier: 'alias', capability: 'system-exception-recovery' },
  'TPL-23': { mode: 'messages', tier: 'alias', capability: 'chat-group-settings' },
  'TPL-24': { mode: 'list', tier: 'alias', capability: 'dual-column-category' },
  'TPL-25': { mode: 'list', tier: 'alias', capability: 'az-directory' },
  'TPL-26': { mode: 'list', tier: 'alias', capability: 'masonry-media-feed' },
  'TPL-27': { mode: 'list', tier: 'canonical', capability: 'frozen-column-table' },
  'TPL-28': { mode: 'list', tier: 'alias', capability: 'org-tree-picker' },
  'TPL-29': { mode: 'form', tier: 'alias', capability: 'multi-tab-subtable-form' },
  'TPL-30': { mode: 'form', tier: 'alias', capability: 'step-wizard' },
  'TPL-31': { mode: 'form', tier: 'alias', capability: 'assessment-questionnaire' },
  'TPL-32': { mode: 'list', tier: 'alias', capability: 'schedule-calendar' },
  'TPL-33': { mode: 'list', tier: 'alias', capability: 'file-drive' },
  'TPL-34': { mode: 'detail', tier: 'alias', capability: 'file-preview' },
  'TPL-35': { mode: 'profile', tier: 'alias', capability: 'hierarchical-settings' },
  'TPL-36': { mode: 'form', tier: 'alias', capability: 'device-scan' },
  'TPL-37': { mode: 'form', tier: 'alias', capability: 'batch-scan-split' },
  'TPL-38': { mode: 'form', tier: 'alias', capability: 'field-checkin' },
  'TPL-39': { mode: 'form', tier: 'alias', capability: 'photo-evidence' },
  'TPL-40': { mode: 'workspace', tier: 'alias', capability: 'analytics-dashboard' },
  'TPL-41': { mode: 'form', tier: 'alias', capability: 'cashier-checkout' },
  'TPL-42': { mode: 'detail', tier: 'alias', capability: 'plan-entitlements' },
  'TPL-43': { mode: 'detail', tier: 'alias', capability: 'digital-voucher-pass' },
  'TPL-44': { mode: 'messages', tier: 'alias', capability: 'av-meeting-call' },
  'TPL-48': { mode: 'list', tier: 'canonical', capability: 'map-site-finder' },
  'TPL-49': { mode: 'list', tier: 'alias', capability: 'map-site-list' }
};

export function lookupH5TemplateDispatch(templateId: string | undefined): H5TemplateDispatchEntry | null {
  if (!templateId) return null;
  const key = templateId.trim().toUpperCase();
  return H5_TEMPLATE_DISPATCH[key] ?? null;
}

export function resolveH5ModeByCapability(capability: string | undefined): H5RuntimeMode | null {
  if (!capability) return null;
  const cap = capability.trim().toLowerCase();
  for (const entry of Object.values(H5_TEMPLATE_DISPATCH)) {
    if (entry.capability === cap) return entry.mode;
  }
  return null;
}
