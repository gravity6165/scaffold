'use client';

import { useState } from 'react';
import type React from 'react';
import { BarChart3, CheckCircle2, Lock, Shield, ShieldCheck, Users } from 'lucide-react';
import { Button, Input, PageHeader } from '@/components/ui/primitives';
import { SegmentedFilter } from '@/components/ui/SegmentedFilter';

type LoginLayoutMode = 'split' | 'centered';

export default function AuthLoginPage() {
  const [layoutMode, setLayoutMode] = useState<LoginLayoutMode>('split');
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [loggedInRole, setLoggedInRole] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const fillRole = (roleAccount: string, rolePass: string) => {
    setAccount(roleAccount);
    setPassword(rolePass);
    setErrorMsg('');
    setLoggedInRole(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!account.trim() || !password.trim()) {
      setErrorMsg('请输入账号与登录密码');
      setLoggedInRole(null);
      return;
    }
    setErrorMsg('');
    setLoggedInRole(account.includes('ops') ? '运营主管' : '系统管理员');
  };

  const switchLayout = (next: LoginLayoutMode) => {
    setLayoutMode(next);
    setErrorMsg('');
    setLoggedInRole(null);
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="登录页面"
        className="mb-0"
        actions={
          <SegmentedFilter<LoginLayoutMode>
            ariaLabel="登录布局切换"
            value={layoutMode}
            onChange={switchLayout}
            options={[
              { value: 'split', label: '分屏布局' },
              { value: 'centered', label: '居中布局' }
            ]}
          />
        }
      />

      {layoutMode === 'split' ? (
        <div className="overflow-hidden rounded-[var(--control-radius)] border border-slate-200 bg-white">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="flex flex-col justify-between bg-slate-900 p-8 text-white lg:col-span-6 lg:p-10">
              <div className="space-y-6">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-[var(--control-radius)] bg-blue-600 text-[15px] font-bold text-white">
                    云
                  </div>
                  <span className="text-[16px] font-semibold tracking-wide">
                    云枢业务管理平台
                  </span>
                </div>

                <div className="space-y-2.5 pt-4">
                  <h2 className="text-[24px] font-semibold leading-snug text-white">
                    统一管理组织、流程与核心运营指标
                  </h2>
                  <p className="text-[14px] leading-relaxed text-slate-300">
                    面向多部门协同场景的一体化工作空间，清晰呈现待办进度与关键数据变化。
                  </p>
                </div>

                <div className="space-y-3 pt-4">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" />
                    <div>
                      <div className="text-[14px] font-medium text-white">
                        分级权限与安全审计
                      </div>
                      <div className="text-[12px] text-slate-400">
                        按岗位控制可见范围，完整记录关键操作留痕
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <BarChart3 className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" />
                    <div>
                      <div className="text-[14px] font-medium text-white">
                        实时经营看板洞察
                      </div>
                      <div className="text-[12px] text-slate-400">
                        集中追踪履约效率、收入走势与风险预警
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Users className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" />
                    <div>
                      <div className="text-[14px] font-medium text-white">
                        跨团队高效协作
                      </div>
                      <div className="text-[12px] text-slate-400">
                        统一消息通知与审批提醒，减少跨部门沟通成本
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 border-t border-slate-800 pt-4 text-[12px] text-slate-400">
                企业级管理后台标准认证预览
              </div>
            </div>

            <div className="flex items-center justify-center p-8 lg:col-span-6 lg:p-12">
              <div className="w-full max-w-sm space-y-6">
                <div className="space-y-1">
                  <h3 className="text-[20px] font-semibold text-slate-900">账号登录</h3>
                  <p className="text-[13px] text-slate-500">
                    使用企业邮箱或员工账号进入系统
                  </p>
                </div>

                {loggedInRole && (
                  <div className="flex items-center gap-2 rounded-[var(--control-radius)] border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13px] text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>模拟登录成功，当前身份为{loggedInRole}</span>
                  </div>
                )}

                {errorMsg && (
                  <div className="rounded-[var(--control-radius)] border border-red-200 bg-red-50 px-3.5 py-2 text-[13px] text-red-700">
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-[13px] font-medium text-slate-700">
                      登录账号
                    </label>
                    <Input
                      value={account}
                      onChange={(e) => setAccount(e.target.value)}
                      placeholder="请输入企业邮箱或账号"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[13px] font-medium text-slate-700">
                      登录密码
                    </label>
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="请输入登录密码"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[13px]">
                    <label className="flex cursor-pointer items-center gap-2 text-slate-600">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600"
                      />
                      <span>记住当前设备</span>
                    </label>
                    <Button
                      variant="link"
                      onClick={() => fillRole('admin@example.com', 'admin2026')}
                    >
                      忘记密码
                    </Button>
                  </div>
                  <Button type="submit" variant="primary" className="w-full">
                    <Lock className="h-4 w-4" />
                    <span>立即登录</span>
                  </Button>
                </form>

                <div className="space-y-2 border-t border-slate-100 pt-4">
                  <div className="text-[12px] text-slate-500">快捷填充体验账号</div>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="default"
                      onClick={() => fillRole('admin@example.com', 'admin2026')}
                    >
                      系统管理员
                    </Button>
                    <Button
                      variant="default"
                      onClick={() => fillRole('ops-lead@example.com', 'ops2026')}
                    >
                      运营主管
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex min-h-[540px] items-center justify-center rounded-[var(--control-radius)] border border-slate-200 bg-slate-50 px-4 py-12">
          <div className="w-full max-w-md rounded-[var(--control-radius)] border border-slate-200 bg-white p-8">
            <div className="mb-6 flex flex-col items-center text-center">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[var(--control-radius)] bg-blue-600 text-white">
                <Shield className="h-5 w-5" />
              </div>
              <h2 className="text-[20px] font-semibold text-slate-900">
                云枢管理后台
              </h2>
              <p className="mt-1 text-[13px] text-slate-500">
                输入企业账号与密码以继续访问
              </p>
            </div>

            {loggedInRole && (
              <div className="mb-4 flex items-center gap-2 rounded-[var(--control-radius)] border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13px] text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>验证通过，模拟登录已完成</span>
              </div>
            )}

            {errorMsg && (
              <div className="mb-4 rounded-[var(--control-radius)] border border-red-200 bg-red-50 px-3.5 py-2 text-[13px] text-red-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-[13px] font-medium text-slate-700">
                  账号
                </label>
                <Input
                  value={account}
                  onChange={(e) => {
                    setAccount(e.target.value);
                    setLoggedInRole(null);
                  }}
                  placeholder="请输入账号或邮箱"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[13px] font-medium text-slate-700">
                  密码
                </label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setLoggedInRole(null);
                  }}
                  placeholder="请输入密码"
                />
              </div>

              <div className="flex items-center justify-between pt-1 text-[13px]">
                <label className="flex cursor-pointer items-center gap-2 text-slate-600">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span>7天内保持登录状态</span>
                </label>
                <Button
                  variant="link"
                  onClick={() => fillRole('lin.zhiyuan@example.com', 'demo2026')}
                >
                  填充演示账号
                </Button>
              </div>

              <Button type="submit" variant="primary" className="w-full">
                登录系统
              </Button>
            </form>

            <div className="mt-6 border-t border-slate-100 pt-4 text-center text-[12px] text-slate-400">
              如遇登录问题请联系本部门管理员协助处理
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
