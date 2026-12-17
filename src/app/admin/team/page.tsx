'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck, UserPlus, KeyRound, CheckCircle2, AlertCircle, Loader2,
  Lock, Mail, Phone, User, X, Shield, RefreshCw
} from 'lucide-react';

interface TeamMember {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'admin' | 'super_admin';
  roleName: string;
  permissions: string[];
  status: 'active' | 'suspended';
  createdAt: string;
}

const ALL_PERMISSIONS = [
  { id: 'all', label: 'Super Access (All Permissions)', desc: 'Full unrestricted governance across all modules' },
  { id: 'manage_users', label: 'User CRM & Moderation', desc: 'View, edit, suspend buyers and profiles' },
  { id: 'manage_vendors', label: 'Vendor Directory & Verification', desc: 'Approve, verify, and moderate vendors' },
  { id: 'manage_listings', label: 'Listings & Catalog CRUD', desc: 'Create, update, and archive marketplace listings' },
  { id: 'manage_bookings', label: 'Bookings & Event Orders', desc: 'Confirm, reject, and adjust bookings' },
  { id: 'manage_orders', label: 'Product Purchases & Dispatch', desc: 'Update order fulfillment and dispatch details' },
  { id: 'manage_rentals', label: 'Equipment & Wardrobe Rentals', desc: 'Track pickup, returns, and security deposits' },
  { id: 'manage_quotes', label: 'Custom Quotations', desc: 'Negotiate and issue bespoke quotes' },
  { id: 'manage_finances', label: 'Invoices, Payments & Ledgers', desc: 'Verify transactions, approve refunds, adjust invoices' },
  { id: 'manage_support', label: 'Support CRM & Inquiries', desc: 'Resolve helpline tickets and customer inquiries' },
  { id: 'manage_content', label: 'Platform Settings & CMS', desc: 'Update announcements, helpline contacts, and copy' },
  { id: 'manage_team', label: 'Admin Team Governance', desc: 'Create and assign staff privileges (Super Admin only)' },
  { id: 'view_audit_logs', label: 'Audit Trail & Compliance', desc: 'Access platform security logs and action logs' },
];

export default function AdminTeamPage() {
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<string | null>(null);

  // New Admin Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [roleNameInput, setRoleNameInput] = useState('Platform Moderator');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(['manage_listings', 'manage_support']);
  const [saving, setSaving] = useState(false);

  const fetchTeam = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin?view=team');
      const json = await res.json();
      if (json.success && json.team) {
        setTeam(json.team);
      }
    } catch (err) {
      console.error('Failed to load admin team:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTeam();
  }, [fetchTeam]);

  const openCreateModal = () => {
    setEditingMember(null);
    setNameInput('');
    setEmailInput('');
    setPasswordInput('');
    setRoleNameInput('Platform Moderator');
    setSelectedPermissions(['manage_listings', 'manage_support']);
    setIsModalOpen(true);
  };

  const openEditModal = (member: TeamMember) => {
    setEditingMember(member);
    setNameInput(member.name);
    setEmailInput(member.email);
    setPasswordInput('');
    setRoleNameInput(member.roleName || 'Administrator');
    setSelectedPermissions(member.permissions || ['all']);
    setIsModalOpen(true);
  };

  const togglePermission = (permId: string) => {
    if (permId === 'all') {
      setSelectedPermissions((prev) => (prev.includes('all') ? [] : ['all']));
      return;
    }
    setSelectedPermissions((prev) => {
      const filtered = prev.filter((p) => p !== 'all');
      if (filtered.includes(permId)) {
        return filtered.filter((p) => p !== permId);
      } else {
        return [...filtered, permId];
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setErrorFeedback(null);

      const payload: any = {
        action: 'save_admin_team_member',
        roleName: roleNameInput,
        permissions: selectedPermissions,
      };

      if (editingMember) {
        payload.userId = editingMember.id;
      } else {
        payload.newName = nameInput;
        payload.newEmail = emailInput;
        payload.newPassword = passwordInput;
      }

      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (json.success) {
        setFeedback(json.message || 'Administrator saved successfully');
        setTimeout(() => setFeedback(null), 3500);
        setIsModalOpen(false);
        fetchTeam();
      } else {
        setErrorFeedback(json.error || 'Failed to save admin user');
      }
    } catch (err: any) {
      setErrorFeedback(err.message);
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
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#1F2933]">
              Admin Team & Role Governance
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#065F46] text-white px-2 py-0.5 rounded-full">
              Super Admin Authority
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#667085] mt-1">
            Assign granular operational scopes, register staff accounts, and safeguard marketplace governance.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#065F46] hover:bg-[#044E39] text-white rounded-xl text-xs font-bold transition-all shadow-xs"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Staff Administrator</span>
        </button>
      </div>

      {/* Feedback alerts */}
      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {errorFeedback && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorFeedback}</span>
        </div>
      )}

      {/* Team Table */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="w-6 h-6 text-[#065F46] animate-spin" />
            <p className="text-xs text-gray-500">Loading admin roster...</p>
          </div>
        ) : team.length === 0 ? (
          <div className="p-12 text-center">
            <Shield className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700">No admin members found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-700">
              <thead className="bg-[#FAF9F6] text-gray-600 font-semibold uppercase text-[10px] tracking-wider border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Administrator</th>
                  <th className="px-4 py-3">Role Designation</th>
                  <th className="px-4 py-3">Active Permissions</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {team.map((member) => (
                  <tr key={member.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-bold text-gray-900 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-gray-400" />
                        <span>{member.name}</span>
                      </div>
                      <div className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                        <Mail className="w-3 h-3 text-gray-400" />
                        <span>{member.email}</span>
                      </div>
                      <p className="text-[10px] text-gray-400 font-mono mt-0.5">ID: {member.id}</p>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="font-semibold text-gray-900">{member.roleName}</div>
                      <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        member.role === 'super_admin'
                          ? 'bg-[#065F46] text-white'
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {member.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 align-top max-w-sm">
                      <div className="flex flex-wrap gap-1">
                        {member.permissions.includes('all') ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            Full Unrestricted Access (All)
                          </span>
                        ) : (
                          member.permissions.map((p) => (
                            <span key={p} className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 text-[10px] font-medium">
                              {p.replace('manage_', '')}
                            </span>
                          ))
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        member.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        {member.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 align-top text-right">
                      <button
                        onClick={() => openEditModal(member)}
                        className="px-3 py-1.5 border border-gray-300 hover:border-gray-400 text-gray-800 bg-white rounded-md text-xs font-semibold transition-colors"
                      >
                        Edit Scopes
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Admin Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-gray-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-[#FAF9F6]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#065F46]" />
                <h3 className="font-serif font-bold text-lg text-gray-900">
                  {editingMember ? `Edit Permissions: ${editingMember.name}` : 'Register New Staff Administrator'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
                {!editingMember && (
                  <>
                    <div>
                      <label className="font-bold text-gray-700 block mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Asad Siddiqui"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-gray-700 block mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        placeholder="e.g. asad@mehfilo.com"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-gray-700 block mb-1">Temporary Password</label>
                      <input
                        type="password"
                        required
                        placeholder="Min 6 characters"
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="font-bold text-gray-700 block mb-1">Role Title / Designation</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Senior Vendor Manager, Operations Lead"
                    value={roleNameInput}
                    onChange={(e) => setRoleNameInput(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                  />
                </div>

                <div>
                  <label className="font-bold text-gray-700 block mb-1.5">Assigned Granular Scopes:</label>
                  <div className="space-y-2 border border-gray-200 rounded-xl p-3 bg-gray-50/50 max-h-56 overflow-y-auto">
                    {ALL_PERMISSIONS.map((perm) => (
                      <label
                        key={perm.id}
                        className="flex items-start gap-2.5 p-1.5 rounded-lg hover:bg-white cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={selectedPermissions.includes('all') ? true : selectedPermissions.includes(perm.id)}
                          onChange={() => togglePermission(perm.id)}
                          className="w-4 h-4 text-[#065F46] border-gray-300 rounded focus:ring-[#065F46] mt-0.5"
                        />
                        <div>
                          <p className="font-bold text-gray-900">{perm.label}</p>
                          <p className="text-[11px] text-gray-500">{perm.desc}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-[#FAF9F6] border-t border-gray-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#065F46] hover:bg-[#044E39] text-white rounded-lg text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingMember ? 'Save Permissions' : 'Create Staff Member'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
