import type { EChartsCoreOption } from 'echarts/core';
import type { ChartThemeTokens } from './theme';
import type { ChartSpec } from './types';

function formatValue(val: number, unit?: string): string {
  const formatted = Number.isInteger(val) ? String(val) : val.toFixed(1);
  return unit ? `${formatted}${unit}` : formatted;
}

function baseTextStyle(tokens: ChartThemeTokens) {
  return {
    fontFamily: tokens.fontFamily,
    fontSize: 12,
    color: tokens.textSecondary
  };
}

function baseTooltip(tokens: ChartThemeTokens, trigger: 'item' | 'axis' = 'axis') {
  return {
    trigger,
    backgroundColor: tokens.tooltipBg,
    borderColor: tokens.tooltipBorder,
    borderWidth: 1,
    padding: [8, 12],
    textStyle: {
      color: tokens.textPrimary,
      fontSize: 12,
      fontFamily: tokens.fontFamily
    },
    extraCssText: 'box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08); border-radius: 6px;'
  };
}

function baseLegend(tokens: ChartThemeTokens, show: boolean) {
  if (!show) {
    return { show: false };
  }
  return {
    show: true,
    bottom: 0,
    icon: 'roundRect',
    itemWidth: 10,
    itemHeight: 10,
    itemGap: 16,
    textStyle: {
      color: tokens.axis,
      fontSize: 12,
      fontFamily: tokens.fontFamily
    }
  };
}

function compileCartesian(spec: Extract<
  ChartSpec,
  | { type: 'line' }
  | { type: 'multiLine' }
  | { type: 'area' }
  | { type: 'stackedArea' }
  | { type: 'stepLine' }
  | { type: 'smoothLine' }
  | { type: 'dualLine' }
  | { type: 'bar' }
  | { type: 'groupedBar' }
  | { type: 'stackedBar' }
  | { type: 'horizontalBar' }
  | { type: 'stackedHorizontalBar' }
  | { type: 'divergingBar' }
  | { type: 'bullet' }
  | { type: 'histogram' }
  | { type: 'combo' }
>, tokens: ChartThemeTokens): EChartsCoreOption {
  const smooth = spec.type === 'smoothLine' ? true : Boolean(spec.smooth);
  const showLegend = spec.showLegend ?? (
    spec.type === 'multiLine' ||
    spec.type === 'stackedArea' ||
    spec.type === 'dualLine' ||
    spec.type === 'groupedBar' ||
    spec.type === 'stackedBar' ||
    spec.type === 'stackedHorizontalBar' ||
    spec.type === 'combo'
  );
  const gridBottom = showLegend ? 38 : 16;

  if (spec.type === 'horizontalBar') {
    return {
      color: tokens.palette,
      backgroundColor: 'transparent',
      textStyle: baseTextStyle(tokens),
      tooltip: baseTooltip(tokens, 'axis'),
      legend: baseLegend(tokens, false),
      grid: { top: 12, right: 44, bottom: 12, left: 12, containLabel: true },
      xAxis: {
        type: 'value',
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: tokens.axis, fontSize: 12 },
        splitLine: { lineStyle: { color: tokens.grid, type: 'dashed' } }
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: spec.data.map((d) => d.label),
        axisLine: { lineStyle: { color: tokens.grid } },
        axisTick: { show: false },
        axisLabel: { color: tokens.axis, fontSize: 12 }
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 20,
          data: spec.data.map((d) => d.value),
          itemStyle: { borderRadius: [0, 4, 4, 0] },
          label: spec.showLabel
            ? {
                show: true,
                position: 'right',
                color: tokens.textPrimary,
                fontSize: 12,
                formatter: (p: { value: number }) => formatValue(p.value, spec.unit)
              }
            : { show: false }
        }
      ]
    };
  }

  if (spec.type === 'stackedHorizontalBar') {
    return {
      color: tokens.palette,
      backgroundColor: 'transparent',
      textStyle: baseTextStyle(tokens),
      tooltip: { ...baseTooltip(tokens, 'axis'), axisPointer: { type: 'shadow' } },
      legend: baseLegend(tokens, showLegend),
      grid: { top: 12, right: 20, bottom: gridBottom, left: 12, containLabel: true },
      xAxis: {
        type: 'value',
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: tokens.axis,
          fontSize: 12,
          formatter: (v: number) => formatValue(v, spec.unit)
        },
        splitLine: { lineStyle: { color: tokens.grid, type: 'dashed' } }
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: spec.categories,
        axisLine: { lineStyle: { color: tokens.grid } },
        axisTick: { show: false },
        axisLabel: { color: tokens.axis, fontSize: 12 }
      },
      series: spec.series.map((s, idx) => {
        const isLast = idx === spec.series.length - 1;
        return {
          name: s.name,
          type: 'bar',
          stack: 'total',
          barMaxWidth: 20,
          itemStyle: { borderRadius: isLast ? [0, 4, 4, 0] : [0, 0, 0, 0] },
          data: s.values
        };
      })
    };
  }

  if (spec.type === 'divergingBar') {
    return {
      color: [tokens.palette[0], tokens.palette[5]],
      backgroundColor: 'transparent',
      textStyle: baseTextStyle(tokens),
      tooltip: { ...baseTooltip(tokens, 'axis'), axisPointer: { type: 'shadow' } },
      legend: baseLegend(tokens, false),
      grid: { top: 20, right: 20, bottom: 16, left: 12, containLabel: true },
      xAxis: {
        type: 'category',
        data: spec.data.map((d) => d.label),
        axisLine: { lineStyle: { color: tokens.grid } },
        axisTick: { show: false },
        axisLabel: { color: tokens.axis, fontSize: 12 }
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: tokens.axis,
          fontSize: 12,
          formatter: (v: number) => formatValue(v, spec.unit)
        },
        splitLine: { lineStyle: { color: tokens.grid, type: 'dashed' } }
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 28,
          data: spec.data.map((d) => ({
            value: d.value,
            itemStyle: {
              color: d.value >= 0 ? tokens.palette[0] : tokens.palette[5],
              borderRadius: d.value >= 0 ? [4, 4, 0, 0] : [0, 0, 4, 4]
            }
          })),
          label: spec.showLabel
            ? {
                show: true,
                position: 'top',
                color: tokens.textPrimary,
                fontSize: 12,
                formatter: (p: { value: number }) => formatValue(p.value, spec.unit)
              }
            : { show: false }
        }
      ]
    };
  }

  if (spec.type === 'bullet') {
    const maxVal = Math.max(...spec.data.map((d) => d.max), 1);
    return {
      color: tokens.palette,
      backgroundColor: 'transparent',
      textStyle: baseTextStyle(tokens),
      tooltip: { ...baseTooltip(tokens, 'axis'), axisPointer: { type: 'shadow' } },
      legend: baseLegend(tokens, true),
      grid: { top: 16, right: 24, bottom: 38, left: 12, containLabel: true },
      xAxis: {
        type: 'value',
        max: maxVal,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: tokens.axis,
          fontSize: 12,
          formatter: (v: number) => formatValue(v, spec.unit)
        },
        splitLine: { lineStyle: { color: tokens.grid, type: 'dashed' } }
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: spec.data.map((d) => d.label),
        axisLine: { lineStyle: { color: tokens.grid } },
        axisTick: { show: false },
        axisLabel: { color: tokens.axis, fontSize: 12 }
      },
      series: [
        {
          name: '上限区间',
          type: 'bar',
          barWidth: 18,
          barGap: '-100%',
          silent: true,
          itemStyle: { color: tokens.grid, borderRadius: 4 },
          data: spec.data.map((d) => d.max)
        },
        {
          name: '实际达成',
          type: 'bar',
          barWidth: 10,
          barGap: '-78%',
          z: 3,
          itemStyle: { color: tokens.palette[0], borderRadius: 3 },
          data: spec.data.map((d) => d.actual)
        },
        {
          name: '目标基准',
          type: 'scatter',
          symbol: 'rect',
          symbolSize: [3, 20],
          z: 4,
          itemStyle: { color: tokens.palette[5] },
          data: spec.data.map((d) => d.target)
        }
      ]
    };
  }

  if (
    spec.type === 'line' ||
    spec.type === 'area' ||
    spec.type === 'stepLine' ||
    spec.type === 'smoothLine' ||
    spec.type === 'bar' ||
    spec.type === 'histogram'
  ) {
    const isLine =
      spec.type === 'line' ||
      spec.type === 'area' ||
      spec.type === 'stepLine' ||
      spec.type === 'smoothLine';
    const isHistogram = spec.type === 'histogram';
    return {
      color: tokens.palette,
      backgroundColor: 'transparent',
      textStyle: baseTextStyle(tokens),
      tooltip: baseTooltip(tokens, 'axis'),
      legend: baseLegend(tokens, false),
      grid: { top: 20, right: 16, bottom: gridBottom, left: 12, containLabel: true },
      xAxis: {
        type: 'category',
        boundaryGap: !isLine,
        data: spec.data.map((d) => d.label),
        axisLine: { lineStyle: { color: tokens.grid } },
        axisTick: { show: false },
        axisLabel: { color: tokens.axis, fontSize: 12 }
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: tokens.axis,
          fontSize: 12,
          formatter: (v: number) => formatValue(v, spec.unit)
        },
        splitLine: { lineStyle: { color: tokens.grid, type: 'dashed' } }
      },
      series: [
        isLine
          ? {
              type: 'line',
              smooth: spec.type === 'stepLine' ? false : smooth,
              step: spec.type === 'stepLine' ? 'end' : undefined,
              symbol: 'circle',
              symbolSize: 6,
              lineStyle: { width: 2 },
              areaStyle: spec.type === 'area' ? { opacity: 0.14 } : undefined,
              data: spec.data.map((d) => d.value),
              label: spec.showLabel
                ? { show: true, color: tokens.textPrimary, fontSize: 12 }
                : { show: false }
            }
          : {
              type: 'bar',
              barMaxWidth: isHistogram ? undefined : 28,
              barCategoryGap: isHistogram ? '6%' : undefined,
              data: spec.data.map((d) => d.value),
              itemStyle: { borderRadius: isHistogram ? [2, 2, 0, 0] : [4, 4, 0, 0] },
              label: spec.showLabel
                ? { show: true, position: 'top', color: tokens.textPrimary, fontSize: 12 }
                : { show: false }
            }
      ]
    };
  }

  const hasRightAxis =
    (spec.type === 'combo' || spec.type === 'dualLine') &&
    spec.series.some((s) => s.axis === 'right');
  const yAxis = hasRightAxis
    ? [
        {
          type: 'value',
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: tokens.axis,
            fontSize: 12,
            formatter: (v: number) => formatValue(v, spec.unit)
          },
          splitLine: { lineStyle: { color: tokens.grid, type: 'dashed' } }
        },
        {
          type: 'value',
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: tokens.axis,
            fontSize: 12,
            formatter: (v: number) => formatValue(v, spec.secondaryUnit)
          },
          splitLine: { show: false }
        }
      ]
    : {
        type: 'value',
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: tokens.axis,
          fontSize: 12,
          formatter: (v: number) => formatValue(v, spec.unit)
        },
        splitLine: { lineStyle: { color: tokens.grid, type: 'dashed' } }
      };

  const isBoundaryLine =
    spec.type === 'multiLine' || spec.type === 'stackedArea' || spec.type === 'dualLine';
  return {
    color: tokens.palette,
    backgroundColor: 'transparent',
    textStyle: baseTextStyle(tokens),
    tooltip: baseTooltip(tokens, 'axis'),
    legend: baseLegend(tokens, showLegend),
    grid: { top: 20, right: 16, bottom: gridBottom, left: 12, containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: !isBoundaryLine,
      data: spec.categories,
      axisLine: { lineStyle: { color: tokens.grid } },
      axisTick: { show: false },
      axisLabel: { color: tokens.axis, fontSize: 12 }
    },
    yAxis,
    series: spec.series.map((s, idx) => {
      if (spec.type === 'multiLine' || spec.type === 'stackedArea' || spec.type === 'dualLine') {
        const yAxisIndex = hasRightAxis && s.axis === 'right' ? 1 : 0;
        return {
          name: s.name,
          type: 'line',
          smooth,
          symbol: 'circle',
          symbolSize: 5,
          yAxisIndex,
          stack: spec.type === 'stackedArea' ? 'total' : undefined,
          lineStyle: { width: 2 },
          areaStyle: spec.type === 'stackedArea' ? { opacity: 0.22 } : undefined,
          data: s.values
        };
      }
      if (spec.type === 'combo') {
        const seriesType = s.type ?? (idx === spec.series.length - 1 ? 'line' : 'bar');
        const yAxisIndex = hasRightAxis && s.axis === 'right' ? 1 : 0;
        if (seriesType === 'line') {
          return {
            name: s.name,
            type: 'line',
            smooth,
            symbol: 'circle',
            symbolSize: 6,
            yAxisIndex,
            lineStyle: { width: 2 },
            data: s.values
          };
        }
        return {
          name: s.name,
          type: 'bar',
          barMaxWidth: 24,
          yAxisIndex,
          itemStyle: { borderRadius: [4, 4, 0, 0] },
          data: s.values
        };
      }
      const isStacked = spec.type === 'stackedBar';
      const isTop = idx === spec.series.length - 1;
      return {
        name: s.name,
        type: 'bar',
        barMaxWidth: 24,
        stack: isStacked ? 'total' : undefined,
        itemStyle: { borderRadius: !isStacked || isTop ? [4, 4, 0, 0] : [0, 0, 0, 0] },
        data: s.values
      };
    })
  };
}

function compilePie(spec: Extract<
  ChartSpec,
  { type: 'pie' } | { type: 'donut' } | { type: 'rose' }
>, tokens: ChartThemeTokens): EChartsCoreOption {
  const showLegend = spec.showLegend ?? true;
  const radius =
    spec.type === 'donut'
      ? ['48%', '72%']
      : spec.type === 'rose'
        ? ['20%', '72%']
        : '68%';

  return {
    color: tokens.palette,
    backgroundColor: 'transparent',
    textStyle: baseTextStyle(tokens),
    tooltip: {
      ...baseTooltip(tokens, 'item'),
      formatter: (p: { name: string; value: number; percent: number }) =>
        `${p.name} ${formatValue(p.value, spec.unit)} ${p.percent}%`
    },
    legend: baseLegend(tokens, showLegend),
    series: [
      {
        type: 'pie',
        radius,
        center: ['50%', showLegend ? '45%' : '50%'],
        roseType: spec.type === 'rose' ? 'radius' : undefined,
        itemStyle: {
          borderColor: tokens.surfaceCard,
          borderWidth: 2,
          borderRadius: spec.type === 'rose' ? 4 : 2
        },
        label: {
          show: spec.showLabel ?? true,
          color: tokens.axis,
          fontSize: 12,
          formatter: '{b} {d}%'
        },
        data: spec.data.map((d) => ({ name: d.label, value: d.value }))
      }
    ]
  };
}

function compileHierarchical(
  spec: Extract<ChartSpec, { type: 'treemap' } | { type: 'sunburst' }>,
  tokens: ChartThemeTokens
): EChartsCoreOption {
  if (spec.type === 'sunburst') {
    return {
      color: tokens.palette,
      backgroundColor: 'transparent',
      textStyle: baseTextStyle(tokens),
      tooltip: baseTooltip(tokens, 'item'),
      series: [
        {
          type: 'sunburst',
          radius: ['16%', '86%'],
          sort: undefined,
          emphasis: { focus: 'ancestor' },
          itemStyle: {
            borderRadius: 4,
            borderColor: tokens.surfaceCard,
            borderWidth: 2
          },
          label: {
            rotate: 'radial',
            fontSize: 11,
            fontFamily: tokens.fontFamily,
            color: tokens.textPrimary,
            textBorderWidth: 0
          },
          levels: [
            {},
            { r0: '16%', r: '48%' },
            { r0: '48%', r: '86%' }
          ],
          data: spec.data
        }
      ]
    };
  }

  return {
    color: tokens.palette,
    backgroundColor: 'transparent',
    textStyle: baseTextStyle(tokens),
    tooltip: baseTooltip(tokens, 'item'),
    series: [
      {
        type: 'treemap',
        roam: false,
        nodeClick: false,
        breadcrumb: { show: false },
        top: 8,
        right: 8,
        bottom: 8,
        left: 8,
        itemStyle: {
          borderWidth: 0,
          gapWidth: 3,
          borderRadius: 4
        },
        levels: [
          {
            itemStyle: {
              borderWidth: 0,
              gapWidth: 3,
              borderRadius: 4
            }
          },
          {
            itemStyle: {
              borderWidth: 0,
              gapWidth: 3,
              borderRadius: 4
            }
          }
        ],
        label: {
          show: true,
          fontSize: 12,
          fontFamily: tokens.fontFamily,
          textBorderWidth: 0
        },
        data: spec.data
      }
    ]
  };
}

function compileFlow(
  spec: Extract<ChartSpec, { type: 'funnel' } | { type: 'waterfall' } | { type: 'sankey' }>,
  tokens: ChartThemeTokens
): EChartsCoreOption {
  if (spec.type === 'funnel') {
    return {
      color: tokens.palette,
      backgroundColor: 'transparent',
      textStyle: baseTextStyle(tokens),
      tooltip: baseTooltip(tokens, 'item'),
      legend: baseLegend(tokens, spec.showLegend ?? true),
      series: [
        {
          type: 'funnel',
          left: '8%',
          right: '30%',
          top: 12,
          bottom: spec.showLegend ?? true ? 38 : 12,
          sort: 'descending',
          gap: 3,
          itemStyle: {
            borderColor: tokens.surfaceCard,
            borderWidth: 1
          },
          label: {
            show: spec.showLabel ?? true,
            position: 'right',
            color: tokens.textPrimary,
            fontSize: 12,
            textBorderWidth: 0,
            formatter: '{b} {c}'
          },
          labelLine: {
            show: true,
            length: 12,
            lineStyle: {
              color: tokens.tooltipBorder,
              width: 1
            }
          },
          data: spec.data.map((d) => ({ name: d.label, value: d.value }))
        }
      ]
    };
  }

  if (spec.type === 'waterfall') {
    const placeholders: number[] = [];
    const positives: Array<number | string> = [];
    const negatives: Array<number | string> = [];
    let running = 0;

    spec.data.forEach((d, idx) => {
      if (idx === 0 || idx === spec.data.length - 1) {
        placeholders.push(0);
        positives.push(d.value);
        negatives.push('-');
        running = idx === 0 ? d.value : running;
      } else if (d.value >= 0) {
        placeholders.push(running);
        positives.push(d.value);
        negatives.push('-');
        running += d.value;
      } else {
        running += d.value;
        placeholders.push(running);
        positives.push('-');
        negatives.push(Math.abs(d.value));
      }
    });

    return {
      color: [tokens.palette[0], tokens.palette[5]],
      backgroundColor: 'transparent',
      textStyle: baseTextStyle(tokens),
      tooltip: {
        ...baseTooltip(tokens, 'axis'),
        axisPointer: { type: 'shadow' }
      },
      legend: baseLegend(tokens, false),
      grid: { top: 20, right: 16, bottom: 16, left: 12, containLabel: true },
      xAxis: {
        type: 'category',
        data: spec.data.map((d) => d.label),
        axisLine: { lineStyle: { color: tokens.grid } },
        axisTick: { show: false },
        axisLabel: { color: tokens.axis, fontSize: 12 }
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: tokens.axis,
          fontSize: 12,
          formatter: (v: number) => formatValue(v, spec.unit)
        },
        splitLine: { lineStyle: { color: tokens.grid, type: 'dashed' } }
      },
      series: [
        {
          name: '辅助',
          type: 'bar',
          stack: 'total',
          silent: true,
          itemStyle: { borderColor: 'transparent', color: 'transparent' },
          data: placeholders
        },
        {
          name: '增加',
          type: 'bar',
          stack: 'total',
          barMaxWidth: 28,
          itemStyle: { borderRadius: [4, 4, 0, 0] },
          label: { show: spec.showLabel ?? true, position: 'top', color: tokens.textPrimary, fontSize: 12 },
          data: positives
        },
        {
          name: '减少',
          type: 'bar',
          stack: 'total',
          barMaxWidth: 28,
          itemStyle: { borderRadius: [4, 4, 0, 0] },
          label: { show: spec.showLabel ?? true, position: 'top', color: tokens.textPrimary, fontSize: 12 },
          data: negatives
        }
      ]
    };
  }

  return {
    color: tokens.palette,
    backgroundColor: 'transparent',
    textStyle: baseTextStyle(tokens),
    tooltip: baseTooltip(tokens, 'item'),
    series: [
      {
        type: 'sankey',
        left: 16,
        right: 92,
        top: 16,
        bottom: 16,
        emphasis: { focus: 'adjacency' },
        lineStyle: { color: 'source', opacity: 0.35, curveness: 0.5 },
        label: {
          color: tokens.textPrimary,
          fontSize: 12,
          fontFamily: tokens.fontFamily
        },
        data: spec.nodes,
        links: spec.links
      }
    ]
  };
}

function compileDistribution(
  spec: Extract<ChartSpec, { type: 'scatter' } | { type: 'heatmap' } | { type: 'boxplot' } | { type: 'candlestick' }>,
  tokens: ChartThemeTokens
): EChartsCoreOption {
  if (spec.type === 'boxplot') {
    return {
      color: tokens.palette,
      backgroundColor: 'transparent',
      textStyle: baseTextStyle(tokens),
      tooltip: { ...baseTooltip(tokens, 'item') },
      grid: { top: 20, right: 16, bottom: 16, left: 12, containLabel: true },
      xAxis: {
        type: 'category',
        data: spec.categories,
        axisLine: { lineStyle: { color: tokens.grid } },
        axisTick: { show: false },
        axisLabel: { color: tokens.axis, fontSize: 12 }
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: tokens.axis,
          fontSize: 12,
          formatter: (v: number) => formatValue(v, spec.unit)
        },
        splitLine: { lineStyle: { color: tokens.grid, type: 'dashed' } }
      },
      series: [
        {
          type: 'boxplot',
          itemStyle: {
            color: tokens.surfaceCard,
            borderColor: tokens.palette[0],
            borderWidth: 2
          },
          data: spec.values
        }
      ]
    };
  }

  if (spec.type === 'candlestick') {
    return {
      color: tokens.palette,
      backgroundColor: 'transparent',
      textStyle: baseTextStyle(tokens),
      tooltip: { ...baseTooltip(tokens, 'axis'), axisPointer: { type: 'cross' } },
      grid: { top: 20, right: 16, bottom: 16, left: 12, containLabel: true },
      xAxis: {
        type: 'category',
        data: spec.dates,
        axisLine: { lineStyle: { color: tokens.grid } },
        axisTick: { show: false },
        axisLabel: { color: tokens.axis, fontSize: 12 }
      },
      yAxis: {
        scale: true,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: tokens.axis,
          fontSize: 12,
          formatter: (v: number) => formatValue(v, spec.unit)
        },
        splitLine: { lineStyle: { color: tokens.grid, type: 'dashed' } }
      },
      series: [
        {
          type: 'candlestick',
          itemStyle: {
            color: tokens.palette[0],
            color0: tokens.palette[5],
            borderColor: tokens.palette[0],
            borderColor0: tokens.palette[5]
          },
          data: spec.values
        }
      ]
    };
  }

  if (spec.type === 'scatter') {
    const sizes = spec.data.map((d) => d.size ?? 12);
    const maxSize = Math.max(...sizes, 1);
    return {
      color: tokens.palette,
      backgroundColor: 'transparent',
      textStyle: baseTextStyle(tokens),
      tooltip: {
        ...baseTooltip(tokens, 'item'),
        formatter: (p: { data: [number, number, number, string] }) =>
          `${p.data[3]} ${p.data[0]} / ${formatValue(p.data[1], spec.unit)}`
      },
      grid: { top: 20, right: 20, bottom: 20, left: 16, containLabel: true },
      xAxis: {
        type: 'value',
        axisLine: { lineStyle: { color: tokens.grid } },
        axisTick: { show: false },
        axisLabel: { color: tokens.axis, fontSize: 12 },
        splitLine: { lineStyle: { color: tokens.grid, type: 'dashed' } }
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: tokens.axis, fontSize: 12 },
        splitLine: { lineStyle: { color: tokens.grid, type: 'dashed' } }
      },
      series: [
        {
          type: 'scatter',
          symbolSize: (val: number[]) => 10 + (val[2] / maxSize) * 26,
          itemStyle: { opacity: 0.78 },
          data: spec.data.map((d) => [d.x, d.y, d.size ?? 12, d.label ?? '样本'])
        }
      ]
    };
  }

  const values = spec.data.map((c) => c[2]);
  const minVal = Math.min(...values, 0);
  const maxVal = Math.max(...values, 1);
  return {
    backgroundColor: 'transparent',
    textStyle: baseTextStyle(tokens),
    tooltip: {
      ...baseTooltip(tokens, 'item'),
      formatter: (p: { data: [number, number, number] }) =>
        `${spec.xLabels[p.data[0]]} ${spec.yLabels[p.data[1]]} ${formatValue(p.data[2], spec.unit)}`
    },
    grid: { top: 12, right: 16, bottom: 44, left: 12, containLabel: true },
    xAxis: {
      type: 'category',
      data: spec.xLabels,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: tokens.axis, fontSize: 12 },
      splitArea: { show: false }
    },
    yAxis: {
      type: 'category',
      data: spec.yLabels,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: tokens.axis, fontSize: 12 },
      splitArea: { show: false }
    },
    visualMap: {
      min: minVal,
      max: maxVal,
      calculable: false,
      orient: 'horizontal',
      left: 'center',
      bottom: 0,
      itemHeight: 96,
      itemWidth: 10,
      textStyle: { color: tokens.axis, fontSize: 11 },
      inRange: {
        color: [tokens.borderSplit, tokens.palette[1], tokens.palette[0]]
      }
    },
    series: [
      {
        type: 'heatmap',
        data: spec.data,
        itemStyle: {
          borderColor: tokens.surfaceCard,
          borderWidth: 2,
          borderRadius: 2
        },
        label: {
          show: spec.showLabel ?? true,
          color: tokens.textPrimary,
          fontSize: 11
        }
      }
    ]
  };
}

function compileRadial(
  spec: Extract<ChartSpec, { type: 'radar' } | { type: 'gauge' }>,
  tokens: ChartThemeTokens
): EChartsCoreOption {
  if (spec.type === 'radar') {
    const showLegend = spec.showLegend ?? true;
    return {
      color: tokens.palette,
      backgroundColor: 'transparent',
      textStyle: baseTextStyle(tokens),
      tooltip: baseTooltip(tokens, 'item'),
      legend: baseLegend(tokens, showLegend),
      radar: {
        radius: '64%',
        center: ['50%', showLegend ? '45%' : '50%'],
        indicator: spec.indicators,
        axisName: {
          color: tokens.axis,
          fontSize: 12,
          fontFamily: tokens.fontFamily
        },
        splitLine: { lineStyle: { color: tokens.grid } },
        splitArea: { show: false },
        axisLine: { lineStyle: { color: tokens.grid } }
      },
      series: [
        {
          type: 'radar',
          symbolSize: 5,
          lineStyle: { width: 2 },
          areaStyle: { opacity: 0.14 },
          data: spec.series.map((s) => ({ name: s.name, value: s.values }))
        }
      ]
    };
  }

  const max = spec.max ?? 100;
  return {
    color: tokens.palette,
    backgroundColor: 'transparent',
    textStyle: baseTextStyle(tokens),
    tooltip: baseTooltip(tokens, 'item'),
    series: [
      {
        type: 'gauge',
        min: 0,
        max,
        startAngle: 205,
        endAngle: -25,
        radius: '88%',
        center: ['50%', '58%'],
        progress: {
          show: true,
          roundCap: true,
          width: 12
        },
        axisLine: {
          roundCap: true,
          lineStyle: {
            width: 12,
            color: [[1, tokens.grid]]
          }
        },
        pointer: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        title: {
          show: Boolean(spec.label),
          offsetCenter: [0, '24%'],
          color: tokens.axis,
          fontSize: 12,
          fontFamily: tokens.fontFamily
        },
        detail: {
          valueAnimation: true,
          offsetCenter: [0, '-6%'],
          fontSize: 24,
          fontWeight: 600,
          color: tokens.textPrimary,
          fontFamily: tokens.fontFamily,
          formatter: (val: number) => formatValue(val, spec.unit)
        },
        data: [{ value: spec.value, name: spec.label ?? '' }]
      }
    ]
  };
}

export function compileChartSpec(spec: ChartSpec, tokens: ChartThemeTokens): EChartsCoreOption {
  switch (spec.type) {
    case 'line':
    case 'multiLine':
    case 'area':
    case 'stackedArea':
    case 'stepLine':
    case 'smoothLine':
    case 'dualLine':
    case 'bar':
    case 'groupedBar':
    case 'stackedBar':
    case 'horizontalBar':
    case 'stackedHorizontalBar':
    case 'divergingBar':
    case 'bullet':
    case 'histogram':
    case 'combo':
      return compileCartesian(spec, tokens);
    case 'pie':
    case 'donut':
    case 'rose':
      return compilePie(spec, tokens);
    case 'treemap':
    case 'sunburst':
      return compileHierarchical(spec, tokens);
    case 'funnel':
    case 'waterfall':
    case 'sankey':
      return compileFlow(spec, tokens);
    case 'scatter':
    case 'heatmap':
    case 'boxplot':
    case 'candlestick':
      return compileDistribution(spec, tokens);
    case 'radar':
    case 'gauge':
      return compileRadial(spec, tokens);
  }
}
