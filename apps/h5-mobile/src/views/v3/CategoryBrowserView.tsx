import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  BookOpen,
  Calendar,
  Car,
  ChevronRight,
  ClipboardList,
  Database,
  FileText,
  FolderOpen,
  Megaphone,
  Search,
  Server,
  ShieldCheck,
  Stamp,
  UserCheck,
  Users
} from 'lucide-react';
import { MobileNavBar, useMobileToast } from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

type IconKey =
  | 'calendar'
  | 'file'
  | 'stamp'
  | 'visitor'
  | 'announce'
  | 'car'
  | 'clipboard'
  | 'folder'
  | 'users'
  | 'shield'
  | 'database'
  | 'server'
  | 'book';

interface QuickServiceItem {
  id: string;
  label: string;
  icon: IconKey;
}

interface CatalogRowItem {
  id: string;
  title: string;
  code: string;
  refs: number;
  icon: IconKey;
}

interface CategorySection {
  id: string;
  label: string;
  totalCount: number;
  services: QuickServiceItem[];
  catalogRows: CatalogRowItem[];
}

const CATEGORY_SECTIONS: CategorySection[] = [
  {
    id: 'admin',
    label: '行政协同',
    totalCount: 12,
    services: [
      { id: 's1', label: '会议预约', icon: 'calendar' },
      { id: 's2', label: '公文流转', icon: 'file' },
      { id: 's3', label: '印章申请', icon: 'stamp' },
      { id: 's4', label: '访客登记', icon: 'visitor' },
      { id: 's5', label: '公告发布', icon: 'announce' },
      { id: 's6', label: '用车调度', icon: 'car' }
    ],
    catalogRows: [
      { id: 'r1', title: '办公空间申请表', code: 'ADM-01', refs: 32, icon: 'clipboard' },
      { id: 'r2', title: '差旅规范指引手册', code: 'ADM-02', refs: 18, icon: 'book' },
      { id: 'r3', title: '跨部门协作工单', code: 'ADM-03', refs: 64, icon: 'file' },
      { id: 'r4', title: '标准资产领用目录', code: 'ADM-04', refs: 27, icon: 'folder' }
    ]
  },
  {
    id: 'project',
    label: '项目治理',
    totalCount: 9,
    services: [
      { id: 'p1', label: '立项申报', icon: 'clipboard' },
      { id: 'p2', label: '里程碑评审', icon: 'calendar' },
      { id: 'p3', label: '风险登记', icon: 'shield' },
      { id: 'p4', label: '变更控制', icon: 'file' },
      { id: 'p5', label: '周报汇总', icon: 'book' },
      { id: 'p6', label: '结项归档', icon: 'folder' }
    ],
    catalogRows: [
      { id: 'pr1', title: '二期项目立项模板', code: 'PRJ-01', refs: 45, icon: 'file' },
      { id: 'pr2', title: '阶段评审检查清单', code: 'PRJ-02', refs: 29, icon: 'clipboard' },
      { id: 'pr3', title: '资源排期统筹表', code: 'PRJ-03', refs: 19, icon: 'calendar' },
      { id: 'pr4', title: '交付验收标准文档', code: 'PRJ-04', refs: 51, icon: 'book' }
    ]
  },
  {
    id: 'finance',
    label: '财务管理',
    totalCount: 8,
    services: [
      { id: 'f1', label: '费用报销', icon: 'file' },
      { id: 'f2', label: '预算调整', icon: 'clipboard' },
      { id: 'f3', label: '对账核查', icon: 'shield' },
      { id: 'f4', label: '发票归档', icon: 'folder' },
      { id: 'f5', label: '付款审批', icon: 'stamp' },
      { id: 'f6', label: '月度报表', icon: 'database' }
    ],
    catalogRows: [
      { id: 'fr1', title: '差旅费报销规范', code: 'FIN-01', refs: 72, icon: 'book' },
      { id: 'fr2', title: '季度预算编制指引', code: 'FIN-02', refs: 31, icon: 'file' },
      { id: 'fr3', title: '采购付款审批清单', code: 'FIN-03', refs: 24, icon: 'clipboard' },
      { id: 'fr4', title: '凭证归档命名规则', code: 'FIN-04', refs: 15, icon: 'folder' }
    ]
  },
  {
    id: 'hr',
    label: '人力资源',
    totalCount: 10,
    services: [
      { id: 'h1', label: '入职指引', icon: 'visitor' },
      { id: 'h2', label: '考勤排班', icon: 'calendar' },
      { id: 'h3', label: '假期申请', icon: 'clipboard' },
      { id: 'h4', label: '培训课程', icon: 'book' },
      { id: 'h5', label: '证明开具', icon: 'stamp' },
      { id: 'h6', label: '团队架构', icon: 'users' }
    ],
    catalogRows: [
      { id: 'hr1', title: '新员工入职手册', code: 'HRM-01', refs: 58, icon: 'book' },
      { id: 'hr2', title: '绩效评估参考表', code: 'HRM-02', refs: 36, icon: 'clipboard' },
      { id: 'hr3', title: '调休与请假流程', code: 'HRM-03', refs: 44, icon: 'file' },
      { id: 'hr4', title: '内部转岗申请单', code: 'HRM-04', refs: 12, icon: 'users' }
    ]
  },
  {
    id: 'assets',
    label: '资产设备',
    totalCount: 7,
    services: [
      { id: 'a1', label: '设备申领', icon: 'clipboard' },
      { id: 'a2', label: '维修报障', icon: 'server' },
      { id: 'a3', label: '盘点核查', icon: 'shield' },
      { id: 'a4', label: '借用登记', icon: 'calendar' },
      { id: 'a5', label: '报废流程', icon: 'file' },
      { id: 'a6', label: '台账查询', icon: 'database' }
    ],
    catalogRows: [
      { id: 'ar1', title: '固定资产编码规范', code: 'AST-01', refs: 21, icon: 'book' },
      { id: 'ar2', title: '办公电脑配置标准', code: 'AST-02', refs: 38, icon: 'server' },
      { id: 'ar3', title: '设备移交确认单', code: 'AST-03', refs: 16, icon: 'file' },
      { id: 'ar4', title: '年度盘点执行指南', code: 'AST-04', refs: 25, icon: 'clipboard' }
    ]
  },
  {
    id: 'docs',
    label: '资料文档',
    totalCount: 14,
    services: [
      { id: 'd1', label: '标准规范', icon: 'book' },
      { id: 'd2', label: '会议纪要', icon: 'file' },
      { id: 'd3', label: '归档目录', icon: 'folder' },
      { id: 'd4', label: '权限申请', icon: 'shield' },
      { id: 'd5', label: '模板中心', icon: 'clipboard' },
      { id: 'd6', label: '公告合集', icon: 'announce' }
    ],
    catalogRows: [
      { id: 'dr1', title: '文档分类编号标准', code: 'DOC-01', refs: 49, icon: 'book' },
      { id: 'dr2', title: '敏感资料外发审批', code: 'DOC-02', refs: 23, icon: 'shield' },
      { id: 'dr3', title: '季度评审纪要模板', code: 'DOC-03', refs: 34, icon: 'file' },
      { id: 'dr4', title: '公共模板库目录', code: 'DOC-04', refs: 67, icon: 'folder' }
    ]
  },
  {
    id: 'analytics',
    label: '数据分析',
    totalCount: 6,
    services: [
      { id: 'n1', label: '指标口径', icon: 'book' },
      { id: 'n2', label: '报表订阅', icon: 'announce' },
      { id: 'n3', label: '数据申请', icon: 'database' },
      { id: 'n4', label: '异常监控', icon: 'shield' },
      { id: 'n5', label: '周度简报', icon: 'file' },
      { id: 'n6', label: '专项分析', icon: 'clipboard' }
    ],
    catalogRows: [
      { id: 'nr1', title: '核心经营指标字典', code: 'DAT-01', refs: 41, icon: 'database' },
      { id: 'nr2', title: '看板访问权限清单', code: 'DAT-02', refs: 22, icon: 'shield' },
      { id: 'nr3', title: '数据导出合规要求', code: 'DAT-03', refs: 17, icon: 'book' },
      { id: 'nr4', title: '月度分析汇报模板', code: 'DAT-04', refs: 30, icon: 'file' }
    ]
  },
  {
    id: 'ops',
    label: '系统运维',
    totalCount: 11,
    services: [
      { id: 'o1', label: '主机巡检', icon: 'server' },
      { id: 'o2', label: '权限工单', icon: 'shield' },
      { id: 'o3', label: '发布审批', icon: 'stamp' },
      { id: 'o4', label: '应急预案', icon: 'book' },
      { id: 'o5', label: '变更通知', icon: 'announce' },
      { id: 'o6', label: '数据库备份', icon: 'database' }
    ],
    catalogRows: [
      { id: 'or1', title: '机柜布线铭牌规范', code: 'OPS-01', refs: 28, icon: 'server' },
      { id: 'or2', title: '生产变更审批单', code: 'OPS-02', refs: 53, icon: 'clipboard' },
      { id: 'or3', title: '值班交接检查表', code: 'OPS-03', refs: 39, icon: 'calendar' },
      { id: 'or4', title: '灾备演练执行手册', code: 'OPS-04', refs: 14, icon: 'book' }
    ]
  }
];

function CategoryGlyph({ icon, className }: { icon: IconKey; className?: string }) {
  const cls = cn('h-5 w-5', className);
  switch (icon) {
    case 'calendar':
      return <Calendar className={cls} />;
    case 'file':
      return <FileText className={cls} />;
    case 'stamp':
      return <Stamp className={cls} />;
    case 'visitor':
      return <UserCheck className={cls} />;
    case 'announce':
      return <Megaphone className={cls} />;
    case 'car':
      return <Car className={cls} />;
    case 'clipboard':
      return <ClipboardList className={cls} />;
    case 'folder':
      return <FolderOpen className={cls} />;
    case 'users':
      return <Users className={cls} />;
    case 'shield':
      return <ShieldCheck className={cls} />;
    case 'database':
      return <Database className={cls} />;
    case 'server':
      return <Server className={cls} />;
    default:
      return <BookOpen className={cls} />;
  }
}

export interface CategoryBrowserViewProps {
  onBack: () => void;
}

export function CategoryBrowserView({ onBack }: CategoryBrowserViewProps) {
  const { showToast } = useMobileToast();
  const [activeCatId, setActiveCatId] = useState(CATEGORY_SECTIONS[0].id);

  const activeCategory = useMemo(
    () => CATEGORY_SECTIONS.find((cat) => cat.id === activeCatId) ?? CATEGORY_SECTIONS[0],
    [activeCatId]
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
      <MobileNavBar
        title="资源分类目录"
        onBack={onBack}
        className="shrink-0"
        right={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="搜索资源"
            data-mobile-interactive="true"
            onClick={() => showToast('正在打开资源搜索', 'info')}
            className="h-9 w-9 rounded-full text-[var(--m-text-primary)] hover:bg-[var(--m-surface-inset)]"
          >
            <Search className="h-4 w-4" />
          </Button>
        }
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside className="scrollbar-none w-24 shrink-0 overflow-y-auto border-r border-[var(--m-border-subtle)] bg-[var(--m-canvas)]">
          {CATEGORY_SECTIONS.map((cat) => {
            const selected = cat.id === activeCatId;
            return (
              <Button
                key={cat.id}
                type="button"
                variant="ghost"
                data-mobile-interactive="true"
                onClick={() => setActiveCatId(cat.id)}
                className={cn(
                  'relative flex min-h-[52px] w-full items-center justify-center rounded-none px-2 text-center text-[13px] transition-colors',
                  selected
                    ? 'bg-[var(--m-surface)] font-semibold text-[var(--brand-primary)] hover:bg-[var(--m-surface)] hover:text-[var(--brand-primary)]'
                    : 'bg-transparent font-normal text-[var(--m-text-secondary)] hover:bg-[var(--m-surface-inset)] hover:text-[var(--m-text-primary)]'
                )}
              >
                {selected ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-3 left-0 top-3 w-0.5 rounded-r bg-[var(--brand-primary)]"
                  />
                ) : null}
                <span className="truncate">{cat.label}</span>
              </Button>
            );
          })}
        </aside>

        <main className="scrollbar-none min-w-0 flex-1 overflow-y-auto bg-[var(--m-surface)] px-3 py-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--m-text-primary)]">
              {activeCategory.label}
            </h2>
            <span className="text-11 tabular-nums text-[var(--m-text-tertiary)]">
              共 {activeCategory.totalCount} 项
            </span>
          </div>

          <div className="mt-3">
            <div className="mb-2 text-xs text-[var(--m-text-secondary)]">常用服务</div>
            <div className="grid grid-cols-3 gap-x-2 gap-y-3">
              {activeCategory.services.map((service) => (
                <Button
                  key={service.id}
                  type="button"
                  variant="ghost"
                  data-mobile-interactive="true"
                  onClick={() => showToast(`正在打开 ${service.label}`, 'info')}
                  className="flex h-auto flex-col items-center gap-1.5 rounded-lg p-1 hover:bg-[var(--m-surface-inset)]"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--m-surface-inset)] text-[var(--brand-primary)]">
                    <CategoryGlyph icon={service.icon} />
                  </span>
                  <span className="max-w-full truncate text-xs font-normal text-[var(--m-text-primary)]">
                    {service.label}
                  </span>
                </Button>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-1 text-xs text-[var(--m-text-secondary)]">标准目录列表</div>
            <div className="divide-y divide-[var(--m-border-subtle)]">
              {activeCategory.catalogRows.map((row) => (
                <Button
                  key={row.id}
                  type="button"
                  variant="ghost"
                  data-mobile-interactive="true"
                  onClick={() => showToast(`已打开 ${row.title}`, 'info')}
                  className="flex h-14 w-full items-center gap-2.5 rounded-none px-0 text-left font-normal hover:bg-[var(--m-surface-inset)]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--m-surface-inset)] text-[var(--m-text-primary)]">
                    <CategoryGlyph icon={row.icon} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-[var(--m-text-primary)]">
                      {row.title}
                    </span>
                    <span className="mt-0.5 block truncate text-11 tabular-nums text-[var(--m-text-secondary)]">
                      编号 {row.code} {row.refs} 次引用
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--m-text-tertiary)]" />
                </Button>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
