'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Bell,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Share2,
  Users,
  Send,
  Bot,
  ArrowRight,
} from 'lucide-react';
import { CadenceStage, CadenceStageNumber, SocialPost } from '@/types/crm';
import { getTodayISO } from '@/lib/date-utils';

type OutreachFilter = 'today' | '7d' | 'all';

interface NoticeBoardProps {
  completedOutreach: number;
  totalOutreachGoal: number;
  overdueCount: number;
  stages: CadenceStage[];
  socialPosts: SocialPost[];
  onOpenLeads: () => void;
}

interface HunterNoticeState {
  loading: boolean;
  todayCount: number;
  totalCount: number;
  target: number;
  dateBD: string;
  withWhatsapp: number;
  withEmail: number;
  lastRunAlert?: string;
}

export const NoticeBoard: React.FC<NoticeBoardProps> = ({
  completedOutreach,
  totalOutreachGoal,
  overdueCount,
  stages,
  socialPosts,
  onOpenLeads,
}) => {
  const todayBD = getTodayISO();
  const [outreachFilter, setOutreachFilter] = useState<OutreachFilter>('today');
  const [hunter, setHunter] = useState<HunterNoticeState>({
    loading: true,
    todayCount: 0,
    totalCount: 0,
    target: 10,
    dateBD: todayBD,
    withWhatsapp: 0,
    withEmail: 0,
  });
  const [lastRefreshed, setLastRefreshed] = useState<string>('');

  const loadNotices = useCallback(async () => {
    const res = await fetch('/api/hunter-sync', { cache: 'no-store' });
    const data = await res.json();
    const hl = data?.huntedLeads;
    const leadsArr: Array<{
      huntedDateBD?: string;
      huntedAt?: string;
      whatsappNumber?: string;
      phone?: string;
      email?: string;
    }> = Array.isArray(hl?.leads) ? hl.leads : [];

    const todayLeads = leadsArr.filter(
      (l) => (l.huntedDateBD || l.huntedAt || '').slice(0, 10) === todayBD
    );

    return {
      loading: false,
      todayCount: todayLeads.length,
      totalCount: leadsArr.length,
      target: hl?.lastRunTarget || 10,
      dateBD: hl?.lastRunDateBD || todayBD,
      withWhatsapp: leadsArr.filter((l) => Boolean(l.whatsappNumber || l.phone)).length,
      withEmail: leadsArr.filter((l) => Boolean(l.email)).length,
      lastRunAlert: hl?.lastRunAlert,
    };
  }, [todayBD]);

  const fetchLiveNotices = useCallback(async () => {
    setHunter((prev) => ({ ...prev, loading: true }));
    try {
      const nextState = await loadNotices();
      setHunter(nextState);
      setLastRefreshed(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    } catch {
      setHunter((prev) => ({ ...prev, loading: false }));
    }
  }, [loadNotices]);

  useEffect(() => {
    let active = true;
    loadNotices()
      .then((nextState) => {
        if (!active) return;
        setHunter(nextState);
        setLastRefreshed(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      })
      .catch(() => {
        if (active) setHunter((prev) => ({ ...prev, loading: false }));
      });
    return () => {
      active = false;
    };
  }, [loadNotices]);

  // Compute today's social post slot statuses
  const todayPosts = socialPosts.filter(
    (p) => p.scheduledDate === todayBD && p.status === 'published'
  );
  const hasGoogleAds = todayPosts.some((p) => p.title.toLowerCase().includes('google ads'));
  const hasFacebookAds = todayPosts.some((p) => p.title.toLowerCase().includes('facebook ads'));
  const hasServerSide = todayPosts.some((p) => p.title.toLowerCase().includes('server-side'));
  const socialDoneCount = [hasGoogleAds, hasFacebookAds, hasServerSide].filter(Boolean).length;

  const isLeadTargetDone = hunter.todayCount >= hunter.target;

  // Filter-wise Outreach & Follow-up 1..5 counts
  const sevenDaysAgoBD = (() => {
    const d = new Date(`${todayBD}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 6);
    return d.toISOString().slice(0, 10);
  })();

  const filteredSentStages = stages.filter((s) => {
    if (!s.isSent) return false;
    if (outreachFilter === 'all') return true;
    const sentDay = (s.sentDate || s.scheduledDate || '').slice(0, 10);
    if (outreachFilter === 'today') return sentDay === todayBD;
    return sentDay >= sevenDaysAgoBD && sentDay <= todayBD;
  });

  const stageBreakdown: Array<{ stage: CadenceStageNumber; label: string; count: number }> = [
    { stage: 0, label: 'Outreach', count: 0 },
    { stage: 1, label: 'Follow-up 1', count: 0 },
    { stage: 2, label: 'Follow-up 2', count: 0 },
    { stage: 3, label: 'Follow-up 3', count: 0 },
    { stage: 4, label: 'Follow-up 4', count: 0 },
    { stage: 5, label: 'Follow-up 5', count: 0 },
  ];

  for (const s of filteredSentStages) {
    const idx = stageBreakdown.findIndex((item) => item.stage === s.stageNumber);
    if (idx !== -1) stageBreakdown[idx].count += 1;
  }

  return (
    <div className="rounded-2xl border border-zinc-800/90 bg-gradient-to-br from-zinc-900/90 via-zinc-900/70 to-zinc-950 p-4 sm:p-5 shadow-xl space-y-3.5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-800/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
            <Bell className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-zinc-100">Notice</h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                {todayBD}
              </span>
            </div>
            <p className="text-[11px] text-zinc-400">
              AI এজেন্টের লাইভ আপডেট — লিড হান্ট, সোশ্যাল পোস্ট ও আউটরিচ স্ট্যাটাস
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {lastRefreshed && (
            <span className="text-[10px] font-mono text-zinc-500 hidden sm:inline">
              Updated {lastRefreshed}
            </span>
          )}
          <button
            type="button"
            onClick={fetchLiveNotices}
            disabled={hunter.loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800/80 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold border border-zinc-700/70 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${hunter.loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={onOpenLeads}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-xs font-bold border border-emerald-500/30 transition cursor-pointer"
          >
            <span>Open Leads</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Notice Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {/* 1. Lead Hunter Notice */}
        <div
          className={`p-3 rounded-xl border flex items-start gap-2.5 ${
            isLeadTargetDone
              ? 'bg-emerald-500/5 border-emerald-500/25'
              : 'bg-amber-500/5 border-amber-500/25'
          }`}
        >
          <div
            className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
              isLeadTargetDone
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'bg-amber-500/15 text-amber-400'
            }`}
          >
            <Users className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-200">লিড কালেকশন নোটিশ</span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                  isLeadTargetDone
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {hunter.todayCount} / {hunter.target} Today
              </span>
            </div>
            <p className="text-[11px] text-zinc-300 mt-1 leading-relaxed">
              {hunter.loading
                ? 'লিডের তথ্য লোড হচ্ছে...'
                : isLeadTargetDone
                  ? `আজকের (${todayBD}) ${hunter.target}টি লিডের টার্গেট পূর্ণ হয়েছে। মোট ${hunter.totalCount}টি লিড সংরক্ষিত (WhatsApp: ${hunter.withWhatsapp}, Email: ${hunter.withEmail})।`
                  : hunter.lastRunAlert ||
                    `আজকে (${todayBD}) এ পর্যন্ত ${hunter.todayCount}/${hunter.target}টি লিড সংগৃহীত হয়েছে। অটো-হান্টার বাকি লিডের জন্য সক্রিয় আছে (মোট ${hunter.totalCount}টি)।`}
            </p>
          </div>
        </div>

        {/* 2. Social Media Posts Notice */}
        <div
          className={`p-3 rounded-xl border flex items-start gap-2.5 ${
            socialDoneCount === 3
              ? 'bg-emerald-500/5 border-emerald-500/25'
              : 'bg-cyan-500/5 border-cyan-500/25'
          }`}
        >
          <div
            className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
              socialDoneCount === 3
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'bg-cyan-500/15 text-cyan-400'
            }`}
          >
            <Share2 className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-200">সোশ্যাল মিডিয়া পোস্ট নোটিশ</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 font-bold">
                {socialDoneCount} / 3 Posted
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
              <span
                className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md border font-semibold ${
                  hasGoogleAds
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                }`}
              >
                {hasGoogleAds ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                Google Ads (3 PM)
              </span>
              <span
                className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md border font-semibold ${
                  hasFacebookAds
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                }`}
              >
                {hasFacebookAds ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <Clock className="h-3 w-3" />
                )}
                Facebook Ads (7 PM)
              </span>
              <span
                className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md border font-semibold ${
                  hasServerSide
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                }`}
              >
                {hasServerSide ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                Server-Side (2 AM)
              </span>
            </div>
          </div>
        </div>

        {/* 3. Outreach & Follow-up Filter-Wise Notice */}
        <div
          className={`p-3 rounded-xl border flex items-start gap-2.5 ${
            overdueCount > 0
              ? 'bg-rose-500/5 border-rose-500/25'
              : 'bg-zinc-900/60 border-zinc-800'
          }`}
        >
          <div
            className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
              overdueCount > 0 ? 'bg-rose-500/15 text-rose-400' : 'bg-violet-500/15 text-violet-400'
            }`}
          >
            {overdueCount > 0 ? (
              <AlertTriangle className="h-4 w-4" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-zinc-200">আউটরিচ ও ফলো-আপ</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 font-bold">
                  {filteredSentStages.length} Sent
                </span>
                {overdueCount > 0 && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold">
                    {overdueCount} Overdue
                  </span>
                )}
              </div>
              <div className="inline-flex items-center rounded-lg bg-zinc-950/80 border border-zinc-800 p-0.5">
                {(
                  [
                    { key: 'today', label: 'Today' },
                    { key: '7d', label: '7D' },
                    { key: 'all', label: 'All' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setOutreachFilter(tab.key)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition cursor-pointer ${
                      outreachFilter === tab.key
                        ? 'bg-violet-600 text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {stageBreakdown.map((item) => (
                <div
                  key={item.stage}
                  className={`rounded-lg px-2 py-1.5 border text-center ${
                    item.count > 0
                      ? 'bg-violet-500/15 border-violet-500/35 text-violet-200'
                      : 'bg-zinc-950/60 border-zinc-800/90 text-zinc-400'
                  }`}
                >
                  <div className="text-sm font-black font-mono leading-tight">
                    {item.count}
                  </div>
                  <div className="text-[9px] font-semibold truncate mt-0.5">
                    {item.label}
                  </div>
                </div>
              ))}
            </div>

            {outreachFilter === 'today' && completedOutreach === 0 && totalOutreachGoal > 0 && (
              <p className="text-[10px] text-zinc-400">
                আজকের কিউয়ে {totalOutreachGoal}টি আউটরিচ বাকি আছে।
              </p>
            )}
          </div>
        </div>

        {/* 4. Automation & Agent Notice */}
        <div className="p-3 rounded-xl border bg-zinc-900/60 border-zinc-800 flex items-start gap-2.5">
          <div className="p-1.5 rounded-lg bg-cyan-500/15 text-cyan-400 shrink-0 mt-0.5">
            <Bot className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-200">অটোমেশন ও এজেন্ট স্ট্যাটাস</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
                Active
              </span>
            </div>
            <p className="text-[11px] text-zinc-300 mt-1 leading-relaxed">
              প্রতিদিন সকাল ৯:০০ টায় Vercel Cron ও GitHub Actions অটো-হান্টার চালু আছে। Telegram বট থেকেও লাইভ রিপোর্ট দেখা যাবে।
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
