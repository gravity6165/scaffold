import type { ComponentType } from 'react';
import {
  CameraOff,
  FileQuestion,
  WifiOff,
  Wrench
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MobileNavBar, useMobileToast } from '../../components/mobile/ui';

export interface ExceptionRecoveryViewProps {
  onBack: () => void;
  onRetry?: (mode: ExceptionMode) => void;
  initialMode?: ExceptionMode;
}

type ExceptionMode = 'forbidden' | 'offline' | 'maintenance' | 'notfound';

interface ExceptionSpec {
  navTitle: string;
  title: string;
  reason: string;
  primaryLabel: string;
  codeText: string;
  icon: ComponentType<{ className?: string }>;
  iconColorClass: string;
}

const EXCEPTION_SPECS: Record<ExceptionMode, ExceptionSpec> = {
  forbidden: {
    navTitle: '权限说明',
    title: '无访问相册权限',
    reason: '请在系统设置中允许访问照片与媒体库 以便选择凭证或上传项目资料',
    primaryLabel: '前往系统设置',
    codeText: 'PRM-02',
    icon: CameraOff,
    iconColorClass: 'text-[var(--h5-warning)]'
  },
  offline: {
    navTitle: '连接提示',
    title: '网络连接已断开',
    reason: '当前设备无法连接业务服务 请检查移动网络或无线局域网设置',
    primaryLabel: '重新加载',
    codeText: 'NET-01',
    icon: WifiOff,
    iconColorClass: 'text-[var(--m-text-secondary)]'
  },
  maintenance: {
    navTitle: '服务提示',
    title: '系统升级维护中',
    reason: '服务正在进行例行版本升级 预计 30 分钟内恢复正常访问',
    primaryLabel: '重新加载',
    codeText: '503',
    icon: Wrench,
    iconColorClass: 'text-[var(--h5-warning)]'
  },
  notfound: {
    navTitle: '页面提示',
    title: '页面不存在',
    reason: '目标单据可能已被归档或链接地址已过期 请返回工作台重新查找',
    primaryLabel: '返回工作台',
    codeText: '404',
    icon: FileQuestion,
    iconColorClass: 'text-[var(--m-text-secondary)]'
  }
};

export function ExceptionRecoveryView({
  onBack,
  onRetry,
  initialMode = 'forbidden'
}: ExceptionRecoveryViewProps) {
  const { showToast } = useMobileToast();
  const spec = EXCEPTION_SPECS[initialMode];
  const Icon = spec.icon;

  const handlePrimary = () => {
    if (initialMode === 'forbidden') {
      showToast('已发起权限恢复引导', 'info');
    } else if (initialMode === 'notfound') {
      onBack();
      return;
    } else {
      showToast('正在尝试重新加载页面', 'info');
    }
    onRetry?.(initialMode);
  };

  return (
    <div
      data-testid="v3-exception-recovery-view"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <MobileNavBar
        title={spec.navTitle}
        onBack={onBack}
        backLabel="返回"
        className="shrink-0"
      />

      <main className="scrollbar-none flex min-h-0 flex-1 flex-col items-center justify-start overflow-y-auto px-6 pb-8 pt-24 text-center">
        <div
          className={`mb-5 flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full border border-[var(--m-border-default)] bg-[var(--m-surface-card)] ${spec.iconColorClass}`}
        >
          <Icon className="h-8 w-8 stroke-[1.75]" />
        </div>

        <h1 className="text-[20px] font-semibold leading-7 text-[var(--m-text-primary)]">
          {spec.title}
        </h1>
        <p className="mt-2 max-w-[290px] text-[13px] leading-[18px] text-[var(--m-text-secondary)]">
          {spec.reason}
        </p>
        <div className="mt-3 flex items-center justify-center gap-2 text-[12px] tabular-nums text-[var(--m-text-secondary)]">
          <span>状态码 {spec.codeText}</span>
          <span>如需协助请联系空间管理员</span>
        </div>

        <div className="mt-7 flex w-full flex-col items-center gap-4">
          <Button
            type="button"
            data-testid="exception-primary-btn"
            onClick={handlePrimary}
            className="h-11 min-w-[200px] rounded-lg bg-[var(--brand-primary)] px-6 text-[14px] font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
          >
            {spec.primaryLabel}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="exception-back-btn"
            onClick={onBack}
            className="h-8 px-3 text-[13px] font-normal text-[var(--m-text-secondary)]"
          >
            稍后再说
          </Button>
        </div>
      </main>
    </div>
  );
}
