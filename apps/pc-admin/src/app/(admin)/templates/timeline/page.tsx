'use client';

import React, { useMemo, useState } from 'react';
import seedContract from '@contracts/dual-end-contract.json';
import { ChevronDown, ChevronRight, Plus } from 'lucide-react';
import { Button, Card, Drawer, Input, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { SegmentedFilter } from '@/components/ui/SegmentedFilter';

type LayoutMode = 'vertical' | 'horizontal';
type NodeCategory = '里程碑' | '变更' | '交付';
type CategoryFilter = '全部' | NodeCategory;

interface TimelineNode {
  id: string;
  version: string;
  date: string;
  author: string;
  category: NodeCategory;
  status: string;
  summary: string;
  metrics: {
    orgCount: number;
    roleCount: number;
    menuCount: number;
  };
  changes: string[];
}

const CATEGORY_FILTERS: CategoryFilter[] = ['全部', '里程碑', '变更', '交付'];

const CATEGORY_STYLE: Record<NodeCategory, { dot: string; badge: string; ring: string }> = {
  里程碑: {
    dot: 'bg-blue-600',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    ring: 'ring-blue-100'
  },
  变更: {
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    ring: 'ring-amber-100'
  },
  交付: {
    dot: 'bg-emerald-600',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ring: 'ring-emerald-100'
  }
};

function sanitizeCopy(text: string): string {
  return text
    .replaceAll('契约', '规范')
    .replaceAll('接口', '对接')
    .replaceAll('状态机', '流转规则')
    .replaceAll('字段', '属性');
}

function buildInitialNodes(): TimelineNode[] {
  const categories: NodeCategory[] = ['交付', '变更', '里程碑'];
  const statuses = ['已发布', '已归档', '已归档'];
  return seedContract.showcaseTemplates.timeline.map((item, idx) => ({
    id: item.id,
    version: item.version,
    date: item.date,
    author: item.author,
    category: categories[idx % categories.length],
    status: statuses[idx % statuses.length],
    summary: sanitizeCopy(item.summary),
    metrics: { ...item.metrics },
    changes: item.changes.map(sanitizeCopy)
  }));
}

export default function TimelineTemplatePage() {
  const [nodes, setNodes] = useState<TimelineNode[]>(() => buildInitialNodes());
  const [layout, setLayout] = useState<LayoutMode>('vertical');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('全部');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    [seedContract.showcaseTemplates.timeline[0].id]: true
  });
  const [activeId, setActiveId] = useState<string>(seedContract.showcaseTemplates.timeline[0].id);

  const [createOpen, setCreateOpen] = useState(false);
  const [formVersion, setFormVersion] = useState('V1.3');
  const [formDate, setFormDate] = useState('2026-12-22');
  const [formAuthor, setFormAuthor] = useState('陈明远');
  const [formCategory, setFormCategory] = useState<NodeCategory>('里程碑');
  const [formSummary, setFormSummary] = useState('');
  const [formOrgCount, setFormOrgCount] = useState(8);
  const [formRoleCount, setFormRoleCount] = useState(5);
  const [formMenuCount, setFormMenuCount] = useState(12);
  const [formChanges, setFormChanges] = useState('');

  const filteredNodes = useMemo(() => {
    if (categoryFilter === '全部') {
      return nodes;
    }
    return nodes.filter((n) => n.category === categoryFilter);
  }, [nodes, categoryFilter]);

  const activeNode = useMemo(() => {
    return filteredNodes.find((n) => n.id === activeId) || filteredNodes[0] || null;
  }, [filteredNodes, activeId]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    for (const node of filteredNodes) {
      next[node.id] = true;
    }
    setExpandedIds(next);
  };

  const collapseAll = () => {
    setExpandedIds({});
  };

  const handleAddNode = () => {
    const summary = formSummary.trim();
    if (!summary) {
      return;
    }
    const changeLines = formChanges
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const id = `ver-${Date.now()}`;
    const newNode: TimelineNode = {
      id,
      version: formVersion.trim() || 'V1.3',
      date: formDate,
      author: formAuthor.trim() || '陈明远',
      category: formCategory,
      status: '进行中',
      summary,
      metrics: {
        orgCount: Math.max(0, Number(formOrgCount) || 0),
        roleCount: Math.max(0, Number(formRoleCount) || 0),
        menuCount: Math.max(0, Number(formMenuCount) || 0)
      },
      changes: changeLines.length > 0 ? changeLines : ['补充新节点规划说明']
    };
    setNodes((prev) => [newNode, ...prev]);
    setExpandedIds((prev) => ({ ...prev, [id]: true }));
    setActiveId(id);
    setCreateOpen(false);
    setFormSummary('');
    setFormChanges('');
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="版本时间轴"
        actions={
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            新增节点
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--control-radius)] border border-slate-200 bg-white px-4 py-3">
        <SegmentedFilter<CategoryFilter>
          ariaLabel="节点分类筛选"
          value={categoryFilter}
          onChange={setCategoryFilter}
          options={CATEGORY_FILTERS.map((cat) => ({
            value: cat,
            label: cat
          }))}
        />

        <div className="flex flex-wrap items-center gap-2">
          {layout === 'vertical' && (
            <div className="flex items-center gap-1">
              <Button variant="ghost" onClick={expandAll}>
                全部展开
              </Button>
              <Button variant="ghost" onClick={collapseAll}>
                全部收起
              </Button>
            </div>
          )}

          <SegmentedFilter<LayoutMode>
            ariaLabel="时间轴布局切换"
            value={layout}
            onChange={setLayout}
            options={[
              { value: 'vertical', label: '纵向时间轴' },
              { value: 'horizontal', label: '横向时间轴' }
            ]}
          />
        </div>
      </div>

      {filteredNodes.length === 0 ? (
        <Card>
          <div className="py-10 text-center text-[13px] text-slate-400">暂无匹配的时间轴节点</div>
        </Card>
      ) : layout === 'vertical' ? (
        <div className="relative pl-6 transition-all duration-200">
          <div className="absolute left-[11px] top-3 bottom-3 w-0.5 bg-slate-200" />
          <div className="space-y-4">
            {filteredNodes.map((node) => {
              const isExpanded = Boolean(expandedIds[node.id]);
              const style = CATEGORY_STYLE[node.category];

              return (
                <div key={node.id} className="relative">
                  <span
                    className={`absolute -left-[21px] top-5 h-3.5 w-3.5 rounded-full border-2 border-white ring-4 ${style.dot} ${style.ring}`}
                  />
                  <div className="rounded-[var(--control-radius)] border border-slate-200 bg-white transition-all duration-200 hover:border-blue-300">
                    <button
                      type="button"
                      onClick={() => toggleExpand(node.id)}
                      className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left"
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-slate-400" />
                        )}
                        <span className="text-[15px] font-semibold text-slate-900">
                          {node.version}
                        </span>
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${style.badge}`}
                        >
                          {node.category}
                        </span>
                        <span className="text-[var(--control-font-size)] text-slate-700">
                          {node.summary}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[12px] text-slate-500 tabular-nums">
                        <span>{node.author}</span>
                        <span>{node.date}</span>
                        <StatusBadge status={node.status} />
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="space-y-4 border-t border-slate-100 px-4 py-4 transition-all duration-200">
                        <div className="grid grid-cols-3 gap-3">
                          <div className="rounded-[var(--control-radius)] border border-slate-200 bg-slate-50 p-3">
                            <div className="text-[12px] text-slate-500">组织节点</div>
                            <div className="mt-1 text-[20px] font-semibold text-slate-900 tabular-nums">
                              {node.metrics.orgCount}
                            </div>
                          </div>
                          <div className="rounded-[var(--control-radius)] border border-slate-200 bg-slate-50 p-3">
                            <div className="text-[12px] text-slate-500">角色策略</div>
                            <div className="mt-1 text-[20px] font-semibold text-slate-900 tabular-nums">
                              {node.metrics.roleCount}
                            </div>
                          </div>
                          <div className="rounded-[var(--control-radius)] border border-slate-200 bg-slate-50 p-3">
                            <div className="text-[12px] text-slate-500">注册菜单</div>
                            <div className="mt-1 text-[20px] font-semibold text-slate-900 tabular-nums">
                              {node.metrics.menuCount}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="text-[12px] font-semibold text-slate-700">变更明细</div>
                          {node.changes.map((line) => (
                            <div
                              key={line}
                              className="rounded-[var(--control-radius)] border border-slate-200 bg-slate-50/50 px-3 py-2 text-[var(--control-font-size)] text-slate-700"
                            >
                              {line}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4 transition-all duration-200">
          <div className="overflow-x-auto rounded-[var(--control-radius)] border border-slate-200 bg-white px-6 py-8">
            <div className="relative flex min-w-[680px] items-start justify-between gap-6">
              <div className="absolute left-6 right-6 top-3 h-0.5 bg-slate-200" />
              {filteredNodes.map((node) => {
                const isActive = activeNode?.id === node.id;
                const style = CATEGORY_STYLE[node.category];
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setActiveId(node.id)}
                    className="relative flex min-w-[180px] flex-1 flex-col items-center text-center transition-all duration-150"
                  >
                    <span
                      className={`z-10 mb-3 h-5 w-5 rounded-full border-2 border-white ring-4 transition-transform duration-150 ${style.dot} ${style.ring} ${
                        isActive ? 'scale-125' : 'hover:scale-110'
                      }`}
                    />
                    <span
                      className={`text-[14px] font-semibold ${
                        isActive ? 'text-blue-600' : 'text-slate-900'
                      }`}
                    >
                      {node.version}
                    </span>
                    <span className="mt-0.5 text-[12px] text-slate-500 tabular-nums">
                      {node.date}
                    </span>
                    <span
                      className={`mt-1.5 rounded border px-2 py-0.5 text-[11px] font-medium ${style.badge}`}
                    >
                      {node.category}
                    </span>
                    <span className="mt-1.5 line-clamp-2 text-[12px] text-slate-600">
                      {node.summary}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {activeNode && (
            <Card
              title={`快照详情 ${activeNode.version}`}
              extra={<StatusBadge status={activeNode.status} />}
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--control-font-size)] text-slate-700">
                  <span>{activeNode.summary}</span>
                  <span className="text-[12px] text-slate-500 tabular-nums">
                    负责人 {activeNode.author} 日期 {activeNode.date}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-[var(--control-radius)] border border-slate-200 bg-slate-50 p-3">
                    <div className="text-[12px] text-slate-500">组织节点</div>
                    <div className="mt-1 text-[20px] font-semibold text-slate-900 tabular-nums">
                      {activeNode.metrics.orgCount}
                    </div>
                  </div>
                  <div className="rounded-[var(--control-radius)] border border-slate-200 bg-slate-50 p-3">
                    <div className="text-[12px] text-slate-500">角色策略</div>
                    <div className="mt-1 text-[20px] font-semibold text-slate-900 tabular-nums">
                      {activeNode.metrics.roleCount}
                    </div>
                  </div>
                  <div className="rounded-[var(--control-radius)] border border-slate-200 bg-slate-50 p-3">
                    <div className="text-[12px] text-slate-500">注册菜单</div>
                    <div className="mt-1 text-[20px] font-semibold text-slate-900 tabular-nums">
                      {activeNode.metrics.menuCount}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-[var(--control-font-size)] font-semibold text-slate-900">
                    变更清单
                  </div>
                  {activeNode.changes.map((line) => (
                    <div
                      key={line}
                      className="rounded-[var(--control-radius)] border border-slate-200 px-3 py-2 text-[var(--control-font-size)] text-slate-700"
                    >
                      {line}
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      <Drawer
        open={createOpen}
        title="新增节点"
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <Button onClick={() => setCreateOpen(false)}>取消</Button>
            <Button variant="primary" onClick={handleAddNode}>
              确定添加
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700">版本号</label>
              <Input
                value={formVersion}
                onChange={(e) => setFormVersion(e.target.value)}
                placeholder="例如 V1.3"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700">节点分类</label>
              <Select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as NodeCategory)}
              >
                <option value="里程碑">里程碑</option>
                <option value="变更">变更</option>
                <option value="交付">交付</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700">发布日期</label>
              <Input
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700">负责人</label>
              <Input
                value={formAuthor}
                onChange={(e) => setFormAuthor(e.target.value)}
                placeholder="请输入负责人"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700">节点摘要</label>
            <Input
              value={formSummary}
              onChange={(e) => setFormSummary(e.target.value)}
              placeholder="简要描述本节点核心内容"
            />
          </div>
        </div>
      </Drawer>
    </div>
  );
}
