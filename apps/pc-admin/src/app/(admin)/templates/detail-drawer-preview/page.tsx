'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Search } from 'lucide-react';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import {
  Button,
  Drawer,
  Input,
  PageHeader,
  StatusBadge
} from '@/components/ui/primitives';

interface TimelineEntry {
  time: string;
  actor: string;
  action: string;
}

interface WorkOrderRow {
  id: string;
  code: string;
  title: string;
  department: string;
  owner: string;
  amount: string;
  status: string;
  updatedAt: string;
  summary: string;
  timeline: TimelineEntry[];
}

const WORK_ORDERS: WorkOrderRow[] = [
  {
    id: 'wo-1',
    code: 'ORD-20261201',
    title: '华东仓储温控设备采购单',
    department: '供应链部',
    owner: '周明轩',
    amount: '128,400元',
    status: '处理中',
    updatedAt: '2026年12月22日',
    summary: '覆盖上海与杭州两处中心仓的温控传感终端换代与安装验收事项。',
    timeline: [
      { time: '2026年12月22日', actor: '财务审核组', action: '已完成预算复核并进入采购排期' },
      { time: '2026年12月20日', actor: '周明轩', action: '提交设备清单与供应商报价' },
      { time: '2026年12月18日', actor: '陈静怡', action: '发起采购需求单' }
    ]
  },
  {
    id: 'wo-2',
    code: 'ORD-20261202',
    title: '季度线下门店物料配送单',
    department: '渠道运营部',
    owner: '林致远',
    amount: '46,200元',
    status: '已完成',
    updatedAt: '2026年12月21日',
    summary: '面向华南区32家重点门店的新一轮陈列展架与宣传折页统配任务。',
    timeline: [
      { time: '2026年12月21日', actor: '仓储物流组', action: '全部门店签收完毕' },
      { time: '2026年12月19日', actor: '林致远', action: '确认分拣批次并发车' },
      { time: '2026年12月17日', actor: '林致远', action: '创建物料配送计划' }
    ]
  },
  {
    id: 'wo-3',
    code: 'ORD-20261203',
    title: '华北客服中心工位扩容申请',
    department: '行政保障部',
    owner: '许嘉禾',
    amount: '82,000元',
    status: '待审批',
    updatedAt: '2026年12月20日',
    summary: '新增24席坐席工位、网络布线与静音隔断的改造施工申请。',
    timeline: [
      { time: '2026年12月20日', actor: '许嘉禾', action: '补充物业施工许可材料' },
      { time: '2026年12月19日', actor: '许嘉禾', action: '发起工位扩容申请' }
    ]
  },
  {
    id: 'wo-4',
    code: 'ORD-20261204',
    title: '年度安全巡检服务续签单',
    department: '信息安全部',
    owner: '沈沛然',
    amount: '95,000元',
    status: '启用',
    updatedAt: '2026年12月19日',
    summary: '延续下一年度的季度渗透评估与安全合规咨询服务安排。',
    timeline: [
      { time: '2026年12月19日', actor: '法务审查组', action: '合同条款审定通过' },
      { time: '2026年12月16日', actor: '沈沛然', action: '上传年度服务范围清单' }
    ]
  },
  {
    id: 'wo-5',
    code: 'ORD-20261205',
    title: '临时外包设计支持结算单',
    department: '品牌市场部',
    owner: '顾晓晨',
    amount: '21,500元',
    status: '停用',
    updatedAt: '2026年12月15日',
    summary: '因活动档期顺延，当前结算单已暂缓执行等待后续重新提报。',
    timeline: [
      { time: '2026年12月15日', actor: '顾晓晨', action: '标记为暂缓等待重开' },
      { time: '2026年12月12日', actor: '顾晓晨', action: '发起费用结算申请' }
    ]
  }
];

export default function DetailDrawerPreviewPage() {
  const [keyword, setKeyword] = useState('');
  const [selectedRow, setSelectedRow] = useState<WorkOrderRow | null>(null);

  const filteredData = WORK_ORDERS.filter((row) => {
    const q = keyword.trim().toLowerCase();
    return (
      !q ||
      row.code.toLowerCase().includes(q) ||
      row.title.toLowerCase().includes(q) ||
      row.owner.toLowerCase().includes(q)
    );
  });

  const columns: ColumnDef<WorkOrderRow>[] = [
    {
      key: 'code',
      title: '单据编号',
      sortable: true,
      render: (row) => (
        <button
          type="button"
          onClick={() => setSelectedRow(row)}
          className="font-medium text-blue-600 tabular-nums hover:text-blue-700 hover:underline"
        >
          {row.code}
        </button>
      )
    },
    {
      key: 'title',
      title: '单据标题',
      sortable: true,
      render: (row) => <span className="font-medium text-slate-900">{row.title}</span>
    },
    {
      key: 'department',
      title: '所属部门',
      sortable: true,
      render: (row) => row.department
    },
    {
      key: 'owner',
      title: '经办人',
      sortable: true,
      render: (row) => row.owner
    },
    {
      key: 'amount',
      title: '涉及金额',
      sortable: true,
      sortValue: (row) => Number(row.amount.replaceAll(',', '').replaceAll('元', '')),
      render: (row) => <span className="tabular-nums">{row.amount}</span>
    },
    {
      key: 'status',
      title: '当前状态',
      sortable: true,
      filterOptions: ['处理中', '待审批', '已完成', '启用', '停用'],
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'updatedAt',
      title: '更新日期',
      sortable: true,
      render: (row) => <span className="text-slate-500 tabular-nums">{row.updatedAt}</span>
    }
  ];

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader title="抽屉速览详情" className="mb-0" />

      <DataTable
        columns={columns}
        data={filteredData}
        filterToolbar={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜索编号、标题或经办人"
                className="pl-8"
              />
            </div>
            {keyword && (
              <Button variant="default" onClick={() => setKeyword('')}>
                重置
              </Button>
            )}
          </div>
        }
        rowActions={(row) => (
          <Button variant="link" onClick={() => setSelectedRow(row)}>
            速览
          </Button>
        )}
      />

      <Drawer
        open={selectedRow !== null}
        title={selectedRow ? selectedRow.code : '单据速览'}
        onClose={() => setSelectedRow(null)}
        footer={
          <>
            <Button variant="default" onClick={() => setSelectedRow(null)}>
              关闭
            </Button>
            <Link
              href="/templates/detail-workflow"
              className="inline-flex h-[var(--control-height)] items-center justify-center gap-1.5 rounded-[var(--control-radius)] bg-[var(--brand-primary)] px-[var(--control-padding-x-button)] text-[var(--control-font-size)] font-medium text-white transition-colors hover:bg-[var(--brand-primary-hover)]"
            >
              <span>打开完整详情页</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </>
        }
      >
        {selectedRow && (
          <div className="space-y-6">
            <div className="space-y-2 border-b border-slate-100 pb-4">
              <div className="flex items-start justify-between gap-3">
                <div className="text-[16px] font-semibold text-slate-900">
                  {selectedRow.title}
                </div>
                <StatusBadge status={selectedRow.status} />
              </div>
              <p className="text-[13px] leading-relaxed text-slate-600">
                {selectedRow.summary}
              </p>
            </div>

            <div className="space-y-3">
              <div className="text-[13px] font-semibold text-slate-900">基础信息</div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
                <div>
                  <dt className="text-slate-500">单据编号</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                    {selectedRow.code}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">涉及金额</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                    {selectedRow.amount}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">所属部门</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {selectedRow.department}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">经办人</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {selectedRow.owner}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">最近更新</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                    {selectedRow.updatedAt}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-4">
              <div className="text-[13px] font-semibold text-slate-900">流转记录</div>
              <ol className="space-y-3 border-l border-slate-200 pl-4">
                {selectedRow.timeline.map((item, idx) => (
                  <li key={idx} className="relative space-y-0.5">
                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-blue-600" />
                    <div className="text-[13px] font-medium text-slate-900">
                      {item.action}
                    </div>
                    <div className="text-[12px] text-slate-500">
                      {item.actor} {item.time}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
