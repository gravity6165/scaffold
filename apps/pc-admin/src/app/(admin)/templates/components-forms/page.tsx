'use client';

import React, { useState } from 'react';
import { Button, Card, Input, PageHeader, Select } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';

const TAG_LIST = ['重点客户', '华东区域', '年度签约', '优先交付', '常规回访'];

export default function ComponentsFormsPage() {
  const toast = useToast();
  const [textValue, setTextValue] = useState('星河商贸年度合作');
  const [selectValue, setSelectValue] = useState('渠道合作');
  const [checkedItems, setCheckedItems] = useState<string[]>(['短信提醒', '邮件通知']);
  const [radioValue, setRadioValue] = useState('标准模式');
  const [switchOn, setSwitchOn] = useState(true);
  const [rangeValue, setRangeValue] = useState(65);
  const [selectedTags, setSelectedTags] = useState<string[]>(['重点客户', '年度签约']);

  const toggleCheckbox = (label: string) => {
    setCheckedItems((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="表单输入集"
        actions={
          <Button
            variant="primary"
            onClick={() => toast.success(`已读取当前示例值 ${textValue}`)}
          >
            读取当前值
          </Button>
        } className="mb-0" />

      <div className="grid grid-cols-1 gap-[var(--layout-gap)] lg:grid-cols-2">
        <Card title="文本输入">
          <div className="space-y-3">
            <Input
              value={textValue}
              onChange={(e) => setTextValue(e.target.value)}
              placeholder="请输入标题文字"
            />
            <div className="text-[12px] text-slate-500">当前输入 {textValue || '未填写'}</div>
          </div>
        </Card>

        <Card title="下拉选择">
          <div className="space-y-3">
            <Select value={selectValue} onChange={(e) => setSelectValue(e.target.value)}>
              <option value="渠道合作">渠道合作</option>
              <option value="政企项目">政企项目</option>
              <option value="门店运营">门店运营</option>
              <option value="线上推广">线上推广</option>
            </Select>
            <div className="text-[12px] text-slate-500">当前选择 {selectValue}</div>
          </div>
        </Card>

        <Card title="多选框">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-5">
              {['短信提醒', '邮件通知', '站内消息'].map((label) => (
                <label key={label} className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-slate-700">
                  <input
                    type="checkbox"
                    checked={checkedItems.includes(label)}
                    onChange={() => toggleCheckbox(label)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <div className="text-[12px] text-slate-500">已勾选 {checkedItems.length} 项</div>
          </div>
        </Card>

        <Card title="单选框">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-5">
              {['标准模式', '精简模式', '专业模式'].map((label) => (
                <label key={label} className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-slate-700">
                  <input
                    type="radio"
                    name="mode"
                    checked={radioValue === label}
                    onChange={() => setRadioValue(label)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <div className="text-[12px] text-slate-500">当前模式 {radioValue}</div>
          </div>
        </Card>

        <Card title="开关切换">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[14px] font-medium text-slate-900">自动归档已完结记录</div>
              <div className="text-[12px] text-slate-500">{switchOn ? '当前已开启' : '当前已关闭'}</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={switchOn}
              onClick={() => setSwitchOn((v) => !v)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                switchOn ? 'bg-[var(--brand-primary)]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  switchOn ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </Card>

        <Card title="数值滑块">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-slate-600">预警阈值比例</span>
              <span className="font-semibold text-[var(--brand-primary)] tabular-nums">{rangeValue}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={rangeValue}
              onChange={(e) => setRangeValue(Number(e.target.value))}
              className="w-full accent-[var(--brand-primary)]"
            />
          </div>
        </Card>
      </div>

      <Card title="标签选择器">
        <div className="flex flex-wrap items-center gap-2">
          {TAG_LIST.map((tag) => {
            const active = selectedTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`rounded-[var(--control-radius)] border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  active
                    ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-600'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
        <div className="mt-3 text-[12px] text-slate-500">已选择 {selectedTags.length} 个标签</div>
      </Card>
    </div>
  );
}
