'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useCRMStore } from '@/lib/store';
import { getTodayISO } from '@/lib/date-utils';
import {
  Users,
  Calendar,
  RefreshCw,
  Terminal,
  CheckCircle2,
  AlertCircle,
  Clock,
  Mail,
  MessageCircle,
  MapPin,
  Search,
} from 'lucide-react';

interface HuntedLeadItem {
  name: string;
  company?: string;
  phone: string;
  website?: string;
  email?: string;
  whatsappNumber?: string;
  city?: string;
  instagram?: string;
  facebookPage?: string;
  niche?: string;
  shortReport?: string;
  huntedAt?: string;
  huntedDateBD?: string;
  syncedToCrm?: boolean;
}

interface OutreachHistoryItem {
  timestamp: string;
  date?: string;
  action: string;
  count?: number;
  status: string;
  details?: string;
  leadNames?: string[];
  error?: string;
}

export const LeadHunterReportPanel: React.FC = () => {
  const mergeHuntedLeads = useCRMStore((s) => s.mergeHuntedLeads);
  const todayISO = getTodayISO();

  const [huntedLeads, setHuntedLeads] = useState<HuntedLeadItem[]>([]);
  const [history, setHistory] = useState<OutreachHistoryItem[]>([]);
  const [lastRunAt, setLastRunAt] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Date-wise filter: 'today' | 'last24h' | 'all' | 'YYYY-MM-DD'
  const [dateFilter, setDateFilter] = useState<string>(todayISO);
  const [commandInput, setCommandInput] = useState('');
  const [commandOutputVisible, setCommandOutputVisible] = useState(true);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const fetchHunterData = useCallback(
    async (showNotice = false) => {
      setIsSyncing(true);
      try {
        const res = await fetch('/api/hunter-sync', { cache: 'no-store' });
        const json = await res.json();
        const leadsArr: HuntedLeadItem[] = Array.isArray(json?.huntedLeads?.leads)
          ? json.huntedLeads.leads
          : [];
        const histArr: OutreachHistoryItem[] = Array.isArray(json?.outreachState?.history)
          ? json.outreachState.history
          : [];

        setHuntedLeads(leadsArr);
        setHistory(histArr);
        setLastRunAt(json?.outreachState?.lastRunAt || json?.huntedLeads?.lastUpdatedAt || null);

        if (leadsArr.length > 0) {
          const added = mergeHuntedLeads(leadsArr);
          if (showNotice) {
            setSyncNotice(
              added > 0
                ? `✓ ${added}টি নতুন লিড CRM Leads সেকশনে আপলোড হয়েছে!`
                : '✓ সব লিড ইতোমধ্যে CRM-এ সিঙ্ক করা আছে।'
            );
            setTimeout(() => setSyncNotice(null), 3500);
          }
        } else if (showNotice) {
          setSyncNotice('ℹ️ এখনো কোনো নতুন হান্টেড লিড পাওয়া যায়নি।');
          setTimeout(() => setSyncNotice(null), 3000);
        }
      } catch {
        if (showNotice) {
          setSyncNotice('⚠️ সিঙ্ক করতে সমস্যা হয়েছে।');
          setTimeout(() => setSyncNotice(null), 3000);
        }
      } finally {
        setIsSyncing(false);
      }
    },
    [mergeHuntedLeads]
  );

  useEffect(() => {
    fetchHunterData(false);
  }, [fetchHunterData]);

  const filteredLeads = useMemo(() => {
    if (dateFilter === 'all') return huntedLeads;
    if (dateFilter === 'last24h') {
      const cutoff = Date.now() - 24 * 60 * 60 * 1000;
      return huntedLeads.filter((l) => l.huntedAt && new Date(l.huntedAt).getTime() >= cutoff);
    }
    return huntedLeads.filter((l) => {
      const d = l.huntedDateBD || (l.huntedAt ? l.huntedAt.slice(0, 10) : '');
      return d === dateFilter;
    });
  }, [huntedLeads, dateFilter]);

  const filteredHistory = useMemo(() => {
    if (dateFilter === 'all') return history;
    if (dateFilter === 'last24h') {
      const cutoff = Date.now() - 24 * 60 * 60 * 1000;
      return history.filter((h) => h.timestamp && new Date(h.timestamp).getTime() >= cutoff);
    }
    return history.filter((h) => {
      const d = h.date || (h.timestamp ? h.timestamp.slice(0, 10) : '');
      return d === dateFilter;
    });
  }, [history, dateFilter]);

  const emailCount = filteredLeads.filter((l) => Boolean(l.email)).length;
  const waCount = filteredLeads.filter((l) => Boolean(l.whatsappNumber || l.phone)).length;
  const socialCount = filteredLeads.filter((l) => Boolean(l.instagram || l.facebookPage)).length;

  const handleRunCommand = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setCommandOutputVisible(true);
    fetchHunterData(true);
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-zinc-900/75 border border-zinc-800 space-y-4">
      {/* Header & Date-wise Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <Users className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-zinc-100">
              24/7 Lead Hunter Report &amp; Activity Log
            </h2>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              {filteredLeads.length} Collected • {huntedLeads.length} Total
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            প্রতিদিন সকাল ৯:০০ AM (BD) অটো-কালেকশন (১০ লিড/দিন) •{' '}
            {lastRunAt ? `Last Sync: ${new Date(lastRunAt).toLocaleString()}` : 'Waiting for first 9 AM run'}
          </p>
        </div>

        {/* Date Filter Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: todayISO, label: `Today (${todayISO})` },
            { id: 'last24h', label: 'Last 24h' },
            { id: 'all', label: 'All Dates' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDateFilter(opt.id)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                dateFilter === opt.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              {opt.label}
            </button>
          ))}

          <div className="inline-flex items-center gap-1 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1">
            <Calendar className="h-3 w-3 text-zinc-400" />
            <input
              type="date"
              value={dateFilter !== 'all' && dateFilter !== 'last24h' ? dateFilter : ''}
              onChange={(e) => {
                if (e.target.value) setDateFilter(e.target.value);
              }}
              aria-label="Filter by date"
              className="bg-transparent text-[11px] text-zinc-200 focus:outline-none cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={() => fetchHunterData(true)}
            disabled={isSyncing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-zinc-200 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 text-emerald-400 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing...' : 'Sync Leads'}</span>
          </button>
        </div>
      </div>

      {syncNotice && (
        <div className="px-3 py-2 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-xs text-emerald-200 font-medium">
          {syncNotice}
        </div>
      )}

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-xl bg-zinc-950/70 border border-zinc-800">
          <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">Leads Collected</p>
          <p className="text-lg font-black text-emerald-400 mt-0.5">{filteredLeads.length}</p>
        </div>
        <div className="p-3 rounded-xl bg-zinc-950/70 border border-zinc-800">
          <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">With WhatsApp</p>
          <p className="text-lg font-black text-cyan-400 mt-0.5">{waCount}</p>
        </div>
        <div className="p-3 rounded-xl bg-zinc-950/70 border border-zinc-800">
          <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">With Email</p>
          <p className="text-lg font-black text-sky-400 mt-0.5">{emailCount}</p>
        </div>
        <div className="p-3 rounded-xl bg-zinc-950/70 border border-zinc-800">
          <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">With IG / FB</p>
          <p className="text-lg font-black text-pink-400 mt-0.5">{socialCount}</p>
        </div>
      </div>

      {/* "এখন পর্যন্ত কী করলা?" Command Bar */}
      <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-violet-500/30 space-y-3">
        <form onSubmit={handleRunCommand} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Terminal className="h-3.5 w-3.5 text-violet-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder='কমান্ড দিন: যেমন "এখন পর্যন্ত কী করলা?"'
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-violet-500"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer transition shrink-0"
          >
            <Search className="h-3.5 w-3.5" />
            <span>এখন পর্যন্ত কী করলা?</span>
          </button>
        </form>

        {commandOutputVisible && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span className="font-semibold text-violet-300 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                <span>
                  {dateFilter === 'all'
                    ? 'সর্বমোট কাজের তালিকা (All Dates)'
                    : dateFilter === 'last24h'
                    ? 'গত ২৪ ঘণ্টার কাজের তালিকা (Last 24h)'
                    : `${dateFilter} তারিখে এখন পর্যন্ত করা কাজের তালিকা`}
                </span>
              </span>
              <span>{filteredHistory.length} activity event(s)</span>
            </div>

            {filteredHistory.length === 0 ? (
              <p className="text-xs text-zinc-500 italic py-2">
                এই তারিখ/সময়ে এখনো কোনো অটোমেটেড হান্ট অ্যাক্টিভিটি রেকর্ড হয়নি।
              </p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {filteredHistory.map((item, idx) => (
                  <div
                    key={`${item.timestamp}-${idx}`}
                    className="flex items-start justify-between gap-2 p-2.5 rounded-lg bg-zinc-900/90 border border-zinc-800/80 text-xs"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      {item.status === 'SUCCESS' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5 text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-zinc-200">
                          {item.details || `${item.action} (${item.count ?? 0})`}
                        </p>
                        {Array.isArray(item.leadNames) && item.leadNames.length > 0 && (
                          <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                            Leads: {item.leadNames.join(', ')}
                          </p>
                        )}
                        {item.error && <p className="text-[11px] text-rose-400 mt-0.5">{item.error}</p>}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                      {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Collected Leads Preview for Selected Date */}
            {filteredLeads.length > 0 && (
              <div className="pt-2 border-t border-zinc-800/80 space-y-1.5">
                <p className="text-[11px] font-semibold text-emerald-300">
                  সংগ্রহ করা লিডসমূহ ({filteredLeads.length}টি):
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1">
                  {filteredLeads.map((l, i) => (
                    <div
                      key={`${l.phone}-${i}`}
                      className="p-2 rounded-lg bg-zinc-900/70 border border-zinc-800/80 text-[11px] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-zinc-200 truncate">{l.name}</p>
                        <div className="flex items-center gap-2 text-[10px] text-zinc-400 flex-wrap">
                          <span className="inline-flex items-center gap-0.5 font-mono text-emerald-400">
                            <MessageCircle className="h-2.5 w-2.5" />
                            {l.whatsappNumber || l.phone}
                          </span>
                          {l.city && (
                            <span className="inline-flex items-center gap-0.5">
                              <MapPin className="h-2.5 w-2.5" />
                              {l.city}
                            </span>
                          )}
                          {l.email && (
                            <span className="inline-flex items-center gap-0.5 text-sky-400 truncate max-w-[130px]">
                              <Mail className="h-2.5 w-2.5" />
                              {l.email}
                            </span>
                          )}
                        </div>
                        {l.shortReport && (
                          <p className="text-[10px] text-amber-200/90 mt-1 line-clamp-2">
                            <span className="font-bold text-amber-400">Report:</span> {l.shortReport}
                          </p>
                        )}
                      </div>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0">
                        {l.syncedToCrm ? 'In CRM' : 'Queued'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
