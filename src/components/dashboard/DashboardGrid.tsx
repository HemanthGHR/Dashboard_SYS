'use client';

import { useState, useCallback, useEffect } from 'react';
import { Responsive, WidthProvider, Layout, Layouts } from 'react-grid-layout';
import WidgetRenderer, { WidgetConfig } from '../widgets/WidgetRenderer';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

const ResponsiveGridLayout = WidthProvider(Responsive);

interface DashboardGridProps {
  widgets: WidgetConfig[];
  layout?: Layouts;
  isEditing?: boolean;
  onLayoutChange?: (layout: Layout[], layouts: Layouts) => void;
  onWidgetEdit?: (widget: WidgetConfig) => void;
  onWidgetDelete?: (widgetId: string) => void;
  onWidgetDuplicate?: (widget: WidgetConfig) => void;
}

const defaultBreakpoints = { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 };
const defaultCols = { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 };

export default function DashboardGrid({
  widgets,
  layout,
  isEditing = false,
  onLayoutChange,
  onWidgetEdit,
  onWidgetDelete,
  onWidgetDuplicate,
}: DashboardGridProps) {
  const [currentLayouts, setCurrentLayouts] = useState<Layouts>(
    layout || {
      lg: widgets.map((widget, index) => ({
        i: widget.id,
        x: (index % 3) * 4,
        y: Math.floor(index / 3) * 4,
        w: 4,
        h: 4,
        minW: 2,
        minH: 2,
      })),
    }
  );

  // Sync layouts when widgets change
  useEffect(() => {
    const existingIds = new Set(currentLayouts.lg?.map((l) => l.i) || []);
    const newWidgets = widgets.filter((w) => !existingIds.has(w.id));
    
    if (newWidgets.length > 0) {
      const maxY = Math.max(
        ...(currentLayouts.lg?.map((l) => l.y + l.h) || [0]),
        0
      );
      
      const newLayouts = newWidgets.map((widget, index) => ({
        i: widget.id,
        x: (index % 3) * 4,
        y: maxY,
        w: 4,
        h: 4,
        minW: 2,
        minH: 2,
      }));

      setCurrentLayouts((prev) => ({
        ...prev,
        lg: [...(prev.lg || []), ...newLayouts],
        md: [...(prev.md || []), ...newLayouts],
        sm: [...(prev.sm || []), ...newLayouts.map((l) => ({ ...l, w: 6 }))],
        xs: [...(prev.xs || []), ...newLayouts.map((l) => ({ ...l, w: 4 }))],
        xxs: [...(prev.xxs || []), ...newLayouts.map((l) => ({ ...l, w: 2 }))],
      }));
    }

    // Remove layouts for deleted widgets
    const currentWidgetIds = new Set(widgets.map((w) => w.id));
    const hasDeletedWidgets = currentLayouts.lg?.some((l) => !currentWidgetIds.has(l.i));
    
    if (hasDeletedWidgets) {
      setCurrentLayouts((prev) => ({
        lg: prev.lg?.filter((l) => currentWidgetIds.has(l.i)) || [],
        md: prev.md?.filter((l) => currentWidgetIds.has(l.i)) || [],
        sm: prev.sm?.filter((l) => currentWidgetIds.has(l.i)) || [],
        xs: prev.xs?.filter((l) => currentWidgetIds.has(l.i)) || [],
        xxs: prev.xxs?.filter((l) => currentWidgetIds.has(l.i)) || [],
      }));
    }
  }, [widgets]);

  const handleLayoutChange = useCallback(
    (layout: Layout[], layouts: Layouts) => {
      setCurrentLayouts(layouts);
      onLayoutChange?.(layout, layouts);
    },
    [onLayoutChange]
  );

  const handleWidgetEdit = useCallback(
    (widget: WidgetConfig) => {
      onWidgetEdit?.(widget);
    },
    [onWidgetEdit]
  );

  const handleWidgetDelete = useCallback(
    (widgetId: string) => {
      onWidgetDelete?.(widgetId);
    },
    [onWidgetDelete]
  );

  const handleWidgetDuplicate = useCallback(
    (widget: WidgetConfig) => {
      onWidgetDuplicate?.(widget);
    },
    [onWidgetDuplicate]
  );

  if (widgets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 bg-gray-50 dark:bg-gray-800/50 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600">
        <svg
          className="h-12 w-12 text-gray-400 mb-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"
          />
        </svg>
        <p className="text-gray-500 dark:text-gray-400 text-center">
          No widgets yet.
          <br />
          {isEditing ? 'Click "Add Widget" to get started.' : 'Switch to edit mode to add widgets.'}
        </p>
      </div>
    );
  }

  return (
    <ResponsiveGridLayout
      className="layout"
      layouts={currentLayouts}
      breakpoints={defaultBreakpoints}
      cols={defaultCols}
      rowHeight={80}
      onLayoutChange={handleLayoutChange}
      isDraggable={isEditing}
      isResizable={isEditing}
      draggableHandle=".widget-drag-handle"
      margin={[16, 16]}
      containerPadding={[0, 0]}
      useCSSTransforms
    >
      {widgets.map((widget) => (
        <div
          key={widget.id}
          className={`relative ${isEditing ? 'group' : ''}`}
        >
          {/* Drag Handle */}
          {isEditing && (
            <div className="widget-drag-handle absolute top-0 left-0 right-0 h-8 cursor-move z-10 opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="flex items-center justify-center h-full">
                <svg
                  className="h-5 w-5 text-gray-400"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M7 2a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 2zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 8zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 14zm6-8a2 2 0 1 0-.001-4.001A2 2 0 0 0 13 6zm0 2a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 8zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 14z" />
                </svg>
              </div>
            </div>
          )}
          <WidgetRenderer
            widget={widget}
            isEditing={isEditing}
            onEdit={() => handleWidgetEdit(widget)}
            onDelete={() => handleWidgetDelete(widget.id)}
            onDuplicate={() => handleWidgetDuplicate(widget)}
          />
        </div>
      ))}
    </ResponsiveGridLayout>
  );
}
