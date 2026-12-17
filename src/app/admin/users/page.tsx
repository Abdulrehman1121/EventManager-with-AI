'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { formatPKR } from '@/lib/format';
import {
  Users,
  Search,
  Filter,
  Plus,
  RefreshCw,
  MoreVertical,
  ShieldCheck,
  UserX,
  UserCheck,
  Edit,
  ExternalLink,
  ShoppingBag,
  Calendar,
  AlertCircle,
  CheckCircle2,
  X,
  Loader2,
} from 'lucide-react';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Edit / Create Modals
  const [editUser, setEditUser] = useState<any | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'customer',
    city: 'Karachi',
    password: '',
  });
  const [saving, setSaving] = useState(false);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set('view', 'users');
      if (searchQuery) params.set('q', searchQuery);
      if (roleFilter !== 'all') params.set('role', roleFilter);
      if (statusFilter !== 'all') params.set('status', statusFilter);

      const res = await fetch(`/api/admin?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setUsers(json.users || []);
      }
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchUsers();
  };

  const handleToggleSuspend = async (userId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'suspended' ? 'active' : 'suspended';
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'suspend_user',
          targetUserId: userId,
          status: newStatus,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback(data.message);
        setTimeout(() => setFeedback(null), 3500);
        fetchUsers();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_user',
          targetUserId: editUser.id,
          name: editUser.name,
          phone: editUser.phone,
          city: editUser.city,
          role: editUser.role,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback('User updated successfully');
        setEditUser(null);
        setTimeout(() => setFeedback(null), 3500);
        fetchUsers();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_user',
          ...createForm,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback('User created successfully');
        setShowCreateModal(false);
        setCreateForm({ name: '', email: '', phone: '', role: 'customer', city: 'Karachi', password: '' });
        setTimeout(() => setFeedback(null), 3500);
        fetchUsers();
      } else {
        alert(data.error || 'Failed to create user');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold font-serif text-[#1F2933]">All Users &amp; Customer CRM</h1>
            <span className="text-xs bg-[#065F46]/10 text-[#065F46] px-2.5 py-0.5 rounded-full font-bold">
              {users.length} Persisted Records
            </span>
          </div>
          <p className="text-xs text-[#667085] mt-1">
            Complete database directory of registered customers, vendors, and administrators.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchUsers}
            className="p-2 rounded-xl border border-[#E5E2D9] text-[#1F2933] hover:bg-white bg-[#FAF9F6] transition shadow-2xs"
            title="Refresh Users"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#065F46]' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="btn-primary text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create User</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{feedback}</span>
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl p-4 border border-[#E5E2D9] shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="w-full pl-9 pr-4 py-2 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl text-xs text-[#1F2933] outline-none focus:border-[#065F46] focus:bg-white transition"
          />
          <Search className="w-4 h-4 text-[#667085] absolute left-3 top-2.5" />
        </form>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          {/* Role Filter */}
          <div className="flex items-center gap-1 text-xs">
            <span className="text-[#667085] text-[11px] font-semibold">Role:</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="select-sm"
            >
              <option value="all">All Roles</option>
              <option value="customer">Customers</option>
              <option value="vendor">Vendors</option>
              <option value="admin">Admins</option>
              <option value="super_admin">Super Admins</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1 text-xs">
            <span className="text-[#667085] text-[11px] font-semibold">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="select-sm"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-3xl border border-[#E5E2D9] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF9F6] border-b border-[#E5E2D9] text-[#667085] uppercase tracking-wider text-[10px] font-bold">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Contact Info</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Activity (Spend)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Joined Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F1EB]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#667085]">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#065F46]" />
                    <p className="mt-2 text-xs">Loading user records...</p>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#667085]">
                    No users found matching your filters.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSuspended = u.status === 'suspended';
                  const isSuper = u.role === 'super_admin';
                  return (
                    <tr key={u.id} className="hover:bg-[#FAF9F6]/60 transition">
                      {/* Name & ID */}
                      <td className="py-3 px-4">
                        <Link
                          href={`/admin/users/${u.id}`}
                          className="font-bold text-[#1F2933] hover:text-[#065F46] block text-xs"
                        >
                          {u.name}
                        </Link>
                        <span className="text-[10px] text-[#A0AEC0] block">{u.id}</span>
                      </td>

                      {/* Contact */}
                      <td className="py-3 px-4">
                        <span className="block text-[#1F2933] font-medium">{u.email}</span>
                        <span className="text-[11px] text-[#667085]">{u.phone || 'No phone'} • {u.city}</span>
                      </td>

                      {/* Role */}
                      <td className="py-3 px-4">
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full inline-block ${
                          isSuper
                            ? 'bg-[#065F46] text-white'
                            : u.role === 'admin'
                            ? 'bg-purple-100 text-purple-800'
                            : u.role === 'vendor'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {u.role.replace('_', ' ')}
                        </span>
                      </td>

                      {/* Spend & Counts */}
                      <td className="py-3 px-4">
                        <span className="font-bold text-[#1F2933] font-serif block">
                          {formatPKR(u.totalSpend || 0)}
                        </span>
                        <span className="text-[10px] text-[#667085]">
                          {u.bookingCount || 0} bookings • {u.purchaseCount || 0} orders
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block ${
                          isSuspended
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {isSuspended ? 'Suspended' : 'Active'}
                        </span>
                      </td>

                      {/* Joined Date */}
                      <td className="py-3 px-4 text-[#667085] text-[11px]">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/admin/users/${u.id}`}
                            className="px-2.5 py-1 rounded-lg border border-[#E5E2D9] text-[#1F2933] hover:bg-[#FAF9F6] text-xs font-semibold flex items-center gap-1"
                            title="360° Profile"
                          >
                            <span>Profile</span>
                            <ExternalLink className="w-3 h-3 text-[#667085]" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => setEditUser({ ...u })}
                            className="p-1.5 rounded-lg border border-[#E5E2D9] text-[#667085] hover:text-[#1F2933] hover:bg-[#FAF9F6]"
                            title="Edit User"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          {!isSuper && (
                            <button
                              type="button"
                              onClick={() => handleToggleSuspend(u.id, u.status)}
                              className={`p-1.5 rounded-lg border transition ${
                                isSuspended
                                  ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                                  : 'border-rose-200 text-rose-600 hover:bg-rose-50'
                              }`}
                              title={isSuspended ? 'Reactivate Account' : 'Suspend Account'}
                            >
                              {isSuspended ? <UserCheck className="w-3.5 h-3.5" /> : <UserX className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: EDIT USER */}
      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-[#E5E2D9] shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#F3F1EB] pb-3">
              <h3 className="text-base font-bold text-[#1F2933] font-serif">Edit User: {editUser.name}</h3>
              <button onClick={() => setEditUser(null)} className="text-[#667085] hover:text-[#1F2933]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-[#667085] uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={editUser.name}
                  onChange={(e) => setEditUser({ ...editUser, name: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5E2D9] rounded-xl outline-none focus:border-[#065F46]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#667085] uppercase tracking-wider mb-1">
                  Pakistani Phone Number
                </label>
                <input
                  type="tel"
                  value={editUser.phone || ''}
                  onChange={(e) => setEditUser({ ...editUser, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5E2D9] rounded-xl outline-none focus:border-[#065F46]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#667085] uppercase tracking-wider mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={editUser.city || 'Karachi'}
                  onChange={(e) => setEditUser({ ...editUser, city: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5E2D9] rounded-xl outline-none focus:border-[#065F46]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#667085] uppercase tracking-wider mb-1">
                  Account Role
                </label>
                <select
                  value={editUser.role}
                  onChange={(e) => setEditUser({ ...editUser, role: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5E2D9] rounded-xl outline-none focus:border-[#065F46]"
                >
                  <option value="customer">Customer</option>
                  <option value="vendor">Vendor</option>
                  <option value="admin">Administrator</option>
                  <option value="super_admin">Super Administrator</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditUser(null)}
                  className="px-4 py-2 rounded-xl border border-[#E5E2D9] text-[#1F2933] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary px-5 py-2 rounded-xl font-bold flex items-center gap-1.5"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE USER */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-[#E5E2D9] shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#F3F1EB] pb-3">
              <h3 className="text-base font-bold text-[#1F2933] font-serif">Create New Account</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-[#667085] hover:text-[#1F2933]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-[#667085] uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Tariq Mehmood"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5E2D9] rounded-xl outline-none focus:border-[#065F46]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#667085] uppercase tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5E2D9] rounded-xl outline-none focus:border-[#065F46]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#667085] uppercase tracking-wider mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  placeholder="0300 1234567"
                  value={createForm.phone}
                  onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5E2D9] rounded-xl outline-none focus:border-[#065F46]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#667085] uppercase tracking-wider mb-1">
                    Role
                  </label>
                  <select
                    value={createForm.role}
                    onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E5E2D9] rounded-xl outline-none focus:border-[#065F46]"
                  >
                    <option value="customer">Customer</option>
                    <option value="vendor">Vendor</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#667085] uppercase tracking-wider mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={createForm.city}
                    onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E5E2D9] rounded-xl outline-none focus:border-[#065F46]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#667085] uppercase tracking-wider mb-1">
                  Initial Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="Min 6 characters"
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5E2D9] rounded-xl outline-none focus:border-[#065F46]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#E5E2D9] text-[#1F2933] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary px-5 py-2 rounded-xl font-bold flex items-center gap-1.5"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>Create Account</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
