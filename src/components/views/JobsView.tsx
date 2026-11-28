'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useCRMStore } from '@/lib/store';
import { JobPost, JobCategory, JobTargetCountry, JobStatus } from '@/types/crm';
import { getTodayISO } from '@/lib/date-utils';
import {
  Briefcase,
  Search,
  ExternalLink,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  Building2,
  DollarSign,
  Filter,
  RefreshCw,
  Plus,
  ShieldCheck,
  Sparkles,
  Send,
  Download,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FileText,
  Trash2,
  SlidersHorizontal,
  KeyRound,
} from 'lucide-react';
import { evaluateJobRule, generateCustomProposalPitch } from '@/lib/seed-jobs';

const RAPIDAPI_KEY_STORAGE = 'nexus_rapidapi_jsearch_key';

export const JobsView: React.FC = () => {
  const jobs = useCRMStore((s) => s.jobs) || [];
  const jobsMode = useCRMStore((s) => s.jobsMode) || 'template_fallback';
  const addJob = useCRMStore((s) => s.addJob);
  const updateJob = useCRMStore((s) => s.updateJob);
  const markJobApplied = useCRMStore((s) => s.markJobApplied);
  const deleteJob = useCRMStore((s) => s.deleteJob);
  const refreshJobs = useCRMStore((s) => s.refreshJobs);
  const setLiveJobs = useCRMStore((s) => s.setLiveJobs);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [eligibilityFilter, setEligibilityFilter] = useState<'all' | 'tracking' | 'local_ads'>('all');
  const [expandedPitchJobId, setExpandedPitchJobId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedPitchId, setCopiedPitchId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [rapidApiKeyInput, setRapidApiKeyInput] = useState('');
  const [apiError, setApiError] = useState<string | null>(null);

  // New Job Form State
  const [newTitle, setNewTitle] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newCountry, setNewCountry] = useState<JobTargetCountry>('USA');
  const [newLocation, setNewLocation] = useState('Remote (USA)');
  const [newCategory, setNewCategory] = useState<JobCategory>('server_side_tracking');
  const [newBusinessType, setNewBusinessType] = useState<'local_business' | 'agency' | 'ecommerce' | 'saas'>('local_business');
  const [newIndustry, setNewIndustry] = useState('');
  const [newRate, setNewRate] = useState('$50 - $70 / hr');
  const [newApplyUrl, setNewApplyUrl] = useState('');
  const [newSource, setNewSource] = useState<'LinkedIn' | 'Indeed' | 'ZipRecruiter' | 'Glassdoor' | 'Direct'>('LinkedIn');
  const [newDescription, setNewDescription] = useState('');
  const [newSkills, setNewSkills] = useState('Meta CAPI, GTM, GA4');

  const today = getTodayISO();

  // Metrics
  const totalJobsCount = jobs.length;
  const newJobsCount = jobs.filter((j) => j.status === 'new').length;
  const appliedJobsCount = jobs.filter((j) => j.status === 'applied').length;
  const trackingJobsCount = jobs.filter(
    (j) => j.category === 'server_side_tracking' || j.category === 'gtm_pixel'
  ).length;
  const localAdsJobsCount = jobs.filter(
    (j) => (j.category === 'google_ads' || j.category === 'facebook_ads' || j.category === 'paid_media') && j.isLocalBusiness
  ).length;

  const fetchLiveJobsFromApi = async (force = false, overrideKey?: string) => {
    setIsRefreshing(true);
    setApiError(null);
    try {
      const savedKey =
        overrideKey ??
        (typeof window !== 'undefined' ? localStorage.getItem(RAPIDAPI_KEY_STORAGE) || '' : '');
      const headers: Record<string, string> = {};
      if (savedKey.trim()) {
        headers['x-rapidapi-key'] = savedKey.trim();
      }

      const res = await fetch(`/api/jobs${force ? '?force=true' : ''}`, { headers });
      const data = await res.json();

      if (!res.ok || data.success === false) {
        setApiError(data.error || 'Failed to fetch live jobs from JSearch API');
        setToastMessage('❌ API Key error or rate limit reached. Check details below.');
        setTimeout(() => setToastMessage(null), 4000);
        return;
      }

      if (Array.isArray(data.jobs) && data.jobs.length > 0) {
        setLiveJobs(data.jobs, data.mode === 'live_jsearch' ? 'live_jsearch' : 'template_fallback');
        if (force) {
          setToastMessage(
            data.mode === 'live_jsearch'
              ? `✓ Live JSearch API: ${data.jobs.length} real jobs synced!`
              : '✓ Template jobs refreshed (add RapidAPI Key for live jobs).'
          );
          setTimeout(() => setToastMessage(null), 3500);
        }
      } else if (data.mode === 'live_jsearch') {
        setToastMessage('⚠️ No new matching jobs found right now.');
        setTimeout(() => setToastMessage(null), 3500);
      }
    } catch {
      refreshJobs();
      if (force) {
        setToastMessage('✓ Offline fallback jobs refreshed.');
        setTimeout(() => setToastMessage(null), 3500);
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(RAPIDAPI_KEY_STORAGE);
      if (stored) setRapidApiKeyInput(stored);
    }
    fetchLiveJobsFromApi(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRefresh9AMJobs = () => {
    fetchLiveJobsFromApi(true);
  };

  const handleConnectRapidApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rapidApiKeyInput.trim()) return;
    if (typeof window !== 'undefined') {
      localStorage.setItem(RAPIDAPI_KEY_STORAGE, rapidApiKeyInput.trim());
    }
    fetchLiveJobsFromApi(true, rapidApiKeyInput.trim());
  };

  const handleCopyPitch = (job: JobPost) => {
    const pitch = job.proposalPitch || generateCustomProposalPitch(job);
    navigator.clipboard.writeText(pitch);
    setCopiedPitchId(job.id);
    setToastMessage(`✓ Customized proposal pitch for "${job.company}" copied!`);
    setTimeout(() => {
      setCopiedPitchId(null);
      setToastMessage(null), 3000;
    }, 3000);
  };

  const handleExportCSV = () => {
    if (jobs.length === 0) return;
    const headers = ['Title', 'Company', 'Country', 'Category', 'Business Type', 'Rate', 'Apply URL', 'Source', 'Status', 'Posted Date'];
    const rows = jobs.map((j) => [
      `"${j.title.replace(/"/g, '""')}"`,
      `"${j.company.replace(/"/g, '""')}"`,
      j.country,
      j.category,
      j.businessType,
      `"${(j.salaryOrRate || '').replace(/"/g, '""')}"`,
      `"${j.applyUrl}"`,
      j.source,
      j.status,
      j.postedDate,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus_crm_jobs_${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setToastMessage('✓ Exported jobs to CSV!');
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleCreateCustomJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newCompany.trim()) return;

    const countryFlags: Record<JobTargetCountry, string> = {
      USA: '🇺🇸',
      Canada: '🇨🇦',
      Australia: '🇦🇺',
      Ireland: '🇮🇪',
      UK: '🇬🇧',
      Remote: '🌐',
    };

    const rule = evaluateJobRule(newCategory, newBusinessType, newIndustry);

    addJob({
      title: newTitle.trim(),
      company: newCompany.trim(),
      country: newCountry,
      countryFlag: countryFlags[newCountry] || '🌐',
      location: newLocation.trim() || `${newCountry} (Remote)`,
      category: newCategory,
      businessType: newBusinessType,
      businessIndustry: newIndustry.trim() || (newBusinessType === 'local_business' ? 'Local Service' : 'Digital'),
      isLocalBusiness: newBusinessType === 'local_business',
      isEligibleByRule: rule.eligible,
      ruleEligibilityNote: rule.note,
      jobType: 'Contract',
      salaryOrRate: newRate.trim(),
      applyUrl: newApplyUrl.trim() || 'https://www.linkedin.com',
      source: newSource,
      postedDate: today,
      postedTime: '09:00 AM',
      description: newDescription.trim() || `${newTitle} opening at ${newCompany}.`,
      requiredSkills: newSkills.split(',').map((s) => s.trim()).filter(Boolean),
    });

    setIsAddModalOpen(false);
    setNewTitle('');
    setNewCompany('');
    setNewIndustry('');
    setNewApplyUrl('');
    setNewDescription('');
    setToastMessage('✓ New job opportunity added to board!');
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Filtered jobs
  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = job.title.toLowerCase().includes(q);
        const matchCompany = job.company.toLowerCase().includes(q);
        const matchLocation = job.location.toLowerCase().includes(q);
        const matchSkills = job.requiredSkills.some((s) => s.toLowerCase().includes(q));
        if (!matchTitle && !matchCompany && !matchLocation && !matchSkills) return false;
      }

      // Country
      if (selectedCountry !== 'all' && job.country !== selectedCountry) {
        return false;
      }

      // Category
      if (selectedCategory !== 'all' && job.category !== selectedCategory) {
        return false;
      }

      // Status
      if (selectedStatus !== 'all' && job.status !== selectedStatus) {
        return false;
      }

      // Eligibility Rule Filter
      if (eligibilityFilter === 'tracking') {
        const isTracking = job.category === 'server_side_tracking' || job.category === 'gtm_pixel';
        if (!isTracking) return false;
      } else if (eligibilityFilter === 'local_ads') {
        const isLocalAds =
          (job.category === 'google_ads' || job.category === 'facebook_ads' || job.category === 'paid_media') &&
          job.isLocalBusiness;
        if (!isLocalAds) return false;
      }

      return true;
    });
  }, [jobs, searchQuery, selectedCountry, selectedCategory, selectedStatus, eligibilityFilter]);

  const getCategoryBadge = (cat: JobCategory) => {
    switch (cat) {
      case 'server_side_tracking':
        return { label: 'Server-Side Tracking (CAPI)', bg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' };
      case 'gtm_pixel':
        return { label: 'GTM & Meta Pixel', bg: 'bg-teal-500/15 text-teal-300 border-teal-500/30' };
      case 'google_ads':
        return { label: 'Google Ads (PPC)', bg: 'bg-blue-500/15 text-blue-400 border-blue-500/30' };
      case 'facebook_ads':
        return { label: 'Facebook / Meta Ads', bg: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30' };
      case 'paid_media':
        return { label: 'Paid Media Specialist', bg: 'bg-purple-500/15 text-purple-400 border-purple-500/30' };
      default:
        return { label: 'Marketing', bg: 'bg-zinc-800 text-zinc-300 border-zinc-700' };
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 animate-in fade-in">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-2xl shadow-emerald-950/80 border border-emerald-400/40 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-white" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Header Bar with 9 AM Daily Scan & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-3xl bg-gradient-to-br from-zinc-900/90 via-zinc-900/60 to-zinc-950 border border-zinc-800 shadow-2xl relative overflow-hidden">
        <div className="flex items-center gap-3.5">
          <div className="p-3 bg-gradient-to-tr from-emerald-600 to-teal-500 rounded-2xl shadow-lg shadow-emerald-950/60 text-white shrink-0">
            <Briefcase className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl font-black text-zinc-100 tracking-tight">
                Global Job Opportunities (9 AM Hunter Feed)
              </h1>
              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
                <Clock className="h-3 w-3 text-emerald-400 animate-pulse" />
                9:00 AM Daily Feed
              </span>
              {jobsMode === 'live_jsearch' ? (
                <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/40">
                  🟢 Live JSearch API (Real Jobs)
                </span>
              ) : (
                <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  🟡 Template Mode (Connect Key for Live Jobs)
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 mt-1 max-w-3xl">
              প্রতিদিন সকাল ৯:০০ টার মধ্যে ইউএসএ, কানাডা, অস্ট্রেলিয়া ও আয়ারল্যান্ডের ফ্রেশ ট্র্যাকিং (যেকোনো ইন্ডাস্ট্রি) এবং পেইড মিডিয়া (শুধুমাত্র লোকাল বিজনেস) জব পোস্টের অটো-কালেকশন।
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={handleRefresh9AMJobs}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 text-xs font-bold transition-all shadow-lg shadow-emerald-950/50 active:scale-95 cursor-pointer disabled:opacity-50"
            title="Refresh today's 9 AM job listings"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Scanning Jobs...' : 'Refresh 9 AM Jobs'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-3.5 py-2.5 text-xs font-bold transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="h-4 w-4 text-emerald-400" />
            <span>Add Job</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700/80 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 px-3 py-2.5 text-xs font-medium transition-all cursor-pointer"
            title="Download CSV of all jobs"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* 1.5 RapidAPI JSearch Key Setup Banner (shown when in template fallback mode or API error) */}
      {(jobsMode !== 'live_jsearch' || apiError) && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/30 via-zinc-900 to-zinc-900 border border-amber-500/30 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <KeyRound className="h-4 w-4 text-amber-400 shrink-0" />
              <span>Real Live Jobs চালু করতে RapidAPI JSearch Key কানেক্ট করুন (১০০% আসল লিংক ও ডেসক্রিপশন)</span>
            </div>
            <a
              href="https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 hover:text-emerald-300 underline"
            >
              <span>Get Free RapidAPI Key (200/mo)</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          {apiError && (
            <div className="text-xs text-red-400 bg-red-950/40 border border-red-500/30 rounded-xl px-3 py-2">
              ⚠️ {apiError}
            </div>
          )}
          <form onSubmit={handleConnectRapidApiKey} className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              value={rapidApiKeyInput}
              onChange={(e) => setRapidApiKeyInput(e.target.value)}
              placeholder="Paste your X-RapidAPI-Key here (e.g. a1b2c3d4...)"
              className="flex-1 px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={isRefreshing || !rapidApiKeyInput.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Connect & Fetch Live Jobs</span>
            </button>
          </form>
        </div>
      )}

      {/* 2. User's Strategic Rules Banner */}
      <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800/80 text-zinc-300 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-zinc-100 uppercase tracking-wider">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span>Active Hunting Rules (আপনার নির্ধারিত ফিল্টার নিয়মাবলী)</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/25 flex items-start gap-2.5">
            <span className="text-base shrink-0">🎯</span>
            <div>
              <p className="font-bold text-emerald-300">১. ট্র্যাকিং রোলস (কোনো ধরাবাঁধা নেই):</p>
              <p className="text-zinc-400 text-[11px] mt-0.5">
                Google Tag Manager, Facebook Pixel, Meta CAPI ও Server-Side Tracking-এর ক্ষেত্রে E-commerce, Agency, SaaS বা যেকোনো ইন্ডাস্ট্রি প্রযোজ্য।
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/25 flex items-start gap-2.5">
            <span className="text-base shrink-0">🏪</span>
            <div>
              <p className="font-bold text-amber-300">২. পেইড মিডিয়া রোলস (শুধুমাত্র লোকাল বিজনেস):</p>
              <p className="text-zinc-400 text-[11px] mt-0.5">
                Google Ads, Facebook Ads এবং Paid Media Specialist-এর ক্ষেত্রে শুধুমাত্র Blue-Ocean High-Ticket Local Businesses (Foundation Repair, Septic, Epoxy Flooring, Tree Removal, Pool Remodeling, Yacht Detailing, Stairlifts) টার্গেট করা হবে।
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Summary Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800">
          <div className="text-xs text-zinc-400 font-medium">Total 9 AM Opportunities</div>
          <div className="text-2xl font-black text-zinc-100 font-mono mt-1">{totalJobsCount}</div>
          <div className="text-[11px] text-zinc-500 mt-0.5">10 Tracking + 10 Local Ads</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800">
          <div className="text-xs text-emerald-400 font-medium flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
            <span>Ready to Apply (New)</span>
          </div>
          <div className="text-2xl font-black text-emerald-300 font-mono mt-1">{newJobsCount}</div>
          <div className="text-[11px] text-emerald-500/80 mt-0.5">{appliedJobsCount} already applied</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800">
          <div className="text-xs text-teal-400 font-medium">Server-Side Tracking</div>
          <div className="text-2xl font-black text-teal-300 font-mono mt-1">{trackingJobsCount}</div>
          <div className="text-[11px] text-teal-500/80 mt-0.5">Meta CAPI & GTM (Global)</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800">
          <div className="text-xs text-amber-400 font-medium">Local Business Paid Ads</div>
          <div className="text-2xl font-black text-amber-300 font-mono mt-1">{localAdsJobsCount}</div>
          <div className="text-[11px] text-amber-500/80 mt-0.5">Foundation, Septic, Epoxy, Pools</div>
        </div>
      </div>

      {/* 4. Dedicated Dual-Track Filter Switcher: 10 Tracking vs 10 Paid Media */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Tab 1: All 20 Projects */}
        <button
          type="button"
          onClick={() => {
            setEligibilityFilter('all');
            setSelectedCategory('all');
          }}
          className={`p-4 rounded-2xl border transition-all text-left cursor-pointer ${
            eligibilityFilter === 'all'
              ? 'border-zinc-500 bg-zinc-800 text-white shadow-xl ring-2 ring-zinc-500/40'
              : 'border-zinc-800 bg-zinc-900/50 hover:bg-zinc-800/60 text-zinc-400'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider flex items-center gap-2">
              <span>🌐</span> All Projects
            </span>
            <span className="font-mono text-xs font-black px-2.5 py-0.5 rounded-full bg-zinc-950 text-zinc-200 border border-zinc-700">
              {jobs.length} Jobs
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-1.5 leading-snug">
            সম্পূর্ণ ২০টি সুযোগ (১০টি ট্র্যাকিং + ১০টি লোকাল পেইড মিডিয়া)
          </p>
        </button>

        {/* Tab 2: 10 Tracking Projects */}
        <button
          type="button"
          onClick={() => {
            setEligibilityFilter('tracking');
            setSelectedCategory('all');
          }}
          className={`p-4 rounded-2xl border transition-all text-left cursor-pointer ${
            eligibilityFilter === 'tracking'
              ? 'border-teal-500 bg-gradient-to-r from-teal-950/80 via-emerald-950/50 to-zinc-900 text-teal-100 shadow-xl shadow-teal-950/50 ring-2 ring-teal-500/60'
              : 'border-zinc-800 bg-zinc-900/50 hover:border-teal-500/40 text-zinc-400'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider flex items-center gap-2 text-teal-300">
              <span>🎯</span> 10 Tracking Projects
            </span>
            <span className="font-mono text-xs font-black px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/40">
              {trackingJobsCount} Jobs
            </span>
          </div>
          <p className="text-[11px] text-teal-300/80 mt-1.5 leading-snug">
            Meta CAPI, GA4 Server Containers, Stape, GTM (Shopify, SaaS, Agency)
          </p>
        </button>

        {/* Tab 3: 10 Paid Media Projects */}
        <button
          type="button"
          onClick={() => {
            setEligibilityFilter('local_ads');
            setSelectedCategory('all');
          }}
          className={`p-4 rounded-2xl border transition-all text-left cursor-pointer ${
            eligibilityFilter === 'local_ads'
              ? 'border-amber-500 bg-gradient-to-r from-amber-950/80 via-orange-950/50 to-zinc-900 text-amber-100 shadow-xl shadow-amber-950/50 ring-2 ring-amber-500/60'
              : 'border-zinc-800 bg-zinc-900/50 hover:border-amber-500/40 text-zinc-400'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider flex items-center gap-2 text-amber-300">
              <span>🏪</span> 10 Paid Media Projects
            </span>
            <span className="font-mono text-xs font-black px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
              {localAdsJobsCount} Jobs
            </span>
          </div>
          <p className="text-[11px] text-amber-300/80 mt-1.5 leading-snug">
            Google Ads & Meta Ads (Blue-Ocean Local: Foundation, Septic, Epoxy, Pools, Marine)
          </p>
        </button>
      </div>

      {/* 4. Filter Toolbar */}
      <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-3">
        {/* Top row: Search + Eligibility toggles */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by job title, company, skills, or city..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Quick Eligibility Filter Tabs */}
          <div className="flex items-center gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800 overflow-x-auto">
            <button
              type="button"
              onClick={() => setEligibilityFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                eligibilityFilter === 'all'
                  ? 'bg-zinc-800 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              All Jobs ({jobs.length})
            </button>
            <button
              type="button"
              onClick={() => setEligibilityFilter('tracking')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                eligibilityFilter === 'tracking'
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-teal-300'
              }`}
            >
              🎯 Tracking ({trackingJobsCount})
            </button>
            <button
              type="button"
              onClick={() => setEligibilityFilter('local_ads')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                eligibilityFilter === 'local_ads'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-amber-300'
              }`}
            >
              🏪 Local Business Ads ({localAdsJobsCount})
            </button>
          </div>
        </div>

        {/* Second row: Dropdowns for Country, Category, Status */}
        <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-zinc-800/80">
          <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-1">
            <SlidersHorizontal className="h-3 w-3" /> Filters:
          </span>

          {/* Country Selector */}
          <select
            value={selectedCountry}
            onChange={(e) => setSelectedCountry(e.target.value)}
            className="rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-300 focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="all">🌍 All Countries</option>
            <option value="USA">🇺🇸 USA</option>
            <option value="Canada">🇨🇦 Canada</option>
            <option value="Australia">🇦🇺 Australia</option>
            <option value="Ireland">🇮🇪 Ireland</option>
            <option value="UK">🇬🇧 United Kingdom</option>
          </select>

          {/* Category Selector */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-300 focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="all">🎯 All Job Roles</option>
            <option value="server_side_tracking">Server-Side Tracking (Meta CAPI)</option>
            <option value="gtm_pixel">GTM & Meta Pixel</option>
            <option value="google_ads">Google Ads (PPC)</option>
            <option value="facebook_ads">Facebook / Meta Ads</option>
            <option value="paid_media">Paid Media Specialist</option>
          </select>

          {/* Status Selector */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-300 focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="all">All Application Status</option>
            <option value="new">🟢 New / Unapplied</option>
            <option value="applied">✓ Applied</option>
            <option value="interviewing">🤝 Interviewing</option>
            <option value="saved">⭐ Saved</option>
          </select>

          {(searchQuery || selectedCountry !== 'all' || selectedCategory !== 'all' || selectedStatus !== 'all' || eligibilityFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCountry('all');
                setSelectedCategory('all');
                setSelectedStatus('all');
                setEligibilityFilter('all');
              }}
              className="text-xs text-zinc-400 hover:text-rose-400 ml-auto transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* 5. Job Cards Feed */}
      {filteredJobs.length === 0 ? (
        <div className="py-16 text-center rounded-3xl border border-zinc-800 bg-zinc-900/30 p-8 space-y-3">
          <Briefcase className="h-10 w-10 text-zinc-600 mx-auto" />
          <h3 className="text-base font-bold text-zinc-200">No matching jobs found</h3>
          <p className="text-xs text-zinc-500 max-w-md mx-auto">
            Try adjusting your search criteria or click &quot;Refresh 9 AM Jobs&quot; to fetch the latest opportunities.
          </p>
          <button
            type="button"
            onClick={handleRefresh9AMJobs}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 transition-all cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Fetch Fresh 9 AM Batch</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredJobs.map((job) => {
            const catBadge = getCategoryBadge(job.category);
            const isApplied = job.status === 'applied';
            const isPitchOpen = expandedPitchJobId === job.id;
            const isCopied = copiedPitchId === job.id;

            return (
              <div
                key={job.id}
                className={`rounded-2xl border transition-all p-4 sm:p-5 relative ${
                  isApplied
                    ? 'border-zinc-800/80 bg-zinc-900/30 opacity-75'
                    : 'border-zinc-800 bg-zinc-900/70 hover:border-zinc-700 shadow-lg'
                }`}
              >
                {/* Top strip: Country + Source + Post Time + Status */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-800/60">
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <span className="font-bold text-zinc-200 flex items-center gap-1.5">
                      <span className="text-base">{job.countryFlag}</span>
                      <span>{job.country}</span>
                    </span>
                    <span className="text-zinc-600">•</span>
                    <span className="text-zinc-400 flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-zinc-500" />
                      {job.location}
                    </span>
                    <span className="text-zinc-600">•</span>
                    <span className="font-semibold text-zinc-400 bg-zinc-800/80 px-2 py-0.5 rounded text-[10px]">
                      via {job.source}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-zinc-400 flex items-center gap-1">
                      <Clock className="h-3 w-3 text-zinc-500" />
                      {job.postedTime || '09:00 AM'}
                    </span>

                    {/* Status Badge */}
                    <span
                      className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full border ${
                        isApplied
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : job.status === 'interviewing'
                          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                          : 'bg-zinc-800 text-zinc-300 border-zinc-700'
                      }`}
                    >
                      {isApplied ? '✓ Applied' : job.status}
                    </span>
                  </div>
                </div>

                {/* Main Job Body */}
                <div className="pt-3.5 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-zinc-100 hover:text-emerald-300 transition-colors">
                        {job.title}
                      </h2>
                      <div className="flex items-center gap-2 text-xs text-zinc-400 mt-1 flex-wrap">
                        <span className="font-semibold text-zinc-200 flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5 text-zinc-500" />
                          {job.company}
                        </span>

                        {job.businessIndustry && (
                          <>
                            <span className="text-zinc-600">•</span>
                            <span className="text-zinc-400">Industry: {job.businessIndustry}</span>
                          </>
                        )}

                        {job.salaryOrRate && (
                          <>
                            <span className="text-zinc-600">•</span>
                            <span className="font-mono font-bold text-emerald-400 flex items-center gap-1">
                              <DollarSign className="h-3 w-3" />
                              {job.salaryOrRate}
                            </span>
                          </>
                        )}

                        <span className="text-zinc-600">•</span>
                        <span className="text-zinc-400 font-medium bg-zinc-800/60 px-2 py-0.2 rounded text-[10px]">
                          {job.jobType}
                        </span>
                      </div>
                    </div>

                    {/* Role & Rule Compliance Badges */}
                    <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                      {/* Track Indicator: Tracking vs Local Paid Media */}
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.8 rounded-lg border ${
                          job.category === 'server_side_tracking' || job.category === 'gtm_pixel'
                            ? 'bg-teal-950/70 text-teal-300 border-teal-500/40'
                            : 'bg-amber-950/70 text-amber-300 border-amber-500/40'
                        }`}
                      >
                        {job.category === 'server_side_tracking' || job.category === 'gtm_pixel'
                          ? '🎯 Tracking Project'
                          : '🏪 Local Paid Media'}
                      </span>

                      <span className={`text-[10px] font-bold px-2 py-0.8 rounded-lg border ${catBadge.bg}`}>
                        {catBadge.label}
                      </span>

                      <span
                        className={`text-[10px] font-semibold px-2 py-0.8 rounded-lg border ${
                          job.isLocalBusiness
                            ? 'bg-amber-950/40 text-amber-300 border-amber-500/30'
                            : 'bg-zinc-800 text-zinc-300 border-zinc-700'
                        }`}
                      >
                        {job.isLocalBusiness ? '🏪 Local Business' : '🏢 Any Industry'}
                      </span>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-zinc-300/90 leading-relaxed">
                    {job.description}
                  </p>

                  {/* Skills Pills */}
                  {job.requiredSkills && job.requiredSkills.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      {job.requiredSkills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-zinc-950 text-zinc-400 border border-zinc-800"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Rule Note */}
                  <div className="text-[11px] font-medium text-emerald-400/90 flex items-center gap-1.5 pt-0.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>{job.ruleEligibilityNote}</span>
                  </div>

                  {/* Expandable Custom Proposal Pitch Preview */}
                  {isPitchOpen && (
                    <div className="mt-3 p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2 animate-in fade-in">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-emerald-400" />
                          Tailored Cover Letter / Proposal Pitch
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyPitch(job)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 hover:underline cursor-pointer"
                        >
                          {isCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                          <span>{isCopied ? 'Copied!' : 'Copy Pitch'}</span>
                        </button>
                      </div>
                      <pre className="text-xs text-zinc-300 whitespace-pre-wrap font-sans bg-zinc-900/60 p-3 rounded-lg border border-zinc-800/80 leading-relaxed">
                        {job.proposalPitch || generateCustomProposalPitch(job)}
                      </pre>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-zinc-800/70">
                    <div className="flex items-center gap-2">
                      {/* Mark as Applied Toggle */}
                      <button
                        type="button"
                        onClick={() => {
                          if (isApplied) {
                            updateJob(job.id, { status: 'new', appliedAt: undefined });
                            setToastMessage(`Job status reset to New.`);
                          } else {
                            markJobApplied(job.id);
                            setToastMessage(`✓ Marked as Applied for "${job.company}"!`);
                          }
                          setTimeout(() => setToastMessage(null), 3000);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                          isApplied
                            ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700'
                            : 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40'
                        }`}
                      >
                        {isApplied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <Send className="h-3.5 w-3.5" />}
                        <span>{isApplied ? 'Applied ✓' : 'Mark as Applied'}</span>
                      </button>

                      {/* View / Toggle Pitch */}
                      <button
                        type="button"
                        onClick={() => setExpandedPitchJobId(isPitchOpen ? null : job.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900/80 hover:bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-300 transition-colors cursor-pointer"
                      >
                        <span>{isPitchOpen ? 'Hide Pitch' : 'View Proposal'}</span>
                        {isPitchOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                      </button>

                      {/* Delete Job button */}
                      <button
                        type="button"
                        onClick={() => {
                          deleteJob(job.id);
                          setToastMessage(`Job removed.`);
                          setTimeout(() => setToastMessage(null), 2500);
                        }}
                        title="Remove job from board"
                        className="p-2 text-zinc-500 hover:text-rose-400 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Copy Tailored Pitch */}
                      <button
                        type="button"
                        onClick={() => handleCopyPitch(job)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                          isCopied
                            ? 'bg-emerald-600 text-white shadow-emerald-950/50'
                            : 'border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
                        }`}
                        title="Copy ready-to-paste proposal pitch"
                      >
                        {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5 text-emerald-400" />}
                        <span>{isCopied ? 'Pitch Copied!' : 'Copy Proposal Pitch'}</span>
                      </button>

                      {/* Primary Action: Direct Apply Link */}
                      <a
                        href={job.applyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-950/60 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                      >
                        <span>Apply on {job.source}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 6. Modal: Add Custom Job */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-xl rounded-3xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                <Plus className="h-4 w-4 text-emerald-400" />
                Add New Job Opportunity
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-200 text-xs font-bold cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            <form onSubmit={handleCreateCustomJob} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-zinc-400 font-semibold mb-1">Job Title *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Meta CAPI Specialist or Google Ads (Foundation Repair)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Company / Business Name *</label>
                  <input
                    type="text"
                    required
                    value={newCompany}
                    onChange={(e) => setNewCompany(e.target.value)}
                    placeholder="e.g. Apex Health Group"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Target Country *</label>
                  <select
                    value={newCountry}
                    onChange={(e) => setNewCountry(e.target.value as JobTargetCountry)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="USA">🇺🇸 USA</option>
                    <option value="Canada">🇨🇦 Canada</option>
                    <option value="Australia">🇦🇺 Australia</option>
                    <option value="Ireland">🇮🇪 Ireland</option>
                    <option value="UK">🇬🇧 United Kingdom</option>
                    <option value="Remote">🌐 Remote / Global</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Role Category *</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as JobCategory)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="server_side_tracking">Server-Side Tracking (Meta CAPI)</option>
                    <option value="gtm_pixel">GTM & Meta Pixel</option>
                    <option value="google_ads">Google Ads (PPC)</option>
                    <option value="facebook_ads">Facebook / Meta Ads</option>
                    <option value="paid_media">Paid Media Specialist</option>
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Business Type *</label>
                  <select
                    value={newBusinessType}
                    onChange={(e) => setNewBusinessType(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="local_business">🏪 Local Business (Foundation, Septic, Epoxy, Pools, etc.)</option>
                    <option value="agency">🏢 Marketing / Web Agency</option>
                    <option value="ecommerce">🛒 E-commerce Store</option>
                    <option value="saas">💻 SaaS / Tech Platform</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Industry / Niche</label>
                  <input
                    type="text"
                    value={newIndustry}
                    onChange={(e) => setNewIndustry(e.target.value)}
                    placeholder="e.g. Foundation Repair, Septic, Epoxy Flooring"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Salary or Rate</label>
                  <input
                    type="text"
                    value={newRate}
                    onChange={(e) => setNewRate(e.target.value)}
                    placeholder="e.g. $45 - $60 / hr or $2,500/mo"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Direct Apply URL</label>
                  <input
                    type="url"
                    value={newApplyUrl}
                    onChange={(e) => setNewApplyUrl(e.target.value)}
                    placeholder="https://linkedin.com/jobs/..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Job Source</label>
                  <select
                    value={newSource}
                    onChange={(e) => setNewSource(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="Indeed">Indeed</option>
                    <option value="ZipRecruiter">ZipRecruiter</option>
                    <option value="Glassdoor">Glassdoor</option>
                    <option value="Direct">Direct / Company Career Page</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 font-semibold mb-1">Required Skills (comma-separated)</label>
                <input
                  type="text"
                  value={newSkills}
                  onChange={(e) => setNewSkills(e.target.value)}
                  placeholder="Meta CAPI, GTM, GA4, CallRail, Google Ads"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-zinc-400 font-semibold mb-1">Job Description / Requirements</label>
                <textarea
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Key responsibilities and client requirements..."
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-zinc-700 text-zinc-300 hover:bg-zinc-800 font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all cursor-pointer"
                >
                  Save Job Opportunity
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
