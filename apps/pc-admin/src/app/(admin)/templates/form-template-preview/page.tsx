'use client';

import { useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import {
  Button,
  Card,
  Input,
  PageHeader,
  Select
} from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';

type TemplateKey = 'approval' | 'notice' | 'settlement';

interface TemplatePreset {
  key: TemplateKey;
  name: string;
  docTitle: string;
  department: string;
  docDate: string;
  content: string;
  amount: string;
}

const TEMPLATE_PRESETS: Record<TemplateKey, TemplatePreset> = {
  approval: {
    key: 'approval',
    name: '采购审批单',
    docTitle: '区域门店年度耗材集中采购申请',
    department: '华东大区运营部',
    docDate: '2026年12月24日',
    amount: '186,400.00',
    content: '拟向认证供应商批量采购一季度门店日常耗材，涵盖包装材料与设备维保配件。经比价核验，本次方案较零星采购降低综合成本百分之十二，申请财务与分管负责人审批后执行。'
  },
  notice: {
    key: 'notice',
    name: '内部通知函',
    docTitle: '元旦期间门店排班与值守安排通知',
    department: '总部综合管理部',
    docDate: '2026年12月24日',
    amount: '0.00',
    content: '为保障节假日期间各门店服务稳定运行，请各大区于本周五17时前完成值班表提报。值守期间保持巡检记录完整，遇突发事项按应急流程第一时间升级处理。'
  },
  settlement: {
    key: 'settlement',
    name: '月度对账单',
    docTitle: '华南大区十二月渠道结算确认单',
    department: '财务结算中心',
    docDate: '2026年12月24日',
    amount: '428,950.00',
    content: '经系统流水核对与差异复盘，本期应结算订单总计一千二百八十四笔，无未闭环退单。请合作方核对无误后完成电子确认，结算款项将在三个工作日内拨付至指定账户。'
  }
};

export default function FormTemplatePreviewPage() {
  const toast = useToast();
  const [templateKey, setTemplateKey] = useState<TemplateKey>('approval');
  const [docTitle, setDocTitle] = useState(TEMPLATE_PRESETS.approval.docTitle);
  const [department, setDepartment] = useState(TEMPLATE_PRESETS.approval.department);
  const [docDate, setDocDate] = useState(TEMPLATE_PRESETS.approval.docDate);
  const [amount, setAmount] = useState(TEMPLATE_PRESETS.approval.amount);
  const [content, setContent] = useState(TEMPLATE_PRESETS.approval.content);
  const [showWatermark, setShowWatermark] = useState(true);
  const [showStamp, setShowStamp] = useState(true);

  const handleTemplateChange = (next: TemplateKey) => {
    const preset = TEMPLATE_PRESETS[next];
    setTemplateKey(next);
    setDocTitle(preset.docTitle);
    setDepartment(preset.department);
    setDocDate(preset.docDate);
    setAmount(preset.amount);
    setContent(preset.content);
  };

  const handleReset = () => {
    handleTemplateChange(templateKey);
    setShowWatermark(true);
    setShowStamp(true);
    toast.success('已重置为当前模板默认配置');
  };

  const handleExport = () => {
    toast.success('模板预览文档已加入导出队列');
  };

  const activePreset = TEMPLATE_PRESETS[templateKey];

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="模板预览式表单页"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              重置配置
            </Button>
            <Button variant="primary" onClick={handleExport}>
              <Download className="h-3.5 w-3.5" />
              导出预览
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-[var(--layout-gap)] lg:grid-cols-12">
        <Card title="表单参数配置" className="lg:col-span-5">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-[var(--text-primary)]" htmlFor="tpl-select">
                文档模板
              </label>
              <Select
                id="tpl-select"
                value={templateKey}
                onChange={(e) => handleTemplateChange(e.target.value as TemplateKey)}
              >
                <option value="approval">采购审批单</option>
                <option value="notice">内部通知函</option>
                <option value="settlement">月度对账单</option>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-[var(--text-primary)]" htmlFor="doc-title">
                文档标题
              </label>
              <Input
                id="doc-title"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="请输入文档标题"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium text-[var(--text-primary)]" htmlFor="doc-dept">
                  发起部门
                </label>
                <Input
                  id="doc-dept"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="请输入发起部门"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium text-[var(--text-primary)]" htmlFor="doc-date">
                  签发日期
                </label>
                <Input
                  id="doc-date"
                  value={docDate}
                  onChange={(e) => setDocDate(e.target.value)}
                  placeholder="请输入签发日期"
                />
              </div>
            </div>

            {templateKey !== 'notice' && (
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium text-[var(--text-primary)]" htmlFor="doc-amount">
                  涉及金额元
                </label>
                <Input
                  id="doc-amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="请输入金额"
                  className="tabular-nums"
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-[var(--text-primary)]" htmlFor="doc-content">
                正文内容
              </label>
              <textarea
                id="doc-content"
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-card)] px-3 py-2 text-[13px] leading-relaxed text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--brand-primary)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-6 rounded-[var(--control-radius)] border border-[var(--border-split)] bg-[var(--surface-subtle)] px-3 py-2.5">
              <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={showWatermark}
                  onChange={(e) => setShowWatermark(e.target.checked)}
                  className="h-4 w-4 accent-[var(--brand-primary)]"
                />
                <span>显示防伪水印</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={showStamp}
                  onChange={(e) => setShowStamp(e.target.checked)}
                  className="h-4 w-4 accent-[var(--brand-primary)]"
                />
                <span>显示电子印章</span>
              </label>
            </div>
          </div>
        </Card>

        <Card title="实时文档预览" className="lg:col-span-7">
          <div className="relative overflow-hidden rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-card)] p-8 shadow-sm min-h-[480px] flex flex-col justify-between">
            {showWatermark && (
              <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-[0.06]">
                <div className="-rotate-24 text-[48px] font-bold tracking-[0.25em] text-[var(--text-primary)] whitespace-nowrap">
                  智链运营中心内部预览
                </div>
              </div>
            )}

            <div className="relative z-10 flex flex-col gap-6">
              <div className="flex items-start justify-between border-b-2 border-[var(--brand-primary)] pb-4">
                <div>
                  <div className="text-[12px] font-medium text-[var(--brand-primary)]">
                    智链运营中心标准单据
                  </div>
                  <h2 className="mt-1 text-[20px] font-bold text-[var(--text-primary)]">
                    {docTitle || '未命名文档标题'}
                  </h2>
                </div>
                <div className="rounded-[var(--control-radius)] border border-[var(--border-split)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[12px] font-medium text-[var(--text-secondary)]">
                  {activePreset.name}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-[var(--control-radius)] border border-[var(--border-split)] bg-[var(--surface-subtle)] p-4 sm:grid-cols-2">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[var(--text-secondary)]">发起部门</span>
                  <span className="font-medium text-[var(--text-primary)]">{department || '未填写'}</span>
                </div>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[var(--text-secondary)]">签发日期</span>
                  <span className="font-medium text-[var(--text-primary)] tabular-nums">{docDate || '未填写'}</span>
                </div>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[var(--text-secondary)]">单据编号</span>
                  <span className="font-medium text-[var(--text-primary)] tabular-nums">ZL20261224001</span>
                </div>
                {templateKey !== 'notice' && (
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-[var(--text-secondary)]">涉及金额元</span>
                    <span className="font-semibold text-[var(--brand-primary)] tabular-nums">{amount || '0.00'}</span>
                  </div>
                )}
              </div>

              <div className="text-[14px] leading-7 text-[var(--text-primary)] whitespace-pre-wrap">
                {content || '请在左侧录入正文内容，右侧预览区域将实时同步更新。'}
              </div>
            </div>

            <div className="relative z-10 mt-10 flex items-end justify-between border-t border-[var(--border-split)] pt-5">
              <div className="flex flex-col gap-1 text-[12px] text-[var(--text-secondary)]">
                <span>制单系统 智链运营中心</span>
                <span className="tabular-nums">生成时间 2026年12月24日 14时05分</span>
              </div>

              {showStamp && (
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-red-500/75 text-center text-[12px] font-bold leading-tight text-red-500/80 -rotate-12">
                  <div>
                    <div>智链运营</div>
                    <div className="my-0.5 border-y border-red-500/60 py-0.5 text-[11px]">业务确认章</div>
                    <div className="text-[10px]">预览专用</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
