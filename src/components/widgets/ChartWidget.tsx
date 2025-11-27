'use client';

import { useRef, useEffect, useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';

interface ChartConfig {
  chartType?: string;
  dataSource?: string;
  datasetId?: string;
  metrics?: string[];
  dimensions?: string[];
  colors?: string[];
  showLegend?: boolean;
  showGrid?: boolean;
  aggregation?: string;
  xAxisLabel?: string;
  yAxisLabel?: string;
  stacked?: boolean;
  smooth?: boolean;
  areaStyle?: boolean;
  [key: string]: unknown;
}

interface ChartData {
  labels?: string[];
  series?: Array<{
    name: string;
    data: number[];
    type?: string;
  }>;
  categories?: string[];
  values?: number[];
  data?: Array<{ name: string; value: number }>;
}

interface ChartWidgetProps {
  config: ChartConfig;
  data?: unknown;
}

const defaultColors = [
  '#3b82f6', // blue
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#84cc16', // lime
];

export default function ChartWidget({ config, data }: ChartWidgetProps) {
  const chartRef = useRef<ReactECharts>(null);
  const chartData = data as ChartData | undefined;
  const colors = config.colors?.length ? config.colors : defaultColors;

  // Auto-resize chart on container resize
  useEffect(() => {
    const chart = chartRef.current?.getEchartsInstance();
    if (chart) {
      const resizeObserver = new ResizeObserver(() => {
        chart.resize();
      });
      const container = chart.getDom();
      if (container) {
        resizeObserver.observe(container);
      }
      return () => resizeObserver.disconnect();
    }
  }, []);

  const chartOption = useMemo(() => {
    const baseOption: EChartsOption = {
      color: colors,
      tooltip: {
        trigger: config.chartType === 'pie' || config.chartType === 'donut' ? 'item' : 'axis',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderColor: '#e5e7eb',
        textStyle: {
          color: '#374151',
        },
      },
      legend: config.showLegend !== false ? {
        type: 'scroll',
        bottom: 0,
        textStyle: {
          color: '#6b7280',
        },
      } : undefined,
      grid: config.showGrid !== false ? {
        left: '3%',
        right: '4%',
        bottom: config.showLegend !== false ? 50 : 30,
        top: 30,
        containLabel: true,
      } : undefined,
    };

    switch (config.chartType) {
      case 'bar':
        return {
          ...baseOption,
          xAxis: {
            type: 'category',
            data: chartData?.labels || chartData?.categories || [],
            name: config.xAxisLabel,
            axisLabel: {
              color: '#6b7280',
              rotate: (chartData?.labels?.length || 0) > 10 ? 45 : 0,
            },
          },
          yAxis: {
            type: 'value',
            name: config.yAxisLabel,
            axisLabel: {
              color: '#6b7280',
            },
          },
          series: chartData?.series?.map((s, index) => ({
            name: s.name,
            type: 'bar',
            data: s.data,
            stack: config.stacked ? 'total' : undefined,
            itemStyle: {
              borderRadius: [4, 4, 0, 0],
            },
          })) || [{
            type: 'bar',
            data: chartData?.values || [],
            itemStyle: {
              borderRadius: [4, 4, 0, 0],
            },
          }],
        };

      case 'horizontalBar':
        return {
          ...baseOption,
          xAxis: {
            type: 'value',
            name: config.xAxisLabel,
            axisLabel: {
              color: '#6b7280',
            },
          },
          yAxis: {
            type: 'category',
            data: chartData?.labels || chartData?.categories || [],
            name: config.yAxisLabel,
            axisLabel: {
              color: '#6b7280',
            },
          },
          series: chartData?.series?.map((s) => ({
            name: s.name,
            type: 'bar',
            data: s.data,
            stack: config.stacked ? 'total' : undefined,
            itemStyle: {
              borderRadius: [0, 4, 4, 0],
            },
          })) || [{
            type: 'bar',
            data: chartData?.values || [],
            itemStyle: {
              borderRadius: [0, 4, 4, 0],
            },
          }],
        };

      case 'line':
        return {
          ...baseOption,
          xAxis: {
            type: 'category',
            data: chartData?.labels || chartData?.categories || [],
            name: config.xAxisLabel,
            axisLabel: {
              color: '#6b7280',
            },
            boundaryGap: false,
          },
          yAxis: {
            type: 'value',
            name: config.yAxisLabel,
            axisLabel: {
              color: '#6b7280',
            },
          },
          series: chartData?.series?.map((s, index) => ({
            name: s.name,
            type: 'line',
            data: s.data,
            smooth: config.smooth,
            areaStyle: config.areaStyle ? {
              opacity: 0.3,
            } : undefined,
            stack: config.stacked && config.areaStyle ? 'total' : undefined,
          })) || [{
            type: 'line',
            data: chartData?.values || [],
            smooth: config.smooth,
            areaStyle: config.areaStyle ? {
              opacity: 0.3,
            } : undefined,
          }],
        };

      case 'area':
        return {
          ...baseOption,
          xAxis: {
            type: 'category',
            data: chartData?.labels || chartData?.categories || [],
            name: config.xAxisLabel,
            axisLabel: {
              color: '#6b7280',
            },
            boundaryGap: false,
          },
          yAxis: {
            type: 'value',
            name: config.yAxisLabel,
            axisLabel: {
              color: '#6b7280',
            },
          },
          series: chartData?.series?.map((s) => ({
            name: s.name,
            type: 'line',
            data: s.data,
            smooth: true,
            areaStyle: {
              opacity: 0.4,
            },
            stack: config.stacked ? 'total' : undefined,
          })) || [{
            type: 'line',
            data: chartData?.values || [],
            smooth: true,
            areaStyle: {
              opacity: 0.4,
            },
          }],
        };

      case 'pie':
        return {
          ...baseOption,
          series: [{
            type: 'pie',
            radius: '70%',
            data: chartData?.data || chartData?.labels?.map((label, index) => ({
              name: label,
              value: chartData?.values?.[index] || 0,
            })) || [],
            label: {
              formatter: '{b}: {d}%',
            },
            emphasis: {
              itemStyle: {
                shadowBlur: 10,
                shadowOffsetX: 0,
                shadowColor: 'rgba(0, 0, 0, 0.5)',
              },
            },
          }],
        };

      case 'donut':
        return {
          ...baseOption,
          series: [{
            type: 'pie',
            radius: ['45%', '70%'],
            data: chartData?.data || chartData?.labels?.map((label, index) => ({
              name: label,
              value: chartData?.values?.[index] || 0,
            })) || [],
            label: {
              formatter: '{b}: {d}%',
            },
            emphasis: {
              itemStyle: {
                shadowBlur: 10,
                shadowOffsetX: 0,
                shadowColor: 'rgba(0, 0, 0, 0.5)',
              },
            },
          }],
        };

      case 'scatter':
        return {
          ...baseOption,
          xAxis: {
            type: 'value',
            name: config.xAxisLabel,
            axisLabel: {
              color: '#6b7280',
            },
          },
          yAxis: {
            type: 'value',
            name: config.yAxisLabel,
            axisLabel: {
              color: '#6b7280',
            },
          },
          series: chartData?.series?.map((s) => ({
            name: s.name,
            type: 'scatter',
            data: s.data,
            symbolSize: 10,
          })) || [{
            type: 'scatter',
            data: chartData?.values || [],
            symbolSize: 10,
          }],
        };

      case 'radar':
        return {
          ...baseOption,
          radar: {
            indicator: chartData?.labels?.map((label) => ({
              name: label,
              max: Math.max(...(chartData?.values || [0])) * 1.2,
            })) || [],
          },
          series: [{
            type: 'radar',
            data: chartData?.series?.map((s) => ({
              name: s.name,
              value: s.data,
            })) || [{
              value: chartData?.values || [],
            }],
          }],
        };

      case 'gauge':
        const gaugeValue = chartData?.values?.[0] || 0;
        return {
          ...baseOption,
          series: [{
            type: 'gauge',
            progress: {
              show: true,
              width: 18,
            },
            axisLine: {
              lineStyle: {
                width: 18,
              },
            },
            axisTick: {
              show: false,
            },
            splitLine: {
              length: 15,
              lineStyle: {
                width: 2,
                color: '#999',
              },
            },
            axisLabel: {
              distance: 25,
              color: '#6b7280',
            },
            anchor: {
              show: true,
              showAbove: true,
              size: 25,
              itemStyle: {
                borderWidth: 10,
              },
            },
            title: {
              show: false,
            },
            detail: {
              valueAnimation: true,
              fontSize: 24,
              offsetCenter: [0, '70%'],
              formatter: '{value}%',
            },
            data: [{
              value: gaugeValue,
            }],
          }],
        };

      case 'heatmap':
        return {
          ...baseOption,
          xAxis: {
            type: 'category',
            data: chartData?.categories || [],
            splitArea: {
              show: true,
            },
          },
          yAxis: {
            type: 'category',
            data: chartData?.labels || [],
            splitArea: {
              show: true,
            },
          },
          visualMap: {
            min: 0,
            max: Math.max(...(chartData?.values || [0])),
            calculable: true,
            orient: 'horizontal',
            left: 'center',
            bottom: 0,
          },
          series: [{
            type: 'heatmap',
            data: chartData?.data || [],
            label: {
              show: true,
            },
            emphasis: {
              itemStyle: {
                shadowBlur: 10,
                shadowColor: 'rgba(0, 0, 0, 0.5)',
              },
            },
          }],
        };

      case 'treemap':
        return {
          ...baseOption,
          series: [{
            type: 'treemap',
            data: chartData?.data || [],
            label: {
              show: true,
              formatter: '{b}',
            },
            upperLabel: {
              show: true,
              height: 30,
            },
            itemStyle: {
              borderColor: '#fff',
            },
            levels: [
              {
                itemStyle: {
                  borderWidth: 0,
                  gapWidth: 5,
                },
              },
              {
                itemStyle: {
                  gapWidth: 1,
                },
              },
            ],
          }],
        };

      case 'funnel':
        return {
          ...baseOption,
          series: [{
            type: 'funnel',
            left: '10%',
            top: 20,
            bottom: 40,
            width: '80%',
            min: 0,
            minSize: '0%',
            maxSize: '100%',
            sort: 'descending',
            gap: 2,
            label: {
              show: true,
              position: 'inside',
            },
            labelLine: {
              length: 10,
              lineStyle: {
                width: 1,
                type: 'solid',
              },
            },
            itemStyle: {
              borderColor: '#fff',
              borderWidth: 1,
            },
            emphasis: {
              label: {
                fontSize: 20,
              },
            },
            data: chartData?.data || chartData?.labels?.map((label, index) => ({
              name: label,
              value: chartData?.values?.[index] || 0,
            })) || [],
          }],
        };

      default:
        // Default to bar chart
        return {
          ...baseOption,
          xAxis: {
            type: 'category',
            data: chartData?.labels || [],
          },
          yAxis: {
            type: 'value',
          },
          series: [{
            type: 'bar',
            data: chartData?.values || [],
          }],
        };
    }
  }, [config, chartData, colors]);

  return (
    <div className="h-full w-full min-h-[200px]">
      <ReactECharts
        ref={chartRef}
        option={chartOption}
        style={{ height: '100%', width: '100%' }}
        opts={{ renderer: 'svg' }}
        notMerge
        lazyUpdate
      />
    </div>
  );
}
