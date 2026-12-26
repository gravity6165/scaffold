'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import { Input, PageHeader } from '@/components/ui/primitives';
import { KpiRow, TableFilterSlotProvider } from '@/components/ui/DataTable';
import { cn } from '@/lib/utils';
import type { TreeNodeItem, TreeTableShellProps } from './types';

function filterTree(nodes: TreeNodeItem[], keyword: string): TreeNodeItem[] {
  const q = keyword.trim().toLowerCase();
  if (!q) {
    return nodes;
  }
  const result: TreeNodeItem[] = [];
  for (const node of nodes) {
    const children = node.children ? filterTree(node.children, q) : [];
    if (node.label.toLowerCase().includes(q) || children.length > 0) {
      result.push({
        ...node,
        children: children.length > 0 ? children : undefined
      });
    }
  }
  return result;
}

function collectExpandableIds(nodes: TreeNodeItem[], acc: string[] = []): string[] {
  for (const node of nodes) {
    if (node.children && node.children.length > 0) {
      acc.push(node.id);
      collectExpandableIds(node.children, acc);
    }
  }
  return acc;
}

export function TreeTableShell({
  meta,
  title,
  treeTitle = '组织层级',
  treeSearchPlaceholder = '搜索节点',
  treeSearchValue,
  onTreeSearchChange,
  treeNodes,
  selectedTreeId,
  onSelectTreeNode,
  actions,
  kpis,
  filters,
  children,
  className = ''
}: TreeTableShellProps) {
  const [internalSearch, setInternalSearch] = useState('');
  const searchValue = treeSearchValue ?? internalSearch;
  const handleSearchChange = (value: string) => {
    if (onTreeSearchChange) {
      onTreeSearchChange(value);
    } else {
      setInternalSearch(value);
    }
  };

  const [collapsedIds, setCollapsedIds] = useState<string[]>([]);

  const visibleNodes = useMemo(
    () => filterTree(treeNodes, searchValue),
    [treeNodes, searchValue]
  );

  const allExpandableIds = useMemo(
    () => collectExpandableIds(treeNodes),
    [treeNodes]
  );

  const isFiltering = searchValue.trim().length > 0;

  const toggleExpand = (id: string) => {
    setCollapsedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const renderNodes = (nodes: TreeNodeItem[], depth = 0) => {
    return nodes.map((node) => {
      const hasChildren = Boolean(node.children && node.children.length > 0);
      const isExpanded = isFiltering || !collapsedIds.includes(node.id);
      const isActive = selectedTreeId === node.id;

      return (
        <div
          key={node.id}
          role="treeitem"
          aria-expanded={hasChildren ? isExpanded : undefined}
          aria-selected={isActive}
          className="outline-none"
        >
          <div
            data-slot="tree-node"
            data-node-id={node.id}
            data-active={isActive ? 'true' : 'false'}
            style={{ paddingLeft: `${depth * 14 + 8}px` }}
            className={`group flex cursor-pointer items-center gap-1.5 rounded-[6px] py-1.5 pr-2 text-[14px] leading-[22px] transition-colors ${
              isActive
                ? 'bg-[var(--brand-primary-soft)] font-medium text-[var(--brand-primary)]'
                : 'text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]'
            }`}
            onClick={() => onSelectTreeNode(node.id)}
          >
            {hasChildren ? (
              <button
                type="button"
                aria-label={isExpanded ? '收起' : '展开'}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleExpand(node.id);
                }}
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--border-split)] hover:text-[var(--text-primary)]"
              >
                {isExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>
            ) : (
              <span className="h-4 w-4 shrink-0" />
            )}
            <span className="min-w-0 flex-1 truncate">{node.label}</span>
            {node.badge !== undefined && (
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] tabular-nums ${
                  isActive
                    ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                    : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {node.badge}
              </span>
            )}
          </div>
          {hasChildren && isExpanded && node.children && (
            <div role="group" className="mt-0.5 space-y-0.5">
              {renderNodes(node.children, depth + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <div
      data-archetype="tree-table"
      data-archetype-entity={meta.entity}
      data-archetype-surface={meta.surface}
      className={cn('flex flex-col gap-[var(--layout-gap)]', className)}
    >
      <PageHeader title={title} actions={actions} />
      <div className="flex flex-col gap-[var(--layout-gap)] lg:flex-row lg:items-start">
        <aside className="w-full shrink-0 rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] shadow-antd-card lg:w-[260px]">
          <div className="flex items-center justify-between border-b border-[var(--border-split)] px-4 py-3">
            <span className="text-[14px] leading-[22px] font-semibold text-[var(--text-primary)]">{treeTitle}</span>
            {allExpandableIds.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setCollapsedIds((prev) =>
                    prev.length > 0 ? [] : allExpandableIds
                  )
                }
                className="text-[12px] text-[var(--text-secondary)] hover:text-[var(--brand-primary)]"
              >
                {collapsedIds.length > 0 ? '全部展开' : '全部收起'}
              </button>
            )}
          </div>
          <div className="p-3">
            <div className="relative mb-2.5">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
              <Input
                data-slot="tree-search"
                value={searchValue}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={treeSearchPlaceholder}
                className="pl-8"
              />
            </div>
            {visibleNodes.length > 0 ? (
              <div
                role="tree"
                className="max-h-[calc(100vh-280px)] space-y-0.5 overflow-y-auto"
              >
                {renderNodes(visibleNodes)}
              </div>
            ) : (
              <div className="py-6 text-center text-[14px] text-[var(--text-secondary)]">
                暂无匹配节点
              </div>
            )}
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-[var(--layout-gap)]">
          {kpis && kpis.length > 0 && <KpiRow items={kpis} className="mb-0" />}
          <TableFilterSlotProvider filters={filters}>
            {children}
          </TableFilterSlotProvider>
        </div>
      </div>
    </div>
  );
}
