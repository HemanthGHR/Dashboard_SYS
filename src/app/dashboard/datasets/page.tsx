'use client';

import { useState, useEffect } from 'react';
import {
  Card,
  Title,
  Text,
  Button,
  Badge,
  Table,
  TableHead,
  TableRow,
  TableHeaderCell,
  TableBody,
  TableCell,
  TextInput,
} from '@tremor/react';
import {
  PlusIcon,
  MagnifyingGlassIcon,
  CircleStackIcon,
  ArrowPathIcon,
  TrashIcon,
  EyeIcon,
} from '@heroicons/react/24/outline';

interface Dataset {
  id: string;
  name: string;
  description: string | null;
  sourceType: string;
  cacheEnabled: boolean;
  cacheDuration: number;
  lastCachedAt: string | null;
  connection: {
    id: string;
    name: string;
    type: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(null);

  useEffect(() => {
    fetchDatasets();
  }, []);

  const fetchDatasets = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch('/api/v1/datasets', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setDatasets(data.data.datasets || []);
      }
    } catch (error) {
      console.error('Error fetching datasets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this dataset?')) return;

    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`/api/v1/datasets/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        fetchDatasets();
      }
    } catch (error) {
      console.error('Error deleting dataset:', error);
    }
  };

  const handleRefreshCache = async (id: string) => {
    try {
      const token = localStorage.getItem('accessToken');
      await fetch(`/api/v1/datasets/${id}/refresh`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      fetchDatasets();
    } catch (error) {
      console.error('Error refreshing cache:', error);
    }
  };

  const filteredDatasets = datasets.filter(
    (dataset) =>
      dataset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dataset.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getSourceTypeBadgeColor = (sourceType: string) => {
    switch (sourceType) {
      case 'sample':
        return 'blue';
      case 'query':
        return 'emerald';
      case 'table':
        return 'amber';
      case 'csv':
        return 'violet';
      case 'api':
        return 'rose';
      default:
        return 'gray';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Title>Datasets</Title>
          <Text>Manage your data sources and datasets</Text>
        </div>
        <Button icon={PlusIcon} onClick={() => setShowCreateModal(true)}>
          Add Dataset
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
        <TextInput
          placeholder="Search datasets..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Datasets Table */}
      {filteredDatasets.length === 0 ? (
        <Card className="text-center py-12">
          <div className="flex flex-col items-center">
            <CircleStackIcon className="h-16 w-16 text-gray-400 mb-4" />
            <Title>No datasets yet</Title>
            <Text className="mt-2">Create your first dataset to start analyzing your data</Text>
            <Button className="mt-4" icon={PlusIcon} onClick={() => setShowCreateModal(true)}>
              Add Dataset
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Name</TableHeaderCell>
                <TableHeaderCell>Type</TableHeaderCell>
                <TableHeaderCell>Connection</TableHeaderCell>
                <TableHeaderCell>Cache</TableHeaderCell>
                <TableHeaderCell>Updated</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredDatasets.map((dataset) => (
                <TableRow key={dataset.id}>
                  <TableCell>
                    <div>
                      <Text className="font-medium">{dataset.name}</Text>
                      {dataset.description && (
                        <Text className="text-xs text-gray-500 truncate max-w-xs">
                          {dataset.description}
                        </Text>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge color={getSourceTypeBadgeColor(dataset.sourceType)}>
                      {dataset.sourceType}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {dataset.connection ? (
                      <Text>{dataset.connection.name}</Text>
                    ) : (
                      <Text className="text-gray-400">-</Text>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge color={dataset.cacheEnabled ? 'emerald' : 'gray'}>
                      {dataset.cacheEnabled ? `${dataset.cacheDuration}s` : 'Disabled'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Text>{new Date(dataset.updatedAt).toLocaleDateString()}</Text>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setSelectedDataset(dataset)}
                        className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                        title="Preview"
                      >
                        <EyeIcon className="h-4 w-4 text-gray-500" />
                      </button>
                      {dataset.cacheEnabled && (
                        <button
                          onClick={() => handleRefreshCache(dataset.id)}
                          className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                          title="Refresh Cache"
                        >
                          <ArrowPathIcon className="h-4 w-4 text-gray-500" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(dataset.id)}
                        className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                        title="Delete"
                      >
                        <TrashIcon className="h-4 w-4 text-red-500" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Create Dataset Modal */}
      {showCreateModal && (
        <CreateDatasetModal
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            setShowCreateModal(false);
            fetchDatasets();
          }}
        />
      )}

      {/* Preview Dataset Modal */}
      {selectedDataset && (
        <DatasetPreviewModal
          dataset={selectedDataset}
          onClose={() => setSelectedDataset(null)}
        />
      )}
    </div>
  );
}

function CreateDatasetModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sourceType, setSourceType] = useState('sample');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch('/api/v1/datasets', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          description,
          sourceType,
          sourceConfig: sourceType === 'sample' ? { table: 'sales' } : {},
          cacheEnabled: true,
          cacheDuration: 300,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error?.message || 'Failed to create dataset');
      }

      onCreated();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <Card className="w-full max-w-md">
        <Title>Add New Dataset</Title>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Dataset Name
            </label>
            <TextInput
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Dataset"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description (optional)
            </label>
            <TextInput
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Dataset description"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Source Type
            </label>
            <select
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
            >
              <option value="sample">Sample Data</option>
              <option value="csv">CSV Upload</option>
              <option value="api">API Endpoint</option>
              <option value="query">SQL Query</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={onClose} type="button">
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Create Dataset
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

function DatasetPreviewModal({
  dataset,
  onClose,
}: {
  dataset: Dataset;
  onClose: () => void;
}) {
  const [data, setData] = useState<{ rows: unknown[]; columns: { name: string; type: string }[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [dataset.id]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`/api/v1/datasets/${dataset.id}/data?pageSize=10`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const result = await response.json();
        setData(result.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <Card className="w-full max-w-4xl max-h-[80vh] overflow-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <Title>{dataset.name}</Title>
            <Text>Preview of dataset contents</Text>
          </div>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : data && data.rows.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead>
                <tr>
                  {data.columns.map((col) => (
                    <th
                      key={col.name}
                      className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      {col.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {(data.rows as Record<string, unknown>[]).map((row, index) => (
                  <tr key={index}>
                    {data.columns.map((col) => (
                      <td key={col.name} className="px-4 py-2 whitespace-nowrap text-sm">
                        {String(row[col.name] ?? '-')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8">
            <Text>No data available</Text>
          </div>
        )}
      </Card>
    </div>
  );
}
