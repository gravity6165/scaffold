'use client';

import React, { useState } from 'react';
import { Button, Card, Input, PageHeader, Select } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';

const EMPTY_FORM = {
  title: '',
  category: '渠道合作',
  region: '华东区',
  owner: '',
  targetDate: '2026-12-30',
  priority: '常规',
  notes: ''
};

export default function FormBasicPage() {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errorTitle, setErrorTitle] = useState('');

  const handleReset = () => {
    setForm(EMPTY_FORM);
    setErrorTitle('');
    toast.info('已重置申请内容');
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setErrorTitle('请填写申请标题');
      toast.warning('请完善必填信息后再提交');
      return;
    }
    setErrorTitle('');
    toast.success(`已提交申请 ${form.title.trim()}`);
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader title="基础表单页" />

      <Card title="新建业务申请">
        <form onSubmit={handleSubmit} className="mx-auto max-w-[600px] space-y-5 py-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[120px_1fr] sm:items-center sm:gap-4">
            <label
              htmlFor="basic-form-title"
              className="text-[14px] text-[var(--text-primary)] sm:text-right"
            >
              <span data-slot="required-mark" className="mr-1 text-[#ff4d4f]">*</span>
              申请标题
            </label>
            <div className="space-y-1">
              <Input
                id="basic-form-title"
                value={form.title}
                onChange={(e) => {
                  setForm({ ...form, title: e.target.value });
                  if (errorTitle) {
                    setErrorTitle('');
                  }
                }}
                placeholder="请输入业务申请名称"
              />
              {errorTitle ? (
                <div className="text-[12px] leading-[18px] text-[#ff4d4f]">{errorTitle}</div>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[120px_1fr] sm:items-center sm:gap-4">
            <label
              htmlFor="basic-form-category"
              className="text-[14px] text-[var(--text-primary)] sm:text-right"
            >
              <span data-slot="required-mark" className="mr-1 text-[#ff4d4f]">*</span>
              业务类型
            </label>
            <Select
              id="basic-form-category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="渠道合作">渠道合作</option>
              <option value="政企项目">政企项目</option>
              <option value="门店运营">门店运营</option>
              <option value="线上推广">线上推广</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[120px_1fr] sm:items-center sm:gap-4">
            <label
              htmlFor="basic-form-region"
              className="text-[14px] text-[var(--text-primary)] sm:text-right"
            >
              所属地区
            </label>
            <Select
              id="basic-form-region"
              value={form.region}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
            >
              <option value="华东区">华东区</option>
              <option value="华南区">华南区</option>
              <option value="华北区">华北区</option>
              <option value="西南区">西南区</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[120px_1fr] sm:items-center sm:gap-4">
            <label
              htmlFor="basic-form-owner"
              className="text-[14px] text-[var(--text-primary)] sm:text-right"
            >
              负责人
            </label>
            <Input
              id="basic-form-owner"
              value={form.owner}
              onChange={(e) => setForm({ ...form, owner: e.target.value })}
              placeholder="请输入跟进人姓名"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[120px_1fr] sm:items-center sm:gap-4">
            <label
              htmlFor="basic-form-date"
              className="text-[14px] text-[var(--text-primary)] sm:text-right"
            >
              期望完成日期
            </label>
            <Input
              id="basic-form-date"
              type="date"
              value={form.targetDate}
              onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[120px_1fr] sm:items-center sm:gap-4">
            <span className="text-[14px] text-[var(--text-primary)] sm:text-right">
              紧急程度
            </span>
            <div className="flex h-8 items-center gap-5">
              {['常规', '优先', '加急'].map((level) => (
                <label
                  key={level}
                  className="inline-flex cursor-pointer items-center gap-2 text-[14px] text-[var(--text-primary)]"
                >
                  <input
                    type="radio"
                    name="priority"
                    checked={form.priority === level}
                    onChange={() => setForm({ ...form, priority: level })}
                    className="accent-[var(--brand-primary)]"
                  />
                  <span>{level}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[120px_1fr] sm:items-start sm:gap-4">
            <label
              htmlFor="basic-form-notes"
              className="text-[14px] text-[var(--text-primary)] sm:pt-1.5 sm:text-right"
            >
              补充说明
            </label>
            <textarea
              id="basic-form-notes"
              rows={4}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="请填写业务背景、目标或需要协调的事项"
              className="w-full rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-card)] px-[var(--control-padding-x-input)] py-2 text-[var(--control-font-size)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20"
            />
          </div>

          <div className="flex items-center gap-2 pt-2 sm:pl-[136px]">
            <Button type="submit" variant="primary">提交申请</Button>
            <Button type="button" variant="default" onClick={handleReset}>重置</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
