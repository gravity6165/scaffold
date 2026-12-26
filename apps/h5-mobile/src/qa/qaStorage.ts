export interface QaCheckItem {
  id: string;
  module: string;
  title: string;
  portal: 'staff' | 'client';
  route: string;
  criteria: string;
  details: string;
}

export interface QaItemState {
  status: 'pending' | 'pass' | 'fail' | 'defer';
  comment?: string;
  updatedAt?: string;
}

export interface QaSpotIssue {
  id: string;
  route: string;
  severity: 'blocker' | 'next-batch';
  note: string;
  createdAt: string;
}

export const QA_STORAGE_KEYS = {
  manifestState: 'demo_factory_h5_qa_manifest_state',
  inbox: 'demo_factory_h5_qa_inbox',
  sessionActive: 'demo_factory_h5_qa_session_active',
  hudOffset: 'demo_factory_h5_qa_hud_offset'
};

export const QA_BUS_NAME = 'demo_factory_h5_qa_bus_v1';

export const QA_CHECKLIST_ITEMS: QaCheckItem[] = [
  {
    id: 'H5-01',
    module: '员工工作台',
    title: '员工端双表面与通用列表详情钻取',
    portal: 'staff',
    route: '/',
    criteria: '桌面端呈现在标准机框内且点击任意事项卡片可打开完整移动详情页与进度时间线',
    details: '确认员工端采用蓝白高效主题，切换组织与账号后页面即时联动，点击通用审批列表卡片进入详情页核对明细与进度。'
  },
  {
    id: 'H5-02',
    module: '直达与多行表单',
    title: '快捷提报与多行表单零底栏遮挡',
    portal: 'staff',
    route: '/',
    criteria: '支持单行快捷提报与多行明细动态增删实时汇总，提交后写入动态且底部按钮不遮挡表单末行',
    details: '打开快捷提报与多行表单并提交，确认列表新增记录、动态留痕与详情时间线准确。'
  },
  {
    id: 'H5-03',
    module: '双端联动与资料',
    title: '客户端预览切换与资料保存重置',
    portal: 'client',
    route: '/',
    criteria: '点击员工卡片内客户端预览入口平滑切换至暖色客户端界面，支持个人资料保存与重置还原',
    details: '验证客户端采用暖色通用壳且包含会员卡片与资料维护，切换回员工端核验资料保存与重置数据。'
  }
];
