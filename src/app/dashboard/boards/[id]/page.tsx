'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { Card, Title, Text, Button, Badge } from '@tremor/react';
import { PencilIcon, ArrowLeftIcon, ShareIcon } from '@heroicons/react/24/outline';
import dynamic from 'next/dynamic';
import { WidgetConfig } from '@/components/widgets';

const DashboardGrid = dynamic(() => import('@/components/dashboard/DashboardGrid'), { ssr: false });

interface Dashboard {
  id: string;
  name: string;
  description: string | null;
  isPublic: boolean;
  settings: Record<string, unknown>;
  widgets: WidgetConfig[];
  createdAt: string;
  updatedAt: string;
}

interface DashboardViewParams {
  id: string;
}

export default function DashboardViewPage({
  params,
}: {
  params: Promise<DashboardViewParams>;
}) {
  const resolvedParams = use(params);
  const router = useRouter();
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const token = localStorage.getItem('accessToken');
        const response = await fetch(`/api/v1/dashboards/${resolvedParams.id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setDashboard(data.data.dashboard);
        } else if (response.status === 404) {
          router.push('/dashboard/boards');
        }
      } catch (error) {
        console.error('Error fetching dashboard:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, [resolvedParams.id, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <Card className="text-center py-12">
        <Title>Dashboard not found</Title>
        <Text className="mt-2">The dashboard you&apos;re looking for doesn&apos;t exist.</Text>
        <Button className="mt-4" onClick={() => router.push('/dashboard/boards')}>
          Back to Dashboards
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button
            variant="secondary"
            icon={ArrowLeftIcon}
            onClick={() => router.push('/dashboard/boards')}
          >
            Back
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <Title>{dashboard.name}</Title>
              <Badge color={dashboard.isPublic ? 'green' : 'gray'}>
                {dashboard.isPublic ? 'Public' : 'Private'}
              </Badge>
            </div>
            {dashboard.description && (
              <Text className="mt-1">{dashboard.description}</Text>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" icon={ShareIcon}>
            Share
          </Button>
          <Button
            icon={PencilIcon}
            onClick={() => router.push(`/dashboard/boards/${dashboard.id}/edit`)}
          >
            Edit
          </Button>
        </div>
      </div>

      {/* Dashboard Content */}
      <DashboardGrid
        widgets={dashboard.widgets || []}
        isEditing={false}
      />
    </div>
  );
}
