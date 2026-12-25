import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  FileText,
  Search,
  Ticket,
  UserRound,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useH5Store } from '../store/h5Store';
import { MobileEmpty, useMobileToast } from '../components/mobile';

interface SearchViewProps {
  onBack: () => void;
  onOpenDetail: (approvalId: string) => void;
  onOpenEntity: () => void;
  onOpenChat: () => void;
}

type SearchScope = 'all' | 'approval' | 'document' | 'contact' | 'ticket';

interface SearchHit {
  id: string;
  scope: Exclude<SearchScope, 'all'>;
  scopeLabel: string;
  title: string;
  subtitle: string;
  meta: string;
  status?: string;
  statusTone?: 'warning' | 'success' | 'danger' | 'brand' | 'neutral';
  approvalId?: string;
}

const SCOPE_OPTIONS: Array<{ value: SearchScope; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'approval', label: '审批' },
  { value: 'document', label: '文档' },
  { value: 'contact', label: '联系人' },
  { value: 'ticket', label: '工单' }
];

const STATIC_APPROVAL_SEEDS: SearchHit[] = [
  {
    id: 'seed-apr-1',
    scope: 'approval',
    scopeLabel: '审批',
    title: '项目立项申请 华东协作平台二期',
    subtitle: 'PR-2026-0891 华东区域服务组 ¥128,500.00',
    meta: '林嘉禾 2026-12-24',
    status: '待处理',
    statusTone: 'warning'
  },
  {
    id: 'seed-apr-2',
    scope: 'approval',
    scopeLabel: '审批',
    title: '华东季度市场预算调整说明',
    subtitle: 'BD-2026-0388 陈明 2026-12-18',
    meta: '陈明',
    status: '已完成',
    statusTone: 'success'
  }
];

const STATIC_DOCUMENTS: SearchHit[] = [
  {
    id: 'doc-hit-1',
    scope: 'document',
    scopeLabel: '文档',
    title: '季度资料库 华东预算调整规范.pdf',
    subtitle: '包含跨部门预算审批流程与凭证要求',
    meta: '2.4 MB 更新于 12-20'
  },
  {
    id: 'doc-hit-2',
    scope: 'document',
    scopeLabel: '文档',
    title: '华东区域运营巡检SOP手册.pdf',
    subtitle: '覆盖门店日常核查与异常处理标准',
    meta: '1.8 MB 更新于 12-15'
  }
];

const STATIC_CONTACTS: SearchHit[] = [
  {
    id: 'contact-hit-1',
    scope: 'contact',
    scopeLabel: '联系人',
    title: '赵敏',
    subtitle: '华东区域服务组 财务复核主管',
    meta: '工号 E10519'
  },
  {
    id: 'contact-hit-2',
    scope: 'contact',
    scopeLabel: '联系人',
    title: '陈明',
    subtitle: '华东区域服务组 高级运营经理',
    meta: '工号 E10482'
  }
];

const STATIC_TICKETS: SearchHit[] = [
  {
    id: 'ticket-hit-1',
    scope: 'ticket',
    scopeLabel: '工单',
    title: '华东二号门店新风巡检复核工单',
    subtitle: 'TK-2026-0712 售后值班组 处理中',
    meta: '昨天 16时42分',
    status: '进行中',
    statusTone: 'brand'
  }
];

function renderHighlighted(text: string, keyword: string) {
  const clean = keyword.trim();
  if (!clean) {
    return text;
  }
  const lowerText = text.toLowerCase();
  const lowerKey = clean.toLowerCase();
  const idx = lowerText.indexOf(lowerKey);
  if (idx === -1) {
    return text;
  }
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-[var(--brand-primary-soft)] px-0.5 text-[var(--m-text-primary)]">
        {text.slice(idx, idx + clean.length)}
      </mark>
      {text.slice(idx + clean.length)}
    </>
  );
}

function getStatusTagClass(tone: SearchHit['statusTone']): string {
  if (tone === 'success') {
    return 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-success)]';
  }
  if (tone === 'warning') {
    return 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-warning)]';
  }
  if (tone === 'danger') {
    return 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-danger)]';
  }
  if (tone === 'brand') {
    return 'border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]';
  }
  return 'border-[var(--m-border)] bg-[var(--m-inset)] text-[var(--m-text-secondary)]';
}

export function SearchView({
  onBack,
  onOpenDetail,
  onOpenEntity,
  onOpenChat
}: SearchViewProps) {
  const { state, resetEpoch } = useH5Store();
  const { showToast } = useMobileToast();
  const [query, setQuery] = useState('华东');
  const [scope, setScope] = useState<SearchScope>('all');
  const [onlyRelated, setOnlyRelated] = useState(false);
  const epochRef = useRef(resetEpoch);

  useEffect(() => {
    if (epochRef.current !== resetEpoch) {
      epochRef.current = resetEpoch;
      setQuery('华东');
      setScope('all');
      setOnlyRelated(false);
    }
  }, [resetEpoch]);

  const trimmed = query.trim().toLowerCase();

  const allHits = useMemo<SearchHit[]>(() => {
    if (!trimmed) {
      return [];
    }
    const results: SearchHit[] = [];

    for (const apr of state.approvals) {
      const haystack = `${apr.title} ${apr.code} ${apr.department} ${apr.applicant} ${apr.formDetail || ''}`.toLowerCase();
      if (haystack.includes(trimmed)) {
        const statusTone: SearchHit['statusTone'] =
          apr.status === '已批准' || apr.status === '已完成'
            ? 'success'
            : apr.status === '已驳回' || apr.status === '已退回'
              ? 'danger'
              : 'warning';
        results.push({
          id: `apr-${apr.id}`,
          scope: 'approval',
          scopeLabel: '审批',
          title: apr.title,
          subtitle: `${apr.code} ${apr.department} ¥${apr.amount.toLocaleString('zh-CN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          })}`,
          meta: apr.applicant,
          status: apr.status === '待审批' ? '待处理' : apr.status,
          statusTone,
          approvalId: apr.id
        });
      }
    }

    for (const seed of STATIC_APPROVAL_SEEDS) {
      if (`${seed.title} ${seed.subtitle}`.toLowerCase().includes(trimmed)) {
        results.push({
          ...seed,
          approvalId: state.approvals[0]?.id
        });
      }
    }

    for (const doc of STATIC_DOCUMENTS) {
      if (`${doc.title} ${doc.subtitle}`.toLowerCase().includes(trimmed)) {
        results.push(doc);
      }
    }

    for (const contact of STATIC_CONTACTS) {
      if (`${contact.title} ${contact.subtitle}`.toLowerCase().includes(trimmed)) {
        results.push(contact);
      }
    }

    for (const ticket of STATIC_TICKETS) {
      if (`${ticket.title} ${ticket.subtitle}`.toLowerCase().includes(trimmed)) {
        results.push(ticket);
      }
    }

    return results;
  }, [trimmed, state.approvals]);

  const countsByScope = useMemo(() => {
    const map: Record<SearchScope, number> = {
      all: allHits.length,
      approval: 0,
      document: 0,
      contact: 0,
      ticket: 0
    };
    for (const hit of allHits) {
      map[hit.scope] += 1;
    }
    return map;
  }, [allHits]);

  const groupedHits = useMemo(() => {
    const targetScopes: Array<Exclude<SearchScope, 'all'>> =
      scope === 'all' ? ['approval', 'document', 'contact', 'ticket'] : [scope];
    return targetScopes
      .map((sc) => ({
        scope: sc,
        label: SCOPE_OPTIONS.find((o) => o.value === sc)?.label || sc,
        items: allHits.filter((hit) => hit.scope === sc)
      }))
      .filter((group) => group.items.length > 0);
  }, [allHits, scope]);

  const handleOpenHit = (hit: SearchHit) => {
    if (hit.scope === 'approval' && hit.approvalId) {
      onOpenDetail(hit.approvalId);
      return;
    }
    if (hit.scope === 'ticket') {
      onOpenChat();
      return;
    }
    onOpenEntity();
  };

  return (
    <div
      data-testid="search-view"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <header className="shrink-0 border-b border-[var(--m-border)] bg-[var(--m-surface)]">
        <div className="flex h-[44px] items-center gap-2 px-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="返回"
            onClick={onBack}
            className="h-8 w-8 shrink-0 text-[var(--m-text-primary)] hover:bg-[var(--m-inset)]"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="relative flex flex-1 items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--m-text-secondary)]" />
            <Input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索审批 文档 联系人或工单"
              data-testid="global-search-input"
              className="h-[34px] w-full rounded-lg border-[var(--m-border)] bg-[var(--m-inset)] pl-9 pr-8 text-[12px] font-medium text-[var(--m-text-primary)] focus-visible:border-[var(--brand-primary)] focus-visible:bg-[var(--m-surface)] focus-visible:ring-1 focus-visible:ring-[var(--brand-primary)]"
            />
            {query ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="清空"
                onClick={() => setQuery('')}
                className="absolute right-1 h-7 w-7 text-[var(--m-text-secondary)] hover:bg-transparent"
              >
                <X className="h-4 w-4" />
              </Button>
            ) : null}
          </div>
          <Button
            type="button"
            variant="ghost"
            onClick={() => showToast(`已检索 ${allHits.length} 条结果`, 'default')}
            className="h-8 shrink-0 px-1.5 text-[14px] font-medium text-[var(--brand-primary)] hover:bg-transparent"
          >
            搜索
          </Button>
        </div>

        <div className="grid h-10 grid-cols-5 border-t border-[var(--m-divider)] bg-[var(--m-surface)] px-1">
          {SCOPE_OPTIONS.map((opt) => {
            const active = scope === opt.value;
            const count = countsByScope[opt.value];
            return (
              <Button
                key={opt.value}
                type="button"
                variant="ghost"
                onClick={() => setScope(opt.value)}
                className={`h-full rounded-none border-0 border-b-2 px-0.5 text-[12px] tabular-nums hover:bg-transparent ${
                  active
                    ? 'border-b-[var(--brand-primary)] font-semibold text-[var(--m-text-primary)]'
                    : 'border-b-transparent font-medium text-[var(--m-text-secondary)]'
                }`}
              >
                {opt.label} {count}
              </Button>
            );
          })}
        </div>
      </header>

      <div className="scrollbar-none flex h-9 shrink-0 items-center gap-2 overflow-x-auto bg-[var(--m-canvas)] px-3">
        <Button
          type="button"
          variant="ghost"
          onClick={() => showToast('当前显示近30天数据', 'default')}
          className="h-6 shrink-0 gap-0.5 rounded-full border border-[var(--m-border)] bg-[var(--m-surface)] px-2.5 text-[12px] font-normal text-[var(--m-text-secondary)]"
        >
          <span>时间范围</span>
          <ChevronDown className="h-3 w-3" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => showToast('当前显示全部发起人', 'default')}
          className="h-6 shrink-0 gap-0.5 rounded-full border border-[var(--m-border)] bg-[var(--m-surface)] px-2.5 text-[12px] font-normal text-[var(--m-text-secondary)]"
        >
          <span>发起人</span>
          <ChevronDown className="h-3 w-3" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => showToast('当前空间 华东区域服务组', 'default')}
          className="h-6 shrink-0 gap-0.5 rounded-full border border-[var(--m-border)] bg-[var(--m-surface)] px-2.5 text-[12px] font-normal text-[var(--m-text-secondary)]"
        >
          <span>所属空间</span>
          <ChevronDown className="h-3 w-3" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => setOnlyRelated((prev) => !prev)}
          className={`h-6 shrink-0 rounded-full border px-2.5 text-[12px] font-normal ${
            onlyRelated
              ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
              : 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--m-text-secondary)]'
          }`}
        >
          仅看相关
        </Button>
      </div>

      <main className="scrollbar-none min-h-0 flex-1 space-y-3 overflow-y-auto px-3 pb-4 pt-1">
        {groupedHits.length === 0 ? (
          <div className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] py-8">
            <MobileEmpty
              status="default"
              title="未找到相关内容"
              description="请尝试输入 华东 或切换搜索分类"
            />
          </div>
        ) : (
          groupedHits.map((group) => {
            const visibleItems = scope === 'all' ? group.items.slice(0, 2) : group.items;
            return (
              <section
                key={group.scope}
                className="overflow-hidden rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)]"
              >
                <div className="border-b border-[var(--m-divider)] px-3 py-2">
                  <h2 className="text-[12px] font-semibold text-[var(--m-text-secondary)]">
                    {group.label}
                  </h2>
                </div>
                <div className="divide-y divide-[var(--m-divider)]">
                  {visibleItems.map((hit) => (
                    <div
                      key={hit.id}
                      role="button"
                      tabIndex={0}
                      data-testid={`search-hit-${hit.id}`}
                      onClick={() => handleOpenHit(hit)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleOpenHit(hit);
                        }
                      }}
                      className="flex cursor-pointer items-start gap-2.5 p-3 transition-colors active:bg-[var(--m-inset)]"
                    >
                      {hit.scope === 'document' ? (
                        <FileText className="mt-0.5 h-5 w-5 shrink-0 text-[var(--h5-danger)]" />
                      ) : hit.scope === 'contact' ? (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--m-border)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
                          <UserRound className="h-4 w-4" />
                        </div>
                      ) : hit.scope === 'ticket' ? (
                        <Ticket className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand-primary)]" />
                      ) : null}
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate text-[14px] font-medium text-[var(--m-text-primary)]">
                            {renderHighlighted(hit.title, query)}
                          </h3>
                          {hit.status ? (
                            <span
                              className={`shrink-0 rounded border px-1.5 py-0.5 text-[12px] font-normal leading-4 ${getStatusTagClass(
                                hit.statusTone
                              )}`}
                            >
                              {hit.status}
                            </span>
                          ) : (
                            <span className="shrink-0 text-[12px] tabular-nums text-[var(--m-text-secondary)]">
                              {hit.meta}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[12px] font-medium tabular-nums text-[var(--m-text-secondary)]">
                          {renderHighlighted(hit.subtitle, query)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                {scope === 'all' && group.items.length > 2 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setScope(group.scope)}
                    className="h-9 w-full rounded-none border-t border-[var(--m-divider)] text-[12px] font-medium tabular-nums text-[var(--brand-primary)] hover:bg-[var(--m-inset)]"
                  >
                    查看全部 {group.items.length} 条{group.label} ›
                  </Button>
                ) : null}
              </section>
            );
          })
        )}
      </main>
    </div>
  );
}
