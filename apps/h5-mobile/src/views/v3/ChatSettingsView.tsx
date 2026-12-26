import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronRight, Minus, Plus } from 'lucide-react';
import {
  MobileButton,
  MobileNavBar,
  MobileSwitch,
  useMobileToast
} from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

export interface ChatSettingsViewProps {
  onBack: () => void;
  onCleared?: () => void;
}

interface MemberItem {
  id: string;
  name: string;
  initial: string;
}

const BASE_MEMBER_COUNT = 18;

const INITIAL_MEMBERS: MemberItem[] = [
  { id: 'm1', name: '陈明', initial: '陈' },
  { id: 'm2', name: '林嘉禾', initial: '林' },
  { id: 'm3', name: '周宇航', initial: '周' },
  { id: 'm4', name: '赵敏', initial: '赵' },
  { id: 'm5', name: '许诺', initial: '许' },
  { id: 'm6', name: '沈悦', initial: '沈' },
  { id: 'm7', name: '陆远', initial: '陆' },
  { id: 'm8', name: '吴桐', initial: '吴' }
];

const EXTRA_MEMBERS: MemberItem[] = [
  { id: 'm9', name: '顾北', initial: '顾' },
  { id: 'm10', name: '沈言', initial: '沈' }
];

export function ChatSettingsView({ onBack, onCleared }: ChatSettingsViewProps) {
  const { showToast } = useMobileToast();
  const [members, setMembers] = useState<MemberItem[]>(INITIAL_MEMBERS);
  const [removeMode, setRemoveMode] = useState(false);
  const [pinned, setPinned] = useState(true);
  const [muted, setMuted] = useState(false);
  const [savedToContacts, setSavedToContacts] = useState(true);
  const [confirmClear, setConfirmClear] = useState(false);

  const totalCount = Math.max(
    members.length,
    BASE_MEMBER_COUNT + (members.length - INITIAL_MEMBERS.length)
  );

  const handleAddMember = () => {
    const next = EXTRA_MEMBERS.find(
      (candidate) => !members.some((existing) => existing.id === candidate.id)
    );
    if (!next) {
      showToast('当前可邀请成员已全部添加', 'info');
      return;
    }
    setMembers((prev) => [...prev, next]);
    showToast(`已邀请 ${next.name} 加入群聊`, 'success');
  };

  const handleRemoveMember = (member: MemberItem) => {
    if (!removeMode) {
      return;
    }
    if (members.length <= 2) {
      showToast('群聊至少保留2名成员', 'warning');
      return;
    }
    setMembers((prev) => prev.filter((item) => item.id !== member.id));
    showToast(`已移出 ${member.name}`, 'info');
  };

  const handleClearChat = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setConfirmClear(false);
    showToast('已清空当前会话聊天记录', 'success');
    onCleared?.();
  };

  return (
    <div
      data-testid="v3-chat-settings-view"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <MobileNavBar
        title={`群聊设置 ${totalCount}`}
        onBack={onBack}
        className="shrink-0"
      />

      <div className="scrollbar-none safe-pb min-h-0 flex-1 overflow-y-auto px-3 py-2">
        <div className="space-y-2 pb-3">
          <section className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-2.5">
            <div className="grid grid-cols-5 gap-x-2 gap-y-2">
              {members.map((member) => (
                <Button
                  key={member.id}
                  type="button"
                  variant="ghost"
                  data-mobile-interactive="true"
                  data-testid={`chat-member-${member.id}`}
                  onClick={() => handleRemoveMember(member)}
                  className="flex h-auto flex-col items-center gap-1 rounded-md p-0 hover:bg-transparent"
                >
                  <span className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-sm font-semibold text-[var(--m-text-primary)]">
                    {member.initial}
                    {removeMode ? (
                      <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--h5-danger)] text-white">
                        <Minus className="h-3 w-3" />
                      </span>
                    ) : null}
                  </span>
                  <span className="max-w-full truncate text-11 font-normal text-[var(--m-text-secondary)]">
                    {member.name}
                  </span>
                </Button>
              ))}

              <Button
                type="button"
                variant="ghost"
                aria-label="邀请成员"
                data-mobile-interactive="true"
                data-testid="chat-member-add"
                onClick={handleAddMember}
                className="flex h-auto flex-col items-center gap-1 rounded-md p-0 hover:bg-transparent"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-[var(--m-border-strong)] bg-[var(--m-surface)] text-[var(--m-text-secondary)]">
                  <Plus className="h-4 w-4" />
                </span>
                <span className="text-11 font-normal text-[var(--m-text-secondary)]">
                  邀请
                </span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                aria-label={removeMode ? '退出移出模式' : '移出成员'}
                data-mobile-interactive="true"
                data-testid="chat-member-remove-toggle"
                onClick={() => setRemoveMode((prev) => !prev)}
                className="flex h-auto flex-col items-center gap-1 rounded-md p-0 hover:bg-transparent"
              >
                <span
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-full border border-dashed',
                    removeMode
                      ? 'border-[var(--h5-danger)] bg-[var(--h5-danger-soft)] text-[var(--h5-danger)]'
                      : 'border-[var(--m-border-strong)] bg-[var(--m-surface)] text-[var(--m-text-secondary)]'
                  )}
                >
                  <Minus className="h-4 w-4" />
                </span>
                <span className="text-11 font-normal text-[var(--m-text-secondary)]">
                  {removeMode ? '完成' : '移出'}
                </span>
              </Button>
            </div>

            <div className="mt-2 border-t border-[var(--m-divider)] pt-2 text-center">
              <Button
                type="button"
                variant="ghost"
                data-mobile-interactive="true"
                onClick={() => showToast(`当前群聊共 ${totalCount} 名成员`, 'info')}
                className="h-auto gap-0.5 px-2 py-0.5 text-xs font-normal tabular-nums text-[var(--m-text-secondary)] hover:bg-transparent hover:text-[var(--m-text-primary)]"
              >
                <span>查看全部 {totalCount} 名成员</span>
                <ChevronRight className="h-3.5 w-3.5 text-[var(--m-text-tertiary)]" />
              </Button>
            </div>
          </section>

          <section className="divide-y divide-[var(--m-divider)] overflow-hidden rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)]">
            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => showToast('当前群聊名称 华东区域服务组', 'info')}
              className="flex h-10 w-full items-center justify-between rounded-none px-3 text-left font-normal hover:bg-[var(--m-surface-inset)]"
            >
              <span className="text-sm text-[var(--m-text-primary)]">群聊名称</span>
              <span className="flex items-center gap-1 text-xs text-[var(--m-text-secondary)]">
                <span>华东区域服务组</span>
                <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
              </span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => showToast('已查看完整群公告', 'info')}
              className="flex h-auto w-full flex-col items-start gap-1 rounded-none px-3 py-2 text-left font-normal hover:bg-[var(--m-surface-inset)]"
            >
              <span className="flex w-full items-center justify-between">
                <span className="text-sm text-[var(--m-text-primary)]">群公告</span>
                <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
              </span>
              <span className="line-clamp-2 w-full whitespace-normal text-xs leading-4 text-[var(--m-text-secondary)]">
                本周四下午4点进行二期协作平台里程碑评审，请提前同步文档。
              </span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => showToast('当前群昵称 陈明', 'info')}
              className="flex h-10 w-full items-center justify-between rounded-none px-3 text-left font-normal hover:bg-[var(--m-surface-inset)]"
            >
              <span className="text-sm text-[var(--m-text-primary)]">我在本群的昵称</span>
              <span className="flex items-center gap-1 text-xs text-[var(--m-text-secondary)]">
                <span>陈明</span>
                <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
              </span>
            </Button>
          </section>

          <section className="divide-y divide-[var(--m-divider)] overflow-hidden rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)]">
            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => showToast('正在打开聊天记录查找页', 'info')}
              className="flex h-10 w-full items-center justify-between rounded-none px-3 text-left font-normal hover:bg-[var(--m-surface-inset)]"
            >
              <span className="text-sm text-[var(--m-text-primary)]">查找聊天记录</span>
              <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
            </Button>

            <div className="flex h-10 items-center justify-between px-3">
              <span className="text-sm text-[var(--m-text-primary)]">置顶聊天</span>
              <MobileSwitch
                checked={pinned}
                label="切换置顶聊天"
                testId="chat-pin-switch"
                onChange={(next) => {
                  setPinned(next);
                  showToast(next ? '已置顶聊天' : '已取消置顶', 'info');
                }}
              />
            </div>

            <div className="flex h-10 items-center justify-between px-3">
              <span className="text-sm text-[var(--m-text-primary)]">消息免打扰</span>
              <MobileSwitch
                checked={muted}
                label="切换消息免打扰"
                testId="chat-mute-switch"
                onChange={(next) => {
                  setMuted(next);
                  showToast(next ? '已开启消息免打扰' : '已关闭消息免打扰', 'info');
                }}
              />
            </div>

            <div className="flex h-10 items-center justify-between px-3">
              <span className="text-sm text-[var(--m-text-primary)]">保存到通讯录</span>
              <MobileSwitch
                checked={savedToContacts}
                label="切换保存到通讯录"
                onChange={(next) => {
                  setSavedToContacts(next);
                  showToast(next ? '已保存到通讯录' : '已从通讯录移除', 'info');
                }}
              />
            </div>
          </section>

          <section className="divide-y divide-[var(--m-divider)] overflow-hidden rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)]">
            {confirmClear ? (
              <div className="space-y-2 p-2.5">
                <div className="text-center text-xs text-[var(--m-text-secondary)]">
                  清空后本地记录无法恢复，请确认是否继续
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <MobileButton
                    tone="default"
                    block
                    data-testid="chat-clear-cancel-btn"
                    onClick={() => setConfirmClear(false)}
                  >
                    取消
                  </MobileButton>
                  <MobileButton
                    tone="danger"
                    block
                    data-testid="chat-clear-confirm-btn"
                    onClick={handleClearChat}
                  >
                    确认清空
                  </MobileButton>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                variant="ghost"
                data-mobile-interactive="true"
                data-testid="chat-clear-btn"
                onClick={handleClearChat}
                className="flex h-10 w-full items-center justify-center rounded-none text-sm font-normal text-[var(--h5-danger)] hover:bg-[var(--m-surface-inset)] hover:text-[var(--h5-danger)]"
              >
                清空聊天记录
              </Button>
            )}

            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => showToast('已提交退出群聊确认', 'warning')}
              className="flex h-10 w-full items-center justify-center rounded-none text-sm font-semibold text-[var(--h5-danger)] hover:bg-[var(--m-surface-inset)] hover:text-[var(--h5-danger)]"
            >
              退出群聊
            </Button>
          </section>
        </div>
      </div>
    </div>
  );
}
