'use client';

import React, { useMemo, useState } from 'react';
import { ChevronRight, Eye, FileSpreadsheet, FileText, Folder, Image as ImageIcon, LayoutGrid, List, PencilLine } from 'lucide-react';
import { Button, Card, Drawer, Input, PageHeader } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';

interface FileEntry {
  id: string;
  name: string;
  kind: 'folder' | 'doc' | 'sheet' | 'image';
  size: string;
  updatedAt: string;
  parentId: string;
  owner: string;
  summary: string;
}

const INITIAL_FILES: FileEntry[] = [
  { id: 'f1', name: '年度合同归档', kind: 'folder', size: '12 项', updatedAt: '2026-12-20', parentId: 'root', owner: '陈明远', summary: '包含华东与华南区年度签署文件' },
  { id: 'f2', name: '市场活动素材', kind: 'folder', size: '8 项', updatedAt: '2026-12-19', parentId: 'root', owner: '赵思琪', summary: '第四季度宣传视觉稿与海报原件' },
  { id: 'd1', name: 'Q4渠道合作方案', kind: 'doc', size: '2.4 MB', updatedAt: '2026-12-21', parentId: 'root', owner: '林静怡', summary: '梳理渠道分级政策与季度激励目标' },
  { id: 'd2', name: '月度预算汇总表', kind: 'sheet', size: '840 KB', updatedAt: '2026-12-18', parentId: 'root', owner: '周文博', summary: '各区域月度费用预算与执行对比' },
  { id: 'd3', name: '门店陈列参考图', kind: 'image', size: '4.1 MB', updatedAt: '2026-12-17', parentId: 'root', owner: '黄嘉慧', summary: '标准旗舰店门头与展架陈列照片' },
  { id: 'd4', name: '服务规范手册', kind: 'doc', size: '1.6 MB', updatedAt: '2026-12-15', parentId: 'root', owner: '吴俊杰', summary: '面向一线运营人员的日常操作指南' },
  { id: 'f1-1', name: '华东区合作协议', kind: 'doc', size: '1.9 MB', updatedAt: '2026-12-16', parentId: 'f1', owner: '陈明远', summary: '上海与杭州大区年度正式合同扫描件' },
  { id: 'f1-2', name: '华南区补充条款', kind: 'doc', size: '920 KB', updatedAt: '2026-12-14', parentId: 'f1', owner: '林静怡', summary: '深圳与广州门店续签补充协议' },
  { id: 'f2-1', name: '冬季主视觉定稿', kind: 'image', size: '5.8 MB', updatedAt: '2026-12-19', parentId: 'f2', owner: '赵思琪', summary: '线上线下统一投放主视觉画面' },
  { id: 'f2-2', name: '投放排期清单', kind: 'sheet', size: '510 KB', updatedAt: '2026-12-18', parentId: 'f2', owner: '孙晓雯', summary: '覆盖十二月各平台发布时间安排' },
];

function renderIcon(kind: FileEntry['kind']) {
  if (kind === 'folder') {
    return <Folder className="h-5 w-5 text-amber-500" />;
  }
  if (kind === 'sheet') {
    return <FileSpreadsheet className="h-5 w-5 text-emerald-600" />;
  }
  if (kind === 'image') {
    return <ImageIcon className="h-5 w-5 text-violet-600" />;
  }
  return <FileText className="h-5 w-5 text-blue-600" />;
}

function kindLabel(kind: FileEntry['kind']) {
  if (kind === 'folder') return '文件夹';
  if (kind === 'sheet') return '表格';
  if (kind === 'image') return '图片';
  return '文档';
}

export default function FileManagerPage() {
  const toast = useToast();
  const [files, setFiles] = useState<FileEntry[]>(INITIAL_FILES);
  const [currentFolderId, setCurrentFolderId] = useState('root');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'preview' | 'rename'>('preview');
  const [activeFile, setActiveFile] = useState<FileEntry | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const visibleFiles = useMemo(
    () => files.filter((item) => item.parentId === currentFolderId),
    [files, currentFolderId]
  );

  const currentFolder = useMemo(
    () => files.find((item) => item.id === currentFolderId) || null,
    [files, currentFolderId]
  );

  const openPreview = (item: FileEntry) => {
    setActiveFile(item);
    setDrawerMode('preview');
    setDrawerOpen(true);
  };

  const openRename = (item: FileEntry) => {
    setActiveFile(item);
    setRenameValue(item.name);
    setDrawerMode('rename');
    setDrawerOpen(true);
  };

  const saveRename = () => {
    if (!activeFile) return;
    const trimmed = renameValue.trim();
    if (!trimmed) {
      toast.warning('名称不能为空');
      return;
    }
    setFiles((prev) =>
      prev.map((item) => (item.id === activeFile.id ? { ...item, name: trimmed, updatedAt: '2026-12-22' } : item))
    );
    setDrawerOpen(false);
    toast.success(`已重命名为 ${trimmed}`);
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="文件管理"
        actions={
          <div className="flex items-center gap-1 rounded-[var(--control-radius)] border border-slate-200 bg-white p-0.5">
            <Button
              variant={viewMode === 'grid' ? 'primary' : 'ghost'}
              onClick={() => setViewMode('grid')}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              网格
            </Button>
            <Button
              variant={viewMode === 'list' ? 'primary' : 'ghost'}
              onClick={() => setViewMode('list')}
            >
              <List className="h-3.5 w-3.5" />
              列表
            </Button>
          </div>
        }
      />

      <Card>
        <div className="mb-4 flex items-center gap-1.5 text-[13px] text-slate-600">
          <button
            type="button"
            onClick={() => setCurrentFolderId('root')}
            className="font-medium text-[var(--brand-primary)] hover:underline"
          >
            全部文件
          </button>
          {currentFolder && (
            <>
              <ChevronRight className="h-4 w-4 text-slate-400" />
              <span className="font-medium text-slate-900">{currentFolder.name}</span>
            </>
          )}
        </div>

        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visibleFiles.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-[var(--control-radius)] border border-slate-200 bg-white p-4 transition-colors hover:border-blue-300"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--control-radius)] bg-slate-50">
                    {renderIcon(item.kind)}
                  </div>
                  <div className="min-w-0 flex-1">
                    {item.kind === 'folder' ? (
                      <button
                        type="button"
                        onClick={() => setCurrentFolderId(item.id)}
                        className="truncate text-left text-[14px] font-semibold text-slate-900 hover:text-[var(--brand-primary)]"
                      >
                        {item.name}
                      </button>
                    ) : (
                      <div className="truncate text-[14px] font-semibold text-slate-900">{item.name}</div>
                    )}
                    <div className="mt-1 flex items-center gap-2 text-[12px] text-slate-500">
                      <span>{kindLabel(item.kind)}</span>
                      <span className="tabular-nums">{item.size}</span>
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[12px] text-slate-500">
                  <span className="tabular-nums">{item.updatedAt}</span>
                  <div className="flex items-center gap-2">
                    <Button variant="link" onClick={() => openPreview(item)}>
                      <Eye className="h-3.5 w-3.5" />
                      预览
                    </Button>
                    <Button variant="link" onClick={() => openRename(item)}>
                      <PencilLine className="h-3.5 w-3.5" />
                      重命名
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-[var(--control-radius)] border border-slate-200">
            {visibleFiles.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {renderIcon(item.kind)}
                  {item.kind === 'folder' ? (
                    <button
                      type="button"
                      onClick={() => setCurrentFolderId(item.id)}
                      className="truncate text-[14px] font-medium text-slate-900 hover:text-[var(--brand-primary)]"
                    >
                      {item.name}
                    </button>
                  ) : (
                    <span className="truncate text-[14px] font-medium text-slate-900">{item.name}</span>
                  )}
                </div>
                <div className="flex items-center gap-5 text-[12px] text-slate-500">
                  <span>{kindLabel(item.kind)}</span>
                  <span className="w-16 text-right tabular-nums">{item.size}</span>
                  <span className="w-24 tabular-nums">{item.updatedAt}</span>
                  <div className="flex items-center gap-2">
                    <Button variant="link" onClick={() => openPreview(item)}>预览</Button>
                    <Button variant="link" onClick={() => openRename(item)}>重命名</Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Drawer
        open={drawerOpen}
        title={drawerMode === 'preview' ? '文件预览' : '重命名文件'}
        onClose={() => setDrawerOpen(false)}
        footer={
          drawerMode === 'rename' ? (
            <>
              <Button onClick={() => setDrawerOpen(false)}>取消</Button>
              <Button variant="primary" onClick={saveRename}>保存名称</Button>
            </>
          ) : (
            <Button onClick={() => setDrawerOpen(false)}>关闭</Button>
          )
        }
      >
        {activeFile && drawerMode === 'preview' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-[var(--control-radius)] border border-slate-200 bg-slate-50 p-4">
              {renderIcon(activeFile.kind)}
              <div>
                <div className="text-[14px] font-semibold text-slate-900">{activeFile.name}</div>
                <div className="text-[12px] text-slate-500">{kindLabel(activeFile.kind)} {activeFile.size}</div>
              </div>
            </div>
            <div className="space-y-2 text-[13px] text-slate-700">
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-500">负责人</span>
                <span>{activeFile.owner}</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-500">更新日期</span>
                <span className="tabular-nums">{activeFile.updatedAt}</span>
              </div>
              <div className="pt-1 leading-relaxed text-slate-600">{activeFile.summary}</div>
            </div>
          </div>
        )}
        {activeFile && drawerMode === 'rename' && (
          <div className="space-y-2">
            <label className="block text-[13px] font-medium text-slate-700">新名称</label>
            <Input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              placeholder="请输入新的文件名称"
            />
          </div>
        )}
      </Drawer>
    </div>
  );
}
