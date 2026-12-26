'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import type { EChartsCoreOption } from 'echarts/core';
import { echarts } from './registry';
import { compileChartSpec } from './compile';
import { readChartThemeTokens, subscribeChartTheme } from './theme';
import { validateChartSpec } from './validate';
import type { ChartRenderer, ChartSpec } from './types';

function resolveRenderer(spec: ChartSpec): ChartRenderer {
  if (spec.renderer === 'canvas') {
    return 'canvas';
  }
  if (spec.renderer === 'svg') {
    return 'svg';
  }
  if (spec.type === 'heatmap') {
    const cells = spec.xLabels.length * spec.yLabels.length;
    if (cells > 100) {
      return 'canvas';
    }
  }
  if (spec.type === 'scatter' && spec.data.length > 500) {
    return 'canvas';
  }
  return 'svg';
}

const REPLACE_MERGE_KEYS = ['series', 'xAxis', 'yAxis', 'radar', 'visualMap'];

export interface SpecChartProps {
  spec: ChartSpec;
  className?: string;
  advancedOption?: EChartsCoreOption;
}

export function SpecChart({ spec, className = '', advancedOption }: SpecChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<ReturnType<typeof echarts.init> | null>(null);
  const specRef = useRef<ChartSpec>(spec);
  const advancedRef = useRef<EChartsCoreOption | undefined>(advancedOption);
  specRef.current = spec;
  advancedRef.current = advancedOption;

  const validation = useMemo(() => validateChartSpec(spec), [spec]);
  const renderer = useMemo(() => resolveRenderer(spec), [spec]);
  const height = spec.height ?? 260;

  useEffect(() => {
    if (!validation.ok) {
      return;
    }
    const dom = containerRef.current;
    if (!dom) {
      return;
    }
    let disposed = false;
    const chart = echarts.init(dom, undefined, { renderer });
    chartRef.current = chart;

    const applyOption = () => {
      if (disposed || chart.isDisposed()) {
        return;
      }
      const tokens = readChartThemeTokens();
      const compiled = compileChartSpec(specRef.current, tokens);
      const merged = advancedRef.current ? { ...compiled, ...advancedRef.current } : compiled;
      chart.setOption(merged, { replaceMerge: REPLACE_MERGE_KEYS });
    };

    applyOption();

    const resizeObserver = new ResizeObserver(() => {
      if (!disposed && !chart.isDisposed()) {
        chart.resize();
      }
    });
    resizeObserver.observe(dom);

    const unsubscribeTheme = subscribeChartTheme(() => {
      applyOption();
    });

    return () => {
      disposed = true;
      unsubscribeTheme();
      resizeObserver.disconnect();
      if (!chart.isDisposed()) {
        chart.dispose();
      }
      chartRef.current = null;
    };
  }, [renderer, validation.ok]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!validation.ok || !chart || chart.isDisposed()) {
      return;
    }
    const tokens = readChartThemeTokens();
    const compiled = compileChartSpec(spec, tokens);
    const merged = advancedOption ? { ...compiled, ...advancedOption } : compiled;
    chart.setOption(merged, { replaceMerge: REPLACE_MERGE_KEYS });
  }, [spec, advancedOption, validation.ok]);

  if (!validation.ok) {
    return (
      <div
        data-spec-chart={spec.type}
        data-chart-renderer={renderer}
        data-chart-error="true"
        style={{ height }}
        className={`flex w-full items-center justify-center rounded-[6px] border border-dashed border-[var(--border-color)] bg-[var(--surface-subtle)] text-[14px] text-[var(--text-secondary)] ${className}`}
      >
        <span>{validation.reason}</span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-spec-chart={spec.type}
      data-chart-renderer={renderer}
      style={{ height }}
      className={`w-full ${className}`}
    />
  );
}
