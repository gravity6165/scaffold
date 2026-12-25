'use client';

import React from 'react';
import { ArrowDownRight, ArrowUpRight, BarChart3, CheckCircle2, Clock, Users } from 'lucide-react';
import { Card, PageHeader } from '@/components/ui/primitives';

export default function ComponentsMetricsPage() {
  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader title="指标卡片集" className="mb-0" />

      <div className="space-y-2">
        <div className="text-[13px] font-medium text-slate-600">简洁数值卡</div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-slate-500">本月总订单</span>
              <BarChart3 className="h-4 w-4 text-[var(--brand-primary)]" />
            </div>
            <div className="mt-2 text-[26px] font-semibold text-slate-900 tabular-nums">12,840</div>
            <div className="mt-1 text-[12px] text-slate-500">统计截止昨日</div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-slate-500">活跃客户数</span>
              <Users className="h-4 w-4 text-[var(--brand-primary)]" />
            </div>
            <div className="mt-2 text-[26px] font-semibold text-slate-900 tabular-nums">3,492</div>
            <div className="mt-1 text-[12px] text-slate-500">近30日有访问</div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-slate-500">待办审批项</span>
              <Clock className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-2 text-[26px] font-semibold text-slate-900 tabular-nums">18</div>
            <div className="mt-1 text-[12px] text-slate-500">建议今日处理</div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-slate-500">准时交付率</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-[26px] font-semibold text-slate-900 tabular-nums">96.4%</div>
            <div className="mt-1 text-[12px] text-slate-500">较目标高出1.4%</div>
          </Card>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-[13px] font-medium text-slate-600">趋势同比卡</div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
            <div className="text-[13px] text-slate-500">季度营收总额</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-[28px] font-semibold text-slate-900 tabular-nums">486.2</span>
              <span className="text-[13px] text-slate-500">万元</span>
            </div>
            <div className="mt-3 flex items-center gap-4 border-t border-slate-100 pt-2.5 text-[12px]">
              <span className="inline-flex items-center gap-1 text-emerald-600 tabular-nums">
                <ArrowUpRight className="h-3.5 w-3.5" />
                同比增 14.2%
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-600 tabular-nums">
                <ArrowUpRight className="h-3.5 w-3.5" />
                环比增 5.8%
              </span>
            </div>
          </Card>

          <Card>
            <div className="text-[13px] text-slate-500">平均响应时长</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-[28px] font-semibold text-slate-900 tabular-nums">24.6</span>
              <span className="text-[13px] text-slate-500">分钟</span>
            </div>
            <div className="mt-3 flex items-center gap-4 border-t border-slate-100 pt-2.5 text-[12px]">
              <span className="inline-flex items-center gap-1 text-emerald-600 tabular-nums">
                <ArrowDownRight className="h-3.5 w-3.5" />
                同比降 11.3%
              </span>
              <span className="inline-flex items-center gap-1 text-rose-600 tabular-nums">
                <ArrowUpRight className="h-3.5 w-3.5" />
                环比增 2.1%
              </span>
            </div>
          </Card>

          <Card>
            <div className="text-[13px] text-slate-500">新增合作门店</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-[28px] font-semibold text-slate-900 tabular-nums">64</span>
              <span className="text-[13px] text-slate-500">家</span>
            </div>
            <div className="mt-3 flex items-center gap-4 border-t border-slate-100 pt-2.5 text-[12px]">
              <span className="inline-flex items-center gap-1 text-emerald-600 tabular-nums">
                <ArrowUpRight className="h-3.5 w-3.5" />
                同比增 23.0%
              </span>
              <span className="inline-flex items-center gap-1 text-slate-500 tabular-nums">
                年度目标 80 家
              </span>
            </div>
          </Card>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-[13px] font-medium text-slate-600">进度达成卡</div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Card>
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-medium text-slate-700">年度签约额达成率</span>
              <span className="font-semibold text-[var(--brand-primary)] tabular-nums">78%</span>
            </div>
            <div className="mt-2 text-[24px] font-semibold text-slate-900 tabular-nums">1,560 万元</div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-[var(--brand-primary)]" style={{ width: '78%' }} />
            </div>
            <div className="mt-2 flex justify-between text-[12px] text-slate-500 tabular-nums">
              <span>已完成 1,560 万元</span>
              <span>目标值 2,000 万元</span>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-medium text-slate-700">重点项目验收进度</span>
              <span className="font-semibold text-emerald-600 tabular-nums">85%</span>
            </div>
            <div className="mt-2 text-[24px] font-semibold text-slate-900 tabular-nums">17 / 20 项</div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: '85%' }} />
            </div>
            <div className="mt-2 flex justify-between text-[12px] text-slate-500 tabular-nums">
              <span>已验收 17 项</span>
              <span>剩余 3 项待核对</span>
            </div>
          </Card>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-[13px] font-medium text-slate-600">状态分布卡</div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Card title="工单处理分布">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full bg-emerald-500" style={{ width: '62%' }} />
              <div className="h-full bg-[var(--brand-primary)]" style={{ width: '24%' }} />
              <div className="h-full bg-amber-400" style={{ width: '10%' }} />
              <div className="h-full bg-rose-500" style={{ width: '4%' }} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-4">
              <div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  <span>已完成</span>
                </div>
                <div className="mt-1 font-semibold text-slate-900 tabular-nums">62%</div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--brand-primary)]" />
                  <span>处理中</span>
                </div>
                <div className="mt-1 font-semibold text-slate-900 tabular-nums">24%</div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span>待复核</span>
                </div>
                <div className="mt-1 font-semibold text-slate-900 tabular-nums">10%</div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  <span>已超期</span>
                </div>
                <div className="mt-1 font-semibold text-slate-900 tabular-nums">4%</div>
              </div>
            </div>
          </Card>

          <Card title="资源占用分布">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full bg-[var(--brand-primary)]" style={{ width: '48%' }} />
              <div className="h-full bg-sky-400" style={{ width: '27%' }} />
              <div className="h-full bg-slate-300" style={{ width: '25%' }} />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-[13px]">
              <div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--brand-primary)]" />
                  <span>核心业务</span>
                </div>
                <div className="mt-1 font-semibold text-slate-900 tabular-nums">48%</div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                  <span>常规支持</span>
                </div>
                <div className="mt-1 font-semibold text-slate-900 tabular-nums">27%</div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span>空闲余量</span>
                </div>
                <div className="mt-1 font-semibold text-slate-900 tabular-nums">25%</div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
