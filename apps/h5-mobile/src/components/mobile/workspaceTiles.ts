export type WorkspaceTileTarget =
  | 'inbox'
  | 'insights'
  | 'profile'
  | 'workflow-form'
  | 'outbound-form'
  | 'wizard-form'
  | 'frozen-table'
  | 'single-scan'
  | 'capture'
  | 'checkin'
  | 'entity'
  | 'digital-pass';

export type WorkspaceTilePalette = 'blue' | 'teal' | 'amber' | 'coral' | 'indigo' | 'violet';

export interface WorkspaceTileItem {
  key: string;
  label: string;
  target: WorkspaceTileTarget;
  palette: WorkspaceTilePalette;
  badgeTone?: 'danger' | 'indigo';
  testId?: string;
}

export interface WorkspaceTileGroup {
  id: string;
  title: string;
  meta: string;
  tiles: WorkspaceTileItem[];
}

export const WORKSPACE_TILE_GROUPS: WorkspaceTileGroup[] = [
  {
    id: 'core',
    title: '核心办公',
    meta: '流程台账',
    tiles: [
      { key: 'inbox', label: '待办审批', target: 'inbox', palette: 'blue', badgeTone: 'danger', testId: 'h5-quick-inbox' },
      { key: 'workflow-form', label: '审批申请', target: 'workflow-form', palette: 'indigo', testId: 'h5-quick-workflow-form' },
      { key: 'frozen-table', label: '单据台账', target: 'frozen-table', palette: 'teal', badgeTone: 'indigo', testId: 'h5-quick-frozen-table' },
      { key: 'outbound-form', label: '明细申报', target: 'outbound-form', palette: 'amber', testId: 'h5-quick-outbound-form' }
    ]
  },
  {
    id: 'field-service',
    title: '现场与服务',
    meta: '7项应用',
    tiles: [
      { key: 'wizard-form', label: '向导填报', target: 'wizard-form', palette: 'violet', testId: 'h5-quick-wizard-form' },
      { key: 'single-scan', label: '现场扫码', target: 'single-scan', palette: 'coral', testId: 'h5-quick-single-scan' },
      { key: 'capture', label: '现场采集', target: 'capture', palette: 'teal', testId: 'h5-quick-capture' },
      { key: 'checkin', label: '外勤打卡', target: 'checkin', palette: 'blue', testId: 'h5-quick-checkin' },
      { key: 'entity', label: '移动档案', target: 'entity', palette: 'indigo', testId: 'h5-quick-entity' },
      { key: 'insights', label: '经营速览', target: 'insights', palette: 'amber', testId: 'h5-quick-insights' },
      { key: 'digital-pass', label: '数字凭证', target: 'digital-pass', palette: 'coral', testId: 'h5-quick-digital-pass' }
    ]
  }
];
