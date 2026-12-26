export interface QaCheckItem {
  id: string;
  module: string;
  title: string;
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
  manifestState: 'demo_factory_pc_qa_manifest_state',
  inbox: 'demo_factory_pc_qa_inbox',
  sessionActive: 'demo_factory_pc_qa_session_active',
  hudOffset: 'demo_factory_pc_qa_hud_offset'
};

export const QA_BUS_NAME = 'demo_factory_pc_qa_bus_v1';

export const QA_CHECKLIST_ITEMS: QaCheckItem[] = [
  {
    id: 'PC-01',
    module: '组织机构',
    title: '多级组织树新增与状态切换',
    route: '/org/',
    criteria: '新增节点后计数同步上升并自动写入审计日志',
    details: '打开组织机构页，新增门店节点并切换停用状态，确认表格和统计数字即时刷新。'
  },
  {
    id: 'PC-02',
    module: '菜单管理',
    title: '菜单注册表与侧边栏动态显隐',
    route: '/menus/',
    criteria: '切换任意菜单显隐后左侧导航实时响应',
    details: '在菜单管理页切换甘特排期显隐开关，确认左侧场景样板间菜单同步增减。'
  },
  {
    id: 'PC-03',
    module: '角色管理',
    title: '角色菜单绑定与权限隔离',
    route: '/roles/',
    criteria: '修改角色权限并切换顶部演示身份后导航严格按权限过滤',
    details: '编辑门店店长权限并切换顶部账号为苏晴，验证不可见菜单已被隐藏。'
  },
  {
    id: 'PC-04',
    module: '用户管理',
    title: '账号新建与用户详情侧边抽屉',
    route: '/users/',
    criteria: '新建账号绑定组织与角色，点击详情在右侧抽屉查看完整档案',
    details: '在用户管理页新增账号并打开右侧详情抽屉，核对所属组织、角色与状态。'
  },
  {
    id: 'PC-05',
    module: '审计日志',
    title: '全程自动留痕与筛选',
    route: '/audit/',
    criteria: '前述所有增删改操作均自动出现在审计日志顶部并支持按模块过滤',
    details: '进入审计日志页按模块筛选组织机构与角色管理，确认摘要与时间准确。'
  },
  {
    id: 'PC-06',
    module: '个人信息',
    title: '个人资料编辑与模拟改密',
    route: '/profile/',
    criteria: '保存资料或执行密码校验后顶部姓名同步更新并写入审计日志',
    details: '在个人信息页修改职位和手机号并保存，确认右上角身份与审计流同步。'
  },
  {
    id: 'PC-07',
    module: '场景样板间',
    title: '看板日历甘特时间轴四视图可用',
    route: '/templates/kanban/',
    criteria: '四类场景样板间可正常交互且不污染系统底座主菜单',
    details: '依次检查看板流转、排班日历、甘特排期与版本时间轴切换。'
  },
  {
    id: 'PC-08',
    module: '样式总览与原型画廊',
    title: '业务类型样式总览与六大原型样板',
    route: '/',
    criteria: '首页按五大业务类型展示全部入口且主从表单、向导、详情、分栏与结果异常样板均可交互',
    details: '从首页业务类型样式总览依次进入主从表单、分步向导、高级详情、分栏速览、结果异常与样式图鉴核验。'
  }
];
