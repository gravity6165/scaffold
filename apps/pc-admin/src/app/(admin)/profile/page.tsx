'use client';

import React, { useEffect, useState } from 'react';
import { useDemoStore } from '@/store/demoStore';
import { Button, Card, Input, PageHeader, StatusBadge } from '@/components/ui/primitives';

export default function ProfilePage() {
  const { activeUser, activeRole, activeOrg, updateProfile, simulatePasswordChange } = useDemoStore();
  const [name, setName] = useState(activeUser.name);
  const [phone, setPhone] = useState(activeUser.phone);
  const [email, setEmail] = useState(activeUser.email);
  const [title, setTitle] = useState(activeUser.title);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setName(activeUser.name);
    setPhone(activeUser.phone);
    setEmail(activeUser.email);
    setTitle(activeUser.title);
  }, [activeUser]);

  const handleSave = () => {
    updateProfile({ name, phone, email, title });
    setSavedNotice('个人资料已保存并写入审计日志');
    setTimeout(() => setSavedNotice(''), 2000);
  };

  const handlePassword = () => {
    simulatePasswordChange();
    setSavedNotice('已完成模拟改密并写入审计日志');
    setTimeout(() => setSavedNotice(''), 2000);
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader title="个人主页" />
      {savedNotice && (
        <div className="rounded-[var(--control-radius)] border border-emerald-200 bg-emerald-50 px-3 py-2 text-[var(--control-font-size)] text-emerald-700">
          {savedNotice}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="账号上下文">
          <div className="space-y-3 text-[var(--control-font-size)]">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">当前姓名</span>
              <span className="font-medium text-slate-900">{activeUser.name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">登录账号</span>
              <span className="font-mono text-slate-700">{activeUser.account}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">所属组织</span>
              <span className="text-slate-900">{activeOrg.name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">当前角色</span>
              <StatusBadge status={activeRole.name} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">数据范围</span>
              <span className="text-slate-700">{activeRole.dataScope}</span>
            </div>
          </div>
        </Card>

        <Card title="基础资料维护" className="lg:col-span-2">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-[var(--control-font-size)] font-medium text-slate-700">显示姓名</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[var(--control-font-size)] font-medium text-slate-700">岗位名称</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[var(--control-font-size)] font-medium text-slate-700">联系电话</label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[var(--control-font-size)] font-medium text-slate-700">工作邮箱</label>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>
          <div className="mt-5 flex items-center gap-2.5">
            <Button variant="primary" onClick={handleSave}>
              保存资料
            </Button>
            <Button onClick={handlePassword}>模拟重置密码</Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
