'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { formatPKR } from '@/lib/format';
import {
  Database,
  Play,
  RotateCw,
  Plus,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ExternalLink,
  ShieldCheck,
  Building2,
  FileCheck2,
  Layers,
  Search,
  ChevronRight,
  Filter,
  Check,
  X,
  Eye,
  ArrowUpRight,
  Sparkles,
  RefreshCw,
  Globe,
  Radio,
  FileText,
  Clock,
  Tag,
  CheckCircle,
  AlertCircle,
  Activity,
  Layers2,
} from 'lucide-react';
import CategoryIcon from '@/components/CategoryIcon';

export default function DataAcquisitionPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'sources' | 'jobs' | 'review' | 'published' | 'quality' | 'coverage'>('overview');
  const [loading, setLoading] = useState(true);
  const [runningPilot, setRunningPilot] = useState(false);
  const [runningLiveCrawl, setRunningLiveCrawl] = useState(false);
  const [runningRefresh, setRunningRefresh] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [stats, setStats] = useState<any>({});
  const [sources, setSources] = useState<any[]>([]);
  const [liveTargets, setLiveTargets] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [queue, setQueue] = useState<any[]>([]);
  const [published, setPublished] = useState<any[]>([]);
  const [coverage, setCoverage] = useState<any[]>([]);
  const [qualityAudit, setQualityAudit] = useState<any>(null);
  const [quality, setQuality] = useState<any>({ duplicates: [], stalePrices: [], refreshHistory: [] });

  // Modals & Drawers
  const [inspectItem, setInspectItem] = useState<any | null>(null);
  const [showAddSource, setShowAddSource] = useState(false);
  const [newSource, setNewSource] = useState({
    name: '',
    domain: '',
    sourceType: 'vendor_website',
    permissionBasis: 'direct_authorization',
    allowedPaths: '["/"]',
    crawlFrequency: 'weekly',
    rateLimit: '1.0',
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      let viewParam = activeTab === 'review' ? 'review_queue' : activeTab;
      if (activeTab === 'coverage') viewParam = 'category_coverage';

      const res = await fetch(`/api/admin/data-acquisition?view=${viewParam}`);
      const data = await res.json();
      if (data.success) {
        if (data.stats) setStats(data.stats);
        if (data.sources) setSources(data.sources);
        if (data.livePublicTargets) setLiveTargets(data.livePublicTargets);
        if (data.jobs) setJobs(data.jobs);
        if (data.logs) setLogs(data.logs);
        if (data.queue) setQueue(data.queue);
        if (data.published) setPublished(data.published);
        if (data.coverage) setCoverage(data.coverage);
        if (data.audit) setQualityAudit(data.audit);
        if (data.duplicates) setQuality((prev: any) => ({ ...prev, duplicates: data.duplicates, stalePrices: data.stalePrices || [], refreshHistory: data.refreshHistory || [] }));
        if (data.recentJobs && activeTab === 'overview') setJobs(data.recentJobs);
        if (data.recentQueue && activeTab === 'overview') setQueue(data.recentQueue);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: `Data load error: ${err.message}` });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handleRunLiveCrawl = async () => {
    try {
      setRunningLiveCrawl(true);
      setFeedback(null);
      const res = await fetch('/api/admin/data-acquisition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'run_live_crawl' }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({ type: 'success', message: data.message });
        fetchData();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Failed to execute live crawl' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setRunningLiveCrawl(false);
    }
  };

  const handleRunRefresh = async () => {
    try {
      setRunningRefresh(true);
      setFeedback(null);
      const res = await fetch('/api/admin/data-acquisition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'run_refresh' }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({ type: 'success', message: data.message });
        fetchData();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Failed to refresh prices' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setRunningRefresh(false);
    }
  };

  const handleRunPilot = async () => {
    try {
      setRunningPilot(true);
      setFeedback(null);
      const res = await fetch('/api/admin/data-acquisition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'run_pilot' }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({ type: 'success', message: data.message });
        fetchData();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Failed to execute pilot' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setRunningPilot(false);
    }
  };

  const handleReviewAction = async (reviewId: string, decision: 'approved' | 'rejected' | 'needs_vendor_verification') => {
    try {
      const res = await fetch('/api/admin/data-acquisition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'review_record', reviewId, decision }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({ type: 'success', message: `Record marked as ${decision}` });
        if (inspectItem && inspectItem.id === reviewId) {
          setInspectItem(null);
        }
        fetchData();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Failed to update review status' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handlePublishListing = async (productId: string) => {
    try {
      const res = await fetch('/api/admin/data-acquisition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'publish_record', productId }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({ type: 'success', message: `Listing published successfully (ID: ${data.listingId})` });
        if (inspectItem) setInspectItem(null);
        fetchData();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Failed to publish listing' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleCreateSource = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/data-acquisition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_source', ...newSource }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({ type: 'success', message: 'Authorized data source created' });
        setShowAddSource(false);
        setNewSource({
          name: '',
          domain: '',
          sourceType: 'vendor_website',
          permissionBasis: 'direct_authorization',
          allowedPaths: '["/"]',
          crawlFrequency: 'weekly',
          rateLimit: '1.0',
        });
        fetchData();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Failed to create source' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. HEADER & ACTION BAR                                        */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E5E2D9] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold tracking-wide uppercase">
              Engine V13.1 Live
            </span>
            <span className="text-xs text-[#667085]">• Pakistan Event Industry Scraper &amp; Catalog</span>
          </div>
          <h1 className="text-2xl font-bold font-serif text-[#1F2933] mt-1">Data Acquisition &amp; Catalog Control Center</h1>
          <p className="text-xs text-[#667085] mt-0.5">
            Real-world supplier discovery, live network feeds, 21-category taxonomy staging, and verified publication.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="p-2.5 rounded-xl border border-[#E5E2D9] text-[#667085] hover:text-[#1F2933] hover:bg-[#FAF9F6] transition"
            title="Refresh Data"
          >
            <RotateCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setShowAddSource(true)}
            className="px-3.5 py-2.5 rounded-xl border border-[#E5E2D9] text-xs font-semibold text-[#1F2933] hover:bg-[#FAF9F6] transition flex items-center gap-1.5 shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5 text-[#065F46]" />
            <span>Add Source</span>
          </button>

          <button
            type="button"
            onClick={handleRunRefresh}
            disabled={runningRefresh}
            className="px-3.5 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 text-xs font-bold transition flex items-center gap-1.5 shadow-2xs disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${runningRefresh ? 'animate-spin' : ''}`} />
            <span>{runningRefresh ? 'Auditing...' : 'Audit & Refresh Prices'}</span>
          </button>

          <button
            type="button"
            onClick={handleRunLiveCrawl}
            disabled={runningLiveCrawl}
            className="px-4 py-2.5 rounded-xl bg-[#065F46] hover:bg-[#044E39] text-white text-xs font-bold transition flex items-center gap-2 shadow-sm disabled:opacity-50"
          >
            <Play className={`w-3.5 h-3.5 ${runningLiveCrawl ? 'animate-spin' : 'fill-current'}`} />
            <span>{runningLiveCrawl ? 'Connecting Live Network...' : 'Run Live Network Ingestion'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center justify-between gap-3 animate-in fade-in ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="font-semibold">{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-gray-400 hover:text-gray-600">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 2. STATS OVERVIEW CARDS                                       */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085] block">Authorized Sources</span>
          <span className="text-xl font-bold font-serif text-[#1F2933] mt-1 block">{stats.totalSources || 0}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085] block">Active Jobs</span>
          <span className="text-xl font-bold font-serif text-[#065F46] mt-1 block">{stats.activeJobs || 0}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085] block">Discovered Biz</span>
          <span className="text-xl font-bold font-serif text-[#1F2933] mt-1 block">{stats.discoveredBusinesses || 0}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085] block">Discovered Prods</span>
          <span className="text-xl font-bold font-serif text-[#1F2933] mt-1 block">{stats.discoveredProducts || 0}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 block">Pending Reviews</span>
          <span className="text-xl font-bold font-serif text-amber-700 mt-1 block">{stats.pendingReviews || 0}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 block">Published Listings</span>
          <span className="text-xl font-bold font-serif text-emerald-700 mt-1 block">{stats.publishedListings || 0}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 block">Duplicate Flags</span>
          <span className="text-xl font-bold font-serif text-rose-700 mt-1 block">{stats.duplicateCandidates || 0}</span>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 3. CONSOLE NAVIGATION TABS                                    */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl p-1.5 border border-[#E5E2D9] shadow-2xs flex items-center gap-1 overflow-x-auto scrollbar-none">
        {[
          { id: 'overview', label: 'Engine Overview', icon: Database },
          { id: 'coverage', label: '21-Category Coverage', icon: Layers },
          { id: 'sources', label: 'Authorized Sources', icon: Globe, count: stats.totalSources },
          { id: 'jobs', label: 'Crawl Jobs & Logs', icon: Clock, count: stats.activeJobs },
          { id: 'review', label: 'Staging Review Queue', icon: FileCheck2, count: stats.pendingReviews },
          { id: 'published', label: 'Published Imports', icon: CheckCircle2, count: stats.publishedListings },
          { id: 'quality', label: 'Data Quality & Deduplication', icon: ShieldCheck, count: stats.duplicateCandidates },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
                isActive
                  ? 'bg-[#065F46] text-white shadow-2xs'
                  : 'text-[#667085] hover:text-[#1F2933] hover:bg-[#FAF9F6]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 4. TAB CONTENT PANELS                                         */}
      {/* ───────────────────────────────────────────────────────────── */}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold font-serif text-[#1F2933]">Real-World Acquisition Pipeline &amp; Lifecycle</h2>
                <p className="text-xs text-[#667085] mt-0.5">
                  Records transition strictly from <span className="font-semibold text-gray-800">DISCOVERED</span> &rarr;{' '}
                  <span className="font-semibold text-amber-800">SOURCE_REVIEWED</span> &rarr;{' '}
                  <span className="font-semibold text-emerald-800">VENDOR_CONFIRMED (PUBLISHED)</span>.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="flex items-center gap-1.5 text-emerald-700 font-bold bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                  <ShieldCheck className="w-4 h-4" />
                  SSRF &amp; Robots.txt Hardened
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#065F46]">
                  <Globe className="w-4 h-4" />
                  <span>1. Live Ingestion</span>
                </div>
                <p className="text-[11px] text-[#667085]">
                  Fetches public catalogs, vendor domains, and partner JSON feeds over HTTP with real bytes downloaded and HTTP 200 telemetry.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
                  <FileCheck2 className="w-4 h-4" />
                  <span>2. Super Admin Staging</span>
                </div>
                <p className="text-[11px] text-[#667085]">
                  Discovered items remain non-bookable in internal review. Admins inspect price evidence, duplicate warnings, and category mappings.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>3. Verified Marketplace</span>
                </div>
                <p className="text-[11px] text-[#667085]">
                  Approved and vendor-confirmed records are promoted into live marketplace inventory, complete with booking and AI Planner integration.
                </p>
              </div>
            </div>
          </div>

          {/* Recent Queue & Recent Jobs side-by-side */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F2933]">Pending Review Queue</h3>
                <button onClick={() => setActiveTab('review')} className="text-xs text-[#065F46] font-semibold hover:underline">
                  View All &rarr;
                </button>
              </div>

              <div className="divide-y divide-[#F3F1EB]">
                {queue.length === 0 ? (
                  <p className="text-xs text-[#667085] py-4 text-center">No pending items in staging review queue.</p>
                ) : (
                  queue.slice(0, 5).map((q) => (
                    <div key={q.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <span className="font-semibold text-[#1F2933] block line-clamp-1">{q.productTitle}</span>
                        <span className="text-[11px] text-[#667085]">{q.originalBusinessName} • {q.city}</span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-bold text-[#1F2933] block">
                          {q.priceOnRequest ? 'Price on Request' : formatPKR(q.listedPrice)}
                        </span>
                        <span className="text-[10px] text-emerald-700 font-semibold">{q.suggestedCategory}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F2933]">Recent Crawl Jobs</h3>
                <button onClick={() => setActiveTab('jobs')} className="text-xs text-[#065F46] font-semibold hover:underline">
                  View Logs &rarr;
                </button>
              </div>

              <div className="divide-y divide-[#F3F1EB]">
                {jobs.length === 0 ? (
                  <p className="text-xs text-[#667085] py-4 text-center">No crawl jobs executed yet.</p>
                ) : (
                  jobs.slice(0, 5).map((j) => (
                    <div key={j.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <span className="font-semibold text-[#1F2933] block">{j.sourceName}</span>
                        <span className="text-[11px] text-[#667085] font-mono">{j.id}</span>
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            j.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : j.status === 'running'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {j.status} ({j.progress}%)
                        </span>
                        <span className="text-[10px] text-gray-500 block mt-0.5">
                          {j.totalImported} imported
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: 21-CATEGORY TAXONOMY COVERAGE */}
      {activeTab === 'coverage' && (
        <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#F3F1EB] flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F2933]">Complete 21-Category Taxonomy Coverage</h3>
              <p className="text-[11px] text-[#667085]">
                Verified real-world inventory counts across all Pakistani event sectors. Honest reporting of genuine coverage and empty states.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
              Categories A through U
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F6] text-[#667085] uppercase text-[10px] tracking-wider border-b border-[#E5E2D9]">
                <tr>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Urdu Label</th>
                  <th className="py-3 px-4 text-center">Discovered Biz</th>
                  <th className="py-3 px-4 text-center">Discovered Prods</th>
                  <th className="py-3 px-4 text-center">With Prices</th>
                  <th className="py-3 px-4 text-center">With Images</th>
                  <th className="py-3 px-4 text-center">Reviewed</th>
                  <th className="py-3 px-4 text-center">Live Published</th>
                  <th className="py-3 px-4 text-center">Coverage Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F1EB]">
                {coverage.map((c) => (
                  <tr key={c.code} className="hover:bg-[#FAF9F6]">
                    <td className="py-3 px-4 font-semibold text-[#1F2933]">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
                          <CategoryIcon id={c.code} className="w-3.5 h-3.5" />
                        </div>
                        <span>{c.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#667085] font-serif">{c.nameUrdu}</td>
                    <td className="py-3 px-4 text-center font-bold text-gray-800">{c.discoveredBusinesses}</td>
                    <td className="py-3 px-4 text-center font-bold text-[#065F46]">{c.discoveredProducts}</td>
                    <td className="py-3 px-4 text-center text-gray-700">{c.withPrices}</td>
                    <td className="py-3 px-4 text-center text-gray-700">{c.withImages}</td>
                    <td className="py-3 px-4 text-center text-amber-700 font-medium">{c.sourceReviewed}</td>
                    <td className="py-3 px-4 text-center font-bold text-emerald-700">{c.publishedListings}</td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          c.publishedListings > 0
                            ? 'bg-emerald-100 text-emerald-800'
                            : c.discoveredProducts > 0
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {c.publishedListings > 0 ? 'Live Bookable' : c.discoveredProducts > 0 ? 'Staging Leads' : 'Empty Gap'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: SOURCES */}
      {activeTab === 'sources' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#F3F1EB] flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F2933]">Authorized Data Sources &amp; Partner Feeds</h3>
                <p className="text-[11px] text-[#667085]">Permitted vendor websites, association feeds, and supplier APIs</p>
              </div>
              <button
                onClick={() => setShowAddSource(true)}
                className="px-3 py-1.5 rounded-xl bg-[#065F46] text-white text-xs font-bold hover:bg-[#044E39]"
              >
                + Register New Source
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9F6] text-[#667085] uppercase text-[10px] tracking-wider border-b border-[#E5E2D9]">
                  <tr>
                    <th className="py-3 px-4">Source Name</th>
                    <th className="py-3 px-4">Domain</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Permission Basis</th>
                    <th className="py-3 px-4">Rate Limit</th>
                    <th className="py-3 px-4">Robots</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F1EB]">
                  {sources.map((s) => (
                    <tr key={s.id} className="hover:bg-[#FAF9F6]">
                      <td className="py-3 px-4 font-semibold text-[#1F2933]">{s.name}</td>
                      <td className="py-3 px-4 font-mono text-gray-600">{s.domain}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-800 text-[10px] font-bold">
                          {s.sourceType}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-emerald-800 font-medium">{s.permissionBasis}</td>
                      <td className="py-3 px-4 text-gray-600">{s.rateLimit} req/s</td>
                      <td className="py-3 px-4 text-emerald-700 font-semibold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        <span>Allowed</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Live public targets */}
          {liveTargets.length > 0 && (
            <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs p-6 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F2933]">Live Public Supplier Targets in Pakistan</h3>
              <p className="text-xs text-[#667085]">
                Directly accessible event business domains crawled over live HTTPS with robots.txt enforcement:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                {liveTargets.map((t) => (
                  <div key={t.id} className="p-3 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] text-xs space-y-1">
                    <span className="font-bold text-[#1F2933] block line-clamp-1">{t.name}</span>
                    <a href={t.url} target="_blank" rel="noreferrer" className="text-[11px] text-[#065F46] font-mono hover:underline flex items-center gap-1">
                      <span>{t.domain}</span>
                      <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                    </a>
                    <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">{t.city} • {t.categoryHint}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: JOBS & LOGS */}
      {activeTab === 'jobs' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#F3F1EB]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F2933]">Crawl Execution History</h3>
              <p className="text-[11px] text-[#667085]">Live network jobs, progress metrics, and item discovery counts</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9F6] text-[#667085] uppercase text-[10px] tracking-wider border-b border-[#E5E2D9]">
                  <tr>
                    <th className="py-3 px-4">Job ID</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Progress</th>
                    <th className="py-3 px-4">Discovered</th>
                    <th className="py-3 px-4">Imported</th>
                    <th className="py-3 px-4">Errors</th>
                    <th className="py-3 px-4">Started At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F1EB]">
                  {jobs.map((j) => (
                    <tr key={j.id} className="hover:bg-[#FAF9F6]">
                      <td className="py-3 px-4 font-mono text-[11px] text-gray-600">{j.id}</td>
                      <td className="py-3 px-4 font-semibold text-[#1F2933]">{j.sourceName}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            j.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : j.status === 'running'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {j.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#065F46]">{j.progress}%</td>
                      <td className="py-3 px-4 font-bold text-[#1F2933]">{j.totalDiscovered}</td>
                      <td className="py-3 px-4 font-bold text-emerald-700">{j.totalImported}</td>
                      <td className="py-3 px-4 text-rose-600 font-bold">{j.totalErrors}</td>
                      <td className="py-3 px-4 text-gray-500 text-[11px]">{new Date(j.createdAt).toLocaleTimeString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs p-6 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F2933]">Live Engine Logs &amp; HTTP Statuses</h3>
            <div className="bg-[#1F2933] text-emerald-400 p-4 rounded-2xl font-mono text-[11px] max-h-72 overflow-y-auto space-y-1.5 scrollbar-thin">
              {logs.length === 0 ? (
                <div className="text-gray-400">No crawl logs recorded yet.</div>
              ) : (
                logs.map((l) => (
                  <div key={l.id} className="flex items-start gap-2">
                    <span className="text-gray-400 shrink-0">[{new Date(l.createdAt).toLocaleTimeString()}]</span>
                    <span
                      className={`font-bold shrink-0 ${
                        l.level === 'error' ? 'text-rose-400' : l.level === 'warn' ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    >
                      {l.level.toUpperCase()}
                    </span>
                    <span className="text-gray-200">{l.message}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STAGING REVIEW QUEUE */}
      {activeTab === 'review' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs p-4 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F2933]">Staging Review Queue</h3>
              <p className="text-[11px] text-[#667085]">
                Discovered items pending Super Admin verification before publication.
              </p>
            </div>
            <span className="text-xs font-bold text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
              {queue.length} items awaiting evaluation
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {queue.map((item) => (
              <div key={item.id} className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs p-5 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-bold uppercase">
                        {item.suggestedCategory}
                      </span>
                      <h4 className="text-sm font-bold font-serif text-[#1F2933] mt-1">{item.productTitle}</h4>
                      <p className="text-xs text-[#065F46] font-medium">{item.originalBusinessName} • {item.city}</p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-sm font-bold font-serif text-[#1F2933] block">
                        {item.priceOnRequest ? 'Price on Request' : formatPKR(item.listedPrice)}
                      </span>
                      <span className="text-[10px] text-gray-500">{item.pricingUnit || 'fixed package'}</span>
                    </div>
                  </div>

                  <p className="text-xs text-[#667085] line-clamp-2">{item.productDescription}</p>

                  <div className="pt-2 flex items-center justify-between text-[11px] text-gray-500 border-t border-[#F3F1EB]">
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Confidence: {((item.confidenceScore || 1) * 100).toFixed(0)}%
                    </span>
                    <a
                      href={item.productSourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#065F46] hover:underline flex items-center gap-1"
                    >
                      <span>Source Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#F3F1EB] flex items-center justify-between gap-2">
                  <button
                    onClick={() => setInspectItem(item)}
                    className="px-3 py-1.5 rounded-xl border border-[#E5E2D9] text-[#1F2933] hover:bg-[#FAF9F6] text-xs font-semibold flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#667085]" />
                    <span>Inspect</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleReviewAction(item.id, 'rejected')}
                      className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleReviewAction(item.id, 'approved')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      Approve
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: PUBLISHED IMPORTS */}
      {activeTab === 'published' && (
        <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#F3F1EB]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F2933]">Published Marketplace Listings</h3>
            <p className="text-[11px] text-[#667085]">Discovered items verified and successfully published to Mehfilo public marketplace</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F6] text-[#667085] uppercase text-[10px] tracking-wider border-b border-[#E5E2D9]">
                <tr>
                  <th className="py-3 px-4">Listing Title</th>
                  <th className="py-3 px-4">Vendor</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">City</th>
                  <th className="py-3 px-4">Marketplace Price</th>
                  <th className="py-3 px-4">Listing ID</th>
                  <th className="py-3 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F1EB]">
                {published.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-[#667085]">No published imports yet. Approve and publish items from the review queue.</td>
                  </tr>
                ) : (
                  published.map((p) => (
                    <tr key={p.productId} className="hover:bg-[#FAF9F6]">
                      <td className="py-3 px-4 font-semibold text-[#1F2933]">{p.title}</td>
                      <td className="py-3 px-4 text-[#065F46] font-medium">{p.originalBusinessName}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-bold">
                          {p.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-600">{p.city}</td>
                      <td className="py-3 px-4 font-bold text-[#1F2933]">{formatPKR(p.normalizedPricePkr)}</td>
                      <td className="py-3 px-4 font-mono text-[10px] text-gray-500">{p.marketplaceListingId}</td>
                      <td className="py-3 px-4">
                        <Link
                          href={`/marketplace/${p.marketplaceListingId}`}
                          target="_blank"
                          className="text-xs text-[#065F46] hover:underline font-semibold inline-flex items-center gap-1"
                        >
                          <span>View Live</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: DATA QUALITY & DEDUPLICATION */}
      {activeTab === 'quality' && (
        <div className="space-y-6">
          {/* Quality Health Score Card */}
          {qualityAudit && (
            <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F2933]">Data Quality Health Audit</h3>
                  <p className="text-xs text-[#667085]">Automated evaluation across 10 smart data quality and compliance rules</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <span className="text-2xl font-bold font-serif text-[#065F46]">{qualityAudit.averageQualityScore}%</span>
                    <span className="text-[10px] text-gray-500 block">Avg Quality Score</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs">
                  <span className="text-[10px] font-bold uppercase text-emerald-800 block">Clean Records</span>
                  <span className="text-lg font-bold text-emerald-900 mt-0.5 block">{qualityAudit.cleanRecordsCount}</span>
                </div>
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs">
                  <span className="text-[10px] font-bold uppercase text-amber-800 block">Warnings</span>
                  <span className="text-lg font-bold text-amber-900 mt-0.5 block">{qualityAudit.warningIssuesCount}</span>
                </div>
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs">
                  <span className="text-[10px] font-bold uppercase text-rose-800 block">Critical Issues</span>
                  <span className="text-lg font-bold text-rose-900 mt-0.5 block">{qualityAudit.criticalIssuesCount}</span>
                </div>
                <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 text-xs">
                  <span className="text-[10px] font-bold uppercase text-blue-800 block">Total Evaluated</span>
                  <span className="text-lg font-bold text-blue-900 mt-0.5 block">{qualityAudit.totalRecordsEvaluated}</span>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs p-6 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F2933]">Duplicate Candidates &amp; Match Detection</h3>
            <p className="text-xs text-[#667085]">
              Cross-referenced on normalized URLs, Pakistani phone numbers, and title similarity.
            </p>

            <div className="divide-y divide-[#F3F1EB]">
              {quality.duplicates.length === 0 ? (
                <div className="p-4 text-center text-xs text-emerald-700 font-semibold">
                  Zero duplicate conflicts detected across the ingested catalog.
                </div>
              ) : (
                quality.duplicates.map((dup: any) => (
                  <div key={dup.id} className="p-4 flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#1F2933]">Candidate ID: {dup.candidateId}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
                          {((dup.confidenceScore || 0) * 100).toFixed(0)}% Match
                        </span>
                      </div>
                      <p className="text-[11px] text-[#667085]">
                        Reasons: {dup.matchReasonsJson}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={async () => {
                          await fetch('/api/admin/data-acquisition', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ action: 'resolve_duplicate', duplicateId: dup.id, resolution: 'merged' }),
                          });
                          fetchData();
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        Merge
                      </button>
                      <button
                        onClick={async () => {
                          await fetch('/api/admin/data-acquisition', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ action: 'resolve_duplicate', duplicateId: dup.id, resolution: 'dismissed' }),
                          });
                          fetchData();
                        }}
                        className="px-3 py-1.5 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs font-bold"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 5. RECORD INSPECTOR MODAL DRAWER                              */}
      {/* ───────────────────────────────────────────────────────────── */}
      {inspectItem && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 border border-[#E5E2D9] shadow-2xl space-y-5 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-[#F3F1EB] pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#065F46]">Record Inspector</span>
                <h3 className="text-base font-bold font-serif text-[#1F2933]">{inspectItem.productTitle}</h3>
              </div>
              <button onClick={() => setInspectItem(null)} className="p-1 rounded-lg text-gray-400 hover:text-gray-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-[#667085] block">Supplier Business:</span>
                <span className="font-bold text-[#1F2933]">{inspectItem.originalBusinessName}</span>
              </div>
              <div>
                <span className="text-[#667085] block">Contact Phone:</span>
                <span className="font-bold text-[#1F2933]">{inspectItem.contactPhone || 'N/A'}</span>
              </div>
              <div>
                <span className="text-[#667085] block">Location:</span>
                <span className="font-bold text-[#1F2933]">{inspectItem.city} • {inspectItem.area}</span>
              </div>
              <div>
                <span className="text-[#667085] block">Category:</span>
                <span className="font-bold text-emerald-800">{inspectItem.suggestedCategory || inspectItem.productCategory}</span>
              </div>
              <div>
                <span className="text-[#667085] block">Extracted Listed Price:</span>
                <span className="font-bold text-[#1F2933]">
                  {inspectItem.priceOnRequest ? 'Price on Request' : formatPKR(inspectItem.listedPrice || inspectItem.normalizedPricePkr)}
                </span>
              </div>
              <div>
                <span className="text-[#667085] block">Classification Confidence:</span>
                <span className="font-bold text-emerald-700">{((inspectItem.confidenceScore || 1) * 100).toFixed(0)}%</span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-xs text-[#667085] font-semibold">Source Evidence URL:</span>
              <a
                href={inspectItem.productSourceUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-[#065F46] font-mono break-all hover:underline flex items-center gap-1"
              >
                <span>{inspectItem.productSourceUrl}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>

            {inspectItem.specificationsJson && (
              <div className="space-y-1">
                <span className="text-xs text-[#667085] font-semibold">Extracted Specifications:</span>
                <pre className="p-3 bg-gray-50 rounded-xl text-[11px] font-mono text-gray-800 overflow-x-auto">
                  {inspectItem.specificationsJson}
                </pre>
              </div>
            )}

            <div className="pt-3 border-t border-[#F3F1EB] flex items-center justify-end gap-2">
              <button
                onClick={() => handleReviewAction(inspectItem.id, 'rejected')}
                className="px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold"
              >
                Reject Record
              </button>
              <button
                onClick={() => handleReviewAction(inspectItem.id, 'approved')}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                Approve Record
              </button>
              {inspectItem.reviewStatus === 'approved' && !inspectItem.marketplaceListingId && (
                <button
                  onClick={() => handlePublishListing(inspectItem.targetId)}
                  className="px-4 py-2 rounded-xl bg-[#065F46] hover:bg-[#044E39] text-white text-xs font-bold"
                >
                  Publish to Marketplace Listing
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 6. ADD AUTHORIZED SOURCE MODAL                                */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showAddSource && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-[#E5E2D9] shadow-2xl space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-[#F3F1EB] pb-2">
              <h3 className="text-sm font-bold font-serif text-[#1F2933]">Add Authorized Data Source</h3>
              <button onClick={() => setShowAddSource(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSource} className="space-y-3 text-xs">
              <div>
                <label className="text-gray-700 font-semibold block mb-1">Source Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lahore Marquees Consortium Feed"
                  value={newSource.name}
                  onChange={(e) => setNewSource({ ...newSource, name: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-[#E5E2D9] focus:outline-hidden focus:border-[#065F46]"
                />
              </div>

              <div>
                <label className="text-gray-700 font-semibold block mb-1">Domain</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. marquees.lahore-events.pk"
                  value={newSource.domain}
                  onChange={(e) => setNewSource({ ...newSource, domain: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-[#E5E2D9] focus:outline-hidden focus:border-[#065F46]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-gray-700 font-semibold block mb-1">Source Type</label>
                  <select
                    value={newSource.sourceType}
                    onChange={(e) => setNewSource({ ...newSource, sourceType: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#E5E2D9] bg-white"
                  >
                    <option value="vendor_website">Vendor Website</option>
                    <option value="supplier_feed">Supplier Feed</option>
                    <option value="public_catalog">Public Catalog</option>
                    <option value="partner_feed">Partner Feed</option>
                  </select>
                </div>
                <div>
                  <label className="text-gray-700 font-semibold block mb-1">Permission Basis</label>
                  <select
                    value={newSource.permissionBasis}
                    onChange={(e) => setNewSource({ ...newSource, permissionBasis: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#E5E2D9] bg-white"
                  >
                    <option value="direct_authorization">Direct Authorization</option>
                    <option value="partner_feed">Partner Feed</option>
                    <option value="public_permitted">Public Permitted</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSource(false)}
                  className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#065F46] hover:bg-[#044E39] text-white font-bold"
                >
                  Save Source
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
