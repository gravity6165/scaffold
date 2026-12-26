import React, { useState } from 'react';
import {
  BadgeCheck,
  Bell,
  ChevronRight,
  HardDrive,
  HelpCircle,
  Info,
  Layers,
  QrCode,
  Settings,
  ShieldCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  MobileActionSheet,
  useMobileToast,
  type MobileActionItem
} from '../components/mobile';
import { DEMO_PERSONAS, useH5Store } from '../store/h5Store';

interface ProfileViewProps {
  onOpenClientPreview: () => void;
  onOpenSettingsHelp?: () => void;
  onLogout?: () => void;
}

export function ProfileView({
  onOpenClientPreview,
  onOpenSettingsHelp,
  onLogout
}: ProfileViewProps) {
  const { activePersona, setActivePersona } = useH5Store();
  const { showToast } = useMobileToast();
  const [roleSheetOpen, setRoleSheetOpen] = useState(false);

  const isDefaultManager = activePersona.id === 'manager';
  const displayName = isDefaultManager ? '陈明' : activePersona.name;
  const displayRole = isDefaultManager ? '高级运营经理' : activePersona.roleTitle;
  const displayInitial = displayName.slice(0, 1);

  const roleActions: MobileActionItem[] = DEMO_PERSONAS.map((persona) => ({
    id: persona.id,
    label: `${persona.name} ${persona.roleTitle}`,
    onSelect: () => {
      setActivePersona(persona.id);
      setRoleSheetOpen(false);
      showToast(`已切换为${persona.name}`, 'success');
    }
  }));

  if (onLogout) {
    roleActions.push({
      id: 'logout',
      label: '退出当前账号',
      destructive: true,
      onSelect: () => {
        setRoleSheetOpen(false);
        onLogout();
      }
    });
  }

  return (
    <div
      data-screen-archetype="profile"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <header className="shrink-0 border-b border-[var(--m-border)] bg-[var(--m-surface)]">
        <div className="flex h-[44px] items-center justify-between px-3">
          <h1 className="text-[16px] font-semibold leading-6 text-[var(--m-text-primary)]">
            我的
          </h1>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="名片二维码"
              onClick={onOpenClientPreview}
              className="h-8 w-8 rounded-lg text-[var(--m-text-secondary)] hover:bg-[var(--m-inset)]"
            >
              <QrCode className="h-5 w-5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="设置"
              onClick={() => onOpenSettingsHelp?.()}
              className="h-8 w-8 rounded-lg text-[var(--m-text-secondary)] hover:bg-[var(--m-inset)]"
            >
              <Settings className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="scrollbar-none min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        <Button
          type="button"
          variant="ghost"
          onClick={() => setRoleSheetOpen(true)}
          className="flex h-auto w-full items-center justify-between gap-3 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5 text-left font-normal hover:bg-[var(--m-inset)]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[var(--m-border)] bg-[var(--brand-primary-soft)] text-[18px] font-semibold text-[var(--brand-primary)]">
              {displayInitial}
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-[16px] font-semibold leading-6 text-[var(--m-text-primary)]">
                  {displayName}
                </h2>
                <span className="shrink-0 rounded border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] px-1.5 py-0.5 text-[12px] font-normal leading-4 text-[var(--brand-primary)]">
                  {displayRole}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[12px] font-medium tabular-nums leading-[18px] text-[var(--m-text-secondary)]">
                <span className="truncate">华东区域服务组</span>
                <span className="shrink-0">工号 E10482</span>
              </div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-[var(--m-text-secondary)]" />
        </Button>

        <section className="grid grid-cols-4 divide-x divide-[var(--m-divider)] rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] py-3.5">
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[20px] font-semibold leading-7 tabular-nums text-[var(--m-text-primary)]">
              7
            </span>
            <span className="text-[12px] font-medium leading-[18px] text-[var(--m-text-secondary)]">
              待我处理
            </span>
          </div>
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[20px] font-semibold leading-7 tabular-nums text-[var(--m-text-primary)]">
              14
            </span>
            <span className="text-[12px] font-medium leading-[18px] text-[var(--m-text-secondary)]">
              我发起的
            </span>
          </div>
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[20px] font-semibold leading-7 tabular-nums text-[var(--m-text-primary)]">
              26
            </span>
            <span className="text-[12px] font-medium leading-[18px] text-[var(--m-text-secondary)]">
              收藏文档
            </span>
          </div>
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[20px] font-semibold leading-7 tabular-nums text-[var(--m-text-primary)]">
              3
            </span>
            <span className="text-[12px] font-medium leading-[18px] text-[var(--m-text-secondary)]">
              所属空间
            </span>
          </div>
        </section>

        <section className="divide-y divide-[var(--m-divider)] overflow-hidden rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)]">
          <Button
            type="button"
            variant="ghost"
            onClick={() => showToast('当前空间 华东区域服务组', 'default')}
            className="flex h-12 w-full items-center justify-between rounded-none px-3 text-left font-normal hover:bg-[var(--m-inset)]"
          >
            <div className="flex items-center gap-2.5">
              <Layers className="h-5 w-5 text-[var(--m-text-secondary)]" />
              <span className="text-[14px] text-[var(--m-text-primary)]">切换工作空间</span>
            </div>
            <div className="flex items-center gap-1 text-[var(--m-text-secondary)]">
              <span className="text-[12px] font-medium">华东区域服务组</span>
              <ChevronRight className="h-[18px] w-[18px]" />
            </div>
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={() => setRoleSheetOpen(true)}
            className="flex h-12 w-full items-center justify-between rounded-none px-3 text-left font-normal hover:bg-[var(--m-inset)]"
          >
            <div className="flex items-center gap-2.5">
              <BadgeCheck className="h-5 w-5 text-[var(--m-text-secondary)]" />
              <span className="text-[14px] text-[var(--m-text-primary)]">我的身份与角色</span>
            </div>
            <ChevronRight className="h-[18px] w-[18px] text-[var(--m-text-secondary)]" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={() => (onOpenSettingsHelp ? onOpenSettingsHelp() : showToast('账号安全状态正常', 'success'))}
            className="flex h-12 w-full items-center justify-between rounded-none px-3 text-left font-normal hover:bg-[var(--m-inset)]"
          >
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-[var(--m-text-secondary)]" />
              <span className="text-[14px] text-[var(--m-text-primary)]">账号与安全设置</span>
            </div>
            <ChevronRight className="h-[18px] w-[18px] text-[var(--m-text-secondary)]" />
          </Button>
        </section>

        <section className="divide-y divide-[var(--m-divider)] overflow-hidden rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)]">
          <Button
            type="button"
            variant="ghost"
            onClick={() => (onOpenSettingsHelp ? onOpenSettingsHelp() : showToast('已开启实时消息推送', 'default'))}
            className="flex h-12 w-full items-center justify-between rounded-none px-3 text-left font-normal hover:bg-[var(--m-inset)]"
          >
            <div className="flex items-center gap-2.5">
              <Bell className="h-5 w-5 text-[var(--m-text-secondary)]" />
              <span className="text-[14px] text-[var(--m-text-primary)]">消息与通知偏好</span>
            </div>
            <ChevronRight className="h-[18px] w-[18px] text-[var(--m-text-secondary)]" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={() => showToast('缓存已清理 释放 24.8 MB', 'success')}
            className="flex h-12 w-full items-center justify-between rounded-none px-3 text-left font-normal hover:bg-[var(--m-inset)]"
          >
            <div className="flex items-center gap-2.5">
              <HardDrive className="h-5 w-5 text-[var(--m-text-secondary)]" />
              <span className="text-[14px] text-[var(--m-text-primary)]">离线缓存管理</span>
            </div>
            <div className="flex items-center gap-1 text-[var(--m-text-secondary)]">
              <span className="text-[12px] font-medium tabular-nums">24.8 MB</span>
              <ChevronRight className="h-[18px] w-[18px]" />
            </div>
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={() => (onOpenSettingsHelp ? onOpenSettingsHelp() : showToast('已打开帮助中心', 'default'))}
            className="flex h-12 w-full items-center justify-between rounded-none px-3 text-left font-normal hover:bg-[var(--m-inset)]"
          >
            <div className="flex items-center gap-2.5">
              <HelpCircle className="h-5 w-5 text-[var(--m-text-secondary)]" />
              <span className="text-[14px] text-[var(--m-text-primary)]">帮助中心与反馈</span>
            </div>
            <ChevronRight className="h-[18px] w-[18px] text-[var(--m-text-secondary)]" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={() => showToast('当前为最新版本 v3.0.0', 'default')}
            className="flex h-12 w-full items-center justify-between rounded-none px-3 text-left font-normal hover:bg-[var(--m-inset)]"
          >
            <div className="flex items-center gap-2.5">
              <Info className="h-5 w-5 text-[var(--m-text-secondary)]" />
              <span className="text-[14px] text-[var(--m-text-primary)]">关于与版本信息</span>
            </div>
            <div className="flex items-center gap-1 text-[var(--m-text-secondary)]">
              <span className="text-[12px] font-medium tabular-nums">v3.0.0</span>
              <ChevronRight className="h-[18px] w-[18px]" />
            </div>
          </Button>
        </section>
      </main>

      <MobileActionSheet
        open={roleSheetOpen}
        onOpenChange={setRoleSheetOpen}
        title="我的身份与角色"
        actions={roleActions}
        testId="profile-role-sheet"
      />
    </div>
  );
}
