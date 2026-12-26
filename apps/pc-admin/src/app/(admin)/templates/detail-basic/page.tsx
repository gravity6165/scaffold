'use client';

import React from 'react';
import { Printer } from 'lucide-react';
import { Button, Card, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { useToast } from '@/components/ui/ToastProvider';

interface RelatedRecord {
  id: string;
  itemName: string;
  owner: string;
  amount: number;
  status: string;
  date: string;
}

const RELATED_ROWS: RelatedRecord[] = [
  { id: 'RD001', itemName: '首期物料设计与打样', owner: '赵思琪', amount: 28000, status: '已完成', date: '2026-12-08' },
  { id: 'RD002', itemName: '浦东门店现场布置', owner: '陈明远', amount: 46000, status: '已完成', date: '2026-12-14' },
  { id: 'RD003', itemName: '线上渠道联合投放', owner: '林静怡', amount: 35000, status: '审核中', date: '2026-12-19' },
  { id: 'RD004', itemName: '复盘数据汇总与归档', owner: '周文博', amount: 11000, status: '启用', date: '2026-12-22' },
];

export default function DetailBasicPage() {
  const toast = useToast();

  const columns: ColumnDef<RelatedRecord>[] = [
    { key: 'id', title: '记录编号', render: (row) => <span className="tabular-nums text-slate-500">{row.id}</span> },
    { key: 'itemName', title: '事项名称', render: (row) => <span className="font-medium text-slate-900">{row.itemName}</span> },
    { key: 'owner', title: '负责人', render: (row) => row.owner },
    { key: 'amount', title: '金额元', sortable: true, sortValue: (row) => row.amount, render: (row) => <span className="tabular-nums">{row.amount.toLocaleString('zh-CN')}</span> },
    { key: 'status', title: '状态', render: (row) => <StatusBadge status={row.status} /> },
    { key: 'date', title: '日期', render: (row) => <span className="tabular-nums text-slate-500">{row.date}</span> },
  ];

  const renderInfoItem = (label: string, value: React.ReactNode) => (
    <div className="space-y-1">
      <div className="text-[12px] text-slate-500">{label}</div>
      <div className="text-[14px] text-slate-900">{value}</div>
    </div>
  );

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="基础详情页"
        actions={
          <>
            <Button onClick={() => toast.info('已准备打印视图')}>
              <Printer className="h-3.5 w-3.5" />
              打印
            </Button>
            <Button variant="primary" onClick={() => toast.success('已发起复核通知')}>
              发起复核
            </Button>
          </>
        }
      />

      <Card title="基本信息">
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {renderInfoItem('单据编号', <span className="tabular-nums font-medium">AP20261222001</span>)}
          {renderInfoItem('项目名称', '上海浦东旗舰合作项目')}
          {renderInfoItem('当前状态', <StatusBadge status="启用" />)}
          {renderInfoItem('业务类型', '渠道合作')}
          {renderInfoItem('申请日期', <span className="tabular-nums">2026-12-02</span>)}
          {renderInfoItem('预计金额', <span className="tabular-nums font-medium">120,000 元</span>)}
        </div>
      </Card>

      <Card title="归属信息">
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {renderInfoItem('所属大区', '华东区')}
          {renderInfoItem('归属部门', '华东运营部')}
          {renderInfoItem('负责人', '陈明远')}
          {renderInfoItem('协作专员', '林静怡')}
          {renderInfoItem('审核人', '周文博')}
          {renderInfoItem('联系城市', '上海市浦东新区')}
        </div>
      </Card>

      <Card title="业务说明">
        <p className="text-[14px] leading-relaxed text-slate-700">
          该项目围绕华东区重点旗舰门店展开年度联合推广，覆盖门店形象升级、本地生活推广以及季度会员回馈活动。各项支出均按月度节点核对执行进度，确保整体费用可控且目标可衡量。
        </p>
      </Card>

      <Card title="关联执行记录">
        <DataTable
          columns={columns}
          data={RELATED_ROWS}
          paginated={false}
          rowActions={(row) => (
            <Button variant="link" onClick={() => toast.info(`已查看 ${row.itemName}`)}>
              查看
            </Button>
          )}
        />
      </Card>
    </div>
  );
}
