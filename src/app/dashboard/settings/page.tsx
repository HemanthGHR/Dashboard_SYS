'use client';

import { useState, useEffect } from 'react';
import {
  Card,
  Title,
  Text,
  Button,
  TextInput,
  Select,
  SelectItem,
  Divider,
  Badge,
} from '@tremor/react';
import {
  BuildingOffice2Icon,
  PaintBrushIcon,
  BellIcon,
  ShieldCheckIcon,
  CreditCardIcon,
} from '@heroicons/react/24/outline';
import { useDashboard } from '@/components/layout';

interface TenantSettings {
  id: string;
  name: string;
  subdomain: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  plan: string;
  maxUsers: number;
  maxDashboards: number;
  storageLimit: number;
  status: string;
}

export default function SettingsPage() {
  const { user } = useDashboard();
  const [settings, setSettings] = useState<TenantSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('general');

  // Form state
  const [companyName, setCompanyName] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#1890ff');
  const [secondaryColor, setSecondaryColor] = useState('#52c41a');
  const [logoUrl, setLogoUrl] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch('/api/v1/auth/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        const tenant = data.data.tenant;
        setSettings(tenant);
        setCompanyName(tenant.name);
        setPrimaryColor(tenant.primaryColor || '#1890ff');
        setSecondaryColor(tenant.secondaryColor || '#52c41a');
        setLogoUrl(tenant.logoUrl || '');
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveGeneral = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch('/api/v1/tenant', {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: companyName,
        }),
      });

      if (response.ok) {
        fetchSettings();
        alert('Settings saved successfully!');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBranding = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch('/api/v1/tenant', {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          primaryColor,
          secondaryColor,
          logoUrl: logoUrl || null,
        }),
      });

      if (response.ok) {
        fetchSettings();
        alert('Branding saved successfully!');
      }
    } catch (error) {
      console.error('Error saving branding:', error);
    } finally {
      setSaving(false);
    }
  };

  const isAdmin = user?.role === 'admin';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const tabs = [
    { id: 'general', name: 'General', icon: BuildingOffice2Icon },
    { id: 'branding', name: 'Branding', icon: PaintBrushIcon },
    { id: 'notifications', name: 'Notifications', icon: BellIcon },
    { id: 'security', name: 'Security', icon: ShieldCheckIcon },
    { id: 'billing', name: 'Billing', icon: CreditCardIcon },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Title>Settings</Title>
        <Text>Manage your organization settings and preferences</Text>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar Navigation */}
        <Card className="lg:col-span-1 p-2">
          <nav className="space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                  activeTab === tab.id
                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <tab.icon className="h-5 w-5" />
                <span className="font-medium">{tab.name}</span>
              </button>
            ))}
          </nav>
        </Card>

        {/* Content */}
        <div className="lg:col-span-3 space-y-6">
          {/* General Settings */}
          {activeTab === 'general' && (
            <Card>
              <Title>General Settings</Title>
              <Text className="mt-1">Basic information about your organization</Text>
              <Divider />

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Company Name
                  </label>
                  <TextInput
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    disabled={!isAdmin}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Subdomain
                  </label>
                  <TextInput value={settings?.subdomain || ''} disabled />
                  <Text className="mt-1 text-xs text-gray-500">
                    Subdomain cannot be changed after creation
                  </Text>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Account ID
                  </label>
                  <TextInput value={settings?.id || ''} disabled />
                </div>

                {isAdmin && (
                  <div className="pt-4">
                    <Button onClick={handleSaveGeneral} loading={saving}>
                      Save Changes
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* Branding Settings */}
          {activeTab === 'branding' && (
            <Card>
              <Title>Branding</Title>
              <Text className="mt-1">Customize your dashboard appearance</Text>
              <Divider />

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Logo URL
                  </label>
                  <TextInput
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="https://example.com/logo.png"
                    disabled={!isAdmin}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Primary Color
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        className="h-10 w-14 rounded cursor-pointer"
                        disabled={!isAdmin}
                      />
                      <TextInput
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        disabled={!isAdmin}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Secondary Color
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={secondaryColor}
                        onChange={(e) => setSecondaryColor(e.target.value)}
                        className="h-10 w-14 rounded cursor-pointer"
                        disabled={!isAdmin}
                      />
                      <TextInput
                        value={secondaryColor}
                        onChange={(e) => setSecondaryColor(e.target.value)}
                        disabled={!isAdmin}
                      />
                    </div>
                  </div>
                </div>

                {/* Preview */}
                <div className="mt-6 p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                  <Text className="font-medium mb-2">Preview</Text>
                  <div className="flex items-center gap-4">
                    <div
                      className="h-12 w-12 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: primaryColor }}
                    >
                      <span className="text-white font-bold">
                        {companyName?.substring(0, 2).toUpperCase() || 'CO'}
                      </span>
                    </div>
                    <div>
                      <Text className="font-semibold" style={{ color: primaryColor }}>
                        {companyName || 'Company Name'}
                      </Text>
                      <Text className="text-sm" style={{ color: secondaryColor }}>
                        Dashboard
                      </Text>
                    </div>
                  </div>
                </div>

                {isAdmin && (
                  <div className="pt-4">
                    <Button onClick={handleSaveBranding} loading={saving}>
                      Save Branding
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* Notifications Settings */}
          {activeTab === 'notifications' && (
            <Card>
              <Title>Notifications</Title>
              <Text className="mt-1">Manage your notification preferences</Text>
              <Divider />

              <div className="space-y-4">
                <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700">
                  <div>
                    <Text className="font-medium">Email Notifications</Text>
                    <Text className="text-sm text-gray-500">
                      Receive email notifications for important updates
                    </Text>
                  </div>
                  <input type="checkbox" defaultChecked className="h-4 w-4" />
                </div>

                <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700">
                  <div>
                    <Text className="font-medium">Report Notifications</Text>
                    <Text className="text-sm text-gray-500">
                      Get notified when scheduled reports are generated
                    </Text>
                  </div>
                  <input type="checkbox" defaultChecked className="h-4 w-4" />
                </div>

                <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700">
                  <div>
                    <Text className="font-medium">Team Updates</Text>
                    <Text className="text-sm text-gray-500">
                      Notifications when team members are added or removed
                    </Text>
                  </div>
                  <input type="checkbox" defaultChecked className="h-4 w-4" />
                </div>

                <div className="flex items-center justify-between py-3">
                  <div>
                    <Text className="font-medium">Security Alerts</Text>
                    <Text className="text-sm text-gray-500">
                      Get alerted about suspicious activity
                    </Text>
                  </div>
                  <input type="checkbox" defaultChecked className="h-4 w-4" />
                </div>
              </div>
            </Card>
          )}

          {/* Security Settings */}
          {activeTab === 'security' && (
            <Card>
              <Title>Security</Title>
              <Text className="mt-1">Manage your security settings</Text>
              <Divider />

              <div className="space-y-6">
                <div>
                  <Text className="font-medium mb-2">Two-Factor Authentication</Text>
                  <Text className="text-sm text-gray-500 mb-3">
                    Add an extra layer of security to your account
                  </Text>
                  <Button variant="secondary">Enable 2FA</Button>
                </div>

                <Divider />

                <div>
                  <Text className="font-medium mb-2">Active Sessions</Text>
                  <Text className="text-sm text-gray-500 mb-3">
                    Manage your active login sessions
                  </Text>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div>
                        <Text className="font-medium">Current Session</Text>
                        <Text className="text-xs text-gray-500">Windows • Chrome • Active now</Text>
                      </div>
                      <Badge color="emerald">Current</Badge>
                    </div>
                  </div>
                </div>

                <Divider />

                <div>
                  <Text className="font-medium mb-2">Password</Text>
                  <Text className="text-sm text-gray-500 mb-3">
                    Change your password regularly for better security
                  </Text>
                  <Button variant="secondary">Change Password</Button>
                </div>
              </div>
            </Card>
          )}

          {/* Billing Settings */}
          {activeTab === 'billing' && (
            <Card>
              <Title>Billing & Plan</Title>
              <Text className="mt-1">Manage your subscription and billing</Text>
              <Divider />

              <div className="space-y-6">
                {/* Current Plan */}
                <div className="p-4 border-2 border-blue-500 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <Badge color="blue" size="lg">
                        {settings?.plan?.toUpperCase() || 'FREE'} PLAN
                      </Badge>
                      <Text className="mt-2">Current subscription</Text>
                    </div>
                    <Button>Upgrade Plan</Button>
                  </div>
                </div>

                {/* Usage */}
                <div>
                  <Text className="font-medium mb-3">Usage</Text>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <Text className="text-sm text-gray-500">Users</Text>
                      <Text className="text-2xl font-bold">
                        {/* Would need actual count */}3 / {settings?.maxUsers || 10}
                      </Text>
                    </div>
                    <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <Text className="text-sm text-gray-500">Dashboards</Text>
                      <Text className="text-2xl font-bold">
                        {/* Would need actual count */}2 / {settings?.maxDashboards || 5}
                      </Text>
                    </div>
                    <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <Text className="text-sm text-gray-500">Storage</Text>
                      <Text className="text-2xl font-bold">
                        {/* Would need actual usage */}50MB / 1GB
                      </Text>
                    </div>
                  </div>
                </div>

                {/* Plan Features */}
                <div>
                  <Text className="font-medium mb-3">Plan Comparison</Text>
                  <div className="overflow-x-auto">
                    <table className="min-w-full">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-700">
                          <th className="text-left py-2">Feature</th>
                          <th className="text-center py-2">Free</th>
                          <th className="text-center py-2">Pro</th>
                          <th className="text-center py-2">Enterprise</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-b border-gray-200 dark:border-gray-700">
                          <td className="py-2">Users</td>
                          <td className="text-center">10</td>
                          <td className="text-center">50</td>
                          <td className="text-center">Unlimited</td>
                        </tr>
                        <tr className="border-b border-gray-200 dark:border-gray-700">
                          <td className="py-2">Dashboards</td>
                          <td className="text-center">5</td>
                          <td className="text-center">25</td>
                          <td className="text-center">Unlimited</td>
                        </tr>
                        <tr className="border-b border-gray-200 dark:border-gray-700">
                          <td className="py-2">Storage</td>
                          <td className="text-center">1GB</td>
                          <td className="text-center">10GB</td>
                          <td className="text-center">100GB</td>
                        </tr>
                        <tr>
                          <td className="py-2">Priority Support</td>
                          <td className="text-center">-</td>
                          <td className="text-center">✓</td>
                          <td className="text-center">✓</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
