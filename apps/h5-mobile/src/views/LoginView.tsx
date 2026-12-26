import React, { useState } from 'react';
import {
  Building2,
  ChevronDown,
  Eye,
  EyeOff,
  LayoutGrid,
  QrCode
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useH5Store } from '../store/h5Store';

export interface LoginViewProps {
  onLoginSuccess: () => void;
}

type AuthMode = 'password' | 'sms';

export function LoginView({ onLoginSuccess }: LoginViewProps) {
  const { loginDemo, activePersona } = useH5Store();
  const [authMode, setAuthMode] = useState<AuthMode>('password');
  const [account, setAccount] = useState('chenming@eastchina.example.com');
  const [password, setPassword] = useState('demo202600');
  const [smsPhone, setSmsPhone] = useState('13800138000');
  const [smsCode, setSmsCode] = useState('260418');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [agreed, setAgreed] = useState(true);

  const handleLogin = () => {
    loginDemo(activePersona.id);
    onLoginSuccess();
  };

  return (
    <div
      data-testid="h5-login-view"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <div className="scrollbar-none flex min-h-0 flex-1 flex-col justify-between overflow-y-auto px-4 pb-6 pt-3">
        <div className="flex justify-end">
          <Button
            type="button"
            variant="ghost"
            className="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-normal text-[var(--m-text-secondary)] hover:bg-[var(--m-surface-3)] hover:text-[var(--m-text-primary)]"
          >
            <span>简体中文</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </Button>
        </div>

        <main className="my-auto flex flex-col gap-5 py-4">
          <header className="flex flex-col items-center gap-2 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--brand-primary)] text-white">
              <LayoutGrid className="h-5 w-5" />
            </div>
            <h1 className="mt-1 text-[20px] font-semibold leading-7 text-[var(--m-text-primary)]">
              欢迎登录
            </h1>
            <p className="text-[13px] leading-[18px] text-[var(--m-text-secondary)]">
              登录以访问您的企业协同空间
            </p>
          </header>

          <div
            className="grid h-10 grid-cols-2 border-b border-[var(--m-border)]"
            role="tablist"
          >
            <Button
              type="button"
              variant="ghost"
              role="tab"
              aria-selected={authMode === 'password'}
              onClick={() => setAuthMode('password')}
              className={cn(
                'h-full rounded-none border-0 border-b-2 text-sm hover:bg-transparent',
                authMode === 'password'
                  ? 'border-b-[var(--brand-primary)] font-semibold text-[var(--m-text-primary)] hover:text-[var(--m-text-primary)]'
                  : 'border-b-transparent font-normal text-[var(--m-text-secondary)] hover:text-[var(--m-text-primary)]'
              )}
            >
              账号登录
            </Button>
            <Button
              type="button"
              variant="ghost"
              role="tab"
              aria-selected={authMode === 'sms'}
              onClick={() => setAuthMode('sms')}
              className={cn(
                'h-full rounded-none border-0 border-b-2 text-sm hover:bg-transparent',
                authMode === 'sms'
                  ? 'border-b-[var(--brand-primary)] font-semibold text-[var(--m-text-primary)] hover:text-[var(--m-text-primary)]'
                  : 'border-b-transparent font-normal text-[var(--m-text-secondary)] hover:text-[var(--m-text-primary)]'
              )}
            >
              短信登录
            </Button>
          </div>

          <section className="flex flex-col gap-4 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-4">
            {authMode === 'password' ? (
              <>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="login-account-field"
                    className="text-[13px] font-medium leading-[18px] text-[var(--m-text-primary)]"
                  >
                    账号或手机号
                  </label>
                  <Input
                    id="login-account-field"
                    type="text"
                    value={account}
                    onChange={(e) => setAccount(e.target.value)}
                    placeholder="请输入手机号或企业邮箱"
                    data-testid="login-account-input"
                    className="h-11 rounded-md border-[var(--m-border)] bg-[var(--m-surface)] px-3 text-sm tabular-nums text-[var(--m-text-primary)] placeholder:text-[var(--m-text-tertiary)] focus-visible:border-[var(--brand-primary)] focus-visible:ring-1 focus-visible:ring-[var(--brand-primary)]"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="login-password-field"
                    className="text-[13px] font-medium leading-[18px] text-[var(--m-text-primary)]"
                  >
                    登录密码
                  </label>
                  <div className="relative flex items-center">
                    <Input
                      id="login-password-field"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="请输入登录密码"
                      data-testid="login-password-input"
                      className="h-11 w-full rounded-md border-[var(--m-border)] bg-[var(--m-surface)] pl-3 pr-10 text-sm text-[var(--m-text-primary)] placeholder:text-[var(--m-text-tertiary)] focus-visible:border-[var(--brand-primary)] focus-visible:ring-1 focus-visible:ring-[var(--brand-primary)]"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      aria-label={showPassword ? '隐藏密码' : '显示密码'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-1.5 h-8 w-8 rounded-md p-0 text-[var(--m-text-secondary)] hover:bg-[var(--m-inset)] hover:text-[var(--m-text-primary)]"
                    >
                      {showPassword ? (
                        <Eye className="h-[18px] w-[18px]" />
                      ) : (
                        <EyeOff className="h-[18px]" />
                      )}
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="login-phone-field"
                    className="text-[13px] font-medium leading-[18px] text-[var(--m-text-primary)]"
                  >
                    手机号
                  </label>
                  <Input
                    id="login-phone-field"
                    type="text"
                    value={smsPhone}
                    onChange={(e) => setSmsPhone(e.target.value)}
                    placeholder="请输入手机号"
                    className="h-11 rounded-md border-[var(--m-border)] bg-[var(--m-surface)] px-3 text-sm tabular-nums text-[var(--m-text-primary)] placeholder:text-[var(--m-text-tertiary)] focus-visible:border-[var(--brand-primary)] focus-visible:ring-1 focus-visible:ring-[var(--brand-primary)]"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="login-code-field"
                    className="text-[13px] font-medium leading-[18px] text-[var(--m-text-primary)]"
                  >
                    短信验证码
                  </label>
                  <div className="flex gap-2">
                    <Input
                      id="login-code-field"
                      type="text"
                      value={smsCode}
                      onChange={(e) => setSmsCode(e.target.value)}
                      placeholder="请输入验证码"
                      className="h-11 flex-1 rounded-md border-[var(--m-border)] bg-[var(--m-surface)] px-3 text-sm tabular-nums text-[var(--m-text-primary)] placeholder:text-[var(--m-text-tertiary)] focus-visible:border-[var(--brand-primary)] focus-visible:ring-1 focus-visible:ring-[var(--brand-primary)]"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-11 shrink-0 rounded-md border border-[var(--m-border)] bg-[var(--m-surface)] px-3 text-xs font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)]"
                    >
                      获取验证码
                    </Button>
                  </div>
                </div>
              </>
            )}

            <div className="flex items-center justify-between">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setRememberMe((prev) => !prev)}
                className="h-auto gap-2 p-0 text-xs font-normal text-[var(--m-text-secondary)] hover:bg-transparent hover:text-[var(--m-text-primary)]"
              >
                <span
                  className={cn(
                    'flex h-3.5 w-3.5 items-center justify-center rounded border text-[10px] leading-none',
                    rememberMe
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                      : 'border-[var(--m-border)] bg-[var(--m-surface)] text-transparent'
                  )}
                >
                  ✓
                </span>
                <span>记住账号</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="h-auto p-0 text-xs font-medium text-[var(--brand-primary)] hover:bg-transparent hover:opacity-80"
              >
                忘记密码
              </Button>
            </div>

            <Button
              type="button"
              variant="default"
              data-testid="h5-login-submit"
              onClick={handleLogin}
              className="h-11 w-full rounded-lg bg-[var(--brand-primary)] text-sm font-semibold text-white hover:opacity-90"
            >
              登录
            </Button>
          </section>

          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[var(--m-border)]" />
              <span className="text-xs text-[var(--m-text-secondary)]">其他登录方式</span>
              <div className="h-px flex-1 bg-[var(--m-border)]" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="ghost"
                data-testid="h5-login-sso"
                onClick={handleLogin}
                className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] text-[13px] font-medium text-[var(--m-text-primary)] hover:bg-[var(--m-inset)]"
              >
                <Building2 className="h-[18px] w-[18px] text-[var(--m-text-secondary)]" />
                <span>企业 SSO 登录</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                data-testid="h5-login-qr"
                onClick={handleLogin}
                className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] text-[13px] font-medium text-[var(--m-text-primary)] hover:bg-[var(--m-inset)]"
              >
                <QrCode className="h-[18px] w-[18px] text-[var(--m-text-secondary)]" />
                <span>扫码登录</span>
              </Button>
            </div>
          </div>
        </main>

        <footer className="flex flex-col items-center gap-2.5 pb-1 pt-4">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setAgreed((prev) => !prev)}
            className="h-auto gap-2 p-0 text-xs font-normal text-[var(--m-text-secondary)] hover:bg-transparent hover:text-[var(--m-text-secondary)]"
          >
            <span
              className={cn(
                'flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border text-[10px] leading-none',
                agreed
                  ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                  : 'border-[var(--m-border)] bg-[var(--m-surface)] text-transparent'
              )}
            >
              ✓
            </span>
            <span>
              我已阅读并同意{' '}
              <span className="text-[var(--brand-primary)]">服务协议</span> 与{' '}
              <span className="text-[var(--brand-primary)]">隐私政策</span>
            </span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={handleLogin}
            className="h-auto p-0 text-xs font-normal text-[var(--m-text-secondary)] hover:bg-transparent"
          >
            <span>
              新用户{' '}
              <span className="font-medium text-[var(--brand-primary)]">
                立即激活账号
              </span>
            </span>
          </Button>
        </footer>
      </div>
    </div>
  );
}
