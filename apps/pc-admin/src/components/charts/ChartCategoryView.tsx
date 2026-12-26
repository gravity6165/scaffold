'use client';

import type { EChartsCoreOption } from 'echarts/core';
import { Card, PageHeader } from '@/components/ui/primitives';
import { SpecChart } from '@/components/charts/SpecChart';
import type { ChartSpec } from '@/components/charts/types';

export interface ChartShowcaseItem {
  id: string;
  title: string;
  spec: ChartSpec;
  fullWidth?: boolean;
  advancedOption?: EChartsCoreOption;
}

export interface ChartCategoryViewProps {
  title: string;
  items: ChartShowcaseItem[];
}

export function ChartCategoryView({ title, items }: ChartCategoryViewProps) {
  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader title={title} className="mb-0" />
      <div className="grid grid-cols-1 gap-[var(--layout-gap)] lg:grid-cols-2">
        {items.map((item) => (
          <Card
            key={item.id}
            title={item.title}
            className={item.fullWidth ? 'lg:col-span-2' : ''}
          >
            <SpecChart spec={item.spec} advancedOption={item.advancedOption} />
          </Card>
        ))}
      </div>
    </div>
  );
}
