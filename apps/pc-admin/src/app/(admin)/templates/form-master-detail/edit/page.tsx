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

export default function FormMasterDetailEditPage() {
  return (
    <DomainMasterDetailPage
      mode="edit"
      title="编辑主从单据"
      entity="procurement-request"
      code="PO-2026-042"
      updatedAt="2026-06-20 14:18"
      backHref="/templates/form-master-detail/detail"
      backLabel="返回详情"
      headerActions={<ModeSwitcher active="edit" />}
      labels={{
        title: '单据标题',
        category: '申请部门',
        owner: '申请人',
        metric: '期望交付日',
        status: '单据状态',
        remark: '申请说明'
      }}
      initialValues={{
        title: '二季度办公软件续费申请',
        category: '产品研发部',
        owner: '林晓雯',
        metric: '2026-07-15',
        status: '草稿',
        remark: '覆盖研发与设计团队年度协作工具续费'
      }}
      initialLines={[
        {
          id: 'line-1',
          itemName: '企业版协作终端许可',
          category: '软件授权',
          qty: 10,
          amount: 12000
        },
        {
          id: 'line-2',
          itemName: '标准部署与培训服务',
          category: '实施服务',
          qty: 1,
          amount: 8500
        }
      ]}
      lineItemsSchema={SCHEMA}
    />
  );
}
