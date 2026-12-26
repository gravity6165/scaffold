'use client';

import { useMemo, useState } from 'react';
import { SplitMasterDetailShell, type SplitListItem } from '@/components/archetypes';
import { PageHeader, StatusBadge } from '@/components/ui/primitives';

interface CustomerRecord {
  id: string;
  name: string;
  industry: string;
  owner: string;
  city: string;
  contractAmount: string;
  status: '启用' | '停用' | '待跟进';
  updatedAt: string;
  summary: string;
}

const initialRecords: CustomerRecord[] = [
  {
    id: 'cust-1',
    name: '远航智能制造',
    industry: '工业自动化',
    owner: '王宇航',
    city: '苏州',
    contractAmount: '¥420,000',
    status: '启用',
    updatedAt: '2026-07-04',
    summary: '已完成一期车间看板交付，正在规划二期排产集成'
  },
  {
    id: 'cust-2',
    name: '云杉医疗器械',
    industry: '医疗健康',
    owner: '陈佳琪',
    city: '杭州',
    contractAmount: '¥285,000',
    status: '启用',
    updatedAt: '2026-07-03',
    summary: '仓储追溯系统运行稳定，计划三季度增购质检模块'
  },
  {
    id: 'cust-3',
    name: '北辰冷链物流',
    industry: '交通运输',
    owner: '赵子墨',
    city: '天津',
    contractAmount: '¥190,000',
    status: '待跟进',
    updatedAt: '2026-07-01',
    summary: '已完成需求调研，等待采购部门确认年付报价方案'
  },
  {
    id: 'cust-4',
    name: '海川新能源科技',
    industry: '清洁能源',
    owner: '林晓雯',
    city: '深圳',
    contractAmount: '¥560,000',
    status: '停用',
    updatedAt: '2026-06-25',
    summary: '旧版合同已到期，待重新评估新财年合作范围'
  }
];

export default function SplitPaneTemplatePage() {
  const [searchValue, setSearchValue] = useState('');
  const [selectedId, setSelectedId] = useState<string>(initialRecords[0].id);

  const filteredRecords = useMemo(() => {
    const keyword = searchValue.trim().toLowerCase();
    if (!keyword) {
      return initialRecords;
    }
    return initialRecords.filter(
      (r) =>
        r.name.toLowerCase().includes(keyword) ||
        r.industry.toLowerCase().includes(keyword) ||
        r.city.toLowerCase().includes(keyword) ||
        r.owner.toLowerCase().includes(keyword)
    );
  }, [searchValue]);

  const listItems = useMemo<SplitListItem[]>(() => {
    return filteredRecords.map((r) => ({
      id: r.id,
      title: r.name,
      subtitle: `${r.industry} ${r.city}`,
      meta: `更新于 ${r.updatedAt}`,
      badge: <StatusBadge status={r.status} />
    }));
  }, [filteredRecords]);

  const selectedRecord = useMemo(() => {
    return (
      filteredRecords.find((r) => r.id === selectedId) ??
      initialRecords.find((r) => r.id === selectedId) ??
      null
    );
  }, [filteredRecords, selectedId]);

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader title="分栏式详情页" />

      <SplitMasterDetailShell
        meta={{
          id: 'split-master-detail',
          entity: 'customer-profile',
          surface: 'page'
        }}
        title="客户列表"
        searchValue={searchValue}
        searchPlaceholder="搜索客户名、行业或城市"
        onSearchChange={setSearchValue}
        listHeaderExtra={
          <span className="text-[12px] text-slate-500 tabular-nums">
            {filteredRecords.length} 条
          </span>
        }
        items={listItems}
        selectedId={selectedId}
        onSelect={setSelectedId}
        emptyListText="没有匹配的客户记录"
        detailContent={
          selectedRecord ? (
            <div className="flex h-full flex-col gap-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="break-words whitespace-normal text-[18px] font-semibold text-slate-900">
                      {selectedRecord.name}
                    </h2>
                    <StatusBadge status={selectedRecord.status} />
                  </div>
                  <p className="break-words whitespace-normal text-[13px] text-slate-500">
                    {selectedRecord.industry} {selectedRecord.city}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="min-w-0 space-y-1">
                  <div className="break-words whitespace-normal text-[12px] leading-5 text-slate-500">
                    负责人
                  </div>
                  <div className="break-words whitespace-normal text-[var(--control-font-size)] font-medium leading-6 text-slate-900">
                    {selectedRecord.owner}
                  </div>
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="break-words whitespace-normal text-[12px] leading-5 text-slate-500">
                    合同金额
                  </div>
                  <div className="break-words whitespace-normal text-[var(--control-font-size)] font-medium leading-6 text-slate-900 tabular-nums">
                    {selectedRecord.contractAmount}
                  </div>
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="break-words whitespace-normal text-[12px] leading-5 text-slate-500">
                    最近更新
                  </div>
                  <div className="break-words whitespace-normal text-[var(--control-font-size)] font-medium leading-6 text-slate-900 tabular-nums">
                    {selectedRecord.updatedAt}
                  </div>
                </div>
                <div className="min-w-0 space-y-1 sm:col-span-2 lg:col-span-3">
                  <div className="break-words whitespace-normal text-[12px] leading-5 text-slate-500">
                    合作摘要
                  </div>
                  <div className="break-words whitespace-normal rounded-[var(--control-radius)] border border-slate-100 bg-slate-50/70 p-4 text-[var(--control-font-size)] font-medium leading-6 text-slate-700">
                    {selectedRecord.summary}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 items-center justify-center text-slate-400">
              请在左侧选择一条记录查看详情
            </div>
          )
        }
      />
    </div>
  );
}
