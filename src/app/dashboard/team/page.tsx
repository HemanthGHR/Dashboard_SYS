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
  UserGroupIcon,
  TrashIcon,
  PencilIcon,
} from '@heroicons/react/24/outline';
import { useDashboard } from '@/components/layout';

interface TeamMember {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export default function TeamPage() {
  const { user } = useDashboard();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);

  useEffect(() => {
    fetchTeamMembers();
  }, []);

  const fetchTeamMembers = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch('/api/v1/users', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setMembers(data.data?.users || []);
      }
    } catch (error) {
      console.error('Error fetching team members:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (id === user?.id) {
      alert("You cannot delete your own account");
      return;
    }
    
    if (!confirm('Are you sure you want to remove this team member?')) return;

    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`/api/v1/users/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        fetchTeamMembers();
      }
    } catch (error) {
      console.error('Error removing team member:', error);
    }
  };

  const handleToggleActive = async (id: string, isActive: boolean) => {
    if (id === user?.id) {
      alert("You cannot deactivate your own account");
      return;
    }
    
    try {
      const token = localStorage.getItem('accessToken');
      await fetch(`/api/v1/users/${id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isActive: !isActive }),
      });
      fetchTeamMembers();
    } catch (error) {
      console.error('Error toggling user status:', error);
    }
  };

  const filteredMembers = members.filter(
    (member) =>
      member.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.lastName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'red';
      case 'editor':
        return 'blue';
      case 'viewer':
        return 'gray';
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

  const isAdmin = user?.role === 'admin';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Title>Team</Title>
          <Text>Manage your organization&apos;s team members</Text>
        </div>
        {isAdmin && (
          <Button icon={PlusIcon} onClick={() => setShowInviteModal(true)}>
            Invite Member
          </Button>
        )}
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
        <TextInput
          placeholder="Search team members..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Team Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card decoration="top" decorationColor="blue">
          <Text>Total Members</Text>
          <Title className="mt-1">{members.length}</Title>
        </Card>
        <Card decoration="top" decorationColor="emerald">
          <Text>Active</Text>
          <Title className="mt-1">{members.filter((m) => m.isActive).length}</Title>
        </Card>
        <Card decoration="top" decorationColor="amber">
          <Text>Admins</Text>
          <Title className="mt-1">{members.filter((m) => m.role === 'admin').length}</Title>
        </Card>
        <Card decoration="top" decorationColor="violet">
          <Text>Editors</Text>
          <Title className="mt-1">{members.filter((m) => m.role === 'editor').length}</Title>
        </Card>
      </div>

      {/* Team Table */}
      {filteredMembers.length === 0 ? (
        <Card className="text-center py-12">
          <div className="flex flex-col items-center">
            <UserGroupIcon className="h-16 w-16 text-gray-400 mb-4" />
            <Title>No team members found</Title>
            <Text className="mt-2">Invite team members to collaborate on dashboards</Text>
            {isAdmin && (
              <Button className="mt-4" icon={PlusIcon} onClick={() => setShowInviteModal(true)}>
                Invite Member
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Member</TableHeaderCell>
                <TableHeaderCell>Role</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Last Login</TableHeaderCell>
                <TableHeaderCell>Joined</TableHeaderCell>
                {isAdmin && <TableHeaderCell className="text-right">Actions</TableHeaderCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredMembers.map((member) => (
                <TableRow key={member.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-medium">
                        {(member.firstName?.[0] || member.email[0]).toUpperCase()}
                        {(member.lastName?.[0] || '').toUpperCase()}
                      </div>
                      <div>
                        <Text className="font-medium">
                          {member.firstName && member.lastName
                            ? `${member.firstName} ${member.lastName}`
                            : member.email}
                        </Text>
                        <Text className="text-xs text-gray-500">{member.email}</Text>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge color={getRoleBadgeColor(member.role)}>{member.role}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge color={member.isActive ? 'emerald' : 'gray'}>
                      {member.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Text>
                      {member.lastLoginAt
                        ? new Date(member.lastLoginAt).toLocaleDateString()
                        : 'Never'}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <Text>{new Date(member.createdAt).toLocaleDateString()}</Text>
                  </TableCell>
                  {isAdmin && (
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setEditingMember(member)}
                          className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                          title="Edit"
                        >
                          <PencilIcon className="h-4 w-4 text-gray-500" />
                        </button>
                        <button
                          onClick={() => handleToggleActive(member.id, member.isActive)}
                          className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                          title={member.isActive ? 'Deactivate' : 'Activate'}
                          disabled={member.id === user?.id}
                        >
                          <Badge
                            color={member.isActive ? 'amber' : 'emerald'}
                            className="cursor-pointer"
                          >
                            {member.isActive ? 'Deactivate' : 'Activate'}
                          </Badge>
                        </button>
                        <button
                          onClick={() => handleDelete(member.id)}
                          className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                          title="Remove"
                          disabled={member.id === user?.id}
                        >
                          <TrashIcon className="h-4 w-4 text-red-500" />
                        </button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Role Permissions Info */}
      <Card>
        <Title>Role Permissions</Title>
        <div className="mt-4 space-y-4">
          <div className="flex items-start gap-4">
            <Badge color="red">Admin</Badge>
            <Text className="text-sm">
              Full access to all features including user management, settings, and all dashboards.
            </Text>
          </div>
          <div className="flex items-start gap-4">
            <Badge color="blue">Editor</Badge>
            <Text className="text-sm">
              Can create and edit dashboards, manage datasets, and create reports.
            </Text>
          </div>
          <div className="flex items-start gap-4">
            <Badge color="gray">Viewer</Badge>
            <Text className="text-sm">
              View-only access to dashboards shared with them. Cannot edit or create content.
            </Text>
          </div>
        </div>
      </Card>

      {/* Invite Modal */}
      {showInviteModal && (
        <InviteMemberModal
          onClose={() => setShowInviteModal(false)}
          onInvited={() => {
            setShowInviteModal(false);
            fetchTeamMembers();
          }}
        />
      )}

      {/* Edit Member Modal */}
      {editingMember && (
        <EditMemberModal
          member={editingMember}
          onClose={() => setEditingMember(null)}
          onUpdated={() => {
            setEditingMember(null);
            fetchTeamMembers();
          }}
        />
      )}
    </div>
  );
}

function InviteMemberModal({
  onClose,
  onInvited,
}: {
  onClose: () => void;
  onInvited: () => void;
}) {
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('viewer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch('/api/v1/users', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          firstName,
          lastName,
          password,
          role,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error?.message || 'Failed to invite member');
      }

      onInvited();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <Card className="w-full max-w-md">
        <Title>Invite Team Member</Title>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                First Name
              </label>
              <TextInput
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="John"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Last Name
              </label>
              <TextInput
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Doe"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Email
            </label>
            <TextInput
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="john@company.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Temporary Password
            </label>
            <TextInput
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 characters"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Role
            </label>
            <Select value={role} onValueChange={setRole}>
              <SelectItem value="viewer">Viewer</SelectItem>
              <SelectItem value="editor">Editor</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </Select>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={onClose} type="button">
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Invite Member
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

function EditMemberModal({
  member,
  onClose,
  onUpdated,
}: {
  member: TeamMember;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const [firstName, setFirstName] = useState(member.firstName || '');
  const [lastName, setLastName] = useState(member.lastName || '');
  const [role, setRole] = useState(member.role);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`/api/v1/users/${member.id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          firstName,
          lastName,
          role,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error?.message || 'Failed to update member');
      }

      onUpdated();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <Card className="w-full max-w-md">
        <Title>Edit Team Member</Title>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Email
            </label>
            <TextInput value={member.email} disabled />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                First Name
              </label>
              <TextInput
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="John"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Last Name
              </label>
              <TextInput
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Doe"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Role
            </label>
            <Select value={role} onValueChange={setRole}>
              <SelectItem value="viewer">Viewer</SelectItem>
              <SelectItem value="editor">Editor</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </Select>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={onClose} type="button">
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Save Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
