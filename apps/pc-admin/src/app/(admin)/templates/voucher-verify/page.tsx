'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  ScanBarcode,
  XCircle
} from 'lucide-react';
import { Button, Card, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { Input } from '@/components/ui/input';
import { useDemoStore } from '@/store/demoStore';

type VoucherState = '待核销' | '已核销' | '已过期';
type ReceiptOutcome = 'success' | 'used' | 'expired' | 'invalid';

interface VoucherRecord {
  code: string;
  serviceName: string;
  customerName: string;
  storeName: string;
  expiresAt: string;
  state: VoucherState;
  verifiedAt?: string;
  operator?: string;
}

interface VerificationReceipt {
  outcome: ReceiptOutcome;
  title: string;
  code: string;
  serviceName: string;
  customerName: string;
  storeName: string;
  verifiedTime: string;
  operator: string;
}

interface VerificationLogEntry {
  id: string;
  code: string;
  serviceName: string;
  customerName: string;
  operator: string;
  timeText: string;
  statusLabel: string;
}

const INITIAL_VOUCHERS: Record<string, VoucherRecord> = {
  'VCH20261224001': {
    code: 'VCH20261224001',
    serviceName: '双人季度尊享体验券',
    customerName: '林晚晴',
    storeName: '上海静安旗舰店',
    expiresAt: '2026年12月31日',
    state: '待核销'
  },
  'VCH20261224002': {
    code: 'VCH20261224002',
    serviceName: '家庭健康检测套餐',
    customerName: '周子轩',
    storeName: '杭州西湖门店',
    expiresAt: '2027年01月15日',
    state: '待核销'
  },
  'VCH20261224003': {
    code: 'VCH20261224003',
    serviceName: '会员年度洗护礼券',
    customerName: '沈嘉禾',
    storeName: '北京朝阳门店',
    expiresAt: '2026年12月31日',
    state: '已核销',
    verifiedAt: '2026年12月24日 09时42分',
    operator: '苏晴'
  },
  'VCH20261224004': {
    code: 'VCH20261224004',
    serviceName: '秋季专享焕新体验券',
    customerName: '顾明泽',
    storeName: '上海静安旗舰店',
    expiresAt: '2026年11月30日',
    state: '已过期'
  },
  'VCH20261224005': {
    code: 'VCH20261224005',
    serviceName: '门店定制保养服务券',
    customerName: '唐予安',
    storeName: '广州天河门店',
    expiresAt: '2027年02月28日',
    state: '待核销'
  }
};

const INITIAL_LOGS: VerificationLogEntry[] = [
  {
    id: 'vlog-01',
    code: 'VCH20261224003',
    serviceName: '会员年度洗护礼券',
    customerName: '沈嘉禾',
    operator: '苏晴',
    timeText: '09时42分',
    statusLabel: '已完成'
  }
];

function formatTimeNow(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(now.getHours())}时${pad(now.getMinutes())}分`;
}

function formatDateTimeNow(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}年${pad(now.getMonth() + 1)}月${pad(now.getDate())}日 ${pad(now.getHours())}时${pad(now.getMinutes())}分`;
}

export default function VoucherVerifyPage() {
  const { activeUser, activeOrg } = useDemoStore();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [scanInput, setScanInput] = useState('');
  const [vouchers, setVouchers] = useState<Record<string, VoucherRecord>>(INITIAL_VOUCHERS);
  const [receipt, setReceipt] = useState<VerificationReceipt | null>(null);
  const [logs, setLogs] = useState<VerificationLogEntry[]>(INITIAL_LOGS);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const focusScanner = () => {
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 0);
  };

  const processScan = (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      focusScanner();
      return;
    }

    const nowDateTime = formatDateTimeNow();
    const nowTime = formatTimeNow();
    const operator = activeUser.name;
    const record = vouchers[code];

    if (!record) {
      setReceipt({
        outcome: 'invalid',
        title: '未找到对应凭证',
        code,
        serviceName: '未知服务项目',
        customerName: '未登记客户',
        storeName: activeOrg.name,
        verifiedTime: nowDateTime,
        operator
      });
      setLogs((prev) => [
        {
          id: `vlog-${Date.now()}`,
          code,
          serviceName: '未知服务项目',
          customerName: '未登记客户',
          operator,
          timeText: nowTime,
          statusLabel: '失败'
        },
        ...prev
      ]);
    } else if (record.state === '已核销') {
      setReceipt({
        outcome: 'used',
        title: '该凭证已完成核销 请勿重复使用',
        code: record.code,
        serviceName: record.serviceName,
        customerName: record.customerName,
        storeName: record.storeName,
        verifiedTime: record.verifiedAt || nowDateTime,
        operator: record.operator || operator
      });
      setLogs((prev) => [
        {
          id: `vlog-${Date.now()}`,
          code: record.code,
          serviceName: record.serviceName,
          customerName: record.customerName,
          operator,
          timeText: nowTime,
          statusLabel: '已核销'
        },
        ...prev
      ]);
    } else if (record.state === '已过期') {
      setReceipt({
        outcome: 'expired',
        title: '该凭证已超过有效期 无法核销',
        code: record.code,
        serviceName: record.serviceName,
        customerName: record.customerName,
        storeName: record.storeName,
        verifiedTime: record.expiresAt,
        operator
      });
      setLogs((prev) => [
        {
          id: `vlog-${Date.now()}`,
          code: record.code,
          serviceName: record.serviceName,
          customerName: record.customerName,
          operator,
          timeText: nowTime,
          statusLabel: '已过期'
        },
        ...prev
      ]);
    } else {
      setVouchers((prev) => ({
        ...prev,
        [record.code]: {
          ...record,
          state: '已核销',
          verifiedAt: nowDateTime,
          operator
        }
      }));
      setReceipt({
        outcome: 'success',
        title: '核销成功',
        code: record.code,
        serviceName: record.serviceName,
        customerName: record.customerName,
        storeName: record.storeName,
        verifiedTime: nowDateTime,
        operator
      });
      setLogs((prev) => [
        {
          id: `vlog-${Date.now()}`,
          code: record.code,
          serviceName: record.serviceName,
          customerName: record.customerName,
          operator,
          timeText: nowTime,
          statusLabel: '成功'
        },
        ...prev
      ]);
    }

    setScanInput('');
    focusScanner();
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    processScan(scanInput);
  };

  const handleReset = () => {
    setVouchers(INITIAL_VOUCHERS);
    setReceipt(null);
    setLogs(INITIAL_LOGS);
    setScanInput('');
    focusScanner();
  };

  const receiptStyleMap: Record<ReceiptOutcome, { box: string; iconColor: string; status: string }> = {
    success: {
      box: 'border-emerald-200 bg-emerald-50/70',
      iconColor: 'text-emerald-600',
      status: '已核销'
    },
    used: {
      box: 'border-amber-200 bg-amber-50/70',
      iconColor: 'text-amber-600',
      status: '待处理'
    },
    expired: {
      box: 'border-rose-200 bg-rose-50/70',
      iconColor: 'text-rose-600',
      status: '已过期'
    },
    invalid: {
      box: 'border-rose-200 bg-rose-50/70',
      iconColor: 'text-rose-600',
      status: '异常'
    }
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="扫码核销"
        className="mb-0"
        actions={
          <Button variant="default" onClick={handleReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            重置演示数据
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-[var(--layout-gap)] lg:grid-cols-12">
        <div className="flex flex-col gap-[var(--layout-gap)] lg:col-span-7">
          <Card title="硬件扫码核销台">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--control-radius)] border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-[13px]">
                <div className="flex items-center gap-2 text-emerald-800">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  <span>扫码枪已就绪 等待扫码输入</span>
                </div>
                <span className="text-[12px] text-emerald-700">支持扫描后自动回车核销</span>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <ScanBarcode className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                  <Input
                    ref={inputRef}
                    autoFocus
                    value={scanInput}
                    onChange={(e) => setScanInput(e.target.value)}
                    placeholder="请使用扫码枪扫描客户凭证或输入编号后按回车"
                    className="pl-9 font-mono"
                  />
                </div>
                <Button type="submit" variant="primary" className="shrink-0">
                  立即核销
                </Button>
              </form>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => processScan('VCH20261224001')}
                >
                  模拟扫码 有效凭证
                </Button>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => processScan('VCH20261224003')}
                >
                  模拟扫码 已核销凭证
                </Button>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => processScan('VCH20261224004')}
                >
                  模拟扫码 过期凭证
                </Button>
              </div>
            </div>
          </Card>

          <Card title="本次核销回执">
            {!receipt ? (
              <div className="flex min-h-[168px] flex-col items-center justify-center gap-2 rounded-[var(--control-radius)] border border-dashed border-[var(--border-color)] bg-[var(--surface-subtle)] p-6 text-center">
                <ScanBarcode className="h-8 w-8 text-[var(--text-secondary)]" />
                <div className="text-[14px] font-medium text-[var(--text-primary)]">
                  暂未产生核销回执
                </div>
                <div className="text-[13px] text-[var(--text-secondary)]">
                  请使用扫码枪扫描客户电子凭证或点击上方模拟按钮体验
                </div>
              </div>
            ) : (
              <div
                className={`rounded-[var(--control-radius)] border p-5 ${receiptStyleMap[receipt.outcome].box}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {receipt.outcome === 'success' ? (
                      <CheckCircle2 className={`h-6 w-6 ${receiptStyleMap[receipt.outcome].iconColor}`} />
                    ) : receipt.outcome === 'used' ? (
                      <AlertTriangle className={`h-6 w-6 ${receiptStyleMap[receipt.outcome].iconColor}`} />
                    ) : (
                      <XCircle className={`h-6 w-6 ${receiptStyleMap[receipt.outcome].iconColor}`} />
                    )}
                    <span className="text-[16px] font-semibold text-[var(--text-primary)]">
                      {receipt.title}
                    </span>
                  </div>
                  <StatusBadge status={receiptStyleMap[receipt.outcome].status} />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-black/5 pt-4 text-[13px] sm:grid-cols-2">
                  <div>
                    <div className="text-[12px] text-[var(--text-secondary)]">凭证编号</div>
                    <div className="mt-0.5 font-mono text-[var(--text-primary)]">{receipt.code}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[var(--text-secondary)]">服务项目</div>
                    <div className="mt-0.5 font-medium text-[var(--text-primary)]">{receipt.serviceName}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[var(--text-secondary)]">客户姓名</div>
                    <div className="mt-0.5 text-[var(--text-primary)]">{receipt.customerName}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[var(--text-secondary)]">核销门店</div>
                    <div className="mt-0.5 text-[var(--text-primary)]">{receipt.storeName}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[var(--text-secondary)]">操作时间</div>
                    <div className="mt-0.5 text-[var(--text-primary)] tabular-nums">{receipt.verifiedTime}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[var(--text-secondary)]">操作员</div>
                    <div className="mt-0.5 text-[var(--text-primary)]">{receipt.operator}</div>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>

        <Card title="今日核销流水" className="lg:col-span-5">
          <div className="divide-y divide-[var(--border-split)]">
            {logs.map((entry) => (
              <div key={entry.id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-[12px] font-medium text-[var(--text-primary)]">
                    {entry.code}
                  </span>
                  <StatusBadge status={entry.statusLabel} />
                </div>
                <div className="text-[13px] text-[var(--text-primary)]">
                  {entry.serviceName} {entry.customerName}
                </div>
                <div className="flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
                  <span>{entry.operator}</span>
                  <span className="tabular-nums">{entry.timeText}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
