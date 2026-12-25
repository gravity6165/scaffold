import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ArrowLeft,
  Bell,
  Clock,
  FileText,
  FolderOpen,
  LayoutGrid,
  MessageSquare,
  Search,
  Trash2,
  TrendingUp,
  Users,
  X
} from 'lucide-react';
import { useMobileToast } from '../../components/mobile/ui';

export interface SearchGuideViewProps {
  onBack: () => void;
  onSelectQuery?: (query: string) => void;
}

const INITIAL_HISTORY = [
  '项目立项申请',
  '预算调整单',
  '季度资料库',
  '陈明',
  '华东区域服务组',
  'PR-2026-0891'
];

const SCOPE_TILES = [
  { id: 'approval', label: '审批单据', icon: FileText },
  { id: 'file', label: '文件资料', icon: FolderOpen },
  { id: 'member', label: '人员成员', icon: Users },
  { id: 'app', label: '应用功能', icon: LayoutGrid },
  { id: 'chat', label: '聊天记录', icon: MessageSquare },
  { id: 'notice', label: '公告通知', icon: Bell }
];

const SUGGESTED_QUERIES = [
  { label: '待我处理的申请', trend: true },
  { label: '本周更新文档', trend: false },
  { label: 'Q1 预算汇总', trend: true }
];

export function SearchGuideView({ onBack, onSelectQuery }: SearchGuideViewProps) {
  const { showToast } = useMobileToast();
  const [query, setQuery] = useState('');
  const [history, setHistory] = useState<string[]>(INITIAL_HISTORY);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const applyQuery = (term: string) => {
    const clean = term.trim();
    if (!clean) {
      return;
    }
    setQuery(clean);
    setHistory((prev) => [clean, ...prev.filter((item) => item !== clean)].slice(0, 8));
    showToast(`已填入搜索词 ${clean}`, 'info');
    onSelectQuery?.(clean);
  };

  const clearHistory = () => {
    setHistory([]);
    showToast('已清空搜索历史', 'success');
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    applyQuery(query);
  };

  return (
    <div
      data-testid="v3-search-guide-view"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <header className="safe-pt flex min-h-[44px] shrink-0 items-center gap-1.5 border-b border-m-divider bg-[var(--m-chrome-bg)] px-2 pb-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="返回"
          data-mobile-interactive="true"
          onClick={onBack}
          className="h-9 w-9 shrink-0 rounded-full text-m-primary hover:bg-m-inset"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>

        <form onSubmit={handleSubmit} className="relative flex min-w-0 flex-1 items-center">
          <Search className="pointer-events-none absolute left-2.5 h-4 w-4 text-m-tertiary" />
          <Input
            ref={inputRef}
            type="text"
            value={query}
            data-testid="search-guide-input"
            data-mobile-interactive="true"
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索单据 文档 成员或应用"
            className="h-[34px] w-full rounded-full border border-brand bg-m-inset pl-8 pr-8 text-sm text-m-primary placeholder:text-m-tertiary focus-visible:ring-0 focus:border-brand"
          />
          {query ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="清空输入"
              data-mobile-interactive="true"
              data-testid="search-guide-clear-btn"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="absolute right-0.5 h-7 w-7 rounded-full p-0 text-m-tertiary hover:bg-m-border"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          ) : null}
        </form>

        <Button
          type="button"
          variant="ghost"
          data-mobile-interactive="true"
          onClick={onBack}
          className="h-8 shrink-0 px-2 text-base font-medium text-brand hover:bg-transparent hover:text-brand"
        >
          取消
        </Button>
      </header>

      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto space-y-2.5">
        <section className="bg-m-surface px-3.5 py-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-13 font-semibold text-m-primary">搜索历史</h2>
            {history.length > 0 ? (
              <Button
                type="button"
                variant="ghost"
                data-mobile-interactive="true"
                data-testid="search-history-clear"
                onClick={clearHistory}
                className="h-7 gap-1 px-1 text-sm font-normal text-m-secondary hover:bg-transparent"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>清空</span>
              </Button>
            ) : null}
          </div>

          {history.length === 0 ? (
            <p className="mt-2.5 text-sm text-m-tertiary">暂无搜索历史</p>
          ) : (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {history.map((term) => (
                <Button
                  key={term}
                  type="button"
                  variant="ghost"
                  data-mobile-interactive="true"
                  onClick={() => applyQuery(term)}
                  className="h-7 rounded-full border border-m-border bg-m-inset px-3 text-sm font-normal tabular-nums text-m-primary hover:bg-m-inset/80"
                >
                  {term}
                </Button>
              ))}
            </div>
          )}
        </section>

        <section className="bg-m-surface px-3.5 py-3.5">
          <h2 className="text-13 font-semibold text-m-primary">按范围快速查找</h2>
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {SCOPE_TILES.map((tile) => {
              const Icon = tile.icon;
              return (
                <Button
                  key={tile.id}
                  type="button"
                  variant="ghost"
                  data-mobile-interactive="true"
                  data-testid={`search-cat-${tile.id}`}
                  onClick={() => applyQuery(tile.label)}
                  className="flex h-auto min-h-[58px] flex-col items-center justify-center gap-1.5 rounded-m-card border border-m-border bg-m-inset/60 px-2 py-2.5 text-m-primary hover:bg-m-inset"
                >
                  <Icon className="h-4 w-4 text-m-secondary" />
                  <span className="text-sm font-normal">{tile.label}</span>
                </Button>
              );
            })}
          </div>
        </section>

        <section className="bg-m-surface px-3.5 py-3">
          <h2 className="pb-1 text-13 font-semibold text-m-primary">常用检索</h2>
          <div className="divide-y divide-m-divider">
            {SUGGESTED_QUERIES.map((item) => (
              <Button
                key={item.label}
                type="button"
                variant="ghost"
                data-mobile-interactive="true"
                onClick={() => applyQuery(item.label)}
                className="flex h-10 w-full items-center justify-start gap-2.5 rounded-none px-0 text-left text-base font-normal text-m-primary hover:bg-transparent hover:text-brand"
              >
                {item.trend ? (
                  <TrendingUp className="h-4 w-4 shrink-0 text-m-tertiary" />
                ) : (
                  <Clock className="h-4 w-4 shrink-0 text-m-tertiary" />
                )}
                <span className="truncate">{item.label}</span>
              </Button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
