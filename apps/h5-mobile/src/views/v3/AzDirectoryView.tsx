import React, { useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ChevronRight, Network, Plus, Search, Users, X } from 'lucide-react';
import { MobileNavBar, useMobileToast } from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

interface ContactItem {
  id: string;
  letter: string;
  name: string;
  department: string;
  role: string;
  initial: string;
}

const INDEX_BAR = [
  '↑',
  'A',
  'B',
  'C',
  'D',
  'F',
  'G',
  'H',
  'J',
  'L',
  'M',
  'Q',
  'S',
  'W',
  'X',
  'Y',
  'Z',
  '#'
] as const;

const CONTACTS: ContactItem[] = [
  { id: 'u1', letter: 'C', name: '陈明', department: '华东区域服务组', role: '高级运营经理', initial: '陈' },
  { id: 'u2', letter: 'C', name: '程浩', department: '项目交付一部', role: '交付主管', initial: '程' },
  { id: 'u3', letter: 'L', name: '林嘉禾', department: '华东区域服务组', role: '项目统筹', initial: '林' },
  { id: 'u4', letter: 'L', name: '陆远', department: '系统运维组', role: '平台工程师', initial: '陆' },
  { id: 'u5', letter: 'Z', name: '赵敏', department: '财务协同组', role: '预算复核', initial: '赵' },
  { id: 'u6', letter: 'Z', name: '周宇航', department: '华东区域服务组', role: '运营分析师', initial: '周' }
];

const GROUP_LETTERS = ['C', 'L', 'Z'] as const;

export interface AzDirectoryViewProps {
  onBack: () => void;
}

export function AzDirectoryView({ onBack }: AzDirectoryViewProps) {
  const { showToast } = useMobileToast();
  const [keyword, setKeyword] = useState('');
  const [activeLetter, setActiveLetter] = useState<string>('C');
  const topRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const grouped = useMemo(() => {
    const query = keyword.trim().toLowerCase();
    const filtered = query
      ? CONTACTS.filter(
          (c) =>
            c.name.toLowerCase().includes(query) ||
            c.department.toLowerCase().includes(query) ||
            c.role.toLowerCase().includes(query) ||
            c.letter.toLowerCase() === query
        )
      : CONTACTS;

    return GROUP_LETTERS.map((letter) => ({
      letter,
      items: filtered.filter((c) => c.letter === letter)
    })).filter((g) => g.items.length > 0);
  }, [keyword]);

  const jumpToLetter = (letter: string) => {
    if (letter === '↑') {
      setActiveLetter('C');
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    setActiveLetter(letter);
    const node = sectionRefs.current[letter];
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
      <MobileNavBar
        title="成员通讯录"
        onBack={onBack}
        className="shrink-0"
        right={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="添加成员"
            data-mobile-interactive="true"
            onClick={() => showToast('正在打开添加成员', 'info')}
            className="h-9 w-9 rounded-full text-[var(--m-text-primary)] hover:bg-[var(--m-surface-inset)]"
          >
            <Plus className="h-5 w-5" />
          </Button>
        }
      />

      <div className="shrink-0 border-b border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-3 py-2">
        <div className="flex h-9 items-center gap-2 rounded-md border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] px-2.5">
          <Search className="h-4 w-4 shrink-0 text-[var(--m-text-tertiary)]" />
          <Input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索姓名 部门或拼音首字母"
            data-mobile-interactive="true"
            className="h-full min-w-0 flex-1 border-0 bg-transparent px-0 text-sm text-[var(--m-text-primary)] shadow-none placeholder:text-[var(--m-text-tertiary)] focus-visible:ring-0"
          />
          {keyword ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="清除搜索"
              data-mobile-interactive="true"
              onClick={() => setKeyword('')}
              className="h-6 w-6 shrink-0 rounded-full text-[var(--m-text-tertiary)] hover:bg-[var(--m-surface)] hover:text-[var(--m-text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          ) : null}
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1">
        <main className="scrollbar-none min-w-0 flex-1 overflow-y-auto pr-5">
          <div ref={topRef} />

          <section className="divide-y divide-[var(--m-border-subtle)] border-b border-[var(--m-border-subtle)] bg-[var(--m-surface)]">
            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => showToast('正在打开组织架构', 'info')}
              className="flex h-12 w-full items-center justify-between rounded-none px-3 text-left font-normal hover:bg-[var(--m-surface-inset)]"
            >
              <span className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
                  <Network className="h-4 w-4" />
                </span>
                <span className="text-sm text-[var(--m-text-primary)]">按组织架构浏览</span>
              </span>
              <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => showToast('我的群组共 6 个', 'info')}
              className="flex h-12 w-full items-center justify-between rounded-none px-3 text-left font-normal hover:bg-[var(--m-surface-inset)]"
            >
              <span className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
                  <Users className="h-4 w-4" />
                </span>
                <span className="text-sm text-[var(--m-text-primary)]">我的群组</span>
              </span>
              <span className="flex items-center gap-1 text-[13px] tabular-nums text-[var(--m-text-secondary)]">
                <span>6</span>
                <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
              </span>
            </Button>
          </section>

          {grouped.length === 0 ? (
            <div className="py-12 text-center text-[13px] text-[var(--m-text-tertiary)]">
              未找到匹配成员
            </div>
          ) : (
            <div className="pb-6">
              {grouped.map((group) => (
                <div
                  key={group.letter}
                  ref={(el) => {
                    sectionRefs.current[group.letter] = el;
                  }}
                >
                  <div className="sticky top-0 z-10 flex h-6 items-center border-b border-[var(--m-border-subtle)] bg-[var(--m-canvas)] px-3 text-11 font-semibold text-[var(--m-text-secondary)]">
                    {group.letter}
                  </div>
                  <div className="divide-y divide-[var(--m-border-subtle)] bg-[var(--m-surface)]">
                    {group.items.map((contact) => (
                      <Button
                        key={contact.id}
                        type="button"
                        variant="ghost"
                        data-mobile-interactive="true"
                        onClick={() =>
                          showToast(`正在打开 ${contact.name} 的名片`, 'info')
                        }
                        className="flex min-h-[60px] w-full items-center gap-3 rounded-none px-3 py-2.5 text-left font-normal hover:bg-[var(--m-surface-inset)]"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-sm font-semibold text-[var(--m-text-primary)]">
                          {contact.initial}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-[var(--m-text-primary)]">
                            {contact.name}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-[var(--m-text-secondary)]">
                            {contact.department} {contact.role}
                          </span>
                        </span>
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>

        <nav
          aria-label="字母索引"
          className="absolute right-0.5 top-1/2 z-20 flex w-4 -translate-y-1/2 flex-col items-center gap-0.5"
        >
          {INDEX_BAR.map((letter) => {
            const available =
              letter === '↑' || grouped.some((g) => g.letter === letter);
            const active = activeLetter === letter;
            return (
              <Button
                key={letter}
                type="button"
                variant="ghost"
                size="icon"
                disabled={!available}
                data-mobile-interactive="true"
                onClick={() => jumpToLetter(letter)}
                className={cn(
                  'h-4 w-4 min-w-0 rounded-full p-0 text-[10px] font-semibold leading-none',
                  active
                    ? 'bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary)] hover:text-white'
                    : available
                      ? 'text-[var(--m-text-secondary)] hover:bg-[var(--m-surface-inset)] hover:text-[var(--m-text-primary)]'
                      : 'text-[var(--m-text-tertiary)] opacity-50'
                )}
              >
                {letter}
              </Button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
