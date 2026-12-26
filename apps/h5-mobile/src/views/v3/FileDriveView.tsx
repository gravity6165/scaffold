import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  CloudUpload,
  FileImage,
  Folder,
  LayoutGrid,
  List,
  MoreHorizontal,
  Plus,
  Search
} from 'lucide-react';
import { useMobileToast } from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

type ViewMode = 'list' | 'grid';
type SortMode = 'updated' | 'name' | 'size';
type NodeKind = 'folder' | 'pdf' | 'sheet' | 'doc' | 'image';

interface DriveNode {
  id: string;
  parentId: string;
  name: string;
  kind: NodeKind;
  meta: string;
  sortSize: number;
  sortDate: number;
}

const DRIVE_NODES: DriveNode[] = [
  { id: 'dir-sop', parentId: 'q4', name: '标准操作规范', kind: 'folder', meta: '12 项 更新于 12-22', sortSize: 0, sortDate: 20261222 },
  { id: 'dir-notes', parentId: 'q4', name: '评审会议纪要', kind: 'folder', meta: '8 项 更新于 12-20', sortSize: 0, sortDate: 20261220 },
  { id: 'f-1', parentId: 'q4', name: '项目二期立项方案_v2.pdf', kind: 'pdf', meta: '3.1 MB 林嘉禾 12-24 10:15', sortSize: 3100, sortDate: 20261224 },
  { id: 'f-2', parentId: 'q4', name: '2027_Q1_预算调整明细.xlsx', kind: 'sheet', meta: '840 KB 赵敏 12-23 16:40', sortSize: 840, sortDate: 20261223 },
  { id: 'f-3', parentId: 'q4', name: '华东区域协作规范手册.docx', kind: 'doc', meta: '1.6 MB 陈明 12-19 09:22', sortSize: 1600, sortDate: 20261219 },
  { id: 'f-4', parentId: 'q4', name: '现场巡检归档样例_01.jpg', kind: 'image', meta: '2.4 MB 陆远 12-18 14:05', sortSize: 2400, sortDate: 20261218 },
  { id: 'f-sop-1', parentId: 'dir-sop', name: '早晚交接标准清单.pdf', kind: 'pdf', meta: '680 KB 林嘉禾 12-22', sortSize: 680, sortDate: 20261222 },
  { id: 'f-sop-2', parentId: 'dir-sop', name: '异常处理流程图解.docx', kind: 'doc', meta: '1.2 MB 周宇航 12-18', sortSize: 1200, sortDate: 20261218 },
  { id: 'f-notes-1', parentId: 'dir-notes', name: '12月里程碑评审纪要.docx', kind: 'doc', meta: '520 KB 陈明 12-20', sortSize: 520, sortDate: 20261220 }
];

const SORT_LABELS: Record<SortMode, string> = {
  updated: '按更新时间',
  name: '按名称排序',
  size: '按文件大小'
};

function NodeIcon({ kind }: { kind: NodeKind }) {
  if (kind === 'folder') {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
        <Folder className="h-5 w-5 fill-current" />
      </div>
    );
  }
  if (kind === 'pdf') {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--m-border)] bg-[var(--m-surface-inset)] text-[10px] font-bold text-[var(--h5-danger)]">
        PDF
      </div>
    );
  }
  if (kind === 'sheet') {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--m-border)] bg-[var(--m-surface)] text-[10px] font-bold text-[var(--h5-success)]">
        XLS
      </div>
    );
  }
  if (kind === 'image') {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--m-border)] bg-[var(--m-surface-inset)] text-[var(--m-text-secondary)]">
        <FileImage className="h-4 w-4" />
      </div>
    );
  }
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--m-border)] bg-[var(--m-surface-inset)] text-[10px] font-bold text-[var(--brand-primary)]">
      DOC
    </div>
  );
}

export interface FileDriveViewProps {
  onBack: () => void;
}

export function FileDriveView({ onBack: _onBack }: FileDriveViewProps) {
  const { showToast } = useMobileToast();
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [sortMode, setSortMode] = useState<SortMode>('updated');
  const [folderStack, setFolderStack] = useState<Array<{ id: string; name: string }>>([
    { id: 'root', name: '团队空间' },
    { id: 'lib', name: '季度资料库' },
    { id: 'q4', name: '2026-Q4' }
  ]);

  const currentFolder = folderStack[folderStack.length - 1];

  const visibleNodes = useMemo(() => {
    const targetParentId = currentFolder.id === 'root' || currentFolder.id === 'lib' ? 'q4' : currentFolder.id;
    const filtered = DRIVE_NODES.filter((node) => node.parentId === targetParentId);
    return [...filtered].sort((a, b) => {
      if (a.kind === 'folder' && b.kind !== 'folder') return -1;
      if (a.kind !== 'folder' && b.kind === 'folder') return 1;
      if (sortMode === 'name') return a.name.localeCompare(b.name, 'zh-CN');
      if (sortMode === 'size') return b.sortSize - a.sortSize;
      return b.sortDate - a.sortDate;
    });
  }, [currentFolder.id, sortMode]);

  const openNode = (node: DriveNode) => {
    if (node.kind === 'folder') {
      setFolderStack((prev) => [...prev, { id: node.id, name: node.name }]);
      return;
    }
    showToast(`正在打开 ${node.name}`, 'info');
  };

  const jumpToCrumb = (index: number) => {
    setFolderStack((prev) => prev.slice(0, index + 1));
  };

  const cycleSort = () => {
    setSortMode((prev) =>
      prev === 'updated' ? 'name' : prev === 'name' ? 'size' : 'updated'
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
      <header className="shrink-0 border-b border-[var(--m-border)] bg-[var(--m-surface)]">
        <div className="flex h-11 items-center justify-between px-3">
          <h1 className="text-base font-semibold text-[var(--m-text-primary)]">文件空间</h1>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="搜索文件"
              data-mobile-interactive="true"
              onClick={() => showToast('请输入文件关键词', 'info')}
              className="h-8 w-8 rounded-lg p-0 text-[var(--m-text-secondary)] hover:bg-[var(--m-surface-inset)]"
            >
              <Search className="h-5 w-5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="传输队列"
              data-mobile-interactive="true"
              onClick={() => showToast('2 个文件正在上传中', 'info')}
              className="relative h-8 w-8 rounded-lg p-0 text-[var(--m-text-secondary)] hover:bg-[var(--m-surface-inset)]"
            >
              <ArrowUpDown className="h-5 w-5" />
              <span className="absolute right-0.5 top-0.5 flex h-[14px] min-w-[14px] items-center justify-center rounded-full bg-[var(--h5-danger)] px-1 text-2xs font-semibold leading-none text-white tabular-nums">
                2
              </span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="上传文件"
              data-mobile-interactive="true"
              onClick={() => showToast('已打开上传菜单', 'info')}
              className="h-8 w-8 rounded-lg p-0 text-[var(--m-text-secondary)] hover:bg-[var(--m-surface-inset)]"
            >
              <Plus className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <nav
          aria-label="目录路径"
          className="scrollbar-none flex h-[38px] items-center gap-1 overflow-x-auto whitespace-nowrap border-t border-[var(--m-divider)] bg-[var(--m-surface)] px-3 text-xs"
        >
          {folderStack.map((crumb, idx) => {
            const isLast = idx === folderStack.length - 1;
            return (
              <React.Fragment key={crumb.id}>
                {idx > 0 ? (
                  <span className="text-xs text-[var(--m-text-secondary)]">›</span>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  data-mobile-interactive="true"
                  onClick={() => jumpToCrumb(idx)}
                  className={cn(
                    'h-6 shrink-0 px-0.5 text-xs',
                    isLast
                      ? 'font-semibold tabular-nums text-[var(--m-text-primary)] hover:bg-transparent hover:text-[var(--m-text-primary)]'
                      : 'text-[var(--brand-primary)] hover:bg-transparent hover:text-[var(--brand-primary)]'
                  )}
                >
                  {crumb.name}
                </Button>
              </React.Fragment>
            );
          })}
        </nav>
      </header>

      <main className="scrollbar-none flex min-h-0 flex-1 flex-col overflow-y-auto pb-4">
        <div className="shrink-0 px-3 pt-2">
          <Button
            type="button"
            variant="ghost"
            data-mobile-interactive="true"
            onClick={() => showToast('传输队列 2 个文件上传中 68%', 'info')}
            className="flex h-[34px] w-full items-center justify-between gap-2 rounded-md border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] px-2.5 text-xs font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]"
          >
            <span className="flex min-w-0 items-center gap-1.5 tabular-nums">
              <CloudUpload className="h-4 w-4 shrink-0" />
              <span className="truncate">传输队列 2 个文件上传中 68%</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0" />
          </Button>
        </div>

        <div className="flex shrink-0 items-center justify-between px-3 py-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-mobile-interactive="true"
            onClick={cycleSort}
            className="h-7 gap-0.5 px-0 text-xs text-[var(--m-text-secondary)] hover:bg-transparent hover:text-[var(--m-text-primary)]"
          >
            <span>{SORT_LABELS[sortMode]}</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={viewMode === 'list' ? '切换宫格视图' : '切换列表视图'}
            data-mobile-interactive="true"
            onClick={() => setViewMode((prev) => (prev === 'list' ? 'grid' : 'list'))}
            className="h-7 w-7 rounded-lg p-0 text-[var(--m-text-secondary)] hover:bg-[var(--m-surface-inset)]"
          >
            {viewMode === 'list' ? (
              <LayoutGrid className="h-[18px] w-[18px]" />
            ) : (
              <List className="h-[18px] w-[18px]" />
            )}
          </Button>
        </div>

        {viewMode === 'list' ? (
          <section className="divide-y divide-[var(--m-divider)] border-y border-[var(--m-border)] bg-[var(--m-surface)]">
            {visibleNodes.map((node) => (
              <div
                key={node.id}
                className="flex h-[62px] items-center gap-3 px-3"
              >
                <Button
                  type="button"
                  variant="ghost"
                  data-mobile-interactive="true"
                  onClick={() => openNode(node)}
                  className="flex h-auto min-w-0 flex-1 items-center justify-start gap-3 p-0 text-left hover:bg-transparent"
                >
                  <NodeIcon kind={node.kind} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[var(--m-text-primary)]">
                      {node.name}
                    </p>
                    <p className="truncate text-11 tabular-nums text-[var(--m-text-secondary)]">
                      {node.meta}
                    </p>
                  </div>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="更多操作"
                  data-mobile-interactive="true"
                  onClick={() => showToast(`已打开 ${node.name} 操作菜单`, 'info')}
                  className="h-8 w-8 shrink-0 rounded-lg p-0 text-[var(--m-text-tertiary)] hover:bg-[var(--m-surface-inset)]"
                >
                  <MoreHorizontal className="h-[18px] w-[18px]" />
                </Button>
              </div>
            ))}
          </section>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 px-3">
            {visibleNodes.map((node) => (
              <Button
                key={node.id}
                type="button"
                variant="ghost"
                data-mobile-interactive="true"
                onClick={() => openNode(node)}
                className="flex h-auto flex-col items-start justify-start rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3 text-left hover:bg-[var(--m-surface-inset)]"
              >
                <NodeIcon kind={node.kind} />
                <div className="mt-2.5 w-full truncate text-[13px] font-semibold text-[var(--m-text-primary)]">
                  {node.name}
                </div>
                <div className="mt-1 w-full truncate text-11 tabular-nums text-[var(--m-text-secondary)]">
                  {node.meta}
                </div>
              </Button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
