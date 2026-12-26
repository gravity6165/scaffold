'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import type { CheckableTreeProps } from './types';

export function CheckableTree({
  groups,
  checkedIds,
  onChange,
  className = ''
}: CheckableTreeProps) {
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>([]);

  const allLeafIdSet = new Set<string>();
  for (const group of groups) {
    for (const child of group.children) {
      allLeafIdSet.add(child.id);
    }
  }

  const normalizedChecked = checkedIds.filter((id) => allLeafIdSet.has(id));

  const toggleExpand = (groupId: string) => {
    setCollapsedGroups((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]
    );
  };

  const toggleGroup = (leafIds: string[]) => {
    const allSelected = leafIds.length > 0 && leafIds.every((id) => normalizedChecked.includes(id));
    if (allSelected) {
      onChange(normalizedChecked.filter((id) => !leafIds.includes(id)));
      return;
    }
    const next = new Set(normalizedChecked);
    for (const id of leafIds) {
      next.add(id);
    }
    onChange(Array.from(next));
  };

  const toggleLeaf = (leafId: string) => {
    if (normalizedChecked.includes(leafId)) {
      onChange(normalizedChecked.filter((id) => id !== leafId));
      return;
    }
    onChange([...normalizedChecked, leafId]);
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {groups.map((group) => {
        const leafIds = group.children.map((c) => c.id);
        const selectedCount = leafIds.filter((id) => normalizedChecked.includes(id)).length;
        const allChecked = leafIds.length > 0 && selectedCount === leafIds.length;
        const indeterminate = selectedCount > 0 && selectedCount < leafIds.length;
        const expanded = !collapsedGroups.includes(group.id);

        return (
          <div
            key={group.id}
            data-slot="checkable-tree-group"
            data-group-id={group.id}
            className="rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)]"
          >
            <div className="flex items-center justify-between bg-[var(--surface-subtle)] px-3 py-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={expanded ? '收起分组' : '展开分组'}
                  aria-expanded={expanded}
                  onClick={() => toggleExpand(group.id)}
                  className="flex h-5 w-5 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--border-split)] hover:text-[var(--text-primary)]"
                >
                  {expanded ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                </button>
                <Checkbox
                  checked={indeterminate ? 'indeterminate' : allChecked}
                  onCheckedChange={() => toggleGroup(leafIds)}
                  aria-label={group.label}
                />
                <span
                  className="cursor-pointer text-[14px] leading-[22px] font-semibold text-[var(--text-primary)]"
                  onClick={() => toggleExpand(group.id)}
                >
                  {group.label}
                </span>
              </div>
              <span className="rounded border border-[var(--border-split)] bg-[var(--surface-card)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
                {selectedCount}/{leafIds.length}
              </span>
            </div>
            {expanded && (
              <div className="divide-y divide-[var(--border-split)] border-t border-[var(--border-split)]">
                {group.children.map((leaf) => {
                  const checked = normalizedChecked.includes(leaf.id);
                  return (
                    <label
                      key={leaf.id}
                      data-slot="checkable-tree-leaf"
                      data-leaf-id={leaf.id}
                      className="flex cursor-pointer items-center justify-between py-2.5 pl-10 pr-3 transition-colors hover:bg-[var(--surface-subtle)]"
                    >
                      <div className="flex items-center gap-2.5">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleLeaf(leaf.id)}
                        />
                        <span className="text-[14px] leading-[22px] text-[var(--text-primary)]">{leaf.label}</span>
                      </div>
                      {leaf.meta && (
                        <span className="font-mono text-[12px] text-[var(--text-secondary)]">
                          {leaf.meta}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
