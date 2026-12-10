'use client';

import React, { useState, useEffect } from 'react';
import { useCRMStore } from '@/lib/store';
import { getTodayISO } from '@/lib/date-utils';
import {
  Bot,
  Sparkles,
  KeyRound,
  Copy,
  CheckCircle2,
  Send,
  MessageSquare,
  Briefcase,
  ShieldAlert,
  ExternalLink,
  RefreshCw,
  Share2,
} from 'lucide-react';

const GEMINI_KEY_STORAGE = 'nexus_gemini_api_key';

type SubMode = 'personalize_outreach' | 'objection_reply' | 'job_proposal' | 'agent_chat';

export const AIAgentView: React.FC = () => {
  const leads = useCRMStore((s) => s.leads) || [];
  const jobs = useCRMStore((s) => s.jobs) || [];
  const socialPosts = useCRMStore((s) => s.socialPosts) || [];
  const mergeSocialPosts = useCRMStore((s) => s.mergeSocialPosts);
  const [isSyncingSocial, setIsSyncingSocial] = useState(false);

  const [geminiKey, setGeminiKey] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem(GEMINI_KEY_STORAGE) || '' : ''
  );
  const [hasServerKey, setHasServerKey] = useState(false);
  const [subMode, setSubMode] = useState<SubMode>('personalize_outreach');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState('');
  const [copied, setCopied] = useState(false);
  const [keySavedToast, setKeySavedToast] = useState(false);

  // Mode 1: Outreach
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [customBusiness, setCustomBusiness] = useState('');
  const [customWebsite, setCustomWebsite] = useState('');
  const [customNotes, setCustomNotes] = useState('');
  const [stageLabel, setStageLabel] = useState('Day 1: Initial Outreach');
  const [channel, setChannel] = useState<'WhatsApp' | 'Email'>('WhatsApp');

  // Mode 2: Objection Reply
  const [prospectReply, setProspectReply] = useState('');
  const [replyContext, setReplyContext] = useState('');

  // Mode 3: Job Proposal
  const [selectedJobId, setSelectedJobId] = useState('');
  const [customJobDesc, setCustomJobDesc] = useState('');

  // Mode 4: Strategist Chat
  const [chatPrompt, setChatPrompt] = useState('');

  useEffect(() => {
    fetch('/api/ai')
      .then((r) => r.json())
      .then((d) => {
        if (d?.configured) setHasServerKey(true);
      })
      .catch(() => {});

    fetch('/api/social-posts/sync')
      .then((r) => r.json())
      .then((d) => {
        if (d?.success && Array.isArray(d.posts) && d.posts.length > 0) {
          mergeSocialPosts(d.posts);
        }
      })
      .catch(() => {});
  }, [mergeSocialPosts]);

  const handleRefreshSocialReport = async () => {
    setIsSyncingSocial(true);
    try {
      const res = await fetch('/api/social-posts/sync');
      const d = await res.json();
      if (d?.success && Array.isArray(d.posts) && d.posts.length > 0) {
        mergeSocialPosts(d.posts);
      }
    } catch {
      // ignore transient network errors
    } finally {
      setIsSyncingSocial(false);
    }
  };

  const todayISO = getTodayISO();
  const todaysSocialPosts = socialPosts.filter((p) => p.scheduledDate === todayISO);
  const publishedToday = todaysSocialPosts.filter((p) => p.status === 'published');
  const recentSyncedPosts = [...socialPosts]
    .sort((a, b) => (b.scheduledDate || '').localeCompare(a.scheduledDate || ''))
    .slice(0, 6);

  const slotStatuses = [
    {
      label: 'Facebook Ads',
      done: publishedToday.some(
        (p) => p.id.includes('facebook_ads') || p.title.toLowerCase().includes('facebook ads')
      ),
    },
    {
      label: 'Google Ads',
      done: publishedToday.some(
        (p) => p.id.includes('google_ads') || p.title.toLowerCase().includes('google ads')
      ),
    },
    {
      label: 'Server-Side Tracking',
      done: publishedToday.some(
        (p) =>
          p.id.includes('server_side') ||
          p.title.toLowerCase().includes('server-side') ||
          p.title.toLowerCase().includes('server side')
      ),
    },
  ];

  const handleAnalyzeSocialWithAI = () => {
    const summaryLines = recentSyncedPosts
      .map(
        (p) =>
          `- [${p.scheduledDate}] (${p.platform.toUpperCase()}) ${p.title} | Status: ${p.status} | URL: ${p.postUrl || 'N/A'}`
      )
      .join('\n');

    runAgent('agent_chat', {
      message: `আজকের (${todayISO}) এবং সাম্প্রতিক সোশ্যাল মিডিয়া অটো-পোস্ট রিপোর্ট বিশ্লেষণ করে বাংলায় একটি সংক্ষিপ্ত রিপোর্ট ও পরবর্তী করণীয় দাও:\n\nToday Published Count: ${publishedToday.length}\nSlot Checklist:\n${slotStatuses.map((s) => `- ${s.label}: ${s.done ? 'Published' : 'Pending'}`).join('\n')}\n\nRecent Posts:\n${summaryLines || 'No posts synced yet.'}`,
      crmSummary: `Today: ${todayISO}, Published Today: ${publishedToday.length}, Total Synced Posts: ${socialPosts.length}`,
    });
  };

  const isKeyReady = hasServerKey || Boolean(geminiKey.trim());

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!geminiKey.trim()) return;
    if (typeof window !== 'undefined') {
      localStorage.setItem(GEMINI_KEY_STORAGE, geminiKey.trim());
    }
    setError(null);
    setKeySavedToast(true);
    setTimeout(() => setKeySavedToast(false), 3000);
  };

  const runAgent = async (mode: SubMode, payload: Record<string, unknown>) => {
    setIsLoading(true);
    setError(null);
    setCopied(false);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (geminiKey.trim()) {
        headers['x-gemini-key'] = geminiKey.trim();
      }
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers,
        body: JSON.stringify({ mode, payload }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to generate AI response.');
        return;
      }
      setOutput(data.output || '');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Network error calling AI Agent');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateOutreach = (e: React.FormEvent) => {
    e.preventDefault();
    const lead = leads.find((l) => l.id === selectedLeadId);
    runAgent('personalize_outreach', {
      name: lead?.name || customBusiness || 'Prospect',
      company: lead?.company || customBusiness || 'Your Business',
      website: lead?.website || customWebsite,
      niche: lead?.niche || 'Local Business / Agency',
      notes: lead?.notes || customNotes,
      stageLabel,
      channel,
    });
  };

  const handleGenerateReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prospectReply.trim()) return;
    runAgent('objection_reply', {
      prospectReply,
      context: replyContext || 'High-ticket local ads / server-side tracking pitch',
    });
  };

  const handleGenerateProposal = (e: React.FormEvent) => {
    e.preventDefault();
    const job = jobs.find((j) => j.id === selectedJobId);
    runAgent('job_proposal', {
      title: job?.title || 'Paid Media / Server-Side Tracking Specialist',
      company: job?.company || 'Hiring Team',
      country: job?.country || 'International',
      industry: job?.businessIndustry || 'Local Service / Digital',
      description: job?.description || customJobDesc,
    });
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatPrompt.trim()) return;
    const publishedToday = socialPosts.filter((p) => p.status === 'published').length;
    runAgent('agent_chat', {
      message: chatPrompt,
      crmSummary: `Leads: ${leads.length}, Jobs in Feed: ${jobs.length}, Published Social Posts: ${publishedToday}`,
    });
  };

  const handleCopyOutput = () => {
    if (!output) return;
    navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16 animate-in fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-900/80 to-zinc-950 border border-zinc-800 shadow-2xl">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-tr from-violet-600 to-cyan-500 text-white shadow-lg shadow-violet-950/50">
            <Bot className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl font-black text-zinc-100 tracking-tight">
                Autonomous AI Sales Agent
              </h1>
              <span
                className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                  isKeyReady
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                }`}
              >
                {isKeyReady ? '🟢 Gemini AI Agent Active' : '🟡 Connect Gemini Key'}
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-1">
              পার্সোনালাইজড WhatsApp/Email আউটরিচ, ক্লায়েন্ট Objection Reply এবং জব প্রপোজাল অটো-জেনারেট করুন।
            </p>
          </div>
        </div>
      </div>

      {/* API Key Connect Banner */}
      {!hasServerKey && (
        <div className="p-4 rounded-2xl bg-zinc-900/70 border border-violet-500/30 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="font-bold text-violet-300 flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-violet-400" />
              <span>Gemini API Key যুক্ত করুন (অথবা Vercel-এ GEMINI_API_KEY সেট করুন)</span>
            </span>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-cyan-400 hover:underline font-semibold"
            >
              <span>Get Free Gemini API Key</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <form onSubmit={handleSaveKey} className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="Paste your Gemini API Key (AIza...)"
              className="flex-1 px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-violet-500"
            />
            <button
              type="submit"
              className={`px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer transition inline-flex items-center justify-center gap-1.5 ${
                keySavedToast
                  ? 'bg-emerald-600 hover:bg-emerald-500'
                  : 'bg-violet-600 hover:bg-violet-500'
              }`}
            >
              {keySavedToast ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Key Saved!</span>
                </>
              ) : (
                <span>Save Key in Browser</span>
              )}
            </button>
          </form>
        </div>
      )}

      {/* Live Social Media Automation Report inside AI Agent */}
      <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-bold text-zinc-100">
              Live Social Media Post Report ({todayISO})
            </h2>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              {publishedToday.length} Live Today • {socialPosts.length} Total
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRefreshSocialReport}
              disabled={isSyncingSocial}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 text-cyan-400 ${isSyncingSocial ? 'animate-spin' : ''}`} />
              <span>{isSyncingSocial ? 'Syncing...' : 'Sync Report'}</span>
            </button>
            <button
              type="button"
              onClick={handleAnalyzeSocialWithAI}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="h-3 w-3" />
              <span>AI Report Summary</span>
            </button>
          </div>
        </div>

        {/* 3-Slot Bullet Checklist */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {slotStatuses.map((slot) => (
            <div
              key={slot.label}
              className={`px-3 py-2 rounded-xl border text-xs flex items-center justify-between ${
                slot.done
                  ? 'bg-emerald-950/25 border-emerald-500/30 text-emerald-200'
                  : 'bg-zinc-950/60 border-zinc-800 text-zinc-400'
              }`}
            >
              <span className="flex items-center gap-1.5 font-semibold">
                <span>•</span>
                <span>{slot.label}</span>
              </span>
              {slot.done ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              ) : (
                <span className="text-[10px] font-mono text-zinc-500">Pending</span>
              )}
            </div>
          ))}
        </div>

        {/* Recent Synced Posts List */}
        {recentSyncedPosts.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
            {recentSyncedPosts.map((post) => (
              <div
                key={post.id}
                className="px-3 py-2 rounded-xl bg-zinc-950/70 border border-zinc-800/80 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${
                        post.platform === 'facebook'
                          ? 'bg-blue-500/15 text-blue-300'
                          : 'bg-sky-500/15 text-sky-300'
                      }`}
                    >
                      {post.platform}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500">{post.scheduledDate}</span>
                    <span
                      className={`text-[10px] font-mono ${
                        post.status === 'published' ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {post.status === 'published' ? '● Live' : '● Draft/Failed'}
                    </span>
                  </div>
                  <p className="text-zinc-200 font-medium truncate mt-0.5">{post.title}</p>
                </div>
                {post.postUrl && (
                  <a
                    href={post.postUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] text-cyan-300"
                  >
                    <span>View</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {[
          { id: 'personalize_outreach' as SubMode, label: 'Outreach Writer', icon: Send },
          { id: 'objection_reply' as SubMode, label: 'Objection Handler', icon: ShieldAlert },
          { id: 'job_proposal' as SubMode, label: 'Job Proposal AI', icon: Briefcase },
          { id: 'agent_chat' as SubMode, label: 'AI Strategist Chat', icon: MessageSquare },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubMode(tab.id)}
              className={`p-3 rounded-2xl border text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                active
                  ? 'bg-violet-600/20 border-violet-500 text-violet-200 shadow-lg'
                  : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Input Form */}
        <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-4">
          {subMode === 'personalize_outreach' && (
            <form onSubmit={handleGenerateOutreach} className="space-y-3 text-xs">
              <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet-400" />
                <span>Lead Outreach Message Generator</span>
              </h2>
              {leads.length > 0 && (
                <div>
                  <label className="block text-zinc-400 mb-1">Select CRM Lead (Optional)</label>
                  <select
                    value={selectedLeadId}
                    onChange={(e) => setSelectedLeadId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200"
                  >
                    <option value="">-- Or enter custom prospect below --</option>
                    {leads.slice(0, 50).map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name} ({l.website || l.phoneRaw})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {!selectedLeadId && (
                <>
                  <input
                    type="text"
                    value={customBusiness}
                    onChange={(e) => setCustomBusiness(e.target.value)}
                    placeholder="Business / Contact Name (e.g. Apex Foundation Repair)"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200"
                  />
                  <input
                    type="text"
                    value={customWebsite}
                    onChange={(e) => setCustomWebsite(e.target.value)}
                    placeholder="Website (e.g. apexfoundation.com)"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200"
                  />
                  <textarea
                    rows={3}
                    value={customNotes}
                    onChange={(e) => setCustomNotes(e.target.value)}
                    placeholder="Audit notes (e.g. No Meta Pixel, slow site, Google Ads landing on homepage)"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200"
                  />
                </>
              )}
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as 'WhatsApp' | 'Email')}
                  className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200"
                >
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="Email">Email</option>
                </select>
                <select
                  value={stageLabel}
                  onChange={(e) => setStageLabel(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200"
                >
                  <option value="Day 1: Initial Outreach">Day 1: Initial</option>
                  <option value="Day 4: Follow-up 1">Day 4: Follow-up 1</option>
                  <option value="Day 8: Follow-up 2">Day 8: Follow-up 2</option>
                  <option value="Day 13: Follow-up 3">Day 13: Follow-up 3</option>
                  <option value="Day 19: Break-up Message">Day 19: Break-up</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>{isLoading ? 'Generating...' : 'Generate Personalized Message'}</span>
              </button>
            </form>
          )}

          {subMode === 'objection_reply' && (
            <form onSubmit={handleGenerateReply} className="space-y-3 text-xs">
              <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-amber-400" />
                <span>Client Reply &amp; Objection Handler</span>
              </h2>
              <textarea
                required
                rows={4}
                value={prospectReply}
                onChange={(e) => setProspectReply(e.target.value)}
                placeholder='Paste what the client replied (e.g. "We already have an agency" or "Send me your pricing first")'
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200"
              />
              <input
                type="text"
                value={replyContext}
                onChange={(e) => setReplyContext(e.target.value)}
                placeholder="Context (e.g. Dubai Car Detailing Studio, pitched Meta CAPI + Google Ads)"
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200"
              />
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>{isLoading ? 'Analyzing...' : 'Generate 3 Strategic Replies'}</span>
              </button>
            </form>
          )}

          {subMode === 'job_proposal' && (
            <form onSubmit={handleGenerateProposal} className="space-y-3 text-xs">
              <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-emerald-400" />
                <span>Custom Job Proposal Generator</span>
              </h2>
              {jobs.length > 0 && (
                <select
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200"
                >
                  <option value="">-- Select a job from 9 AM Feed or paste below --</option>
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      [{j.country}] {j.title} — {j.company}
                    </option>
                  ))}
                </select>
              )}
              {!selectedJobId && (
                <textarea
                  required
                  rows={5}
                  value={customJobDesc}
                  onChange={(e) => setCustomJobDesc(e.target.value)}
                  placeholder="Paste the job description here..."
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200"
                />
              )}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>{isLoading ? 'Writing Pitch...' : 'Write Tailored Proposal'}</span>
              </button>
            </form>
          )}

          {subMode === 'agent_chat' && (
            <form onSubmit={handleSendChat} className="space-y-3 text-xs">
              <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-cyan-400" />
                <span>Ask AI Sales Strategist</span>
              </h2>
              <textarea
                required
                rows={5}
                value={chatPrompt}
                onChange={(e) => setChatPrompt(e.target.value)}
                placeholder="Ask anything (e.g. Give me 5 high-converting hooks for Foundation Repair Google Ads clients in USA)"
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200"
              />
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isLoading ? 'Thinking...' : 'Ask AI Agent'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Right: AI Output */}
        <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col justify-between min-h-[280px]">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
              <span className="text-xs font-bold text-zinc-300 flex items-center gap-2">
                <Bot className="h-4 w-4 text-violet-400" />
                <span>AI Agent Output</span>
              </span>
              {output && (
                <button
                  type="button"
                  onClick={handleCopyOutput}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 cursor-pointer"
                >
                  {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy'}</span>
                </button>
              )}
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-300">
                ⚠️ {error}
              </div>
            )}

            {output ? (
              <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-zinc-200 leading-relaxed">
                {output}
              </pre>
            ) : (
              <div className="text-xs text-zinc-500 py-10 text-center">
                বাম পাশ থেকে যেকোনো মোড সিলেক্ট করে রান করুন—AI Agent এখানে রেডি-টু-সেন্ড আউটপুট তৈরি করে দেবে।
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
