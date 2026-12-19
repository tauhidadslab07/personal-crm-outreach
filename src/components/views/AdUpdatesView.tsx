'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AdPlatform, AdUpdate } from '@/types/crm';
import {
  applyLocalAdUpdateState,
  markAllLocalUpdatesRead,
  markLocalUpdateDeleted,
  setLocalUpdateRead,
} from '@/lib/ad-updates-state';
import { useCRMStore } from '@/lib/store';
import { getTodayISO } from '@/lib/date-utils';
import {
  Newspaper,
  Search,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  CheckCheck,
  Check,
  CheckSquare,
  Plus,
  Trash2,
  Clock,
  Tag,
  Sparkles,
  X,
} from 'lucide-react';

const PLATFORMS: ('All' | AdPlatform)[] = [
  'All',
  'Google Ads',
  'Facebook Ads',
  'Server-Side Tracking',
  'YouTube Ads',
  'TikTok Ads',
  'Pinterest Ads',
];

const PLATFORM_BADGE_STYLES: Record<AdPlatform, string> = {
  'Google Ads': 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  'Facebook Ads': 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  'Server-Side Tracking': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  'YouTube Ads': 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  'TikTok Ads': 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  'Pinterest Ads': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
};

export const AdUpdatesView: React.FC = () => {
  const addTask = useCRMStore((s) => s.addTask);
  const [updates, setUpdates] = useState<AdUpdate[]>([]);
  const [taskCreatedId, setTaskCreatedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlatform, setSelectedPlatform] = useState<'All' | AdPlatform>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Add manual update form state
  const [formPlatform, setFormPlatform] = useState<AdPlatform>('Google Ads');
  const [formTitle, setFormTitle] = useState('');
  const [formSummary, setFormSummary] = useState('');
  const [formImpact, setFormImpact] = useState('');
  const [formSourceName, setFormSourceName] = useState('');
  const [formSourceUrl, setFormSourceUrl] = useState('');
  const [formDate, setFormDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [formTags, setFormTags] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const loadUpdates = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ad-updates', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to load Ad Updates');
      }
      setUpdates(applyLocalAdUpdateState(Array.isArray(data.updates) ? data.updates : []));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load Ad Updates');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch('/api/ad-updates', { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to load Ad Updates');
        }
        if (active) {
          setUpdates(applyLocalAdUpdateState(Array.isArray(data.updates) ? data.updates : []));
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load Ad Updates');
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const unreadCount = useMemo(() => updates.filter((u) => !u.isRead).length, [updates]);

  const filteredUpdates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return updates.filter((u) => {
      if (selectedPlatform !== 'All' && u.platform !== selectedPlatform) return false;
      if (showUnreadOnly && u.isRead) return false;
      if (!q) return true;
      return (
        u.title.toLowerCase().includes(q) ||
        u.summary.toLowerCase().includes(q) ||
        (u.impact || '').toLowerCase().includes(q) ||
        u.sourceName.toLowerCase().includes(q) ||
        u.platform.toLowerCase().includes(q) ||
        (u.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [updates, selectedPlatform, showUnreadOnly, searchQuery]);

  const handleToggleRead = async (item: AdUpdate) => {
    const nextRead = !item.isRead;
    setLocalUpdateRead(item.id, nextRead);
    setUpdates((prev) =>
      prev.map((u) => (u.id === item.id ? { ...u, isRead: nextRead } : u))
    );
    window.dispatchEvent(new Event('ad-updates-changed'));

    try {
      await fetch('/api/ad-updates', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, isRead: nextRead }),
      });
    } catch {
      // localStorage already persisted the user's read state
    }
  };

  const handleMarkAllRead = async () => {
    markAllLocalUpdatesRead(updates.map((u) => u.id));
    setUpdates((prev) => prev.map((u) => ({ ...u, isRead: true })));
    window.dispatchEvent(new Event('ad-updates-changed'));

    try {
      await fetch('/api/ad-updates', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true }),
      });
    } catch {
      // localStorage already persisted the user's read state
    }
  };

  const handleDelete = async (id: string) => {
    markLocalUpdateDeleted(id);
    setUpdates((prev) => prev.filter((u) => u.id !== id));
    window.dispatchEvent(new Event('ad-updates-changed'));

    try {
      await fetch(`/api/ad-updates?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    } catch {
      // localStorage already persisted the user's delete state
    }
  };

  const handleCreateTaskFromUpdate = (item: AdUpdate) => {
    addTask({
      title: `[${item.platform}] ${item.title}`,
      dueDate: getTodayISO(),
      priority: 'high',
      isCompleted: false,
      category: item.platform === 'Server-Side Tracking' ? 'Tracking' : 'Ads',
      notes: `${item.impact || item.summary}${item.sourceUrl ? `\n\nSource: ${item.sourceUrl}` : ''}`,
    });
    setTaskCreatedId(item.id);
    setTimeout(() => {
      setTaskCreatedId((prev) => (prev === item.id ? null : prev));
    }, 2500);
  };

  const handleCreateUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formSummary.trim()) return;
    setIsSaving(true);
    try {
      const res = await fetch('/api/ad-updates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: formPlatform,
          title: formTitle.trim(),
          summary: formSummary.trim(),
          impact: formImpact.trim() || undefined,
          sourceName: formSourceName.trim() || 'Manual Entry',
          sourceUrl: formSourceUrl.trim(),
          publishedDate: formDate,
          verified: true,
          tags: formTags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setUpdates(applyLocalAdUpdateState(data.updates));
        window.dispatchEvent(new Event('ad-updates-changed'));
        setFormTitle('');
        setFormSummary('');
        setFormImpact('');
        setFormSourceName('');
        setFormSourceUrl('');
        setFormTags('');
        setIsAddOpen(false);
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Newspaper className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-zinc-100">Ad Updates</h1>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  9:00 AM Daily (BD)
                </span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-amber-500/20 border border-amber-500/30 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                    {unreadCount} New
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
                Verified 24h updates across Google Ads, Facebook Ads, Server-Side Tracking, YouTube, TikTok & Pinterest Ads
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleMarkAllRead}
            disabled={unreadCount === 0}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
              unreadCount > 0
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                : 'border-zinc-800 bg-zinc-900/60 text-zinc-500 cursor-not-allowed'
            }`}
          >
            <CheckCheck className={`h-3.5 w-3.5 ${unreadCount > 0 ? 'text-amber-300' : 'text-emerald-500/70'}`} />
            {unreadCount > 0 ? `Mark All as Read (${unreadCount})` : 'Mark All as Read'}
          </button>
          <button
            onClick={loadUpdates}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white transition disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => setIsAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Update
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {PLATFORMS.map((platform) => {
            const count =
              platform === 'All'
                ? updates.length
                : updates.filter((u) => u.platform === platform).length;
            const active = selectedPlatform === platform;
            return (
              <button
                key={platform}
                onClick={() => setSelectedPlatform(platform)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-zinc-950/70 text-zinc-400 border border-zinc-800 hover:text-zinc-200 hover:border-zinc-700'
                }`}
              >
                <span>{platform}</span>
                <span className="rounded bg-zinc-800/80 px-1.5 py-0.5 text-[10px] text-zinc-400">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search updates by keyword, tag, or source..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 pl-9 pr-3 py-2 text-xs sm:text-sm text-zinc-200 placeholder:text-zinc-500 focus:border-emerald-500/50 focus:outline-none"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none px-1">
            <input
              type="checkbox"
              checked={showUnreadOnly}
              onChange={(e) => setShowUnreadOnly(e.target.checked)}
              className="rounded border-zinc-700 bg-zinc-950 text-emerald-500 focus:ring-emerald-500"
            />
            Unread only
          </label>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Updates List */}
      {isLoading ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-10 text-center text-sm text-zinc-400">
          Loading Ad Updates...
        </div>
      ) : filteredUpdates.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-10 text-center space-y-2">
          <Newspaper className="h-8 w-8 text-zinc-600 mx-auto" />
          <p className="text-sm font-medium text-zinc-300">No updates match your filter</p>
          <p className="text-xs text-zinc-500">
            Daily verified updates are collected automatically at 9:00 AM BD time.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredUpdates.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border p-4 sm:p-5 transition ${
                item.isRead
                  ? 'border-zinc-800/80 bg-zinc-900/35'
                  : 'border-emerald-500/30 bg-zinc-900/75 shadow-lg shadow-emerald-950/10'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                        PLATFORM_BADGE_STYLES[item.platform]
                      }`}
                    >
                      {item.platform}
                    </span>
                    {item.verified && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                        <ShieldCheck className="h-3 w-3" />
                        Verified
                      </span>
                    )}
                    {!item.isRead && (
                      <span className="inline-flex items-center rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                        New
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                      <Clock className="h-3 w-3" />
                      {item.publishedDate}
                    </span>
                  </div>

                  <h2 className="text-base sm:text-lg font-semibold text-zinc-100 leading-snug">
                    {item.title}
                  </h2>

                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {item.summary}
                  </p>

                  {item.impact && (
                    <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-2.5 text-xs text-zinc-300 flex items-start gap-2">
                      <Sparkles className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-zinc-200">Actionable Impact:</strong> {item.impact}
                      </span>
                    </div>
                  )}

                  {item.tags && item.tags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <Tag className="h-3 w-3 text-zinc-500" />
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-zinc-800/80 px-2 py-0.5 text-[10px] text-zinc-400"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleCreateTaskFromUpdate(item)}
                      title="Create CRM Task from this update"
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                        taskCreatedId === item.id
                          ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-teal-500/40 hover:text-teal-300'
                      }`}
                    >
                      <CheckSquare className="h-3.5 w-3.5" />
                      {taskCreatedId === item.id ? 'Task Added' : 'Create Task'}
                    </button>
                    <button
                      onClick={() => handleToggleRead(item)}
                      title={item.isRead ? 'Mark as unread' : 'Mark as read'}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                        item.isRead
                          ? 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                          : 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {item.isRead ? 'Read' : 'Mark Read'}
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      title="Delete update"
                      className="rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-500 hover:text-rose-400 hover:border-rose-500/30 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {item.sourceUrl ? (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300 transition"
                    >
                      <span>{item.sourceName}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="text-xs text-zinc-500">{item.sourceName}</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Manual Add Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-100">Add Ad Platform Update</h3>
              <button
                onClick={() => setIsAddOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUpdate} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Platform</label>
                  <select
                    value={formPlatform}
                    onChange={(e) => setFormPlatform(e.target.value as AdPlatform)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
                  >
                    {PLATFORMS.filter((p) => p !== 'All').map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Published Date</label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g., Meta CAPI Deduplication Update"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Summary *</label>
                <textarea
                  required
                  rows={3}
                  value={formSummary}
                  onChange={(e) => setFormSummary(e.target.value)}
                  placeholder="Concise summary of the verified update..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Impact (Optional)</label>
                <input
                  type="text"
                  value={formImpact}
                  onChange={(e) => setFormImpact(e.target.value)}
                  placeholder="What advertisers or tracking specialists should do..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Source Name</label>
                  <input
                    type="text"
                    value={formSourceName}
                    onChange={(e) => setFormSourceName(e.target.value)}
                    placeholder="e.g., Search Engine Land"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Source URL</label>
                  <input
                    type="url"
                    value={formSourceUrl}
                    onChange={(e) => setFormSourceUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Tags (comma separated)</label>
                <input
                  type="text"
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                  placeholder="e.g., PMax, CAPI, GTM"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="rounded-lg border border-zinc-800 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {isSaving ? 'Saving...' : 'Save Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
