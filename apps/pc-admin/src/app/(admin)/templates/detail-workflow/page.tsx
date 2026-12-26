'use client';

import { useMemo } from 'react';
import {
  AdvancedDetailShell,
  type DetailTabItem,
  type DetailWorkflowStep
} from '@/components/archetypes';
import { PageHeader, StatusBadge } from '@/components/ui/primitives';

const stageTitles = [
  { key: 'draft', title: '创建申请', subtitle: '林晓雯' },
  { key: 'dept', title: '部门初审', subtitle: '周明辉' },
  { key: 'finance', title: '财务复核', subtitle: '许嘉宁' },
  { key: 'done', title: '归档完成', subtitle: '系统自动' }
];

const detailItems = [
  { code: 'MAT-101', name: '云存储扩容包', spec: '10TB 年付', qty: '2', amount: '¥16,000' },
  { code: 'MAT-102', name: '日志检索节点', spec: '标准型', qty: '4', amount: '¥24,000' },
  { code: 'MAT-103', name: '安全网关授权', spec: '企业版', qty: '1', amount: '¥12,000' }
];

const auditRows = [
  { time: '2026-07-02 09 15', actor: '林晓雯', action: '提交采购单据', remark: '常规季度扩容' },
  { time: '2026-07-02 14 20', actor: '周明辉', action: '部门初审通过', remark: '预算内同意' },
  { time: '2026-07-03 10 05', actor: '许嘉宁', action: '待财务复核', remark: '核对合同条款中' }
];

export default function DetailWorkflowTemplatePage() {
  const stageIndex = 2;

  const statusSteps = useMemo<DetailWorkflowStep[]>(() => {
    return stageTitles.map((stage, idx) => ({
      key: stage.key,
      title: stage.title,
      subtitle: stage.subtitle,
      status:
        idx < stageIndex ? 'finish' : idx === stageIndex ? 'process' : 'wait'
    }));
  }, [stageIndex]);

  const statusLabel = stageTitles[stageIndex].title;

  const tabs: DetailTabItem[] = [
    {
      key: 'overview',
      label: '详情信息',
      content: (
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0 space-y-1 md:col-span-2 lg:col-span-3">
            <div className="break-words whitespace-normal text-[12px] leading-5 text-slate-500">
              业务背景
            </div>
            <div className="break-words whitespace-normal text-[var(--control-font-size)] font-medium leading-6 text-slate-900">
              满足下半年华东集群数据存储与审计日志保留需求，支持多活容灾备份与日常检索容量扩展
            </div>
          </div>
          <div className="min-w-0 space-y-1">
            <div className="break-words whitespace-normal text-[12px] leading-5 text-slate-500">
              预算科目
            </div>
            <div className="break-words whitespace-normal text-[var(--control-font-size)] font-medium leading-6 text-slate-900">
              基础设施运维费用
            </div>
          </div>
          <div className="min-w-0 space-y-1">
            <div className="break-words whitespace-normal text-[12px] leading-5 text-slate-500">
              结算方式
            </div>
            <div className="break-words whitespace-normal text-[var(--control-font-size)] font-medium leading-6 text-slate-900">
              验收后银行转账
            </div>
          </div>
          <div className="min-w-0 space-y-1">
            <div className="break-words whitespace-normal text-[12px] leading-5 text-slate-500">
              供应商名称
            </div>
            <div className="break-words whitespace-normal text-[var(--control-font-size)] font-medium leading-6 text-slate-900">
              星河云科技有限公司
            </div>
          </div>
          <div className="min-w-0 space-y-1">
            <div className="break-words whitespace-normal text-[12px] leading-5 text-slate-500">
              期望上线日期
            </div>
            <div className="break-words whitespace-normal text-[var(--control-font-size)] font-medium leading-6 text-slate-900 tabular-nums">
              2026-07-20
            </div>
          </div>
          <div className="min-w-0 space-y-1">
            <div className="break-words whitespace-normal text-[12px] leading-5 text-slate-500">
              关联成本中心
            </div>
            <div className="break-words whitespace-normal text-[var(--control-font-size)] font-medium leading-6 text-slate-900 tabular-nums">
              CC-2040
            </div>
          </div>
        </div>
      )
    },
    {
      key: 'items',
      label: '明细清单',
      badge: detailItems.length,
      content: (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-[var(--control-font-size)]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[13px] font-medium text-slate-600">
                <th className="px-[var(--antd-table-cell-padding-x)] py-[var(--antd-table-cell-padding-y)]">
                  物料编码
                </th>
                <th className="px-[var(--antd-table-cell-padding-x)] py-[var(--antd-table-cell-padding-y)]">
                  名称
                </th>
                <th className="px-[var(--antd-table-cell-padding-x)] py-[var(--antd-table-cell-padding-y)]">
                  规格
                </th>
                <th className="px-[var(--antd-table-cell-padding-x)] py-[var(--antd-table-cell-padding-y)] text-right">
                  数量
                </th>
                <th className="px-[var(--antd-table-cell-padding-x)] py-[var(--antd-table-cell-padding-y)] text-right">
                  金额
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {detailItems.map((item) => (
                <tr key={item.code} className="hover:bg-slate-50/60">
                  <td className="px-[var(--antd-table-cell-padding-x)] py-[var(--antd-table-cell-padding-y)] text-slate-600 tabular-nums">
                    {item.code}
                  </td>
                  <td className="px-[var(--antd-table-cell-padding-x)] py-[var(--antd-table-cell-padding-y)] font-medium text-slate-900">
                    {item.name}
                  </td>
                  <td className="px-[var(--antd-table-cell-padding-x)] py-[var(--antd-table-cell-padding-y)] text-slate-600">
                    {item.spec}
                  </td>
                  <td className="px-[var(--antd-table-cell-padding-x)] py-[var(--antd-table-cell-padding-y)] text-right tabular-nums">
                    {item.qty}
                  </td>
                  <td className="px-[var(--antd-table-cell-padding-x)] py-[var(--antd-table-cell-padding-y)] text-right font-medium text-slate-900 tabular-nums">
                    {item.amount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    },
    {
      key: 'logs',
      label: '流转记录',
      badge: auditRows.length,
      content: (
        <div className="divide-y divide-slate-100">
          {auditRows.map((log, idx) => (
            <div key={idx} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div className="space-y-0.5">
                <div className="text-[var(--control-font-size)] font-medium text-slate-900">
                  {log.action}
                </div>
                <div className="text-[13px] text-slate-500">
                  {log.actor} {log.remark}
                </div>
              </div>
              <span className="text-[12px] text-slate-400 tabular-nums">{log.time}</span>
            </div>
          ))}
        </div>
      )
    }
  ];

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader title="流程式详情页" />
      <AdvancedDetailShell
        meta={{
          id: 'advanced-detail',
          entity: 'procurement-order',
          surface: 'page'
        }}
        title="华东集群基础设施扩容单"
        code="PO-2026-0702"
        backHref="/templates/form-master-detail"
        backLabel="返回表单"
        statusBadge={<StatusBadge status={statusLabel} />}
        headerMeta={[
          { label: '申请部门', value: '平台架构部' },
          { label: '申请人', value: '林晓雯' },
          { label: '总金额', value: <span className="tabular-nums">¥52,000</span> },
          { label: '创建日期', value: <span className="tabular-nums">2026-07-02</span> }
        ]}
        statusSteps={statusSteps}
        tabs={tabs}
        defaultTabKey="overview"
      />
    </div>
  );
}
