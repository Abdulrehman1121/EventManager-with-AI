'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import {
  Settings, Save, CheckCircle2, AlertCircle, Loader2, Phone, Mail,
  Megaphone, DollarSign, Globe, Shield, RefreshCw
} from 'lucide-react';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({
    announcement_banner: '',
    announcement_active: 'true',
    helpline_phone: '',
    helpline_whatsapp: '',
    support_email: '',
    platform_commission_rate: '5',
    hero_headline: '',
    hero_subhead: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'general' | 'communications' | 'economics' | 'content'>('general');

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin?view=content');
      const json = await res.json();
      if (json.success && json.settings) {
        setSettings((prev) => ({ ...prev, ...json.settings }));
      }
    } catch (err) {
      console.error('Failed to load settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleChange = (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_content',
          settings,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedback('Platform settings and configurations saved successfully.');
        setTimeout(() => setFeedback(null), 3500);
      }
    } catch (err) {
      console.error('Failed to save settings:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#1F2933]">
              Platform Configuration & Settings
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#065F46] text-white px-2 py-0.5 rounded-full">
              Live Governance
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#667085] mt-1">
            Global announcement ribbons, commission parameters, customer helplines, and portal messaging.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchSettings}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 bg-white hover:bg-gray-50"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Reload Settings</span>
        </button>
      </div>

      {/* Feedback Alert */}
      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Settings Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 text-xs font-semibold overflow-x-auto">
        <button
          onClick={() => setActiveTab('general')}
          className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors ${
            activeTab === 'general'
              ? 'border-[#065F46] text-[#065F46]'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>General & Announcements</span>
        </button>

        <button
          onClick={() => setActiveTab('communications')}
          className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors ${
            activeTab === 'communications'
              ? 'border-[#065F46] text-[#065F46]'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          <Phone className="w-3.5 h-3.5" />
          <span>Helpline & Communications</span>
        </button>

        <button
          onClick={() => setActiveTab('economics')}
          className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors ${
            activeTab === 'economics'
              ? 'border-[#065F46] text-[#065F46]'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          <DollarSign className="w-3.5 h-3.5" />
          <span>Marketplace Economics</span>
        </button>

        <button
          onClick={() => setActiveTab('content')}
          className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors ${
            activeTab === 'content'
              ? 'border-[#065F46] text-[#065F46]'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          <Megaphone className="w-3.5 h-3.5" />
          <span>Homepage Copy</span>
        </button>
      </div>

      {loading ? (
        <div className="p-12 bg-white rounded-xl border border-gray-200 flex flex-col items-center justify-center space-y-2">
          <Loader2 className="w-6 h-6 text-[#065F46] animate-spin" />
          <p className="text-xs text-gray-500">Loading settings...</p>
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          {/* TAB 1: GENERAL & ANNOUNCEMENTS */}
          {activeTab === 'general' && (
            <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-xs space-y-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 border-b pb-2">
                Announcement Ribbon
              </h2>

              <div>
                <label className="text-xs font-bold text-gray-700">Announcement Banner Text</label>
                <p className="text-[11px] text-gray-500 mb-1.5">
                  Top notification ticker visible to buyers and vendors across all pages.
                </p>
                <input
                  type="text"
                  value={settings.announcement_banner || ''}
                  onChange={(e) => handleChange('announcement_banner', e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="announcement_active"
                  checked={settings.announcement_active === 'true'}
                  onChange={(e) => handleChange('announcement_active', e.target.checked ? 'true' : 'false')}
                  className="w-4 h-4 text-[#065F46] border-gray-300 rounded focus:ring-[#065F46]"
                />
                <label htmlFor="announcement_active" className="text-xs font-semibold text-gray-800">
                  Enable Announcement Banner on Public Marketplace
                </label>
              </div>
            </div>
          )}

          {/* TAB 2: COMMUNICATIONS */}
          {activeTab === 'communications' && (
            <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-xs space-y-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 border-b pb-2">
                Helplines & Customer Care
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-700">Official Helpline Phone</label>
                  <p className="text-[11px] text-gray-500 mb-1.5">Displayed on footer and contact portals.</p>
                  <input
                    type="text"
                    value={settings.helpline_phone || ''}
                    onChange={(e) => handleChange('helpline_phone', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700">Official WhatsApp Concierge</label>
                  <p className="text-[11px] text-gray-500 mb-1.5">International format without symbols (e.g. 923129998877).</p>
                  <input
                    type="text"
                    value={settings.helpline_whatsapp || ''}
                    onChange={(e) => handleChange('helpline_whatsapp', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-gray-700">Official Support Email</label>
                  <p className="text-[11px] text-gray-500 mb-1.5">Inquiry routing and system dispatch sender.</p>
                  <input
                    type="email"
                    value={settings.support_email || ''}
                    onChange={(e) => handleChange('support_email', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ECONOMICS */}
          {activeTab === 'economics' && (
            <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-xs space-y-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 border-b pb-2">
                Commission & Financial Rules
              </h2>

              <div className="max-w-md">
                <label className="text-xs font-bold text-gray-700">Default Platform Commission Rate (%)</label>
                <p className="text-[11px] text-gray-500 mb-1.5">
                  Calculated against completed bookings, verified purchases, and active rentals.
                </p>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="50"
                    step="0.5"
                    value={settings.platform_commission_rate || '5'}
                    onChange={(e) => handleChange('platform_commission_rate', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46] pr-8"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 font-bold">%</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: HOMEPAGE COPY */}
          {activeTab === 'content' && (
            <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-xs space-y-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 border-b pb-2">
                Homepage Hero Typography
              </h2>

              <div>
                <label className="text-xs font-bold text-gray-700">Hero Main Headline</label>
                <input
                  type="text"
                  value={settings.hero_headline || ''}
                  onChange={(e) => handleChange('hero_headline', e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46] mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700">Hero Subheadline</label>
                <textarea
                  rows={3}
                  value={settings.hero_subhead || ''}
                  onChange={(e) => handleChange('hero_subhead', e.target.value)}
                  className="w-full p-3 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46] mt-1"
                />
              </div>
            </div>
          )}

          {/* Save Button */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-[#065F46] hover:bg-[#044E39] text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-2 disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
