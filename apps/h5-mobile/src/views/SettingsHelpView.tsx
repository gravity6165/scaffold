import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useH5Store } from '../store/h5Store';
import {
  MobileNavBar,
  MobileSwitch,
  useMobileToast
} from '../components/mobile';

export interface SettingsHelpViewProps {
  onBack: () => void;
  onLogout?: () => void;
}

export function SettingsHelpView({ onBack, onLogout }: SettingsHelpViewProps) {
  const { state, setTheme } = useH5Store();
  const { showToast } = useMobileToast();
  const isDark = state.theme === 'dark';

  const [pushEnabled, setPushEnabled] = useState(true);
  const [dndEnabled, setDndEnabled] = useState(false);
  const [cellularDownload, setCellularDownload] = useState(false);
  const [cacheSize, setCacheSize] = useState('24.8 MB');

  const clearCache = () => {
    setCacheSize('0.0 MB');
    showToast('已清理本地缓存', 'success');
  };

  return (
    <div
      data-testid="h5-settings-help-view"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <MobileNavBar title="系统设置" onBack={onBack} />

      <main className="scrollbar-none min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3 pb-8">
        <section>
          <div className="mb-1.5 px-1 text-xs text-[var(--m-text-secondary)]">
            账号与安全
          </div>
          <div className="divide-y divide-[var(--m-divider)] rounded-lg border border-[var(--m-border)] bg-[var(--m-surface-1)]">
            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => showToast('当前已绑定手机号', 'info')}
              className="flex h-12 w-full items-center justify-between rounded-none px-3 text-sm font-normal text-[var(--m-text-primary)] hover:bg-[var(--m-surface-2)]"
            >
              <span>账号与登录方式</span>
              <span className="flex items-center gap-1 text-[13px] text-[var(--m-text-secondary)]">
                <span>已绑定手机</span>
                <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
              </span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => showToast('当前 2 台设备在线', 'info')}
              className="flex h-12 w-full items-center justify-between rounded-none px-3 text-sm font-normal text-[var(--m-text-primary)] hover:bg-[var(--m-surface-2)]"
            >
              <span>设备与会话管理</span>
              <span className="flex items-center gap-1 text-[13px] tabular-nums text-[var(--m-text-secondary)]">
                <span>2 台在线</span>
                <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
              </span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => showToast('已打开隐私与授权管理', 'info')}
              className="flex h-12 w-full items-center justify-between rounded-none px-3 text-sm font-normal text-[var(--m-text-primary)] hover:bg-[var(--m-surface-2)]"
            >
              <span>隐私与授权管理</span>
              <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
            </Button>
          </div>
        </section>

        <section>
          <div className="mb-1.5 px-1 text-xs text-[var(--m-text-secondary)]">
            通知与显示
          </div>
          <div className="divide-y divide-[var(--m-divider)] rounded-lg border border-[var(--m-border)] bg-[var(--m-surface-1)]">
            <div className="flex h-12 items-center justify-between px-3 text-sm text-[var(--m-text-primary)]">
              <span>新消息推送提醒</span>
              <MobileSwitch
                checked={pushEnabled}
                label="切换新消息推送提醒"
                onChange={setPushEnabled}
              />
            </div>
            <div className="flex h-12 items-center justify-between px-3 text-sm text-[var(--m-text-primary)]">
              <span>夜间勿扰模式</span>
              <MobileSwitch
                checked={dndEnabled}
                label="切换夜间勿扰模式"
                onChange={setDndEnabled}
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              data-testid="settings-theme-switch"
              data-mobile-interactive="true"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className="flex h-12 w-full items-center justify-between rounded-none px-3 text-sm font-normal text-[var(--m-text-primary)] hover:bg-[var(--m-surface-2)]"
            >
              <span>外观与主题</span>
              <span className="flex items-center gap-1 text-[13px] text-[var(--m-text-secondary)]">
                <span>{isDark ? '深色' : '浅色'}</span>
                <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
              </span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => showToast('当前语言简体中文', 'info')}
              className="flex h-12 w-full items-center justify-between rounded-none px-3 text-sm font-normal text-[var(--m-text-primary)] hover:bg-[var(--m-surface-2)]"
            >
              <span>语言与时区</span>
              <span className="flex items-center gap-1 text-[13px] tabular-nums text-[var(--m-text-secondary)]">
                <span>简体中文 UTC+8</span>
                <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
              </span>
            </Button>
          </div>
        </section>

        <section>
          <div className="mb-1.5 px-1 text-xs text-[var(--m-text-secondary)]">
            通用与存储
          </div>
          <div className="divide-y divide-[var(--m-divider)] rounded-lg border border-[var(--m-border)] bg-[var(--m-surface-1)]">
            <div className="flex h-12 items-center justify-between px-3 text-sm text-[var(--m-text-primary)]">
              <span>蜂窝网络自动下载</span>
              <MobileSwitch
                checked={cellularDownload}
                label="切换蜂窝网络自动下载"
                onChange={setCellularDownload}
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={clearCache}
              className="flex h-12 w-full items-center justify-between rounded-none px-3 text-sm font-normal text-[var(--m-text-primary)] hover:bg-[var(--m-surface-2)]"
            >
              <span>清理本地缓存</span>
              <span className="flex items-center gap-1 text-[13px] tabular-nums text-[var(--m-text-secondary)]">
                <span>{cacheSize}</span>
                <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
              </span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => showToast('当前已是最新版本 v3.0.0', 'info')}
              className="flex h-12 w-full items-center justify-between rounded-none px-3 text-sm font-normal text-[var(--m-text-primary)] hover:bg-[var(--m-surface-2)]"
            >
              <span>检查版本更新</span>
              <span className="flex items-center gap-1 text-[13px] tabular-nums text-[var(--m-text-secondary)]">
                <span>v3.0.0</span>
                <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
              </span>
            </Button>
          </div>
        </section>

        {onLogout ? (
          <div className="pt-1">
            <Button
              type="button"
              variant="ghost"
              data-testid="settings-logout-btn"
              data-mobile-interactive="true"
              onClick={onLogout}
              className="h-12 w-full rounded-lg border border-[var(--m-border)] bg-[var(--m-surface-1)] text-sm font-semibold text-[var(--h5-danger)] hover:bg-[var(--h5-danger-soft)] hover:text-[var(--h5-danger)]"
            >
              退出登录
            </Button>
          </div>
        ) : null}
      </main>
    </div>
  );
}
