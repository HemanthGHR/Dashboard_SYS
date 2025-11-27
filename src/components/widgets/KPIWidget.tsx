'use client';

import { Card, Metric, Text, Flex, BadgeDelta, DeltaType } from '@tremor/react';

interface KPIConfig {
  label?: string;
  format?: 'number' | 'currency' | 'percentage';
  prefix?: string;
  suffix?: string;
  showDelta?: boolean;
  deltaType?: DeltaType;
  decimals?: number;
  [key: string]: unknown;
}

interface KPIData {
  value: number;
  previousValue?: number;
  delta?: number;
  deltaPercentage?: number;
}

interface KPIWidgetProps {
  config: KPIConfig;
  data?: unknown;
}

export default function KPIWidget({ config, data }: KPIWidgetProps) {
  const kpiData = data as KPIData | undefined;
  const value = kpiData?.value ?? 0;
  const decimals = config.decimals ?? 2;

  const formatValue = (val: number): string => {
    switch (config.format) {
      case 'currency':
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        }).format(val);
      case 'percentage':
        return `${val.toFixed(decimals)}%`;
      default:
        return new Intl.NumberFormat('en-US', {
          minimumFractionDigits: 0,
          maximumFractionDigits: decimals,
        }).format(val);
    }
  };

  const calculateDelta = (): { delta: number; deltaType: DeltaType } => {
    if (kpiData?.deltaPercentage !== undefined) {
      const deltaVal = kpiData.deltaPercentage;
      const type: DeltaType = deltaVal > 0 ? 'increase' : deltaVal < 0 ? 'decrease' : 'unchanged';
      return { delta: Math.abs(deltaVal), deltaType: type };
    }

    if (kpiData?.delta !== undefined) {
      const deltaVal = kpiData.delta;
      const type: DeltaType = deltaVal > 0 ? 'increase' : deltaVal < 0 ? 'decrease' : 'unchanged';
      return { delta: Math.abs(deltaVal), deltaType: type };
    }

    if (kpiData?.previousValue !== undefined && kpiData.previousValue !== 0) {
      const deltaVal = ((value - kpiData.previousValue) / kpiData.previousValue) * 100;
      const type: DeltaType = deltaVal > 0 ? 'increase' : deltaVal < 0 ? 'decrease' : 'unchanged';
      return { delta: Math.abs(deltaVal), deltaType: type };
    }

    return { delta: 0, deltaType: 'unchanged' };
  };

  const { delta, deltaType } = calculateDelta();

  return (
    <div className="h-full flex flex-col justify-center">
      <Flex justifyContent="between" alignItems="center">
        <div>
          {config.label && (
            <Text className="text-sm text-gray-500 dark:text-gray-400 mb-1">
              {config.label}
            </Text>
          )}
          <Metric>
            {config.prefix || ''}
            {formatValue(value)}
            {config.suffix || ''}
          </Metric>
        </div>
        {config.showDelta !== false && delta > 0 && (
          <BadgeDelta
            deltaType={config.deltaType || deltaType}
            size="lg"
          >
            {delta.toFixed(1)}%
          </BadgeDelta>
        )}
      </Flex>
      {kpiData?.previousValue !== undefined && (
        <Text className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          Previous: {formatValue(kpiData.previousValue)}
        </Text>
      )}
    </div>
  );
}
