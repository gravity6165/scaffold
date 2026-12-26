'use client';

import { useState } from 'react';
import { StepWizardShell, type WizardStepItem } from '@/components/archetypes';
import { Button, Input, Select } from '@/components/ui/primitives';

const wizardSteps: WizardStepItem[] = [
  { key: 'account', title: '基础信息', description: '填写项目名称与负责人' },
  { key: 'scope', title: '范围配置', description: '选择部署环境与可见部门' },
  { key: 'confirm', title: '确认提交', description: '核对配置并完成创建' }
];

export default function WizardTemplatePage() {
  const [orientation, setOrientation] = useState<'horizontal' | 'vertical'>('horizontal');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [projectName, setProjectName] = useState('华东区订单中台');
  const [ownerName, setOwnerName] = useState('陈思远');
  const [region, setRegion] = useState('上海主可用区');
  const [visibility, setVisibility] = useState('部门可见');
  const [errorMsg, setErrorMsg] = useState('');
  const [completed, setCompleted] = useState(false);

  const validateCurrent = (index: number) => {
    if (index === 0) {
      if (!projectName.trim()) {
        setErrorMsg('请先填写项目名称');
        return false;
      }
      if (!ownerName.trim()) {
        setErrorMsg('请先填写负责人姓名');
        return false;
      }
    }
    setErrorMsg('');
    return true;
  };

  const handleNext = () => {
    if (!validateCurrent(currentIndex)) {
      return;
    }
    if (currentIndex < wizardSteps.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      return;
    }
    setCompleted(true);
  };

  const handlePrev = () => {
    setErrorMsg('');
    setCompleted(false);
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  };

  const handleStepClick = (targetIdx: number) => {
    if (targetIdx > currentIndex && !validateCurrent(currentIndex)) {
      return;
    }
    setCompleted(false);
    setCurrentIndex(targetIdx);
  };

  const handleReset = () => {
    setCompleted(false);
    setErrorMsg('');
    setCurrentIndex(0);
  };

  return (
    <StepWizardShell
      meta={{
        id: 'step-wizard',
        entity: 'project-onboarding',
        surface: 'page'
      }}
      title="向导式表单页"
      orientation={orientation}
      steps={wizardSteps}
      currentIndex={currentIndex}
      onStepClick={handleStepClick}
      headerExtra={
        <div className="flex items-center gap-2">
          <Button
            variant={orientation === 'horizontal' ? 'primary' : 'default'}
            onClick={() => setOrientation('horizontal')}
          >
            横向步骤条
          </Button>
          <Button
            variant={orientation === 'vertical' ? 'primary' : 'default'}
            onClick={() => setOrientation('vertical')}
          >
            纵向步骤条
          </Button>
        </div>
      }
      errorBanner={
        errorMsg ? (
          <div className="rounded-[var(--control-radius)] border border-red-200 bg-red-50 px-4 py-2.5 text-[var(--control-font-size)] text-red-700">
            {errorMsg}
          </div>
        ) : completed ? (
          <div className="rounded-[var(--control-radius)] border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[var(--control-font-size)] text-emerald-700">
            向导配置已完成并提交
          </div>
        ) : undefined
      }
      footerLeft={
        <span className="text-[13px] text-[var(--text-secondary)] tabular-nums">
          当前步骤 {currentIndex + 1} / {wizardSteps.length}
        </span>
      }
      footerActions={
        <>
          <Button variant="default" onClick={handleReset}>
            重置
          </Button>
          <Button variant="default" disabled={currentIndex === 0} onClick={handlePrev}>
            上一步
          </Button>
          <Button variant="primary" onClick={handleNext}>
            {currentIndex === wizardSteps.length - 1 ? '完成提交' : '下一步'}
          </Button>
        </>
      }
    >
      {currentIndex === 0 && (
        <div className="w-full space-y-[var(--antd-form-item-gap)]">
          <div className="space-y-1">
            <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">基础信息录入</h2>
            <p className="text-[13px] text-[var(--text-secondary)]">清空必填项后点击下一步可验证拦截提示</p>
          </div>
          <div className="space-y-1.5">
            <label className="block text-[13px] font-medium text-[var(--text-primary)]">项目名称</label>
            <Input
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="请输入项目名称"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-[13px] font-medium text-[var(--text-primary)]">负责人</label>
            <Input
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="请输入负责人"
            />
          </div>
        </div>
      )}

      {currentIndex === 1 && (
        <div className="w-full space-y-[var(--antd-form-item-gap)]">
          <div className="space-y-1">
            <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">范围与环境配置</h2>
            <p className="text-[13px] text-[var(--text-secondary)]">设置项目运行区域与访问权限</p>
          </div>
          <div className="space-y-1.5">
            <label className="block text-[13px] font-medium text-[var(--text-primary)]">部署区域</label>
            <Select value={region} onChange={(e) => setRegion(e.target.value)}>
              <option value="上海主可用区">上海主可用区</option>
              <option value="北京容灾区">北京容灾区</option>
              <option value="深圳华南区">深圳华南区</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-[13px] font-medium text-[var(--text-primary)]">可见范围</label>
            <Select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
              <option value="部门可见">部门可见</option>
              <option value="全员可见">全员可见</option>
              <option value="仅负责人">仅负责人</option>
            </Select>
          </div>
        </div>
      )}

      {currentIndex === 2 && (
        <div className="w-full space-y-4">
          <div className="space-y-1">
            <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">核对并确认信息</h2>
            <p className="text-[13px] text-[var(--text-secondary)]">确认无误后点击完成提交</p>
          </div>
          <div className="grid grid-cols-1 gap-3 rounded-[var(--control-radius)] border border-[var(--border-split)] bg-[var(--surface-subtle)] p-4 sm:grid-cols-2">
            <div className="space-y-1">
              <div className="text-[12px] text-[var(--text-secondary)]">项目名称</div>
              <div className="text-[var(--control-font-size)] font-medium text-[var(--text-primary)]">
                {projectName}
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-[12px] text-[var(--text-secondary)]">负责人</div>
              <div className="text-[var(--control-font-size)] font-medium text-[var(--text-primary)]">
                {ownerName}
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-[12px] text-[var(--text-secondary)]">部署区域</div>
              <div className="text-[var(--control-font-size)] font-medium text-[var(--text-primary)]">
                {region}
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-[12px] text-[var(--text-secondary)]">可见范围</div>
              <div className="text-[var(--control-font-size)] font-medium text-[var(--text-primary)]">
                {visibility}
              </div>
            </div>
          </div>
        </div>
      )}
    </StepWizardShell>
  );
}
