'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Search, Trash2 } from 'lucide-react';
import { useDemoStore } from '@/store/demoStore';
import { Button, Drawer, Input, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { SegmentedFilter } from '@/components/ui/SegmentedFilter';

interface BoardCard {
  id: string;
  title: string;
  stage: string;
  owner: string;
  orgName: string;
  priority: string;
  note: string;
  storeBacked: boolean;
}

const STAGES = ['待处理', '进行中', '待验收', '已完成'];
const PRIORITIES = ['全部', '高', '中', '低'];

const STAGE_DOT_CLASS: Record<string, string> = {
  待处理: 'bg-slate-400',
  进行中: 'bg-blue-500',
  待验收: 'bg-amber-500',
  已完成: 'bg-emerald-500'
};

export default function KanbanTemplatePage() {
  const { state, moveKanbanTask } = useDemoStore();

  const [cards, setCards] = useState<BoardCard[]>(() =>
    state.kanban.map((k) => ({
      ...k,
      note: '',
      storeBacked: true
    }))
  );

  useEffect(() => {
    setCards((prev) => {
      const prevMap = new Map(prev.map((c) => [c.id, c]));
      const synced = state.kanban.map((k) => {
        const existing = prevMap.get(k.id);
        return {
          id: k.id,
          title: existing?.title ?? k.title,
          stage: k.stage,
          owner: existing?.owner ?? k.owner,
          orgName: existing?.orgName ?? k.orgName,
          priority: existing?.priority ?? k.priority,
          note: existing?.note ?? '',
          storeBacked: true
        };
      });
      const localOnly = prev.filter((c) => !c.storeBacked);
      return [...synced, ...localOnly];
    });
  }, [state.kanban]);

  const [searchText, setSearchText] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('全部');
  const [assigneeFilter, setAssigneeFilter] = useState('全部');

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropStage, setDropStage] = useState<string | null>(null);

  const [quickAddStage, setQuickAddStage] = useState<string | null>(null);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState('中');

  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editStage, setEditStage] = useState('待处理');
  const [editPriority, setEditPriority] = useState('中');
  const [editOwner, setEditOwner] = useState('');
  const [editOrgName, setEditOrgName] = useState('');
  const [editNote, setEditNote] = useState('');

  const assignees = useMemo(() => {
    const unique = Array.from(new Set(cards.map((c) => c.owner).filter(Boolean)));
    return ['全部', ...unique];
  }, [cards]);

  const filteredCards = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return cards.filter((card) => {
      if (priorityFilter !== '全部' && card.priority !== priorityFilter) {
        return false;
      }
      if (assigneeFilter !== '全部' && card.owner !== assigneeFilter) {
        return false;
      }
      if (q) {
        const hit =
          card.title.toLowerCase().includes(q) ||
          card.owner.toLowerCase().includes(q) ||
          card.orgName.toLowerCase().includes(q);
        if (!hit) {
          return false;
        }
      }
      return true;
    });
  }, [cards, searchText, priorityFilter, assigneeFilter]);

  const moveCardToStage = (cardId: string, nextStage: string) => {
    const target = cards.find((c) => c.id === cardId);
    if (!target || target.stage === nextStage) {
      return;
    }
    setCards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, stage: nextStage } : c))
    );
    if (target.storeBacked) {
      moveKanbanTask(cardId, nextStage);
    }
  };

  const reorderWithinStage = (cardId: string, stage: string, direction: -1 | 1) => {
    setCards((prev) => {
      const stageIndices: number[] = [];
      prev.forEach((item, idx) => {
        if (item.stage === stage) {
          stageIndices.push(idx);
        }
      });
      const pos = stageIndices.findIndex((idx) => prev[idx].id === cardId);
      const swapPos = pos + direction;
      if (pos < 0 || swapPos < 0 || swapPos >= stageIndices.length) {
        return prev;
      }
      const next = [...prev];
      const idxA = stageIndices[pos];
      const idxB = stageIndices[swapPos];
      const temp = next[idxA];
      next[idxA] = next[idxB];
      next[idxB] = temp;
      return next;
    });
  };

  const handleDragStart = (e: React.DragEvent, cardId: string) => {
    e.dataTransfer.setData('text/plain', cardId);
    e.dataTransfer.effectAllowed = 'move';
    setDraggingId(cardId);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDropStage(null);
  };

  const handleDropOnColumn = (e: React.DragEvent, stage: string) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggingId;
    setDraggingId(null);
    setDropStage(null);
    if (id) {
      moveCardToStage(id, stage);
    }
  };

  const openQuickAdd = (stage: string) => {
    setQuickAddStage(stage);
    setQuickTitle('');
    setQuickPriority('中');
  };

  const confirmQuickAdd = (stage: string) => {
    const trimmed = quickTitle.trim();
    if (!trimmed) {
      return;
    }
    const newCard: BoardCard = {
      id: `local-${Date.now()}`,
      title: trimmed,
      stage,
      owner: '陈明远',
      orgName: '总部运营中心',
      priority: quickPriority,
      note: '',
      storeBacked: false
    };
    setCards((prev) => [...prev, newCard]);
    setQuickTitle('');
    setQuickAddStage(null);
  };

  const openCardDrawer = (card: BoardCard) => {
    setActiveCardId(card.id);
    setEditTitle(card.title);
    setEditStage(card.stage);
    setEditPriority(card.priority);
    setEditOwner(card.owner);
    setEditOrgName(card.orgName);
    setEditNote(card.note);
  };

  const handleSaveCard = () => {
    if (!activeCardId) {
      return;
    }
    const trimmed = editTitle.trim();
    if (!trimmed) {
      return;
    }
    const target = cards.find((c) => c.id === activeCardId);
    setCards((prev) =>
      prev.map((c) =>
        c.id === activeCardId
          ? {
              ...c,
              title: trimmed,
              stage: editStage,
              priority: editPriority,
              owner: editOwner.trim() || '陈明远',
              orgName: editOrgName.trim() || '总部运营中心',
              note: editNote
            }
          : c
      )
    );
    if (target?.storeBacked && target.stage !== editStage) {
      moveKanbanTask(activeCardId, editStage);
    }
    setActiveCardId(null);
  };

  const handleDeleteCard = () => {
    if (!activeCardId) {
      return;
    }
    setCards((prev) => prev.filter((c) => c.id !== activeCardId));
    setActiveCardId(null);
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="任务看板"
        actions={
          <Button variant="primary" onClick={() => openQuickAdd('待处理')}>
            <Plus className="h-3.5 w-3.5" />
            添加卡片
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--control-radius)] border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-60">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="搜索任务或负责人"
              className="pl-8"
            />
          </div>

          <SegmentedFilter
            ariaLabel="优先级筛选"
            value={priorityFilter}
            onChange={setPriorityFilter}
            options={PRIORITIES.map((priority) => ({
              value: priority,
              label: priority === '全部' ? '全部优先级' : `${priority}优先级`
            }))}
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[12px] text-slate-500">负责人</span>
          <Select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="w-36"
          >
            {assignees.map((name) => (
              <option key={name} value={name}>
                {name === '全部' ? '全部负责人' : name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-[var(--layout-gap)] lg:grid-cols-4">
        {STAGES.map((stage) => {
          const columnCards = filteredCards.filter((k) => k.stage === stage);
          const stageIdx = STAGES.indexOf(stage);
          const isDropTarget = dropStage === stage;

          return (
            <div
              key={stage}
              onDragOver={(e) => {
                e.preventDefault();
                if (dropStage !== stage) {
                  setDropStage(stage);
                }
              }}
              onDragLeave={() => {
                if (dropStage === stage) {
                  setDropStage(null);
                }
              }}
              onDrop={(e) => handleDropOnColumn(e, stage)}
              className={`flex min-h-[420px] flex-col rounded-[var(--control-radius)] border p-3 transition-all duration-150 ${
                isDropTarget
                  ? 'border-dashed border-blue-400 bg-blue-50/50 ring-2 ring-blue-200'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="flex items-center gap-2 text-[var(--control-font-size)] font-semibold text-slate-800">
                  <span className={`h-2 w-2 rounded-full ${STAGE_DOT_CLASS[stage]}`} />
                  {stage}
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[12px] font-medium text-slate-600 tabular-nums">
                  {columnCards.length}
                </span>
              </div>

              <div className="flex-1 space-y-2.5">
                {columnCards.map((card, cardIndex) => (
                  <div
                    key={card.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, card.id)}
                    onDragEnd={handleDragEnd}
                    onClick={() => openCardDrawer(card)}
                    className={`cursor-grab space-y-2 rounded-[var(--control-radius)] border border-slate-200 bg-white p-3 shadow-sm transition-all duration-150 hover:border-blue-300 active:cursor-grabbing ${
                      draggingId === card.id ? 'opacity-40 scale-[0.98]' : 'opacity-100'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[var(--control-font-size)] font-medium text-slate-900">
                        {card.title}
                      </span>
                      <StatusBadge status={card.priority} />
                    </div>
                    {card.note && (
                      <div className="line-clamp-2 text-[12px] text-slate-500">{card.note}</div>
                    )}
                    <div className="flex items-center justify-between text-[12px] text-slate-500">
                      <span>{card.orgName}</span>
                      <span>{card.owner}</span>
                    </div>
                    <div
                      className="flex items-center justify-between border-t border-slate-100 pt-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={cardIndex === 0}
                          onClick={() => reorderWithinStage(card.id, stage, -1)}
                          aria-label="上移卡片"
                          className="inline-flex h-6 w-6 items-center justify-center rounded text-[12px] text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={cardIndex === columnCards.length - 1}
                          onClick={() => reorderWithinStage(card.id, stage, 1)}
                          aria-label="下移卡片"
                          className="inline-flex h-6 w-6 items-center justify-center rounded text-[12px] text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        {stageIdx > 0 && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => moveCardToStage(card.id, STAGES[stageIdx - 1])}
                          >
                            退回
                          </Button>
                        )}
                        {stageIdx < STAGES.length - 1 && (
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => moveCardToStage(card.id, STAGES[stageIdx + 1])}
                          >
                            推进
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                {columnCards.length === 0 && (
                  <div className="flex h-20 items-center justify-center rounded-[var(--control-radius)] border border-dashed border-slate-200 text-[12px] text-slate-400">
                    拖拽卡片至此列
                  </div>
                )}
              </div>

              <div className="mt-3 pt-2">
                {quickAddStage === stage ? (
                  <div className="space-y-2 rounded-[var(--control-radius)] border border-blue-200 bg-white p-2.5">
                    <Input
                      value={quickTitle}
                      onChange={(e) => setQuickTitle(e.target.value)}
                      placeholder="输入卡片标题"
                      autoFocus
                    />
                    <div className="flex items-center justify-between gap-2">
                      <Select
                        value={quickPriority}
                        onChange={(e) => setQuickPriority(e.target.value)}
                        className="w-24"
                      >
                        <option value="高">高</option>
                        <option value="中">中</option>
                        <option value="低">低</option>
                      </Select>
                      <div className="flex items-center gap-1.5">
                        <Button size="sm" variant="ghost" onClick={() => setQuickAddStage(null)}>
                          取消
                        </Button>
                        <Button size="sm" variant="default" onClick={() => confirmQuickAdd(stage)}>
                          确定
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => openQuickAdd(stage)}
                    className="flex h-8 w-full items-center justify-center gap-1 rounded-[var(--control-radius)] border border-dashed border-slate-300 bg-white/60 text-[12px] font-medium text-slate-600 transition-colors hover:border-blue-400 hover:bg-white hover:text-blue-600"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    添加卡片
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Drawer
        open={activeCardId !== null}
        title="卡片详情"
        onClose={() => setActiveCardId(null)}
        footer={
          <>
            <Button variant="danger" onClick={handleDeleteCard} className="mr-auto">
              <Trash2 className="h-3.5 w-3.5" />
              删除
            </Button>
            <Button onClick={() => setActiveCardId(null)}>取消</Button>
            <Button variant="primary" onClick={handleSaveCard}>
              保存
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700">任务标题</label>
            <Input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="请输入任务标题"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700">当前阶段</label>
              <Select value={editStage} onChange={(e) => setEditStage(e.target.value)}>
                {STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700">优先级</label>
              <Select value={editPriority} onChange={(e) => setEditPriority(e.target.value)}>
                <option value="高">高</option>
                <option value="中">中</option>
                <option value="低">低</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700">负责人</label>
              <Input
                value={editOwner}
                onChange={(e) => setEditOwner(e.target.value)}
                placeholder="请输入负责人"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700">所属组织</label>
              <Input
                value={editOrgName}
                onChange={(e) => setEditOrgName(e.target.value)}
                placeholder="请输入所属组织"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700">备注说明</label>
            <textarea
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              rows={4}
              placeholder="补充执行要点或验收说明"
              className="w-full rounded-[var(--control-radius)] border border-slate-300 bg-white px-3 py-2 text-[var(--control-font-size)] text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>
      </Drawer>
    </div>
  );
}
