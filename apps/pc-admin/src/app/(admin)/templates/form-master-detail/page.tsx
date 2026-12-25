'use client';

import { useRouter } from 'next/navigation';
import {
  DomainMasterDetailPage,
  type LineItemsSchema
} from '@/components/archetypes';
import { SegmentedFilter } from '@/components/ui/SegmentedFilter';

const SCHEMA: LineItemsSchema = {
  collectionKey: 'items',
  title: '申请明细清单',
  minRows: 1,
  summaryKey: 'amount',
  summaryLabel: '合计金额',
  columns: [
    { key: 'itemName', label: '明细名称', type: 'text' },
    {
      key: 'category',
      label: '类别',
      type: 'select',
      options: ['软件授权', '实施服务', '硬件设备']
    },
    { key: 'qty', label: '数量', type: 'number' },
    { key: 'amount', label: '金额', type: 'number' }
  ]
};

const MODE_HREFS: Record<'new' | 'edit' | 'detail', string> = {
  new: '/templates/form-master-detail',
  edit: '/templates/form-master-detail/edit',
  detail: '/templates/form-master-detail/detail'
};

function ModeSwitcher({ active }: { active: 'new' | 'edit' | 'detail' }) {
  const router = useRouter();
  return (
    <SegmentedFilter<'new' | 'edit' | 'detail'>
      ariaLabel="单据模式切换"
      value={active}
      onChange={(next) => {
        if (next !== active) {
          router.push(MODE_HREFS[next]);
        }
      }}
      options={[
        { value: 'new', label: '新增页' },
        { value: 'edit', label: '编辑页' },
        { value: 'detail', label: '详情页' }
      ]}
    />
  );
}

export default function FormMasterDetailNewPage() {
  return (
    <DomainMasterDetailPage
      mode="new"
      title="主从单据"
      entity="procurement-request"
      backHref="/"
      backLabel="返回总览"
      headerActions={<ModeSwitcher active="new" />}
      labels={{
        title: '单据标题',
        category: '申请部门',
        owner: '申请人',
        metric: '期望交付日',
        status: '单据状态',
        remark: '申请说明'
      }}
      lineItemsSchema={SCHEMA}
    />
  );
}
