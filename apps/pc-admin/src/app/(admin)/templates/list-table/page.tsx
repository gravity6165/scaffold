'use client';

import { useMemo, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import {
  DataTable,
  KpiRow,
  type ColumnDef,
  type KpiMetric
} from '@/components/ui/DataTable';
import {
  Button,
  Drawer,
  Input,
  PageHeader,
  Select,
  StatusBadge
} from '@/components/ui/primitives';
import { FormField } from '@/components/archetypes';
import { SegmentedFilter } from '@/components/ui/SegmentedFilter';

interface StandardItem {
  id: string;
  code: string;
  name: string;
  category: string;
  owner: string;
  region: string;
  status: string;
  updatedAt: string;
  remark: string;
}

const INITIAL_ITEMS: StandardItem[] = [
  {
    id: 'item-101',
    code: 'REC-2026-001',
    name: '华东季度巡检台账',
    category: '运营巡检',
    owner: '陈思远',
    region: '华东大区',
    status: '启用',
    updatedAt: '2026-06-18',
    remark: '月度核对正常'
  },
  {
    id: 'item-102',
    code: 'REC-2026-002',
    name: '华南渠道合作档案',
    category: '渠道管理',
    owner: '林嘉禾',
    region: '华南大区',
    status: '启用',
    updatedAt: '2026-06-17',
    remark: '重点跟进续签'
  },
  {
    id: 'item-103',
    code: 'REC-2026-003',
    name: '华北仓配核验清单',
    category: '仓储履约',
    owner: '周明哲',
    region: '华北大区',
    status: '待审核',
    updatedAt: '2026-06-16',
    remark: '待复核盘点差异'
  },
  {
    id: 'item-104',
    code: 'REC-2026-004',
    name: '西南门店陈列标准',
    category: '运营巡检',
    owner: '唐予安',
    region: '西南大区',
    status: '启用',
    updatedAt: '2026-06-14',
    remark: '新版手册已下发'
  },
  {
    id: 'item-105',
    code: 'REC-2026-005',
    name: '华中冷链设备备件录',
    category: '设备保障',
    owner: '许知微',
    region: '华中大区',
    status: '停用',
    updatedAt: '2026-06-12',
    remark: '旧批次已归档'
  },
  {
    id: 'item-106',
    code: 'REC-2026-006',
    name: '东北季节排班基准表',
    category: '人力调配',
    owner: '沈清晏',
    region: '东北大区',
    status: '待审核',
    updatedAt: '2026-06-10',
    remark: '等待区域确认'
  }
];

const STATUS_OPTIONS = ['启用', '待审核', '停用'];
const CATEGORY_OPTIONS = ['运营巡检', '渠道管理', '仓储履约', '设备保障', '人力调配'];
const REGION_OPTIONS = ['华东大区', '华南大区', '华北大区', '西南大区', '华中大区', '东北大区'];

export default function ListTableTemplatePage() {
  const [items, setItems] = useState<StandardItem[]>(INITIAL_ITEMS);
  const [keyword, setKeyword] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit' | 'view'>('create');
  const [activeItem, setActiveItem] = useState<StandardItem | null>(null);
  const [formError, setFormError] = useState('');
  const [seq, setSeq] = useState(107);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('全部');
  const [batchNotice, setBatchNotice] = useState('');

  const flashNotice = (msg: string) => {
    setBatchNotice(msg);
    window.setTimeout(() => {
      setBatchNotice('');
    }, 2200);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    window.setTimeout(() => {
      setRefreshing(false);
    }, 320);
  };

  const applyBatchStatus = (nextStatus: string, label: string) => {
    if (selectedKeys.length === 0) {
      return;
    }
    const idSet = new Set(selectedKeys);
    setItems((prev) =>
      prev.map((item) => (idSet.has(item.id) ? { ...item, status: nextStatus } : item))
    );
    flashNotice(`已${label} ${selectedKeys.length} 项记录`);
    setSelectedKeys([]);
  };

  const handleBatchExport = () => {
    if (selectedKeys.length === 0) {
      return;
    }
    flashNotice(`已导出 ${selectedKeys.length} 项记录`);
  };

  const [form, setForm] = useState({
    name: '',
    category: CATEGORY_OPTIONS[0],
    owner: '',
    region: '华东大区',
    status: '启用',
    remark: ''
  });

  const filteredItems = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== '全部' && item.status !== statusFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.owner.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q)
      );
    });
  }, [items, keyword, statusFilter]);

  const kpis = useMemo<KpiMetric[]>(() => {
    const activeCount = items.filter((i) => i.status === '启用').length;
    const pendingCount = items.filter((i) => i.status === '待审核').length;
    const regionCount = new Set(items.map((i) => i.region)).size;
    return [
      { label: '记录总数', value: items.length },
      { label: '启用中', value: activeCount },
      { label: '待审核', value: pendingCount },
      { label: '覆盖大区', value: regionCount }
    ];
  }, [items]);

  const openCreate = () => {
    setDrawerMode('create');
    setActiveItem(null);
    setForm({
      name: '',
      category: CATEGORY_OPTIONS[0],
      owner: '',
      region: '华东大区',
      status: '启用',
      remark: ''
    });
    setFormError('');
    setDrawerOpen(true);
  };

  const openEdit = (row: StandardItem) => {
    setDrawerMode('edit');
    setActiveItem(row);
    setForm({
      name: row.name,
      category: row.category,
      owner: row.owner,
      region: row.region,
      status: row.status,
      remark: row.remark
    });
    setFormError('');
    setDrawerOpen(true);
  };

  const openView = (row: StandardItem) => {
    setDrawerMode('view');
    setActiveItem(row);
    setForm({
      name: row.name,
      category: row.category,
      owner: row.owner,
      region: row.region,
      status: row.status,
      remark: row.remark
    });
    setFormError('');
    setDrawerOpen(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) {
      setFormError('请输入记录名称');
      return;
    }
    const today = '2026-06-20';
    if (drawerMode === 'create') {
      const nextCode = `REC-2026-${String(seq - 100).padStart(3, '0')}`;
      setItems((prev) => [
        {
          id: `item-${seq}`,
          code: nextCode,
          name: form.name.trim(),
          category: form.category,
          owner: form.owner.trim() || '待指派',
          region: form.region.trim() || '华东大区',
          status: form.status,
          updatedAt: today,
          remark: form.remark.trim() || '暂无备注'
        },
        ...prev
      ]);
      setSeq((n) => n + 1);
    } else if (drawerMode === 'edit' && activeItem) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === activeItem.id
            ? {
                ...item,
                name: form.name.trim(),
                category: form.category,
                owner: form.owner.trim() || item.owner,
                region: form.region.trim() || item.region,
                status: form.status,
                updatedAt: today,
                remark: form.remark.trim()
              }
            : item
        )
      );
    }
    setDrawerOpen(false);
  };

  const columns: ColumnDef<StandardItem>[] = [
    {
      key: 'code',
      title: '编号',
      sortable: true,
      render: (row) => (
        <button
          type="button"
          onClick={() => openView(row)}
          className="font-mono text-[13px] text-[var(--brand-primary)] hover:underline cursor-pointer"
        >
          {row.code}
        </button>
      )
    },
    {
      key: 'name',
      title: '记录名称',
      sortable: true,
      render: (row) => <span className="font-medium text-slate-900">{row.name}</span>
    },
    {
      key: 'category',
      title: '业务分类',
      sortable: true,
      filterOptions: CATEGORY_OPTIONS,
      render: (row) => row.category
    },
    {
      key: 'owner',
      title: '负责人',
      sortable: true,
      render: (row) => row.owner
    },
    {
      key: 'region',
      title: '所属大区',
      sortable: true,
      filterOptions: REGION_OPTIONS,
      render: (row) => row.region
    },
    {
      key: 'status',
      title: '状态',
      sortable: true,
      filterOptions: STATUS_OPTIONS,
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'updatedAt',
      title: '更新日期',
      sortable: true,
      render: (row) => <span className="tabular-nums text-slate-500">{row.updatedAt}</span>
    },
    {
      key: 'remark',
      title: '备注',
      render: (row) => (
        <span className="block max-w-[220px] truncate text-slate-600">{row.remark}</span>
      )
    }
  ];

  const isViewOnly = drawerMode === 'view';
  const drawerTitle =
    drawerMode === 'create'
      ? '新增台账记录'
      : drawerMode === 'edit'
        ? '编辑台账记录'
        : '查看台账记录';

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="基础列表页"
        actions={
          <div className="flex items-center gap-2">
            <Button loading={refreshing} onClick={handleRefresh}>
              {!refreshing && <RefreshCw className="h-3.5 w-3.5" />}
              刷新列表
            </Button>
            <Button variant="primary" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              新增记录
            </Button>
          </div>
        }
      />

      <KpiRow items={kpis} variant="strip" />

      {batchNotice && (
        <div
          role="status"
          className="inline-flex items-center rounded-[var(--control-radius)] border border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] px-3 py-1.5 text-[12px] font-medium text-[var(--brand-primary)]"
        >
          {batchNotice}
        </div>
      )}

      <DataTable
        columns={columns}
        data={filteredItems}
        selectable
        loading={refreshing}
        selectedRowKeys={selectedKeys}
        onSelectionChange={setSelectedKeys}
        filterToolbar={
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-60">
              <Input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="检索编号名称或负责人"
              />
            </div>
            <SegmentedFilter
              ariaLabel="状态筛选"
              value={statusFilter}
              onChange={setStatusFilter}
              options={['全部', ...STATUS_OPTIONS].map((opt) => ({
                value: opt,
                label: opt
              }))}
            />
            {(keyword || statusFilter !== '全部') && (
              <Button
                onClick={() => {
                  setKeyword('');
                  setStatusFilter('全部');
                }}
              >
                重置筛选
              </Button>
            )}
          </div>
        }
        batchActions={
          <div className="flex flex-wrap items-center gap-1.5">
            <Button variant="primary" onClick={() => applyBatchStatus('启用', '启用')}>
              批量启用
            </Button>
            <Button variant="danger" onClick={() => applyBatchStatus('停用', '停用')}>
              批量停用
            </Button>
            <Button onClick={handleBatchExport}>
              批量导出
            </Button>
            <Button variant="ghost" onClick={() => setSelectedKeys([])}>
              清空选择
            </Button>
          </div>
        }
        rowActions={(row) => (
          <>
            <Button variant="link" onClick={() => openEdit(row)}>
              编辑
            </Button>
            <Button
              variant="danger-link"
              onClick={() => setItems((prev) => prev.filter((item) => item.id !== row.id))}
            >
              删除
            </Button>
          </>
        )}
      />

      <Drawer
        open={drawerOpen}
        title={drawerTitle}
        onClose={() => setDrawerOpen(false)}
        footer={
          isViewOnly ? (
            <Button onClick={() => setDrawerOpen(false)}>关闭</Button>
          ) : (
            <>
              <Button onClick={() => setDrawerOpen(false)}>取消</Button>
              <Button variant="primary" onClick={handleSave}>
                保存
              </Button>
            </>
          )
        }
      >
        {activeItem && (
          <div className="rounded-[var(--control-radius)] bg-slate-50 px-3 py-2 text-[13px] text-slate-600">
            记录编号 {activeItem.code}
          </div>
        )}
        <FormField label="记录名称" required error={formError}>
          <Input
            value={form.name}
            disabled={isViewOnly}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, name: e.target.value }));
              setFormError('');
            }}
            placeholder="请输入记录名称"
          />
        </FormField>
        <FormField label="业务分类">
          <Select
            value={form.category}
            disabled={isViewOnly}
            onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="负责人">
          <Input
            value={form.owner}
            disabled={isViewOnly}
            onChange={(e) => setForm((prev) => ({ ...prev, owner: e.target.value }))}
            placeholder="请输入负责人姓名"
          />
        </FormField>
        <FormField label="所属大区">
          <Input
            value={form.region}
            disabled={isViewOnly}
            onChange={(e) => setForm((prev) => ({ ...prev, region: e.target.value }))}
            placeholder="请输入所属大区"
          />
        </FormField>
        <FormField label="状态">
          <Select
            value={form.status}
            disabled={isViewOnly}
            onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="备注">
          <Input
            value={form.remark}
            disabled={isViewOnly}
            onChange={(e) => setForm((prev) => ({ ...prev, remark: e.target.value }))}
            placeholder="请输入备注说明"
          />
        </FormField>
      </Drawer>
    </div>
  );
}
