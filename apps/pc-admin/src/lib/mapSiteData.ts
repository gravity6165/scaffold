export type SiteStatus = 'normal' | 'warning' | 'offline';
export type SiteType = '核心站点' | '标准网点' | '无人驿站';
export type SpatialQueryMode = 'none' | 'circle' | 'corridor';

export interface SitePendingTask {
  id: string;
  title: string;
  priority: '高' | '中' | '低';
  dueText: string;
  assignee: string;
  done: boolean;
}

export interface MapSiteItem {
  id: string;
  code: string;
  name: string;
  districtId: string;
  districtName: string;
  siteType: SiteType;
  status: SiteStatus;
  lng: number;
  lat: number;
  address: string;
  manager: string;
  loadPct: number;
  dailyTasks: number;
  distanceKm: number;
  lastHeartbeat: string;
  pendingTasks: SitePendingTask[];
}

export interface ShenzhenDistrict {
  id: string;
  name: string;
  center: [number, number];
  svgPolygon: string;
  labelX: number;
  labelY: number;
}

export interface DistrictCluster {
  districtId: string;
  districtName: string;
  center: [number, number];
  total: number;
  abnormalCount: number;
  warningCount: number;
  offlineCount: number;
}

export interface MapFilterState {
  districtId: string;
  status: 'all' | SiteStatus;
  siteType: 'all' | SiteType;
  onlyPending: boolean;
  keyword: string;
  spatialMode: SpatialQueryMode;
}

export const SHENZHEN_CENTER: [number, number] = [114.0579, 22.5431];

export const SHENZHEN_BOUNDS = {
  minLng: 113.80,
  maxLng: 114.35,
  minLat: 22.46,
  maxLat: 22.79
};

export const SHENZHEN_DISTRICTS: ShenzhenDistrict[] = [
  {
    id: 'baoan',
    name: '宝安片区',
    center: [113.8831, 22.5733],
    svgPolygon: '60,120 285,95 315,245 255,340 120,355 55,260',
    labelX: 165,
    labelY: 225
  },
  {
    id: 'nanshan',
    name: '南山片区',
    center: [113.9304, 22.5289],
    svgPolygon: '135,360 320,255 435,280 420,455 265,505 150,455',
    labelX: 285,
    labelY: 385
  },
  {
    id: 'futian',
    name: '福田片区',
    center: [114.0557, 22.5415],
    svgPolygon: '430,260 615,245 640,420 555,465 425,450',
    labelX: 525,
    labelY: 355
  },
  {
    id: 'longgang',
    name: '龙岗片区',
    center: [114.2378, 22.6959],
    svgPolygon: '615,90 925,85 955,270 845,390 635,355 585,235',
    labelX: 775,
    labelY: 225
  }
];

export const SHENZHEN_CORRIDOR_PATH: [number, number][] = [
  [113.865, 22.565],
  [113.945, 22.540],
  [114.058, 22.543],
  [114.165, 22.615],
  [114.252, 22.712]
];

export const INITIAL_SHENZHEN_SITES: MapSiteItem[] = [
  {
    id: 'sz-ns-01',
    code: 'SZ-NS-001',
    name: '科技园南枢纽站',
    districtId: 'nanshan',
    districtName: '南山片区',
    siteType: '核心站点',
    status: 'normal',
    lng: 113.9445,
    lat: 22.5362,
    address: '深圳市南山区高新南一道18号',
    manager: '陈志远',
    loadPct: 74,
    dailyTasks: 1280,
    distanceKm: 1.2,
    lastHeartbeat: '15:58',
    pendingTasks: [
      { id: 't-ns-1', title: '日常设备巡检与温湿度核对', priority: '中', dueText: '今日 18:00', assignee: '陈志远', done: false }
    ]
  },
  {
    id: 'sz-ns-02',
    code: 'SZ-NS-002',
    name: '后海中心运营点',
    districtId: 'nanshan',
    districtName: '南山片区',
    siteType: '标准网点',
    status: 'warning',
    lng: 113.9398,
    lat: 22.5168,
    address: '深圳市南山区海德三道66号',
    manager: '林晓雯',
    loadPct: 93,
    dailyTasks: 960,
    distanceKm: 1.9,
    lastHeartbeat: '15:55',
    pendingTasks: [
      { id: 't-ns-2', title: '高负载通道分流复核', priority: '高', dueText: '今日 17:00', assignee: '林晓雯', done: false },
      { id: 't-ns-3', title: '备用电源状态核验', priority: '中', dueText: '明日 10:00', assignee: '周启明', done: false }
    ]
  },
  {
    id: 'sz-ns-03',
    code: 'SZ-NS-003',
    name: '蛇口港无人驿站',
    districtId: 'nanshan',
    districtName: '南山片区',
    siteType: '无人驿站',
    status: 'offline',
    lng: 113.9162,
    lat: 22.4915,
    address: '深圳市南山区望海路102号',
    manager: '赵俊杰',
    loadPct: 0,
    dailyTasks: 410,
    distanceKm: 3.4,
    lastHeartbeat: '15:18',
    pendingTasks: [
      { id: 't-ns-4', title: '网络心跳中断现场排查', priority: '高', dueText: '今日 16:30', assignee: '赵俊杰', done: false }
    ]
  },
  {
    id: 'sz-ns-04',
    code: 'SZ-NS-004',
    name: '西丽湖综合站点',
    districtId: 'nanshan',
    districtName: '南山片区',
    siteType: '标准网点',
    status: 'normal',
    lng: 113.9612,
    lat: 22.5831,
    address: '深圳市南山区留仙大道312号',
    manager: '黄嘉诚',
    loadPct: 58,
    dailyTasks: 720,
    distanceKm: 4.1,
    lastHeartbeat: '16:01',
    pendingTasks: []
  },
  {
    id: 'sz-ft-01',
    code: 'SZ-FT-001',
    name: '市民中心主站点',
    districtId: 'futian',
    districtName: '福田片区',
    siteType: '核心站点',
    status: 'normal',
    lng: 114.0579,
    lat: 22.5431,
    address: '深圳市福田区福中三路28号',
    manager: '吴思琪',
    loadPct: 78,
    dailyTasks: 1640,
    distanceKm: 0.6,
    lastHeartbeat: '16:02',
    pendingTasks: [
      { id: 't-ft-1', title: '晚高峰值班交接检查', priority: '低', dueText: '今日 18:30', assignee: '吴思琪', done: false }
    ]
  },
  {
    id: 'sz-ft-02',
    code: 'SZ-FT-002',
    name: '车公庙运营网点',
    districtId: 'futian',
    districtName: '福田片区',
    siteType: '标准网点',
    status: 'warning',
    lng: 114.0285,
    lat: 22.5342,
    address: '深圳市福田区深南大道6019号',
    manager: '郑宇航',
    loadPct: 91,
    dailyTasks: 1120,
    distanceKm: 1.5,
    lastHeartbeat: '15:59',
    pendingTasks: [
      { id: 't-ft-2', title: '排队超阈值应急调度', priority: '高', dueText: '今日 17:15', assignee: '郑宇航', done: false }
    ]
  },
  {
    id: 'sz-ft-03',
    code: 'SZ-FT-003',
    name: '华强北服务站点',
    districtId: 'futian',
    districtName: '福田片区',
    siteType: '核心站点',
    status: 'normal',
    lng: 114.0862,
    lat: 22.5468,
    address: '深圳市福田区华强北路204号',
    manager: '孙文博',
    loadPct: 69,
    dailyTasks: 1490,
    distanceKm: 2.3,
    lastHeartbeat: '16:00',
    pendingTasks: []
  },
  {
    id: 'sz-ft-04',
    code: 'SZ-FT-004',
    name: '梅林无人驿站',
    districtId: 'futian',
    districtName: '福田片区',
    siteType: '无人驿站',
    status: 'normal',
    lng: 114.0531,
    lat: 22.5692,
    address: '深圳市福田区中康路95号',
    manager: '许静怡',
    loadPct: 45,
    dailyTasks: 530,
    distanceKm: 2.8,
    lastHeartbeat: '16:01',
    pendingTasks: []
  },
  {
    id: 'sz-ba-01',
    code: 'SZ-BA-001',
    name: '宝安中心枢纽站',
    districtId: 'baoan',
    districtName: '宝安片区',
    siteType: '核心站点',
    status: 'normal',
    lng: 113.8842,
    lat: 22.5546,
    address: '深圳市宝安区新湖路88号',
    manager: '刘建国',
    loadPct: 64,
    dailyTasks: 1080,
    distanceKm: 5.4,
    lastHeartbeat: '16:00',
    pendingTasks: [
      { id: 't-ba-1', title: '周期性安全巡检登记', priority: '中', dueText: '明日 12:00', assignee: '刘建国', done: false }
    ]
  },
  {
    id: 'sz-ba-02',
    code: 'SZ-BA-002',
    name: '西乡大道运营点',
    districtId: 'baoan',
    districtName: '宝安片区',
    siteType: '标准网点',
    status: 'offline',
    lng: 113.8615,
    lat: 22.5824,
    address: '深圳市宝安区西乡大道216号',
    manager: '张明辉',
    loadPct: 0,
    dailyTasks: 390,
    distanceKm: 6.8,
    lastHeartbeat: '15:05',
    pendingTasks: [
      { id: 't-ba-2', title: '终端网关离线重启恢复', priority: '高', dueText: '今日 16:45', assignee: '张明辉', done: false }
    ]
  },
  {
    id: 'sz-ba-03',
    code: 'SZ-BA-003',
    name: '机场东无人驿站',
    districtId: 'baoan',
    districtName: '宝安片区',
    siteType: '无人驿站',
    status: 'normal',
    lng: 113.8295,
    lat: 22.6392,
    address: '深圳市宝安区航站四路15号',
    manager: '何佩珊',
    loadPct: 52,
    dailyTasks: 620,
    distanceKm: 9.2,
    lastHeartbeat: '15:59',
    pendingTasks: []
  },
  {
    id: 'sz-ba-04',
    code: 'SZ-BA-004',
    name: '新安服务网点',
    districtId: 'baoan',
    districtName: '宝安片区',
    siteType: '标准网点',
    status: 'warning',
    lng: 113.9035,
    lat: 22.5675,
    address: '深圳市宝安区创业二路77号',
    manager: '郭子豪',
    loadPct: 88,
    dailyTasks: 840,
    distanceKm: 4.9,
    lastHeartbeat: '15:56',
    pendingTasks: [
      { id: 't-ba-3', title: '耗材余量预警补充核查', priority: '中', dueText: '今日 19:00', assignee: '郭子豪', done: false }
    ]
  },
  {
    id: 'sz-lg-01',
    code: 'SZ-LG-001',
    name: '大运中心枢纽站',
    districtId: 'longgang',
    districtName: '龙岗片区',
    siteType: '核心站点',
    status: 'normal',
    lng: 114.2156,
    lat: 22.6924,
    address: '深圳市龙岗区龙翔大道3001号',
    manager: '杨景涛',
    loadPct: 62,
    dailyTasks: 1150,
    distanceKm: 11.4,
    lastHeartbeat: '16:01',
    pendingTasks: []
  },
  {
    id: 'sz-lg-02',
    code: 'SZ-LG-002',
    name: '坂田北运营点',
    districtId: 'longgang',
    districtName: '龙岗片区',
    siteType: '标准网点',
    status: 'warning',
    lng: 114.0695,
    lat: 22.6462,
    address: '深圳市龙岗区坂雪岗大道118号',
    manager: '罗欣怡',
    loadPct: 90,
    dailyTasks: 910,
    distanceKm: 7.3,
    lastHeartbeat: '15:57',
    pendingTasks: [
      { id: 't-lg-1', title: '晚间峰值异常波动复检', priority: '高', dueText: '今日 18:00', assignee: '罗欣怡', done: false }
    ]
  },
  {
    id: 'sz-lg-03',
    code: 'SZ-LG-003',
    name: '龙城广场站点',
    districtId: 'longgang',
    districtName: '龙岗片区',
    siteType: '核心站点',
    status: 'normal',
    lng: 114.2528,
    lat: 22.7185,
    address: '深圳市龙岗区龙岗大道3999号',
    manager: '谢明远',
    loadPct: 71,
    dailyTasks: 1320,
    distanceKm: 13.6,
    lastHeartbeat: '16:02',
    pendingTasks: [
      { id: 't-lg-2', title: '季度台账复核签字', priority: '低', dueText: '明日 16:00', assignee: '谢明远', done: false }
    ]
  },
  {
    id: 'sz-lg-04',
    code: 'SZ-LG-004',
    name: '布吉无人驿站',
    districtId: 'longgang',
    districtName: '龙岗片区',
    siteType: '无人驿站',
    status: 'offline',
    lng: 114.1225,
    lat: 22.6048,
    address: '深圳市龙岗区吉华路180号',
    manager: '马晨曦',
    loadPct: 0,
    dailyTasks: 360,
    distanceKm: 6.1,
    lastHeartbeat: '14:52',
    pendingTasks: [
      { id: 't-lg-3', title: '供电线路恢复与远程自检', priority: '高', dueText: '今日 17:30', assignee: '马晨曦', done: false }
    ]
  }
];

export function statusToLabel(status: SiteStatus): string {
  if (status === 'warning') return '告警';
  if (status === 'offline') return '离线';
  return '正常';
}

export function haversineKm(lng1: number, lat1: number, lng2: number, lat2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return 6371 * c;
}

function pointToSegmentDistanceKm(
  lng: number,
  lat: number,
  a: [number, number],
  b: [number, number]
): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return haversineKm(lng, lat, a[0], a[1]);
  }
  const t = Math.max(0, Math.min(1, ((lng - a[0]) * dx + (lat - a[1]) * dy) / lenSq));
  const projLng = a[0] + t * dx;
  const projLat = a[1] + t * dy;
  return haversineKm(lng, lat, projLng, projLat);
}

export function filterSitesInCircle(
  sites: MapSiteItem[],
  centerLng: number,
  centerLat: number,
  radiusKm: number
): MapSiteItem[] {
  return sites.filter((s) => haversineKm(s.lng, s.lat, centerLng, centerLat) <= radiusKm);
}

export function filterSitesAlongCorridor(
  sites: MapSiteItem[],
  corridor: [number, number][],
  bufferKm: number
): MapSiteItem[] {
  return sites.filter((s) => {
    for (let i = 0; i < corridor.length - 1; i += 1) {
      if (pointToSegmentDistanceKm(s.lng, s.lat, corridor[i], corridor[i + 1]) <= bufferKm) {
        return true;
      }
    }
    return false;
  });
}

export function filterMapSites(
  sites: MapSiteItem[],
  filters: MapFilterState,
  circleCenter: [number, number] = SHENZHEN_CENTER,
  circleRadiusKm = 6.5,
  corridorBufferKm = 3.2
): MapSiteItem[] {
  const kw = filters.keyword.trim().toLowerCase();
  let list = sites.filter((site) => {
    if (filters.districtId !== 'all' && site.districtId !== filters.districtId) {
      return false;
    }
    if (filters.status !== 'all' && site.status !== filters.status) {
      return false;
    }
    if (filters.siteType !== 'all' && site.siteType !== filters.siteType) {
      return false;
    }
    if (filters.onlyPending && site.pendingTasks.filter((t) => !t.done).length === 0) {
      return false;
    }
    if (kw) {
      const hay = `${site.name} ${site.code} ${site.districtName} ${site.address} ${site.manager}`.toLowerCase();
      if (!hay.includes(kw)) {
        return false;
      }
    }
    return true;
  });

  if (filters.spatialMode === 'circle') {
    list = filterSitesInCircle(list, circleCenter[0], circleCenter[1], circleRadiusKm);
  } else if (filters.spatialMode === 'corridor') {
    list = filterSitesAlongCorridor(list, SHENZHEN_CORRIDOR_PATH, corridorBufferKm);
  }
  return list;
}

export function computeDistrictClusters(sites: MapSiteItem[]): DistrictCluster[] {
  return SHENZHEN_DISTRICTS.map((dist) => {
    const members = sites.filter((s) => s.districtId === dist.id);
    const warningCount = members.filter((s) => s.status === 'warning').length;
    const offlineCount = members.filter((s) => s.status === 'offline').length;
    return {
      districtId: dist.id,
      districtName: dist.name,
      center: dist.center,
      total: members.length,
      abnormalCount: warningCount + offlineCount,
      warningCount,
      offlineCount
    };
  }).filter((c) => c.total > 0);
}

export function projectLngLat(
  lng: number,
  lat: number,
  width = 1000,
  height = 560,
  padding = 48
): { x: number; y: number } {
  const xRatio = (lng - SHENZHEN_BOUNDS.minLng) / (SHENZHEN_BOUNDS.maxLng - SHENZHEN_BOUNDS.minLng);
  const yRatio = (SHENZHEN_BOUNDS.maxLat - lat) / (SHENZHEN_BOUNDS.maxLat - SHENZHEN_BOUNDS.minLat);
  const x = padding + Math.max(0, Math.min(1, xRatio)) * (width - padding * 2);
  const y = padding + Math.max(0, Math.min(1, yRatio)) * (height - padding * 2);
  return { x, y };
}

export function getPcAmapConfig(): { key: string; securityCode: string } {
  const key = (process.env.NEXT_PUBLIC_AMAP_KEY || '').trim();
  const securityCode = (process.env.NEXT_PUBLIC_AMAP_SECURITY_CODE || '').trim();
  return { key, securityCode };
}

interface AMapWindow extends Window {
  _AMapSecurityConfig?: { securityJsCode?: string };
  AMap?: unknown;
}

export function loadAmapScript(key: string, securityCode: string, timeoutMs = 4000): Promise<unknown | null> {
  if (typeof window === 'undefined' || !key) {
    return Promise.resolve(null);
  }
  const win = window as AMapWindow;
  if (win.AMap) {
    return Promise.resolve(win.AMap);
  }
  if (securityCode) {
    win._AMapSecurityConfig = { securityJsCode: securityCode };
  }
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(null), timeoutMs);
    const existing = document.getElementById('amap-sdk-v2');
    if (existing) {
      existing.addEventListener('load', () => {
        window.clearTimeout(timer);
        resolve(win.AMap ?? null);
      });
      existing.addEventListener('error', () => {
        window.clearTimeout(timer);
        resolve(null);
      });
      return;
    }
    const script = document.createElement('script');
    script.id = 'amap-sdk-v2';
    script.async = true;
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(key)}`;
    script.onload = () => {
      window.clearTimeout(timer);
      resolve(win.AMap ?? null);
    };
    script.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    document.head.appendChild(script);
  });
}
