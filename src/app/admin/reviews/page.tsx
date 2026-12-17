'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Star, Search, Filter, Loader2, CheckCircle2, AlertCircle, EyeOff, Shield,
  User, MessageSquare, Trash2
} from 'lucide-react';

interface Review {
  id: string;
  targetType: 'vendor' | 'listing';
  targetId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  status: 'published' | 'hidden' | 'flagged';
  createdAt: string;
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [moderatingId, setModeratingId] = useState<string | null>(null);

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin?view=reviews');
      const json = await res.json();
      if (json.success && json.reviews) {
        setReviews(json.reviews);
      }
    } catch (err) {
      console.error('Failed to load reviews:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleModerate = async (reviewId: string, newStatus: string) => {
    try {
      setModeratingId(reviewId);
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'moderate_review',
          reviewId,
          status: newStatus,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedback(`Review marked as ${newStatus}`);
        setTimeout(() => setFeedback(null), 3000);
        fetchReviews();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setModeratingId(null);
    }
  };

  const filteredReviews = reviews.filter((r) => {
    const matchesSearch =
      r.customerName.toLowerCase().includes(search.toLowerCase()) ||
      r.comment.toLowerCase().includes(search.toLowerCase()) ||
      r.targetId.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#1F2933]">
              Reviews & Ratings Moderation
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#065F46] text-white px-2 py-0.5 rounded-full">
              Trust & Safety
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#667085] mt-1">
            Audit customer feedback, flag spam or abuse, hide dishonest reviews, and uphold vendor rating integrity.
          </p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Reviews</p>
          <p className="text-2xl font-bold font-serif text-gray-900 mt-1">{reviews.length}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Published</p>
          <p className="text-2xl font-bold font-serif text-emerald-700 mt-1">
            {reviews.filter((r) => r.status === 'published').length}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">Flagged for Review</p>
          <p className="text-2xl font-bold font-serif text-amber-700 mt-1">
            {reviews.filter((r) => r.status === 'flagged').length}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Hidden / Moderated</p>
          <p className="text-2xl font-bold font-serif text-gray-700 mt-1">
            {reviews.filter((r) => r.status === 'hidden').length}
          </p>
        </div>
      </div>

      {/* Feedback banner */}
      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search reviews by customer or content..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-gray-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]"
          >
            <option value="all">All Reviews</option>
            <option value="published">Published</option>
            <option value="flagged">Flagged</option>
            <option value="hidden">Hidden</option>
          </select>
        </div>
      </div>

      {/* Reviews Table */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="w-6 h-6 text-[#065F46] animate-spin" />
            <p className="text-xs text-gray-500">Loading marketplace reviews...</p>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="p-12 text-center">
            <Star className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700">No reviews found</p>
            <p className="text-xs text-gray-400 mt-1">Verified buyer reviews will appear here for moderation.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-700">
              <thead className="bg-[#FAF9F6] text-gray-600 font-semibold uppercase text-[10px] tracking-wider border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Customer & Target</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3">Review Feedback</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Moderation Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredReviews.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-bold text-gray-900 flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-gray-400" />
                        <span>{r.customerName}</span>
                      </div>
                      <p className="text-[10px] text-gray-400 font-mono mt-0.5">
                        Target: {r.targetType} ({r.targetId})
                      </p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        {new Date(r.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center gap-1 text-amber-500 font-bold">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                        <span>{r.rating.toFixed(1)}</span>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top max-w-md">
                      <p className="text-gray-800 leading-relaxed break-words">{r.comment}</p>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        r.status === 'published'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : r.status === 'flagged'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-gray-100 text-gray-600'
                      }`}>
                        {r.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 align-top text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {r.status !== 'published' && (
                          <button
                            disabled={moderatingId === r.id}
                            onClick={() => handleModerate(r.id, 'published')}
                            className="px-2.5 py-1 text-xs font-semibold rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                          >
                            Approve
                          </button>
                        )}
                        {r.status !== 'flagged' && (
                          <button
                            disabled={moderatingId === r.id}
                            onClick={() => handleModerate(r.id, 'flagged')}
                            className="px-2.5 py-1 text-xs font-semibold rounded bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors"
                          >
                            Flag
                          </button>
                        )}
                        {r.status !== 'hidden' && (
                          <button
                            disabled={moderatingId === r.id}
                            onClick={() => handleModerate(r.id, 'hidden')}
                            className="px-2.5 py-1 text-xs font-semibold rounded bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                          >
                            Hide
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
