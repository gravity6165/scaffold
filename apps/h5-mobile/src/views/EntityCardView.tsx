import React, { useState } from 'react';
import { ChevronRight, MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useH5Store } from '../store/h5Store';
import {
  MobileNavBar,
  MobilePromptBar,
  MobileSteps,
  useMobileToast
} from '../components/mobile';

interface EntityCardViewProps {
  onBack: () => void;
}

type ProfileTab = 'profile' | 'stats' | 'records' | 'activity';

const PROFILE_TABS: Array<{ key: ProfileTab; label: string }> = [
  { key: 'profile', label: '档案' },
  { key: 'stats', label: '统计' },
  { key: 'records', label: '记录' },
  { key: 'activity', label: '动态' }
];

const INFO_ROWS = [
  { label: '组织类型', value: '区域协同单元' },
  { label: '成立日期', value: '2023-05-12', tabular: true },
  { label: '所在城市', value: '上海' },
  { label: '关联空间', value: '星河协同科技' },
  { label: '联络邮箱', value: 'east-ops@example.com' }
];

const RELATED_OBJECTS = [
  { id: 'lib', label: '季度资料库 48 份文档' },
  { id: 'ledger', label: '预算调整台账 12 条记录' }
];

export function EntityCardView({ onBack }: EntityCardViewProps) {
  const { showToast } = useMobileToast();
  const { state, addEntityFollowup } = useH5Store();
  const [activeTab, setActiveTab] = useState<ProfileTab>('profile');
  const activeEntity = state.entityProfiles[0];

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
      <MobileNavBar
        title="对象档案"
        onBack={onBack}
        className="shrink-0"
        right={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="更多操作"
            onClick={() => showToast('已打开档案操作菜单', 'info')}
            className="h-9 w-9 text-[var(--m-text-primary)]"
          >
            <MoreHorizontal className="h-5 w-5" />
          </Button>
        }
      />

      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto">
        <section className="flex flex-col gap-3 border-b border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--m-text-primary)]">
              <span className="text-[20px] font-semibold leading-7">华</span>
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-[16px] font-semibold leading-6 text-[var(--m-text-primary)]">
                  华东区域服务组
                </h2>
                <span className="shrink-0 rounded border border-[var(--m-border)] bg-[var(--m-surface)] px-1.5 py-0.5 text-[12px] leading-4 text-[var(--h5-success)]">
                  正常运行
                </span>
              </div>
              <p className="flex items-center gap-2 text-[12px] font-medium tabular-nums text-[var(--m-text-secondary)]">
                <span>编码 ORG-E04</span>
                <span>负责人 陈明</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[var(--m-divider)] border-t border-[var(--m-divider)] pt-2.5">
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-[16px] font-semibold leading-6 tabular-nums text-[var(--m-text-primary)]">
                128
              </span>
              <span className="text-[12px] leading-4 text-[var(--m-text-secondary)]">
                关联成员
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-[16px] font-semibold leading-6 tabular-nums text-[var(--m-text-primary)]">
                14
              </span>
              <span className="text-[12px] leading-4 text-[var(--m-text-secondary)]">
                进行中项目
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-[16px] font-semibold leading-6 tabular-nums text-[var(--m-text-primary)]">
                96.2%
              </span>
              <span className="text-[12px] leading-4 text-[var(--m-text-secondary)]">
                按期完成率
              </span>
            </div>
          </div>
        </section>

        <div className="sticky top-0 z-10 grid h-11 grid-cols-4 border-b border-[var(--m-border)] bg-[var(--m-surface)]">
          {PROFILE_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Button
                key={tab.key}
                type="button"
                variant="ghost"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'flex h-full items-center justify-center rounded-none px-0 text-[13px] hover:bg-transparent',
                  active
                    ? 'border-0 border-b-2 border-b-[var(--brand-primary)] font-semibold text-[var(--m-text-primary)]'
                    : 'border-0 border-b-2 border-b-transparent font-normal text-[var(--m-text-secondary)]'
                )}
              >
                {tab.label}
              </Button>
            );
          })}
        </div>

        <main className="flex flex-col gap-3 px-3 py-3">
          {activeTab === 'profile' ? (
            <>
              <section className="flex flex-col gap-2.5 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
                <h3 className="text-[13px] font-semibold leading-[18px] text-[var(--m-text-primary)]">
                  基本信息
                </h3>
                {INFO_ROWS.map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2 text-[13px] leading-[18px]">
                    <span className="text-[var(--m-text-secondary)]">{row.label}</span>
                    <span className={cn('text-[var(--m-text-primary)]', row.tabular && 'tabular-nums')}>
                      {row.value}
                    </span>
                  </div>
                ))}
              </section>

              <section className="divide-y divide-[var(--m-divider)] rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)]">
                <div className="px-3 py-2.5">
                  <h3 className="text-[13px] font-semibold leading-[18px] text-[var(--m-text-primary)]">
                    关联对象
                  </h3>
                </div>
                {RELATED_OBJECTS.map((item) => (
                  <Button
                    key={item.id}
                    type="button"
                    variant="ghost"
                    onClick={() => showToast(`正在打开${item.label}`, 'info')}
                    className="flex h-11 w-full items-center justify-between rounded-none px-3 text-[13px] font-normal text-[var(--m-text-primary)] hover:bg-[var(--m-inset)]"
                  >
                    <span className="tabular-nums">{item.label}</span>
                    <ChevronRight className="h-[18px] w-[18px] text-[var(--m-text-secondary)]" />
                  </Button>
                ))}
              </section>

              <section className="flex flex-col gap-1.5 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
                <h3 className="text-[13px] font-semibold leading-[18px] text-[var(--m-text-primary)]">
                  备注说明
                </h3>
                <p className="text-[13px] leading-5 text-[var(--m-text-secondary)]">
                  负责华东区域日常项目交付协调、标准文档归档与跨部门资源调度。
                </p>
              </section>
            </>
          ) : null}

          {activeTab === 'stats' ? (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
                <div className="text-[12px] text-[var(--m-text-secondary)]">本季协同单量</div>
                <div className="mt-1 text-[18px] font-semibold tabular-nums text-[var(--m-text-primary)]">
                  386
                </div>
              </div>
              <div className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
                <div className="text-[12px] text-[var(--m-text-secondary)]">按期达成率</div>
                <div className="mt-1 text-[18px] font-semibold tabular-nums text-[var(--h5-success)]">
                  96.2%
                </div>
              </div>
              <div className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
                <div className="text-[12px] text-[var(--m-text-secondary)]">归档文档数</div>
                <div className="mt-1 text-[18px] font-semibold tabular-nums text-[var(--m-text-primary)]">
                  48
                </div>
              </div>
              <div className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
                <div className="text-[12px] text-[var(--m-text-secondary)]">跟进记录数</div>
                <div className="mt-1 text-[18px] font-semibold tabular-nums text-[var(--m-text-primary)]">
                  {activeEntity ? activeEntity.followups.length : 0}
                </div>
              </div>
            </div>
          ) : null}

          {activeTab === 'records' && activeEntity ? (
            <div className="flex flex-col gap-3">
              <section className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
                <div className="mb-2 text-[13px] font-semibold text-[var(--m-text-primary)]">
                  跟进时间线
                </div>
                <MobileSteps
                  steps={activeEntity.followups.map((fu) => ({
                    id: fu.id,
                    title: fu.author,
                    meta: fu.createdAt,
                    note: fu.note,
                    state: 'done'
                  }))}
                  direction="vertical"
                />
              </section>
              <MobilePromptBar
                placeholder="新增一条对象跟进记录"
                submitLabel="保存"
                onSubmit={(note) => addEntityFollowup(activeEntity.id, note)}
              />
            </div>
          ) : null}

          {activeTab === 'activity' && activeEntity ? (
            <section className="divide-y divide-[var(--m-divider)] rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] px-3">
              {activeEntity.followups.map((fu) => (
                <div key={fu.id} className="py-2.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium text-[var(--m-text-primary)]">{fu.author}</span>
                    <span className="tabular-nums text-[var(--m-text-tertiary)]">{fu.createdAt}</span>
                  </div>
                  <div className="mt-1 text-[13px] text-[var(--m-text-secondary)]">{fu.note}</div>
                </div>
              ))}
            </section>
          ) : null}
        </main>
      </div>

      <footer className="safe-pb flex shrink-0 items-center gap-2.5 border-t border-[var(--m-border)] bg-[var(--m-surface)] px-3 pt-2.5">
        <Button
          type="button"
          variant="outline"
          onClick={() => showToast('已发起对象协作会话', 'info')}
          className="h-10 flex-1 rounded-lg border-[var(--m-border)] bg-[var(--m-surface)] text-[14px] font-medium text-[var(--m-text-primary)]"
        >
          发起协作
        </Button>
        <Button
          type="button"
          onClick={() => showToast('已进入档案编辑模式', 'info')}
          className="h-10 flex-1 rounded-lg bg-[var(--brand-primary)] text-[14px] font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
        >
          编辑档案
        </Button>
      </footer>
    </div>
  );
}
