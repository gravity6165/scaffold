import React, { useMemo, useState } from 'react';
import { Check, ChevronRight, FolderTree, GitBranch, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MobileNavBar, useMobileToast } from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

interface DeptNode {
  id: string;
  name: string;
  memberCount: number;
  parentId: string | null;
}

interface MemberNode {
  id: string;
  name: string;
  role: string;
  deptId: string;
  isLead?: boolean;
}

const DEPARTMENTS: DeptNode[] = [
  { id: 'root', name: '星河协同科技', memberCount: 48, parentId: null },
  { id: 'ops', name: '运营中心', memberCount: 24, parentId: 'root' },
  { id: 'east', name: '华东区域服务组', memberCount: 18, parentId: 'ops' },
  { id: 'delivery', name: '项目交付一部', memberCount: 12, parentId: 'east' },
  { id: 'admin', name: '综合行政组', memberCount: 6, parentId: 'east' },
  { id: 'south', name: '华南区域服务组', memberCount: 6, parentId: 'ops' },
  { id: 'supply', name: '供应链中心', memberCount: 24, parentId: 'root' }
];

const MEMBERS: MemberNode[] = [
  { id: 'm1', name: '陈明', role: '高级运营经理', deptId: 'east', isLead: true },
  { id: 'm2', name: '林嘉禾', role: '项目统筹', deptId: 'east' },
  { id: 'm3', name: '周宇航', role: '运营分析师', deptId: 'east' },
  { id: 'm4', name: '赵敏', role: '预算复核', deptId: 'east' },
  { id: 'm5', name: '许诺', role: '交付主管', deptId: 'delivery', isLead: true },
  { id: 'm6', name: '沈悦', role: '交付专员', deptId: 'delivery' },
  { id: 'm7', name: '陆远', role: '行政统筹', deptId: 'admin', isLead: true },
  { id: 'm8', name: '吴桐', role: '采购协理', deptId: 'supply' },
  { id: 'm9', name: '程立群', role: '区域经理', deptId: 'south', isLead: true }
];

export interface OrgTreePickerViewProps {
  onBack: () => void;
}

export function OrgTreePickerView({ onBack }: OrgTreePickerViewProps) {
  const { showToast } = useMobileToast();
  const [currentDeptId, setCurrentDeptId] = useState<string>('east');
  const [keyword, setKeyword] = useState<string>('');
  const [selectedDeptIds, setSelectedDeptIds] = useState<string[]>(['admin']);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>(['m1', 'm2']);

  const deptMap = useMemo(() => {
    const map: Record<string, DeptNode> = {};
    for (const dept of DEPARTMENTS) {
      map[dept.id] = dept;
    }
    return map;
  }, []);

  const breadcrumbs = useMemo(() => {
    const trail: DeptNode[] = [];
    let cursor = deptMap[currentDeptId];
    while (cursor) {
      trail.unshift(cursor);
      cursor = cursor.parentId ? deptMap[cursor.parentId] : undefined!;
    }
    return trail;
  }, [currentDeptId, deptMap]);

  const childDepts = useMemo(() => {
    const q = keyword.trim();
    if (q) {
      return DEPARTMENTS.filter((d) => d.id !== 'root' && d.name.includes(q));
    }
    return DEPARTMENTS.filter((d) => d.parentId === currentDeptId);
  }, [currentDeptId, keyword]);

  const directMembers = useMemo(() => {
    const q = keyword.trim();
    if (q) {
      return MEMBERS.filter((m) => m.name.includes(q) || m.role.includes(q));
    }
    return MEMBERS.filter((m) => m.deptId === currentDeptId);
  }, [currentDeptId, keyword]);

  const currentDept = deptMap[currentDeptId] ?? DEPARTMENTS[0];
  const allCurrentSelected = useMemo(() => {
    const hasItems = childDepts.length > 0 || directMembers.length > 0;
    if (!hasItems) return false;
    return (
      childDepts.every((d) => selectedDeptIds.includes(d.id)) &&
      directMembers.every((m) => selectedMemberIds.includes(m.id))
    );
  }, [childDepts, directMembers, selectedDeptIds, selectedMemberIds]);

  const totalSelectedCount = useMemo(() => {
    const deptPeople = selectedDeptIds.reduce((sum, id) => sum + (deptMap[id]?.memberCount ?? 0), 0);
    return deptPeople + selectedMemberIds.length;
  }, [deptMap, selectedDeptIds, selectedMemberIds]);

  const toggleDept = (id: string) => {
    setSelectedDeptIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleMember = (id: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allCurrentSelected) {
      const deptSet = new Set(childDepts.map((d) => d.id));
      const memberSet = new Set(directMembers.map((m) => m.id));
      setSelectedDeptIds((prev) => prev.filter((id) => !deptSet.has(id)));
      setSelectedMemberIds((prev) => prev.filter((id) => !memberSet.has(id)));
      return;
    }
    setSelectedDeptIds((prev) => Array.from(new Set([...prev, ...childDepts.map((d) => d.id)])));
    setSelectedMemberIds((prev) => Array.from(new Set([...prev, ...directMembers.map((m) => m.id)])));
  };

  const selectedMembersList = useMemo(
    () => MEMBERS.filter((m) => selectedMemberIds.includes(m.id)),
    [selectedMemberIds]
  );

  const selectedDeptsList = useMemo(
    () => DEPARTMENTS.filter((d) => selectedDeptIds.includes(d.id)),
    [selectedDeptIds]
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
      <MobileNavBar title="选择部门或成员" onBack={onBack} />

      <div className="shrink-0 border-b border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-3 py-2">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-2.5 h-4 w-4 text-[var(--m-text-tertiary)]" />
          <Input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索成员姓名或部门"
            data-mobile-interactive="true"
            className="h-9 rounded-md border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] pl-8 pr-8 text-[13px] text-[var(--m-text-primary)] placeholder:text-[var(--m-text-tertiary)]"
          />
          {keyword ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              data-mobile-interactive="true"
              aria-label="清空搜索"
              onClick={() => setKeyword('')}
              className="absolute right-1 h-7 w-7 rounded-full p-0 text-[var(--m-text-tertiary)]"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          ) : null}
        </div>
      </div>

      {!keyword.trim() ? (
        <div className="scrollbar-none flex h-9 shrink-0 items-center gap-1 overflow-x-auto border-b border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-3">
          {breadcrumbs.map((node, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={node.id}>
                {idx > 0 ? <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--m-text-tertiary)]" /> : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  data-mobile-interactive="true"
                  onClick={() => setCurrentDeptId(node.id)}
                  className={cn(
                    'h-7 shrink-0 px-1 text-xs hover:bg-transparent',
                    isLast
                      ? 'font-semibold text-[var(--m-text-primary)]'
                      : 'font-normal text-[var(--brand-primary)]'
                  )}
                >
                  {node.name}
                </Button>
              </React.Fragment>
            );
          })}
        </div>
      ) : null}

      <main className="scrollbar-none min-h-0 flex-1 overflow-y-auto">
        <div className="mb-2.5 border-b border-[var(--m-border-subtle)] bg-[var(--m-surface)]">
          <Button
            type="button"
            variant="ghost"
            data-mobile-interactive="true"
            onClick={toggleSelectAll}
            className="flex h-11 w-full items-center justify-start gap-2.5 rounded-none px-3 text-[13px] font-normal text-[var(--m-text-primary)] hover:bg-[var(--m-surface-inset)]"
          >
            <span
              className={cn(
                'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border',
                allCurrentSelected
                  ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                  : 'border-[var(--m-border-subtle)] bg-[var(--m-surface)]'
              )}
            >
              {allCurrentSelected ? <Check className="h-3 w-3" /> : null}
            </span>
            <span className="tabular-nums">全选当前层级 {currentDept.memberCount} 人</span>
          </Button>
        </div>

        {childDepts.length > 0 ? (
          <section className="mb-2.5 divide-y divide-[var(--m-border-subtle)] border-y border-[var(--m-border-subtle)] bg-[var(--m-surface)]">
            {childDepts.map((dept) => {
              const checked = selectedDeptIds.includes(dept.id);
              return (
                <div key={dept.id} className="flex h-[52px] items-center justify-between px-3">
                  <Button
                    type="button"
                    variant="ghost"
                    data-mobile-interactive="true"
                    onClick={() => toggleDept(dept.id)}
                    className="flex h-full min-w-0 flex-1 items-center justify-start gap-2.5 rounded-none px-0 text-left font-normal hover:bg-transparent"
                  >
                    <span
                      className={cn(
                        'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border',
                        checked
                          ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                          : 'border-[var(--m-border-subtle)] bg-[var(--m-surface)]'
                      )}
                    >
                      {checked ? <Check className="h-3 w-3" /> : null}
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
                      <FolderTree className="h-4 w-4" />
                    </span>
                    <span className="truncate text-sm text-[var(--m-text-primary)]">
                      {dept.name} <span className="tabular-nums text-[var(--m-text-tertiary)]">{dept.memberCount}</span>
                    </span>
                  </Button>
                  <div className="flex shrink-0 items-center border-l border-[var(--m-border-subtle)] pl-2.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      data-mobile-interactive="true"
                      onClick={() => {
                        setKeyword('');
                        setCurrentDeptId(dept.id);
                      }}
                      className="h-7 gap-1 px-1.5 text-xs font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)]"
                    >
                      <GitBranch className="h-3.5 w-3.5" />
                      <span>下级</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </section>
        ) : null}

        {directMembers.length > 0 ? (
          <section className="divide-y divide-[var(--m-border-subtle)] border-y border-[var(--m-border-subtle)] bg-[var(--m-surface)]">
            {directMembers.map((member) => {
              const checked = selectedMemberIds.includes(member.id);
              return (
                <Button
                  key={member.id}
                  type="button"
                  variant="ghost"
                  data-mobile-interactive="true"
                  onClick={() => toggleMember(member.id)}
                  className="flex h-[58px] w-full items-center justify-start gap-2.5 rounded-none px-3 text-left font-normal hover:bg-[var(--m-surface-inset)]"
                >
                  <span
                    className={cn(
                      'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border',
                      checked
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                        : 'border-[var(--m-border-subtle)] bg-[var(--m-surface)]'
                    )}
                  >
                    {checked ? <Check className="h-3 w-3" /> : null}
                  </span>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--m-surface-inset)] text-xs font-semibold text-[var(--m-text-primary)]">
                    {member.name.slice(-1)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-[var(--m-text-primary)]">
                        {member.name}
                      </span>
                      {member.isLead ? (
                        <span className="rounded bg-[var(--brand-primary-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--brand-primary)]">
                          负责人
                        </span>
                      ) : null}
                    </span>
                    <span className="block truncate text-xs text-[var(--m-text-secondary)]">
                      {member.role}
                    </span>
                  </span>
                </Button>
              );
            })}
          </section>
        ) : null}

        {childDepts.length === 0 && directMembers.length === 0 ? (
          <div className="px-4 py-12 text-center text-[13px] text-[var(--m-text-tertiary)]">
            未找到匹配的部门或成员
          </div>
        ) : null}
      </main>

      <footer className="safe-pb flex shrink-0 items-center justify-between gap-2.5 border-t border-[var(--m-border-subtle)] bg-[var(--m-chrome-bg)] px-3 py-2.5">
        <div className="scrollbar-none flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
          {selectedMembersList.map((member) => (
            <Button
              key={member.id}
              type="button"
              variant="ghost"
              size="icon"
              data-mobile-interactive="true"
              aria-label={`移除 ${member.name}`}
              onClick={() => toggleMember(member.id)}
              className="h-7 w-7 shrink-0 rounded-full bg-[var(--m-surface-inset)] p-0 text-[11px] font-semibold text-[var(--m-text-primary)]"
            >
              {member.name.slice(-1)}
            </Button>
          ))}
          {selectedDeptsList.map((dept) => (
            <Button
              key={dept.id}
              type="button"
              variant="ghost"
              size="sm"
              data-mobile-interactive="true"
              onClick={() => toggleDept(dept.id)}
              className="h-7 shrink-0 gap-1 rounded-full bg-[var(--brand-primary-soft)] px-2 text-xs font-medium text-[var(--brand-primary)]"
            >
              <span>{dept.name}</span>
              <X className="h-3 w-3" />
            </Button>
          ))}
          <span className="shrink-0 text-xs font-medium tabular-nums text-[var(--brand-primary)]">
            已选 {totalSelectedCount} 人
          </span>
        </div>

        <Button
          type="button"
          data-mobile-interactive="true"
          disabled={totalSelectedCount === 0}
          onClick={() => showToast(`已确认选择 ${totalSelectedCount} 人`, 'success')}
          className="h-9 shrink-0 rounded-md bg-[var(--brand-primary)] px-4 text-[13px] font-semibold tabular-nums text-white hover:bg-[var(--brand-primary)]/90"
        >
          确定 {totalSelectedCount}
        </Button>
      </footer>
    </div>
  );
}
