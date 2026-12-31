export type H5MapSiteStatus = 'normal' | 'warning' | 'offline';

export type H5MapSiteCategory = '核心站点' | '标准网点' | '巡检节点';

export type H5DistrictId = 'all' | 'nanshan' | 'futian' | 'baoan' | 'longgang';

export type H5MapSortMode = 'distance' | 'abnormal' | 'load';

export interface H5MapDistrict {
  id: Exclude<H5DistrictId, 'all'>;
  name: string;
  shortName: string;
  center: [number, number];
  polygon: Array<[number, number]>;
}

export interface H5MapSiteTask {
  id: string;
  title: string;
  priority: '高' | '中' | '低';
  dueText: string;
  done: boolean;
}

export interface H5MapSite {
  id: string;
  code: string;
  name: string;
  districtId: Exclude<H5DistrictId, 'all'>;
  districtName: string;
  category: H5MapSiteCategory;
  status: H5MapSiteStatus;
  lng: number;
  lat: number;
  address: string;
  distanceKm: number;
  loadRate: number;
  dailyVolume: number;
  offlineMinutes: number;
  lastHeartbeat: string;
  ownerName: string;
  ownerPhone: string;
  tasks: H5MapSiteTask[];
}

export interface H5DistrictCluster {
  districtId: Exclude<H5DistrictId, 'all'>;
  name: string;
  shortName: string;
  center: [number, number];
  total: number;
  abnormal: number;
}

export const H5_SHENZHEN_CENTER: [number, number] = [114.0579, 22.5431];

export const H5_USER_LOCATION: [number, number] = [114.032, 22.536];

export const H5_SHENZHEN_BOUNDS = {
  minLng: 113.78,
  maxLng: 114.35,
  minLat: 22.46,
  maxLat: 22.82
};

export const H5_DISTRICTS: H5MapDistrict[] = [
  {
    id: 'baoan',
    name: '宝安片区',
    shortName: '宝安',
    center: [113.8831, 22.5836],
    polygon: [
      [113.79, 22.56],
      [113.86, 22.76],
      [113.97, 22.75],
      [113.96, 22.58],
      [113.88, 22.54]
    ]
  },
  {
    id: 'nanshan',
    name: '南山片区',
    shortName: '南山',
    center: [113.9304, 22.5329],
    polygon: [
      [113.88, 22.54],
      [113.96, 22.58],
      [114.01, 22.57],
      [114.0, 22.49],
      [113.9, 22.48]
    ]
  },
  {
    id: 'futian',
    name: '福田片区',
    shortName: '福田',
    center: [114.0557, 22.5224],
    polygon: [
      [114.01, 22.57],
      [114.11, 22.58],
      [114.12, 22.51],
      [114.0, 22.5]
    ]
  },
  {
    id: 'longgang',
    name: '龙岗片区',
    shortName: '龙岗',
    center: [114.2478, 22.7209],
    polygon: [
      [114.12, 22.61],
      [114.23, 22.79],
      [114.34, 22.77],
      [114.32, 22.62],
      [114.16, 22.57]
    ]
  }
];

export const H5_INITIAL_SITES: H5MapSite[] = [
  {
    id: 'sz-ns-01',
    code: 'SZ-NS-001',
    name: '科技园北区中心站',
    districtId: 'nanshan',
    districtName: '南山片区',
    category: '核心站点',
    status: 'normal',
    lng: 113.9462,
    lat: 22.5486,
    address: '南山区高新中二道 18 号',
    distanceKm: 1.4,
    loadRate: 76,
    dailyVolume: 1240,
    offlineMinutes: 0,
    lastHeartbeat: '15:02',
    ownerName: '陈志远',
    ownerPhone: '138-0013-2001',
    tasks: [
      { id: 'ht-ns-1', title: '例行安全巡检与铭牌复核', priority: '中', dueText: '今日 18:00', done: false }
    ]
  },
  {
    id: 'sz-ns-02',
    code: 'SZ-NS-002',
    name: '后海滨海服务点',
    districtId: 'nanshan',
    districtName: '南山片区',
    category: '标准网点',
    status: 'warning',
    lng: 113.9388,
    lat: 22.5172,
    address: '南山区海德三道 66 号',
    distanceKm: 2.3,
    loadRate: 91,
    dailyVolume: 860,
    offlineMinutes: 0,
    lastHeartbeat: '15:00',
    ownerName: '林嘉琪',
    ownerPhone: '138-0013-2002',
    tasks: [
      { id: 'ht-ns-2', title: '排查温控告警并核验日志', priority: '高', dueText: '今日 16:30', done: false },
      { id: 'ht-ns-3', title: '备件箱库存盘点', priority: '低', dueText: '明日 11:00', done: true }
    ]
  },
  {
    id: 'sz-ns-03',
    code: 'SZ-NS-003',
    name: '前海枢纽联勤点',
    districtId: 'nanshan',
    districtName: '南山片区',
    category: '核心站点',
    status: 'normal',
    lng: 113.8985,
    lat: 22.5251,
    address: '南山区听海大道 5022 号',
    distanceKm: 3.1,
    loadRate: 64,
    dailyVolume: 1090,
    offlineMinutes: 0,
    lastHeartbeat: '15:01',
    ownerName: '周明轩',
    ownerPhone: '138-0013-2003',
    tasks: [
      { id: 'ht-ns-4', title: '月度接入参数校准', priority: '中', dueText: '明日 14:00', done: false }
    ]
  },
  {
    id: 'sz-ns-04',
    code: 'SZ-NS-004',
    name: '西丽留仙洞巡检站',
    districtId: 'nanshan',
    districtName: '南山片区',
    category: '巡检节点',
    status: 'offline',
    lng: 113.9491,
    lat: 22.5788,
    address: '南山区留仙大道 3308 号',
    distanceKm: 4.8,
    loadRate: 0,
    dailyVolume: 410,
    offlineMinutes: 28,
    lastHeartbeat: '14:34',
    ownerName: '许若彤',
    ownerPhone: '138-0013-2004',
    tasks: [
      { id: 'ht-ns-5', title: '现场恢复网关通信与供电', priority: '高', dueText: '今日 16:00', done: false }
    ]
  },
  {
    id: 'sz-ft-01',
    code: 'SZ-FT-001',
    name: '市民中心综合站',
    districtId: 'futian',
    districtName: '福田片区',
    category: '核心站点',
    status: 'normal',
    lng: 114.0596,
    lat: 22.5435,
    address: '福田区福中三路 2003 号',
    distanceKm: 0.9,
    loadRate: 72,
    dailyVolume: 1580,
    offlineMinutes: 0,
    lastHeartbeat: '15:02',
    ownerName: '郑宇航',
    ownerPhone: '138-0013-2005',
    tasks: [
      { id: 'ht-ft-1', title: '高峰时段运行指标复核', priority: '中', dueText: '今日 19:00', done: false }
    ]
  },
  {
    id: 'sz-ft-02',
    code: 'SZ-FT-002',
    name: '车公庙东翼网点',
    districtId: 'futian',
    districtName: '福田片区',
    category: '标准网点',
    status: 'warning',
    lng: 114.0278,
    lat: 22.5356,
    address: '福田区泰然四路 29 号',
    distanceKm: 0.5,
    loadRate: 89,
    dailyVolume: 940,
    offlineMinutes: 0,
    lastHeartbeat: '15:01',
    ownerName: '何思颖',
    ownerPhone: '138-0013-2006',
    tasks: [
      { id: 'ht-ft-2', title: '处理负载预警并分流工单', priority: '高', dueText: '今日 16:45', done: false }
    ]
  },
  {
    id: 'sz-ft-03',
    code: 'SZ-FT-003',
    name: '华强北调度节点',
    districtId: 'futian',
    districtName: '福田片区',
    category: '巡检节点',
    status: 'normal',
    lng: 114.0865,
    lat: 22.5452,
    address: '福田区振华路 109 号',
    distanceKm: 2.1,
    loadRate: 58,
    dailyVolume: 720,
    offlineMinutes: 0,
    lastHeartbeat: '15:02',
    ownerName: '吴景天',
    ownerPhone: '138-0013-2007',
    tasks: []
  },
  {
    id: 'sz-ft-04',
    code: 'SZ-FT-004',
    name: '福田保税区南门点',
    districtId: 'futian',
    districtName: '福田片区',
    category: '标准网点',
    status: 'offline',
    lng: 114.0512,
    lat: 22.5078,
    address: '福田区市花路 15 号',
    distanceKm: 2.9,
    loadRate: 0,
    dailyVolume: 510,
    offlineMinutes: 42,
    lastHeartbeat: '14:20',
    ownerName: '宋知微',
    ownerPhone: '138-0013-2008',
    tasks: [
      { id: 'ht-ft-3', title: '核查离线原因并更换采集模块', priority: '高', dueText: '今日 17:00', done: false }
    ]
  },
  {
    id: 'sz-ba-01',
    code: 'SZ-BA-001',
    name: '宝安中心运营站',
    districtId: 'baoan',
    districtName: '宝安片区',
    category: '核心站点',
    status: 'normal',
    lng: 113.8835,
    lat: 22.5554,
    address: '宝安区新湖路 99 号',
    distanceKm: 5.4,
    loadRate: 69,
    dailyVolume: 1180,
    offlineMinutes: 0,
    lastHeartbeat: '15:01',
    ownerName: '邓博文',
    ownerPhone: '138-0013-2009',
    tasks: [
      { id: 'ht-ba-1', title: '例行环境与消防设施检查', priority: '中', dueText: '明日 10:30', done: false }
    ]
  },
  {
    id: 'sz-ba-02',
    code: 'SZ-BA-002',
    name: '西乡大道服务网点',
    districtId: 'baoan',
    districtName: '宝安片区',
    category: '标准网点',
    status: 'warning',
    lng: 113.8648,
    lat: 22.5782,
    address: '宝安区西乡大道 288 号',
    distanceKm: 6.7,
    loadRate: 87,
    dailyVolume: 780,
    offlineMinutes: 0,
    lastHeartbeat: '14:59',
    ownerName: '唐艺涵',
    ownerPhone: '138-0013-2010',
    tasks: [
      { id: 'ht-ba-2', title: '现场处理电压波动告警', priority: '高', dueText: '今日 17:15', done: false }
    ]
  },
  {
    id: 'sz-ba-03',
    code: 'SZ-BA-003',
    name: '机场东物流巡检点',
    districtId: 'baoan',
    districtName: '宝安片区',
    category: '巡检节点',
    status: 'normal',
    lng: 113.8226,
    lat: 22.6468,
    address: '宝安区航站四路 12 号',
    distanceKm: 9.8,
    loadRate: 53,
    dailyVolume: 640,
    offlineMinutes: 0,
    lastHeartbeat: '15:00',
    ownerName: '曹峻熙',
    ownerPhone: '138-0013-2011',
    tasks: []
  },
  {
    id: 'sz-ba-04',
    code: 'SZ-BA-004',
    name: '沙井北片区节点',
    districtId: 'baoan',
    districtName: '宝安片区',
    category: '巡检节点',
    status: 'normal',
    lng: 113.8415,
    lat: 22.7245,
    address: '宝安区创新路 78 号',
    distanceKm: 13.2,
    loadRate: 48,
    dailyVolume: 520,
    offlineMinutes: 0,
    lastHeartbeat: '14:58',
    ownerName: '方清妍',
    ownerPhone: '138-0013-2012',
    tasks: []
  },
  {
    id: 'sz-lg-01',
    code: 'SZ-LG-001',
    name: '大运中心综合站',
    districtId: 'longgang',
    districtName: '龙岗片区',
    category: '核心站点',
    status: 'normal',
    lng: 114.2154,
    lat: 22.6951,
    address: '龙岗区龙翔大道 3001 号',
    distanceKm: 11.6,
    loadRate: 71,
    dailyVolume: 1120,
    offlineMinutes: 0,
    lastHeartbeat: '15:02',
    ownerName: '梁嘉豪',
    ownerPhone: '138-0013-2013',
    tasks: [
      { id: 'ht-lg-1', title: '季度巡检归档核对', priority: '低', dueText: '明日 16:00', done: false }
    ]
  },
  {
    id: 'sz-lg-02',
    code: 'SZ-LG-002',
    name: '坂田北枢纽网点',
    districtId: 'longgang',
    districtName: '龙岗片区',
    category: '标准网点',
    status: 'warning',
    lng: 114.0695,
    lat: 22.6378,
    address: '龙岗区贝尔路 88 号',
    distanceKm: 7.4,
    loadRate: 85,
    dailyVolume: 830,
    offlineMinutes: 0,
    lastHeartbeat: '15:00',
    ownerName: '彭婉宁',
    ownerPhone: '138-0013-2014',
    tasks: [
      { id: 'ht-lg-2', title: '复检告警传感器并更新记录', priority: '高', dueText: '今日 18:00', done: false }
    ]
  },
  {
    id: 'sz-lg-03',
    code: 'SZ-LG-003',
    name: '龙城广场核心站',
    districtId: 'longgang',
    districtName: '龙岗片区',
    category: '核心站点',
    status: 'normal',
    lng: 114.2528,
    lat: 22.7218,
    address: '龙岗区龙城大道 96 号',
    distanceKm: 14.5,
    loadRate: 62,
    dailyVolume: 960,
    offlineMinutes: 0,
    lastHeartbeat: '15:01',
    ownerName: '夏知行',
    ownerPhone: '138-0013-2015',
    tasks: []
  },
  {
    id: 'sz-lg-04',
    code: 'SZ-LG-004',
    name: '横岗东翼巡检站',
    districtId: 'longgang',
    districtName: '龙岗片区',
    category: '巡检节点',
    status: 'offline',
    lng: 114.2122,
    lat: 22.6486,
    address: '龙岗区松柏路 140 号',
    distanceKm: 10.9,
    loadRate: 0,
    dailyVolume: 390,
    offlineMinutes: 35,
    lastHeartbeat: '14:27',
    ownerName: '马晨曦',
    ownerPhone: '138-0013-2016',
    tasks: [
      { id: 'ht-lg-3', title: '供电线路恢复与远程自检', priority: '高', dueText: '今日 17:30', done: false }
    ]
  }
];

export function h5StatusLabel(status: H5MapSiteStatus): string {
  if (status === 'normal') return '正常';
  if (status === 'warning') return '告警';
  return '离线';
}

export function h5ProjectLngLat(lng: number, lat: number, width: number, height: number): { x: number; y: number } {
  const padX = width * 0.08;
  const padY = height * 0.12;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;
  const xRatio = (lng - H5_SHENZHEN_BOUNDS.minLng) / (H5_SHENZHEN_BOUNDS.maxLng - H5_SHENZHEN_BOUNDS.minLng);
  const yRatio = (H5_SHENZHEN_BOUNDS.maxLat - lat) / (H5_SHENZHEN_BOUNDS.maxLat - H5_SHENZHEN_BOUNDS.minLat);
  return {
    x: padX + Math.max(0, Math.min(1, xRatio)) * usableW,
    y: padY + Math.max(0, Math.min(1, yRatio)) * usableH
  };
}

export function h5HaversineKm(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function filterAndSortH5Sites(
  sites: H5MapSite[],
  params: {
    districtId: H5DistrictId;
    status: 'all' | H5MapSiteStatus;
    category: 'all' | H5MapSiteCategory;
    keyword: string;
    circleOnly: boolean;
    sortMode: H5MapSortMode;
  }
): H5MapSite[] {
  const q = params.keyword.trim().toLowerCase();
  const filtered = sites.filter((site) => {
    if (params.districtId !== 'all' && site.districtId !== params.districtId) return false;
    if (params.status !== 'all' && site.status !== params.status) return false;
    if (params.category !== 'all' && site.category !== params.category) return false;
    if (params.circleOnly && h5HaversineKm(H5_USER_LOCATION, [site.lng, site.lat]) > 6) return false;
    if (!q) return true;
    return (
      site.name.toLowerCase().includes(q) ||
      site.code.toLowerCase().includes(q) ||
      site.districtName.toLowerCase().includes(q) ||
      site.address.toLowerCase().includes(q)
    );
  });

  const severityRank: Record<H5MapSiteStatus, number> = {
    offline: 0,
    warning: 1,
    normal: 2
  };

  return [...filtered].sort((a, b) => {
    if (params.sortMode === 'abnormal') {
      const diff = severityRank[a.status] - severityRank[b.status];
      if (diff !== 0) return diff;
      return a.distanceKm - b.distanceKm;
    }
    if (params.sortMode === 'load') {
      return b.loadRate - a.loadRate;
    }
    return a.distanceKm - b.distanceKm;
  });
}

export function computeH5DistrictClusters(sites: H5MapSite[]): H5DistrictCluster[] {
  return H5_DISTRICTS.map((district) => {
    const matched = sites.filter((site) => site.districtId === district.id);
    const abnormal = matched.filter((site) => site.status !== 'normal').length;
    return {
      districtId: district.id,
      name: district.name,
      shortName: district.shortName,
      center: district.center,
      total: matched.length,
      abnormal
    };
  }).filter((cluster) => cluster.total > 0);
}

export function getH5AmapConfig(): { key: string; securityCode: string } {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  return {
    key: (env.VITE_AMAP_KEY || '').trim(),
    securityCode: (env.VITE_AMAP_SECURITY_CODE || '').trim()
  };
}

let h5AmapLoaderPromise: Promise<unknown | null> | null = null;

export function loadH5AmapScript(key: string, securityCode: string): Promise<unknown | null> {
  if (typeof window === 'undefined' || !key) {
    return Promise.resolve(null);
  }
  const win = window as unknown as {
    AMap?: unknown;
    _AMapSecurityConfig?: { securityJsCode: string };
  };
  if (win.AMap) {
    return Promise.resolve(win.AMap);
  }
  if (h5AmapLoaderPromise) {
    return h5AmapLoaderPromise;
  }
  if (securityCode) {
    win._AMapSecurityConfig = { securityJsCode: securityCode };
  }
  h5AmapLoaderPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(key)}`;
    script.async = true;
    const timer = window.setTimeout(() => resolve(null), 4500);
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
  return h5AmapLoaderPromise;
}
