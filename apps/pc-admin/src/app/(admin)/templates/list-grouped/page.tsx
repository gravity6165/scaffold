'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import {
  Button,
  Input,
  PageHeader,
  StatusBadge
} from '@/components/ui/primitives';

type GroupStatus = '待处理' | '处理中' | '已完成';

interface GroupedTaskRow {
  id: string;
  title: string;
  region: string;
  owner: string;
  dueDate: string;
  status: GroupStatus;
}

const GROUPS: GroupStatus[] = ['待处理', '处理中', '已完成'];

const INITIAL_TASKS: GroupedTaskRow[] = [
  {
    id: 'gt-01',
    title: '核对华东门店季度陈列反馈',
    region: '华东大区',
    owner: '陈思远',
    dueDate: '2026年12月23日',
    status: '待处理'
  },
  {
    id: 'gt-02',
    title: '补录华南新店开业物料清单',
    region: '华南大区',
    owner: '林嘉禾',
    dueDate: '2026年12月24日',
    status: '待处理'
  },
  {
    id: 'gt-03',
    title: '复核华北干线冷链温控异常',
    region: '华北大区',
    owner: '周明哲',
    dueDate: '2026年12月22日',
    status: '处理中'
  },
  {
    id: 'gt-04',
    title: '推进西南商圈联合推广活动',
    region: '西南大区',
    owner: '唐予安',
    dueDate: '2026年12月25日',
    status: '处理中'
  },
  {
    id: 'gt-05',
    title: '完成东北冬季应急备货验收',
    region: '东北大区',
    owner: '沈清晏',
    dueDate: '2026年12月19日',
    status: '已完成'
  },
  {
    id: 'gt-06',
    title: '归档华中年度供应商评审表',
    region: '华中大区',
    owner: '许知微',
    dueDate: '2026年12月18日',
    status: '已完成'
  }
];

function getNextStatus(status: GroupStatus): GroupStatus {
  if (status === '待处理') {
    return '处理中';
  }
  if (status === '处理中') {
    return '已完成';
  }
  return '待处理';
}

function getTransitionLabel(status: GroupStatus): string {
  if (status === '待处理') {
    return '开始处理';
  }
  if (status === '处理中') {
    return '标记完成';
  }
  return '重新打开';
}

export default function ListGroupedPage() {
  const [tasks, setTasks] = useState<GroupedTaskRow[]>(INITIAL_TASKS);
  const [searchText, setSearchText] = useState('');
  const [collapsed, setCollapsed] = useState<Record<GroupStatus, boolean>>({
    待处理: false,
    处理中: false,
    已完成: false
  });

  const filteredTasks = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    return tasks.filter(
      (task) =>
        keyword.length === 0 ||
        task.title.toLowerCase().includes(keyword) ||
        task.owner.toLowerCase().includes(keyword) ||
        task.region.toLowerCase().includes(keyword)
    );
  }, [tasks, searchText]);

  const toggleGroup = (group: GroupStatus) => {
    setCollapsed((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const setAllCollapsed = (next: boolean) => {
    setCollapsed({ 待处理: next, 处理中: next, 已完成: next });
  };

  const advanceStatus = (id: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, status: getNextStatus(task.status) } : task
      )
    );
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="分组列表"
        actions={
          <div className="flex items-center gap-2">
            <Button onClick={() => setAllCollapsed(false)}>
              全部展开
            </Button>
            <Button onClick={() => setAllCollapsed(true)}>
              全部折叠
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-3 rounded-[var(--control-radius)] border border-slate-200 bg-white p-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="搜索事项名称、大区或负责人"
            className="pl-8"
          />
        </div>
        <div className="text-[12px] text-slate-500 tabular-nums">
          共 {filteredTasks.length} 项事项
        </div>
      </div>

      <div className="space-y-3">
        {GROUPS.map((group) => {
          const groupRows = filteredTasks.filter((task) => task.status === group);
          const isCollapsed = collapsed[group];
          return (
            <div
              key={group}
              className="overflow-hidden rounded-[var(--control-radius)] border border-slate-200 bg-white"
            >
              <button
                type="button"
                onClick={() => toggleGroup(group)}
                className="flex w-full items-center justify-between bg-slate-50 px-4 py-2.5 text-left transition-colors hover:bg-slate-100"
              >
                <div className="flex items-center gap-2">
                  {isCollapsed ? (
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  )}
                  <span className="text-[14px] font-semibold text-slate-900">{group}</span>
                  <span className="inline-flex min-w-[22px] items-center justify-center rounded-full bg-white px-2 py-0.5 text-[12px] font-medium text-slate-600 tabular-nums border border-slate-200">
                    {groupRows.length}
                  </span>
                </div>
                <span className="text-[12px] text-slate-500">
                  {isCollapsed ? '点击展开' : '点击折叠'}
                </span>
              </button>

              {!isCollapsed && (
                <div className="divide-y divide-slate-100">
                  {groupRows.length === 0 ? (
                    <div className="px-4 py-6 text-center text-[13px] text-slate-400">
                      当前分组暂无事项
                    </div>
                  ) : (
                    groupRows.map((row) => (
                      <div
                        key={row.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/70"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-[14px] font-medium text-slate-900">{row.title}</div>
                          <div className="mt-1 flex flex-wrap items-center gap-4 text-[12px] text-slate-500">
                            <span>{row.region}</span>
                            <span>负责人 {row.owner}</span>
                            <span className="tabular-nums">截止 {row.dueDate}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <StatusBadge status={row.status} />
                          <Button size="sm" onClick={() => advanceStatus(row.id)}>
                            {getTransitionLabel(row.status)}
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
