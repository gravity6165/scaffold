import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  CheckCheck,
  ChevronRight,
  Mic,
  MoreHorizontal,
  PlusCircle
} from 'lucide-react';
import { useH5Store } from '../store/h5Store';
import {
  MobileButton,
  MobileNavBar,
  MobileTag,
  useMobileToast
} from '../components/mobile';

interface ImChatViewProps {
  onBack: () => void;
  onOpenDetail: (approvalId: string) => void;
}

interface ChatCardPayload {
  approvalId: string;
  code: string;
  title: string;
  applicant: string;
  statusLabel: string;
}

interface ChatMessage {
  id: string;
  senderName: string;
  avatarText: string;
  isSelf: boolean;
  text?: string;
  receipt?: string;
  card?: ChatCardPayload;
}

const QUICK_REPLIES = ['收到', '马上处理', '已确认'];

function buildInitialMessages(): ChatMessage[] {
  return [
    {
      id: 'msg-1',
      senderName: '林嘉禾',
      avatarText: '林',
      isSelf: false,
      text: '项目立项申请的初步方案已更新，大家有空先确认一下核心目标。'
    },
    {
      id: 'msg-2',
      senderName: '林嘉禾',
      avatarText: '林',
      isSelf: false,
      card: {
        approvalId: 'apr-001',
        code: 'PR-2026-0891',
        title: '项目立项申请 华东协作平台二期',
        applicant: '林嘉禾',
        statusLabel: '待审批'
      }
    },
    {
      id: 'msg-3',
      senderName: '我',
      avatarText: '我',
      isSelf: true,
      text: '收到，我刚看了附件，预算调整部分需要周宇航再复核一下。',
      receipt: '已读 12/18'
    }
  ];
}

export function ImChatView({ onBack, onOpenDetail }: ImChatViewProps) {
  const { resetEpoch } = useH5Store();
  const { showToast } = useMobileToast();
  const [messages, setMessages] = useState<ChatMessage[]>(buildInitialMessages);
  const [draft, setDraft] = useState('');
  const [isComposing, setIsComposing] = useState(false);
  const epochRef = useRef(resetEpoch);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (epochRef.current !== resetEpoch) {
      epochRef.current = resetEpoch;
      setMessages(buildInitialMessages());
      setDraft('');
      setIsComposing(false);
    }
  }, [resetEpoch]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  const handleSend = (rawText?: string) => {
    const content = (rawText ?? draft).trim();
    if (!content) {
      return;
    }
    const nextMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      senderName: '我',
      avatarText: '我',
      isSelf: true,
      text: content,
      receipt: '已读 1/18'
    };
    setMessages((prev) => [...prev, nextMessage]);
    if (rawText === undefined) {
      setDraft('');
    }
  };

  return (
    <div
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
      data-testid="im-chat-view"
    >
      <MobileNavBar
        title="华东区域服务组"
        subtitle="18 名成员"
        onBack={onBack}
        right={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="更多操作"
            data-mobile-interactive="true"
            onClick={() => showToast('已打开会话详情菜单', 'info')}
            className="h-9 w-9 rounded-full text-m-secondary hover:bg-m-inset"
          >
            <MoreHorizontal className="h-5 w-5" />
          </Button>
        }
      />

      <div className="scrollbar-none min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        <div className="flex justify-center">
          <span className="text-11 tabular-nums text-m-tertiary">今天 14时10分</span>
        </div>

        {messages.map((msg) => {
          if (msg.card) {
            return (
              <div key={msg.id} className="flex items-start gap-2">
                <span className="h-8 w-8 shrink-0" />
                <Button
                  type="button"
                  variant="ghost"
                  data-mobile-interactive="true"
                  data-testid={`chat-approval-card-${msg.card.approvalId}`}
                  onClick={() => onOpenDetail(msg.card!.approvalId)}
                  className="block h-auto w-full max-w-[260px] overflow-hidden whitespace-normal rounded-m-card border border-m-border bg-m-surface p-0 text-left hover:bg-m-surface"
                >
                  <div className="space-y-2 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <MobileTag tone="brand">审批单据</MobileTag>
                      <span className="text-11 tabular-nums text-m-tertiary">
                        {msg.card.code}
                      </span>
                    </div>
                    <div className="text-base font-semibold leading-snug text-m-primary">
                      {msg.card.title}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-sm text-m-secondary">
                      <span>发起人 {msg.card.applicant}</span>
                      <MobileTag tone="warning">{msg.card.statusLabel}</MobileTag>
                    </div>
                  </div>
                  <div className="flex items-center justify-center gap-0.5 border-t border-m-divider py-2 text-sm font-medium text-brand">
                    <span>查看单据详情</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </div>
                </Button>
              </div>
            );
          }

          if (msg.isSelf) {
            return (
              <div key={msg.id} className="flex flex-col items-end gap-1">
                <div className="max-w-[82%] rounded-m-card bg-brand px-3 py-2 text-base leading-[22px] text-white">
                  {msg.text}
                </div>
                {msg.receipt ? (
                  <div className="flex items-center gap-1 text-11 tabular-nums text-m-tertiary">
                    <CheckCheck className="h-3 w-3 text-brand" />
                    <span>{msg.receipt}</span>
                  </div>
                ) : null}
              </div>
            );
          }

          return (
            <div key={msg.id} className="flex items-start gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-m-inset text-sm font-semibold text-m-primary">
                {msg.avatarText}
              </span>
              <div className="min-w-0 max-w-[78%] space-y-1">
                <div className="text-11 text-m-secondary">{msg.senderName}</div>
                <div className="rounded-m-card border border-m-border bg-m-surface px-3 py-2 text-base leading-[22px] text-m-primary">
                  {msg.text}
                </div>
              </div>
            </div>
          );
        })}

        <div ref={endRef} />
      </div>

      <footer className="safe-pb shrink-0 space-y-2 border-t border-m-divider bg-[var(--m-chrome-bg)] px-3 py-2.5">
        <div className="scrollbar-none flex items-center gap-2 overflow-x-auto">
          {QUICK_REPLIES.map((reply) => (
            <Button
              key={reply}
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => handleSend(reply)}
              className="h-[26px] shrink-0 rounded-full border border-m-border bg-m-inset px-3 text-sm font-normal text-m-primary hover:bg-m-inset/80"
            >
              {reply}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="语音输入"
            data-mobile-interactive="true"
            onClick={() => showToast('按住说话功能暂未开启', 'info')}
            className="h-9 w-9 shrink-0 rounded-full text-m-secondary hover:bg-m-inset"
          >
            <Mic className="h-5 w-5" />
          </Button>

          <Input
            type="text"
            value={draft}
            data-testid="chat-composer-input"
            data-mobile-interactive="true"
            onChange={(e) => setDraft(e.target.value)}
            onCompositionStart={() => setIsComposing(true)}
            onCompositionEnd={() => setIsComposing(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !isComposing) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="输入消息 提醒成员"
            className="h-10 min-w-0 flex-1 rounded-full border border-m-border bg-m-inset px-3.5 text-base text-m-primary placeholder:text-m-tertiary focus-visible:ring-0 focus:border-brand"
          />

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="添加附件"
            data-mobile-interactive="true"
            onClick={() => showToast('已打开附件面板', 'info')}
            className="h-9 w-9 shrink-0 rounded-full text-m-secondary hover:bg-m-inset"
          >
            <PlusCircle className="h-5 w-5" />
          </Button>

          <MobileButton
            tone="primary"
            size="small"
            disabled={!draft.trim()}
            data-testid="chat-composer-send"
            onClick={() => handleSend()}
            className="h-9 shrink-0 rounded-full px-3.5 text-sm font-medium"
          >
            发送
          </MobileButton>
        </div>
      </footer>
    </div>
  );
}
