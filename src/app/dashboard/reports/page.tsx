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
  Select,
  SelectItem,
} from '@tremor/react';
import {
  PlusIcon,
  MagnifyingGlassIcon,
  DocumentChartBarIcon,
  ClockIcon,
  TrashIcon,
  PencilIcon,
  PlayIcon,
} from '@heroicons/react/24/outline';

interface ScheduledReport {
  id: string;
  name: string;
  description: string | null;
  dashboardId: string;
  dashboardName: string;
  schedule: string;
  format: string;
  recipients: string[];
  isActive: boolean;
  lastRunAt: string | null;
  nextRunAt: string | null;
  createdAt: string;
}

export default function ReportsPage() {
  const [reports, setReports] = useState<ScheduledReport[]>([]);
  const [dashboards, setDashboards] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    fetchReports();
    fetchDashboards();
  }, []);

  const fetchReports = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch('/api/v1/reports', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setReports(data.data?.reports || []);
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDashboards = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch('/api/v1/dashboards?pageSize=100', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setDashboards(data.data.dashboards || []);
      }
    } catch (error) {
      console.error('Error fetching dashboards:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this scheduled report?')) return;

    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`/api/v1/reports/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        fetchReports();
      }
    } catch (error) {
      console.error('Error deleting report:', error);
    }
  };

  const handleToggleActive = async (id: string, isActive: boolean) => {
    try {
      const token = localStorage.getItem('accessToken');
      await fetch(`/api/v1/reports/${id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isActive: !isActive }),
      });
      fetchReports();
    } catch (error) {
      console.error('Error toggling report:', error);
    }
  };

  const handleRunNow = async (id: string) => {
    try {
      const token = localStorage.getItem('accessToken');
      await fetch(`/api/v1/reports/${id}/run`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      alert('Report execution started!');
      fetchReports();
    } catch (error) {
      console.error('Error running report:', error);
    }
  };

  const filteredReports = reports.filter(
    (report) =>
      report.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.dashboardName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getScheduleLabel = (schedule: string) => {
    switch (schedule) {
      case 'daily':
        return 'Daily';
      case 'weekly':
        return 'Weekly';
      case 'monthly':
        return 'Monthly';
      default:
        return schedule;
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
          <Title>Reports</Title>
          <Text>Schedule automated report delivery</Text>
        </div>
        <Button icon={PlusIcon} onClick={() => setShowCreateModal(true)}>
          Schedule Report
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
        <TextInput
          placeholder="Search reports..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Reports Table */}
      {filteredReports.length === 0 ? (
        <Card className="text-center py-12">
          <div className="flex flex-col items-center">
            <DocumentChartBarIcon className="h-16 w-16 text-gray-400 mb-4" />
            <Title>No scheduled reports</Title>
            <Text className="mt-2">
              Create automated reports to receive dashboard insights on a schedule
            </Text>
            <Button className="mt-4" icon={PlusIcon} onClick={() => setShowCreateModal(true)}>
              Schedule Report
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Report</TableHeaderCell>
                <TableHeaderCell>Dashboard</TableHeaderCell>
                <TableHeaderCell>Schedule</TableHeaderCell>
                <TableHeaderCell>Format</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Last Run</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredReports.map((report) => (
                <TableRow key={report.id}>
                  <TableCell>
                    <div>
                      <Text className="font-medium">{report.name}</Text>
                      <Text className="text-xs text-gray-500">
                        {report.recipients?.length || 0} recipients
                      </Text>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Text>{report.dashboardName}</Text>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <ClockIcon className="h-4 w-4 text-gray-400" />
                      <Text>{getScheduleLabel(report.schedule)}</Text>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge color="blue">{report.format?.toUpperCase() || 'PDF'}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge color={report.isActive ? 'emerald' : 'gray'}>
                      {report.isActive ? 'Active' : 'Paused'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Text>
                      {report.lastRunAt
                        ? new Date(report.lastRunAt).toLocaleDateString()
                        : 'Never'}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleRunNow(report.id)}
                        className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                        title="Run Now"
                      >
                        <PlayIcon className="h-4 w-4 text-green-500" />
                      </button>
                      <button
                        onClick={() => handleToggleActive(report.id, report.isActive)}
                        className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                        title={report.isActive ? 'Pause' : 'Activate'}
                      >
                        <PencilIcon className="h-4 w-4 text-gray-500" />
                      </button>
                      <button
                        onClick={() => handleDelete(report.id)}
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

      {/* Info Card */}
      <Card>
        <Title>About Scheduled Reports</Title>
        <Text className="mt-2">
          Scheduled reports automatically generate and send dashboard snapshots to your team.
          Reports can be delivered as PDF or Excel files via email.
        </Text>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <Text className="font-semibold text-blue-700 dark:text-blue-400">Daily</Text>
            <Text className="text-sm text-blue-600 dark:text-blue-300">
              Sent every morning at 8:00 AM
            </Text>
          </div>
          <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
            <Text className="font-semibold text-emerald-700 dark:text-emerald-400">Weekly</Text>
            <Text className="text-sm text-emerald-600 dark:text-emerald-300">
              Sent every Monday at 8:00 AM
            </Text>
          </div>
          <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
            <Text className="font-semibold text-amber-700 dark:text-amber-400">Monthly</Text>
            <Text className="text-sm text-amber-600 dark:text-amber-300">
              Sent on the 1st of each month
            </Text>
          </div>
        </div>
      </Card>

      {/* Create Report Modal */}
      {showCreateModal && (
        <CreateReportModal
          dashboards={dashboards}
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            setShowCreateModal(false);
            fetchReports();
          }}
        />
      )}
    </div>
  );
}

function CreateReportModal({
  dashboards,
  onClose,
  onCreated,
}: {
  dashboards: { id: string; name: string }[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState('');
  const [dashboardId, setDashboardId] = useState('');
  const [schedule, setSchedule] = useState('weekly');
  const [format, setFormat] = useState('pdf');
  const [recipients, setRecipients] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch('/api/v1/reports', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          dashboardId,
          schedule,
          format,
          recipients: recipients.split(',').map((e) => e.trim()).filter(Boolean),
          isActive: true,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error?.message || 'Failed to create report');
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
        <Title>Schedule New Report</Title>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Report Name
            </label>
            <TextInput
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Weekly Sales Report"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Dashboard
            </label>
            <Select value={dashboardId} onValueChange={setDashboardId}>
              <SelectItem value="">Select a dashboard</SelectItem>
              {dashboards.map((dashboard) => (
                <SelectItem key={dashboard.id} value={dashboard.id}>
                  {dashboard.name}
                </SelectItem>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Schedule
            </label>
            <Select value={schedule} onValueChange={setSchedule}>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Format
            </label>
            <Select value={format} onValueChange={setFormat}>
              <SelectItem value="pdf">PDF</SelectItem>
              <SelectItem value="excel">Excel</SelectItem>
              <SelectItem value="csv">CSV</SelectItem>
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Recipients (comma-separated emails)
            </label>
            <TextInput
              value={recipients}
              onChange={(e) => setRecipients(e.target.value)}
              placeholder="team@company.com, manager@company.com"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={onClose} type="button">
              Cancel
            </Button>
            <Button type="submit" loading={loading} disabled={!dashboardId}>
              Create Report
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
