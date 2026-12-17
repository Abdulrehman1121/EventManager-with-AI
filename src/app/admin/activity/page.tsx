'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity, Search, Filter, RefreshCw, Loader2, History, Shield,
  User, CheckCircle2, AlertTriangle, FileText, Database, Clock
} from 'lucide-react';

interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  ipAddress?: string;
  createdAt: string;
}

function getActionColor(action: string) {
  if (action.includes('CREATE')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (action.includes('VERIF') || action.includes('APPROVED')) return 'bg-blue-50 text-blue-700 border-blue-200';
  if (action.includes('SUSPEND') || action.includes('ARCHIVE') || action.includes('DELETE')) return 'bg-rose-50 text-rose-700 border-rose-200';
  if (action.includes('UPDATE')) return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-gray-100 text-gray-700 border-gray-200';
}

export default function AdminActivityPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin?view=audit_logs');
      const json = await res.json();
      if (json.success && json.logs) {
        setLogs(json.logs);
      }
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const uniqueActions = Array.from(new Set(logs.map((l) => l.action))).filter(Boolean);

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.userName.toLowerCase().includes(search.toLowerCase()) ||
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.details.toLowerCase().includes(search.toLowerCase()) ||
      log.targetId.toLowerCase().includes(search.toLowerCase());

    const matchesAction = actionFilter === 'all' || log.action === actionFilter;
    return matchesSearch && matchesAction;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#1F2933]">
              Live Activity & Audit Logs
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#065F46] text-white px-2 py-0.5 rounded-full">
              Immutable Trail
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#667085] mt-1">
            Persisted ledger of administrative decisions, verifications, status modifications, and security events.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 bg-white hover:bg-gray-50 shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Feed</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by actor, action, target..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-gray-500" />
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]"
          >
            <option value="all">All Action Types ({logs.length})</option>
            {uniqueActions.map((act) => (
              <option key={act} value={act}>{act}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Logs Table / Stream */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="w-6 h-6 text-[#065F46] animate-spin" />
            <p className="text-xs text-gray-500">Querying platform audit ledger...</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center">
            <History className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700">No audit records found</p>
            <p className="text-xs text-gray-400 mt-1">Actions performed by administrators will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-700">
              <thead className="bg-[#FAF9F6] text-gray-600 font-semibold uppercase text-[10px] tracking-wider border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Administrator</th>
                  <th className="px-4 py-3">Action Type</th>
                  <th className="px-4 py-3">Target Entity</th>
                  <th className="px-4 py-3">Event Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-sans">
                {filteredLogs.map((log) => {
                  const colorClass = getActionColor(log.action);
                  return (
                    <tr key={log.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="px-4 py-3 align-top whitespace-nowrap text-gray-500">
                        <div className="font-mono text-[11px] text-gray-900">
                          {new Date(log.createdAt).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </div>
                        <div className="text-[10px] text-gray-400 font-mono">
                          {new Date(log.createdAt).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </div>
                      </td>

                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        <div className="font-semibold text-gray-900 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-gray-400" />
                          <span>{log.userName || 'System Engine'}</span>
                        </div>
                        <div className="text-[10px] text-gray-400 font-mono mt-0.5">
                          ID: {log.userId}
                        </div>
                      </td>

                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${colorClass}`}>
                          {log.action}
                        </span>
                      </td>

                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        <div className="font-semibold text-gray-800 capitalize">
                          {log.targetType}
                        </div>
                        <div className="text-[10px] text-gray-400 font-mono">
                          {log.targetId}
                        </div>
                      </td>

                      <td className="px-4 py-3 align-top max-w-md">
                        <p className="text-gray-800 font-normal leading-relaxed break-words">
                          {log.details}
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
