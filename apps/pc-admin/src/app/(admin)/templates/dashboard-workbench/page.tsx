'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bot,
  Briefcase,
  Building2,
  CheckSquare,
  FileInput,
  Headphones,
  PackageCheck,
  Plus,
  ScanBarcode,
  ShieldAlert,
  Square,
  Store,
  Table2,
  Truck,
  Users
} from 'lucide-react';
import {
  Button,
  Card,
  Input
} from '@/components/ui/primitives';
import { useDemoStore } from '@/store/demoStore';

interface TodoItem {
  id: string;
  title: string;
  dueLabel: string;
  done: boolean;
}

interface WorkplaceProject {
  id: string;
  name: string;
  desc: string;
  owner: string;
  updatedAt: string;
  progress: number;
  icon: typeof Store;
}

interface FeedItem {
  id: string;
  actor: string;
  action: string;
  timeText: string;
}

const INITIAL_TODOS: TodoItem[] = [
  { id: 'td-1', title: '确认华东区本周补货审批单', dueLabel: '今天 16时00分', done: false },
  { id: 'td-2', title: '审阅新店开业陈列验收照片', dueLabel: '今天 17时30分', done: false },
  { id: 'td-3', title: '同步会员生日礼券发放人数', dueLabel: '今天 14时10分', done: true },
  { id: 'td-4', title: '跟进华北冷链温度异常复核', dueLabel: '明天 10时00分', done: false }
];

const WORKPLACE_PROJECTS: WorkplaceProject[] = [
  {
    id: 'pj-1',
    name: '年终会员回馈',
    desc: '权益发放与门店触达进度跟踪',
    owner: '林致远',
    updatedAt: '2小时前',
    progress: 78,
    icon: Users
  },
  {
    id: 'pj-2',
    name: '华南新店筹建',
    desc: '证照核验与陈列验收协同',
    owner: '苏晴',
    updatedAt: '3小时前',
    progress: 54,
    icon: Store
  },
  {
    id: 'pj-3',
    name: '冷链干线演练',
    desc: '冬季温控抽检与异常闭环',
    owner: '周景深',
    updatedAt: '5小时前',
    progress: 62,
    icon: Truck
  },
  {
    id: 'pj-4',
    name: '采购履约复盘',
    desc: '供应商交付准时率周度梳理',
    owner: '许嘉宁',
    updatedAt: '昨天',
    progress: 86,
    icon: PackageCheck
  },
  {
    id: 'pj-5',
    name: '组织权责优化',
    desc: '大区与门店岗位审批链梳理',
    owner: '陈明远',
    updatedAt: '昨天',
    progress: 45,
    icon: Building2
  },
  {
    id: 'pj-6',
    name: '渠道续签专项',
    desc: '重点伙伴年度合同续约跟进',
    owner: '赵承泽',
    updatedAt: '2天前',
    progress: 38,
    icon: Briefcase
  }
];

const QUICK_LINKS = [
  { href: '/templates/agent-approvals', label: '智能审批箱', icon: ShieldAlert },
  { href: '/templates/agent-chat', label: '智能对话台', icon: Bot },
  { href: '/templates/helpdesk-inbox', label: '客服工单台', icon: Headphones },
  { href: '/templates/list-table', label: '数据列表', icon: Table2 },
  { href: '/templates/form-basic', label: '基础表单', icon: FileInput },
  { href: '/templates/voucher-verify', label: '扫码核销', icon: ScanBarcode }
];

const FEED_ITEMS: FeedItem[] = [
  { id: 'fd-1', actor: '林致远', action: '提交了华南渠道续签申请', timeText: '12分钟前' },
  { id: 'fd-2', actor: '周景深', action: '更新了冷链温控复核结论', timeText: '38分钟前' },
  { id: 'fd-3', actor: '苏晴', action: '发布了西南会员礼遇说明', timeText: '1小时前' },
  { id: 'fd-4', actor: '许嘉宁', action: '归档了上月耗材对账清单', timeText: '2小时前' },
  { id: 'fd-5', actor: '赵承泽', action: '完成了东北冬季备货入库', timeText: '3小时前' }
];

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) {
    return '员';
  }
  return cleaned.length >= 2 ? cleaned.slice(-2) : cleaned;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  return hour < 12 ? '上午好' : '下午好';
}

export default function DashboardWorkbenchPage() {
  const { activeUser, activeRole, activeOrg } = useDemoStore();
  const [todos, setTodos] = useState<TodoItem[]>(INITIAL_TODOS);
  const [newTodo, setNewTodo] = useState('');

  const toggleTodo = (id: string) => {
    setTodos((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const addTodo = () => {
    const trimmed = newTodo.trim();
    if (!trimmed) {
      return;
    }
    setTodos((prev) => [
      { id: `td-${Date.now()}`, title: trimmed, dueLabel: '今天 18时00分', done: false },
      ...prev
    ]);
    setNewTodo('');
  };

  const pendingTodoCount = todos.filter((t) => !t.done).length;
  const [greeting, setGreeting] = useState('您好');

  useEffect(() => {
    setGreeting(getGreeting());
  }, []);

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] px-6 py-5">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--brand-primary-soft)] text-[14px] font-semibold text-[var(--brand-primary)]">
            {getInitials(activeUser.name)}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[16px] font-semibold text-[var(--text-primary)]">
              {greeting} {activeUser.name}
            </div>
            <div className="mt-1 truncate text-[13px] text-[var(--text-secondary)]">
              {activeRole.name} {activeOrg.name}
            </div>
          </div>
        </div>

        <div className="flex items-center divide-x divide-[var(--border-split)]">
          <div className="px-5 text-right first:pl-0 last:pr-0">
            <div className="text-[12px] text-[var(--text-secondary)]">待办审批</div>
            <div className="mt-1 text-[20px] font-semibold text-[var(--text-primary)] tabular-nums">
              {pendingTodoCount}
            </div>
          </div>
          <div className="px-5 text-right first:pl-0 last:pr-0">
            <div className="text-[12px] text-[var(--text-secondary)]">进行中项目</div>
            <div className="mt-1 text-[20px] font-semibold text-[var(--text-primary)] tabular-nums">
              {WORKPLACE_PROJECTS.length}
            </div>
          </div>
          <div className="px-5 text-right first:pl-0 last:pr-0">
            <div className="text-[12px] text-[var(--text-secondary)]">今日日程</div>
            <div className="mt-1 text-[20px] font-semibold text-[var(--text-primary)] tabular-nums">
              {todos.length}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-[var(--layout-gap)] lg:grid-cols-12">
        <div className="flex flex-col gap-[var(--layout-gap)] lg:col-span-8">
          <Card
            title="进行中项目"
            extra={
              <Link
                href="/templates/kanban"
                className="text-[13px] font-normal text-[var(--brand-primary)] hover:underline"
              >
                全部任务
              </Link>
            }
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {WORKPLACE_PROJECTS.map((proj) => {
                const IconComp = proj.icon;
                return (
                  <Link
                    key={proj.id}
                    href="/templates/kanban"
                    className="flex flex-col justify-between rounded-[var(--control-radius)] border border-[var(--border-split)] bg-[var(--surface-card)] p-3.5 transition-colors hover:border-[var(--brand-primary)]"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[var(--surface-subtle)] text-[var(--text-primary)]">
                          <IconComp className="h-4 w-4" />
                        </span>
                        <span className="truncate text-[14px] font-medium text-[var(--text-primary)]">
                          {proj.name}
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-1 text-[12px] text-[var(--text-secondary)]">
                        {proj.desc}
                      </p>
                    </div>
                    <div className="mt-3 space-y-2">
                      <div className="flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
                        <span>{proj.owner}</span>
                        <span className="tabular-nums">{proj.updatedAt}</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                        <div
                          className="h-full rounded-full bg-[var(--brand-primary)]"
                          style={{ width: `${proj.progress}%` }}
                        />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Card>

          <Card title="今日待办">
            <div className="mb-3 flex items-center gap-2">
              <Input
                value={newTodo}
                onChange={(e) => setNewTodo(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    addTodo();
                  }
                }}
                placeholder="输入待办事项后回车添加"
              />
              <Button variant="primary" onClick={addTodo} className="shrink-0">
                <Plus className="h-4 w-4" />
                添加
              </Button>
            </div>

            <div className="divide-y divide-[var(--border-split)]">
              {todos.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleTodo(item.id)}
                  className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-[var(--surface-subtle)]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {item.done ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                    )}
                    <span
                      className={`truncate text-[14px] ${
                        item.done
                          ? 'text-[var(--text-secondary)] line-through'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {item.title}
                    </span>
                  </div>
                  <span className="shrink-0 text-[12px] text-[var(--text-secondary)] tabular-nums">
                    {item.dueLabel}
                  </span>
                </button>
              ))}
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-[var(--layout-gap)] lg:col-span-4">
          <Card title="快捷导航">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
              {QUICK_LINKS.map((item) => {
                const IconComp = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex h-10 items-center gap-2 rounded-[var(--control-radius)] border border-[var(--border-split)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--text-primary)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                  >
                    <IconComp className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </Card>

          <Card title="最新动态">
            <div className="divide-y divide-[var(--border-split)]">
              {FEED_ITEMS.map((feed) => (
                <div key={feed.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--text-primary)]">
                    {getInitials(feed.actor)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] leading-[20px] text-[var(--text-primary)]">
                      <span className="font-medium">{feed.actor}</span>{' '}
                      <span className="text-[var(--text-secondary)]">{feed.action}</span>
                    </div>
                    <div className="mt-0.5 text-[12px] text-[var(--text-secondary)] tabular-nums">
                      {feed.timeText}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
