'use client';

import { useState, useMemo } from 'react';
import {
  Table,
  TableHead,
  TableRow,
  TableHeaderCell,
  TableBody,
  TableCell,
  TextInput,
  Select,
  SelectItem,
  Button,
} from '@tremor/react';
import {
  ChevronUpIcon,
  ChevronDownIcon,
  MagnifyingGlassIcon,
  ArrowDownTrayIcon,
} from '@heroicons/react/24/outline';

interface TableConfig {
  columns?: Array<{
    key: string;
    label: string;
    type?: 'string' | 'number' | 'currency' | 'percentage' | 'date' | 'boolean';
    sortable?: boolean;
    filterable?: boolean;
    width?: string;
  }>;
  pageSize?: number;
  showPagination?: boolean;
  showSearch?: boolean;
  showExport?: boolean;
  striped?: boolean;
  [key: string]: unknown;
}

interface ColumnDef {
  key: string;
  label: string;
  type?: string;
  sortable?: boolean;
  filterable?: boolean;
  width?: string;
}

interface TableData {
  rows: Array<Record<string, unknown>>;
  columns?: ColumnDef[];
}

interface TableWidgetProps {
  config: TableConfig;
  data?: unknown;
}

type SortDirection = 'asc' | 'desc' | null;

export default function TableWidget({ config, data }: TableWidgetProps) {
  const tableData = data as TableData | undefined;
  const rows = tableData?.rows || [];
  const columns: ColumnDef[] = config.columns || tableData?.columns || [];
  
  const [searchQuery, setSearchQuery] = useState('');
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = config.pageSize || 10;

  // Filter rows based on search
  const filteredRows = useMemo(() => {
    if (!searchQuery) return rows;
    
    const query = searchQuery.toLowerCase();
    return rows.filter((row) =>
      columns.some((col) => {
        const value = row[col.key];
        return value?.toString().toLowerCase().includes(query);
      })
    );
  }, [rows, columns, searchQuery]);

  // Sort rows
  const sortedRows = useMemo(() => {
    if (!sortColumn || !sortDirection) return filteredRows;
    
    return [...filteredRows].sort((a, b) => {
      const aVal = a[sortColumn];
      const bVal = b[sortColumn];
      
      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;
      
      const column = columns.find((c) => c.key === sortColumn);
      
      if (column?.type === 'number' || column?.type === 'currency' || column?.type === 'percentage') {
        const aNum = Number(aVal) || 0;
        const bNum = Number(bVal) || 0;
        return sortDirection === 'asc' ? aNum - bNum : bNum - aNum;
      }
      
      if (column?.type === 'date') {
        const aDate = new Date(aVal as string).getTime();
        const bDate = new Date(bVal as string).getTime();
        return sortDirection === 'asc' ? aDate - bDate : bDate - aDate;
      }
      
      const aStr = String(aVal).toLowerCase();
      const bStr = String(bVal).toLowerCase();
      return sortDirection === 'asc' 
        ? aStr.localeCompare(bStr) 
        : bStr.localeCompare(aStr);
    });
  }, [filteredRows, sortColumn, sortDirection, columns]);

  // Paginate rows
  const paginatedRows = useMemo(() => {
    if (config.showPagination === false) return sortedRows;
    
    const start = (currentPage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, currentPage, pageSize, config.showPagination]);

  const totalPages = Math.ceil(sortedRows.length / pageSize);

  const handleSort = (columnKey: string) => {
    const column = columns.find((c) => c.key === columnKey);
    if (column?.sortable === false) return;
    
    if (sortColumn === columnKey) {
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else if (sortDirection === 'desc') {
        setSortColumn(null);
        setSortDirection(null);
      } else {
        setSortDirection('asc');
      }
    } else {
      setSortColumn(columnKey);
      setSortDirection('asc');
    }
  };

  const formatValue = (value: unknown, type?: string): string => {
    if (value === null || value === undefined) return '-';
    
    switch (type) {
      case 'currency':
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
        }).format(Number(value) || 0);
      case 'percentage':
        return `${Number(value).toFixed(2)}%`;
      case 'number':
        return new Intl.NumberFormat('en-US').format(Number(value) || 0);
      case 'date':
        return new Date(value as string).toLocaleDateString();
      case 'boolean':
        return value ? 'Yes' : 'No';
      default:
        return String(value);
    }
  };

  const exportToCSV = () => {
    const headers = columns.map((col) => col.label).join(',');
    const csvRows = sortedRows.map((row) =>
      columns.map((col) => {
        const value = row[col.key];
        const formatted = formatValue(value, col.type);
        // Escape quotes and wrap in quotes if contains comma
        if (formatted.includes(',') || formatted.includes('"')) {
          return `"${formatted.replace(/"/g, '""')}"`;
        }
        return formatted;
      }).join(',')
    );
    
    const csv = [headers, ...csvRows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'data-export.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Controls */}
      {(config.showSearch !== false || config.showExport !== false) && (
        <div className="flex items-center justify-between gap-4 mb-4">
          {config.showSearch !== false && (
            <div className="relative flex-1 max-w-sm">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <TextInput
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-9"
              />
            </div>
          )}
          {config.showExport !== false && (
            <Button
              size="xs"
              variant="secondary"
              icon={ArrowDownTrayIcon}
              onClick={exportToCSV}
            >
              Export
            </Button>
          )}
        </div>
      )}

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <Table>
          <TableHead>
            <TableRow>
              {columns.map((column) => (
                <TableHeaderCell
                  key={column.key}
                  className={`${column.sortable !== false ? 'cursor-pointer select-none hover:bg-gray-50 dark:hover:bg-gray-800' : ''}`}
                  style={{ width: column.width }}
                  onClick={() => handleSort(column.key)}
                >
                  <div className="flex items-center gap-1">
                    {column.label}
                    {column.sortable !== false && sortColumn === column.key && (
                      sortDirection === 'asc' ? (
                        <ChevronUpIcon className="h-4 w-4" />
                      ) : (
                        <ChevronDownIcon className="h-4 w-4" />
                      )
                    )}
                  </div>
                </TableHeaderCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="text-center py-8 text-gray-500">
                  No data available
                </TableCell>
              </TableRow>
            ) : (
              paginatedRows.map((row, rowIndex) => (
                <TableRow
                  key={rowIndex}
                  className={config.striped !== false && rowIndex % 2 === 1 ? 'bg-gray-50 dark:bg-gray-800/50' : ''}
                >
                  {columns.map((column) => (
                    <TableCell key={column.key}>
                      {formatValue(row[column.key], column.type)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {config.showPagination !== false && totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <span className="text-sm text-gray-500 dark:text-gray-400">
            Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, sortedRows.length)} of {sortedRows.length} results
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="xs"
              variant="secondary"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(currentPage - 1)}
            >
              Previous
            </Button>
            <Select
              value={String(currentPage)}
              onValueChange={(value) => setCurrentPage(Number(value))}
              className="w-20"
            >
              {Array.from({ length: totalPages }, (_, i) => (
                <SelectItem key={i + 1} value={String(i + 1)}>
                  {i + 1}
                </SelectItem>
              ))}
            </Select>
            <Button
              size="xs"
              variant="secondary"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(currentPage + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
