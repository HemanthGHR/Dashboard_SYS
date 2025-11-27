'use client';

import dynamic from 'next/dynamic';
import { Card, Title, Text } from '@tremor/react';
import KPIWidget from './KPIWidget';
import TableWidget from './TableWidget';
import type { ComponentType } from 'react';

// Dynamic import for ECharts to avoid SSR issues
const ChartWidget = dynamic(() => import('./ChartWidget'), { 
  ssr: false,
  loading: () => <div className="h-full flex items-center justify-center">Loading chart...</div>
}) as ComponentType<{ config: Record<string, unknown>; data?: unknown }>;

export interface WidgetConfig {
  id: string;
  type: string;
  title: string;
  description?: string;
  config: {
    chartType?: string;
    dataSource?: string;
    datasetId?: string;
    metrics?: string[];
    dimensions?: string[];
    filters?: Record<string, unknown>;
    colors?: string[];
    showLegend?: boolean;
    showGrid?: boolean;
    aggregation?: string;
    [key: string]: unknown;
  };
  data?: unknown;
}

interface WidgetRendererProps {
  widget: WidgetConfig;
  isEditing?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  onDuplicate?: () => void;
}

export default function WidgetRenderer({
  widget,
  isEditing = false,
  onEdit,
  onDelete,
  onDuplicate,
}: WidgetRendererProps) {
  const renderWidgetContent = () => {
    switch (widget.type) {
      case 'kpi':
        return <KPIWidget config={widget.config} data={widget.data} />;
      
      case 'chart':
        return <ChartWidget config={widget.config} data={widget.data} />;
      
      case 'table':
        return <TableWidget config={widget.config} data={widget.data} />;
      
      case 'text':
        return (
          <div className="prose dark:prose-invert max-w-none">
            <div dangerouslySetInnerHTML={{ __html: (widget.config.content as string) || '' }} />
          </div>
        );
      
      case 'image':
        return (
          <div className="flex items-center justify-center h-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={widget.config.imageUrl as string}
              alt={widget.title}
              className="max-w-full max-h-full object-contain rounded"
            />
          </div>
        );
      
      case 'iframe':
        return (
          <iframe
            src={widget.config.iframeUrl as string}
            title={widget.title}
            className="w-full h-full border-0 rounded"
            sandbox="allow-scripts allow-same-origin"
          />
        );
      
      default:
        return (
          <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
            <Text>Unknown widget type: {widget.type}</Text>
          </div>
        );
    }
  };

  return (
    <Card className="h-full flex flex-col overflow-hidden group">
      {/* Widget Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <Title className="truncate">{widget.title}</Title>
          {widget.description && (
            <Text className="text-sm text-gray-500 dark:text-gray-400 truncate">
              {widget.description}
            </Text>
          )}
        </div>
        
        {/* Widget Actions */}
        {isEditing && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {onEdit && (
              <button
                onClick={onEdit}
                className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400"
                title="Edit widget"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
            )}
            {onDuplicate && (
              <button
                onClick={onDuplicate}
                className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400"
                title="Duplicate widget"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              </button>
            )}
            {onDelete && (
              <button
                onClick={onDelete}
                className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-red-500 dark:text-red-400"
                title="Delete widget"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Widget Content */}
      <div className="flex-1 min-h-0 overflow-auto">
        {renderWidgetContent()}
      </div>
    </Card>
  );
}
