'use client';

import React, { useState } from 'react';
import { CheckCircle2, FileSpreadsheet, UploadCloud } from 'lucide-react';
import { Button, Select, StatusBadge } from '@/components/ui/primitives';
import { StepWizardShell, type WizardStepItem } from '@/components/archetypes';
import { useToast } from '@/components/ui/ToastProvider';

interface MappingItem {
  id: string;
  sourceColumn: string;
  sampleValue: string;
  targetName: string;
}

const STEPS: WizardStepItem[] = [
  { key: 'upload', title: '上传文件', description: '选择 CSV 数据表格' },
  { key: 'mapping', title: '列匹配预览', description: '核对来源列与目标项' },
  { key: 'done', title: '执行导入', description: '查看导入汇总结果' },
];

const INITIAL_MAPPINGS: MappingItem[] = [
  { id: 'm1', sourceColumn: '客户名称', sampleValue: '星河商贸', targetName: '名称' },
  { id: 'm2', sourceColumn: '所属大区', sampleValue: '华东区', targetName: '地区' },
  { id: 'm3', sourceColumn: '联系专员', sampleValue: '陈明远', targetName: '负责人' },
  { id: 'm4', sourceColumn: '预算额度', sampleValue: '120000', targetName: '额度' },
];

const TARGET_OPTIONS = ['名称', '地区', '负责人', '额度', '忽略该列'];

export default function ImportWizardPage() {
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [fileName, setFileName] = useState('');
  const [mappings, setMappings] = useState<MappingItem[]>(INITIAL_MAPPINGS);

  const simulateSelectFile = (name: string) => {
    setFileName(name);
    toast.success(`已加载 ${name}`);
  };

  const updateTarget = (id: string, targetName: string) => {
    setMappings((prev) =>
      prev.map((item) => (item.id === id ? { ...item, targetName } : item))
    );
  };

  const goNext = () => {
    if (step === 0 && !fileName) {
      toast.warning('请先选择待导入文件');
      return;
    }
    if (step === 1) {
      setStep(2);
      toast.success('已完成 128 条记录导入');
      return;
    }
    setStep((s) => Math.min(2, s + 1));
  };

  const resetWizard = () => {
    setStep(0);
    setFileName('');
    setMappings(INITIAL_MAPPINGS);
  };

  return (
    <StepWizardShell
      meta={{ id: 'step-wizard', entity: '数据导入', surface: 'page' }}
      title="导入向导"
      steps={STEPS}
      currentIndex={step}
      onStepClick={(idx) => {
        if (idx <= step) setStep(idx);
      }}
      footerLeft={
        <span className="text-[12px] text-[var(--text-secondary)]">
          {fileName ? `当前文件 ${fileName}` : '尚未选择文件'}
        </span>
      }
      footerActions={
        <>
          {step === 1 && (
            <Button onClick={() => setStep(0)}>上一步</Button>
          )}
          {step < 2 && (
            <Button variant="primary" onClick={goNext}>
              {step === 0 ? '下一步' : '确认导入'}
            </Button>
          )}
          {step === 2 && (
            <Button variant="primary" onClick={resetWizard}>
              再次导入
            </Button>
          )}
        </>
      }
    >
      {step === 0 && (
        <div className="mx-auto max-w-[560px] py-6">
          <div className="flex flex-col items-center justify-center rounded-[var(--control-radius)] border-2 border-dashed border-[var(--border-color)] bg-[var(--surface-subtle)] px-6 py-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
              <UploadCloud className="h-6 w-6" />
            </div>
            <div className="text-[15px] font-semibold text-[var(--text-primary)]">
              点击选择 CSV 表格文件
            </div>
            <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
              单次支持最多 5000 行记录，文件大小不超过 10 MB
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Button
                variant="default"
                onClick={() => simulateSelectFile('渠道客户名单202612.csv')}
              >
                <FileSpreadsheet className="h-4 w-4" />
                模拟选择示例文件
              </Button>
            </div>
          </div>

          {fileName && (
            <div className="mt-4 flex items-center justify-between rounded-[var(--control-radius)] border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px]">
              <div className="flex items-center gap-2 font-medium text-emerald-800">
                <FileSpreadsheet className="h-4 w-4" />
                <span>{fileName}</span>
              </div>
              <StatusBadge status="已完成" />
            </div>
          )}
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div className="text-[14px] font-semibold text-[var(--text-primary)]">列匹配预览</div>
          <div className="overflow-x-auto rounded-[var(--control-radius)] border border-[var(--border-color)]">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead className="bg-[var(--surface-subtle)]">
                <tr className="border-b border-[var(--border-split)]">
                  <th className="px-4 py-2.5 font-medium text-[var(--text-secondary)]">来源列</th>
                  <th className="px-4 py-2.5 font-medium text-[var(--text-secondary)]">首行示例</th>
                  <th className="px-4 py-2.5 font-medium text-[var(--text-secondary)]">目标归属</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-split)]">
                {mappings.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">{item.sourceColumn}</td>
                    <td className="px-4 py-2.5 text-[var(--text-secondary)]">{item.sampleValue}</td>
                    <td className="px-4 py-2.5">
                      <Select
                        value={item.targetName}
                        onChange={(e) => updateTarget(item.id, e.target.value)}
                        className="max-w-[180px]"
                      >
                        {TARGET_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="mx-auto flex max-w-[520px] flex-col items-center py-8 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="text-[20px] font-semibold text-[var(--text-primary)]">导入执行完成</h2>
          <p className="mt-2 text-[13px] text-[var(--text-secondary)]">
            {fileName || '渠道客户名单202612.csv'} 已完成处理
          </p>
          <div className="mt-6 grid w-full grid-cols-3 gap-3">
            <div className="rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-subtle)] p-3">
              <div className="text-[12px] text-[var(--text-secondary)]">总行数</div>
              <div className="mt-1 text-[20px] font-semibold text-[var(--text-primary)] tabular-nums">130</div>
            </div>
            <div className="rounded-[var(--control-radius)] border border-emerald-200 bg-emerald-50 p-3">
              <div className="text-[12px] text-emerald-700">成功导入</div>
              <div className="mt-1 text-[20px] font-semibold text-emerald-700 tabular-nums">128</div>
            </div>
            <div className="rounded-[var(--control-radius)] border border-amber-200 bg-amber-50 p-3">
              <div className="text-[12px] text-amber-700">跳过重复</div>
              <div className="mt-1 text-[20px] font-semibold text-amber-700 tabular-nums">2</div>
            </div>
          </div>
        </div>
      )}
    </StepWizardShell>
  );
}
