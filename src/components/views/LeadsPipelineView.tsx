'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useCRMStore } from '@/lib/store';
import { Lead, CadenceStageNumber, KillSwitchStatus, StageViewStatus } from '@/types/crm';
import { STAGE_TITLES, getTodayISO, addDays, getDaysAgo } from '@/lib/date-utils';
import { CountryBadge } from '../common/CountryBadge';
import { PhoneBadge } from '../common/PhoneBadge';
import { ProspectTimeBadge } from '../common/ProspectTimeBadge';
import { LeadWarmthBadge } from '../common/LeadWarmthBadge';
import { DomainBadge } from '../common/DomainBadge';
import { LeadMetaBadges } from '../common/LeadMetaBadges';
import { NicheDropdown } from '../common/NicheDropdown';
import { calculateLeadWarmth } from '@/lib/warmth';
import { ObjectionBusterModal } from '../modals/ObjectionBusterModal';
import { SnoozeModal } from '../modals/SnoozeModal';
import { CadenceStage } from '@/types/crm';
import {
  Users,
  Search,
  Calendar,
  Trash2,
  Filter,
  LayoutGrid,
  List,
  Sparkles,
  ExternalLink,
  Download,
  CheckCircle2,
  FileEdit,
  ShieldAlert,
  Flame,
  Clock,
  RotateCcw,
  Globe,
  Building2,
  Code,
  Zap,
  CheckSquare,
  Square,
  Plus,
} from 'lucide-react';
import { exportLeadsToCSV } from '@/lib/csv-export';

interface LeadsPipelineViewProps {
  onScheduleMeeting: (leadId: string) => void;
  onOpenNewLead: () => void;
}

export const LeadsPipelineView: React.FC<LeadsPipelineViewProps> = ({
  onScheduleMeeting,
  onOpenNewLead,
}) => {
  const leads = useCRMStore((s) => s.leads);
  const stages = useCRMStore((s) => s.stages);
  const setStageViewStatus = useCRMStore((s) => s.setStageViewStatus);
  const deleteLead = useCRMStore((s) => s.deleteLead);
  const advanceLeadStage = useCRMStore((s) => s.advanceLeadStage);
  const setKillSwitch = useCRMStore((s) => s.setKillSwitch);
  const reviveLead = useCRMStore((s) => s.reviveLead);
  const searchQuery = useCRMStore((s) => s.searchQuery);
  const niches = useCRMStore((s) => s.niches);
  const selectedNicheFilter = useCRMStore((s) => s.selectedNicheFilter);
  const setSelectedNicheFilter = useCRMStore((s) => s.setSelectedNicheFilter);
  const setLeadNote = useCRMStore((s) => s.setLeadNote);
  const updateLead = useCRMStore((s) => s.updateLead);
  const autoClassifyAllLeadsNiches = useCRMStore((s) => s.autoClassifyAllLeadsNiches);
  const queueLeadForToday = useCRMStore((s) => s.queueLeadForToday);
  const queueBatchLeadsForToday = useCRMStore((s) => s.queueBatchLeadsForToday);
  const queueFromPool = useCRMStore((s) => s.queueFromPool);
  const removeFromTodayQueue = useCRMStore((s) => s.removeFromTodayQueue);
  const sendAndAutoAdvance = useCRMStore((s) => s.sendAndAutoAdvance);
  const importBDLeadsPool = useCRMStore((s) => s.importBDLeadsPool);
  const mergeHuntedLeads = useCRMStore((s) => s.mergeHuntedLeads);

  useEffect(() => {
    fetch('/api/hunter-sync', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        const rawLeads = d?.huntedLeads?.leads;
        if (d?.success && Array.isArray(rawLeads) && rawLeads.length > 0) {
          const added = mergeHuntedLeads(rawLeads);
          if (added > 0) {
            setToastMessage(`🤖 24/7 Lead Hunter synced ${added} new lead${added > 1 ? 's' : ''} into Leads Pool!`);
            setTimeout(() => setToastMessage(null), 4000);
          }
        }
      })
      .catch(() => {});
  }, [mergeHuntedLeads]);

  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [filterStage, setFilterStage] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterCountry, setFilterCountry] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('all');
  const [filterExactDate, setFilterExactDate] = useState<string>('');
  const [filterWarmth, setFilterWarmth] = useState<string>('all');
  const [filterWebsiteOnly, setFilterWebsiteOnly] = useState<boolean>(false);
  const [queueStatusFilter, setQueueStatusFilter] = useState<'all' | 'pool' | 'queued' | 'in_cadence'>('pool');
  const [selectedLeadIds, setSelectedLeadIds] = useState<Set<string>>(new Set());
  const [mobileKanbanStage, setMobileKanbanStage] = useState<number | 'all'>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [editingNoteLeadId, setEditingNoteLeadId] = useState<string | null>(null);
  const [tempNoteText, setTempNoteText] = useState<string>('');
  const [editingReportLeadId, setEditingReportLeadId] = useState<string | null>(null);
  const [tempReportText, setTempReportText] = useState<string>('');
  const [selectedObjectionLead, setSelectedObjectionLead] = useState<Lead | null>(null);
  const [snoozeTarget, setSnoozeTarget] = useState<{ lead: Lead; stage: CadenceStage } | null>(null);

  const handleMessageSent = (lead: Lead) => {
    advanceLeadStage(lead.id);
    const nextLabel = lead.currentStage < 5 ? `Follow-up ${lead.currentStage + 1}` : 'Completed';
    setToastMessage(`✓ Message Sent! "${lead.name}" moved to ${nextLabel}. Next touchpoint auto-scheduled.`);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleRevive = (lead: Lead) => {
    const { whatsappUrl } = reviveLead(lead.id);
    setToastMessage(`✓ "${lead.name}" revived into active pipeline Stage 0!`);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
    if (whatsappUrl) {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    }
  };

  // Niche, Queue & Website Counts
  const agencyCount = useMemo(
    () => leads.filter((l) => l.niche === 'Website Development Agency').length,
    [leads]
  );
  const developerCount = useMemo(
    () => leads.filter((l) => l.niche === 'Website Developer').length,
    [leads]
  );
  const websiteCount = useMemo(
    () => leads.filter((l) => Boolean(l.website)).length,
    [leads]
  );
  const poolCount = useMemo(
    () =>
      leads.filter(
        (l) => l.killSwitchStatus === 'active' && l.currentStage === 0 && !l.isQueuedForToday
      ).length,
    [leads]
  );
  const queuedTodayCount = useMemo(
    () =>
      leads.filter(
        (l) => l.killSwitchStatus === 'active' && l.currentStage === 0 && l.isQueuedForToday
      ).length,
    [leads]
  );
  const cadenceActiveCount = useMemo(
    () => leads.filter((l) => l.killSwitchStatus === 'active' && l.currentStage > 0).length,
    [leads]
  );

  const handleAutoClassifyAll = () => {
    const { agencyCount: agCount, developerCount: devCount } = autoClassifyAllLeadsNiches();
    setToastMessage(
      `✓ Auto-classified all leads: ${agCount} Agencies (🏢) and ${devCount} Developers (💻)!`
    );
    setTimeout(() => setToastMessage(null), 4500);
  };

  const handleImportBDLeads = () => {
    const count = importBDLeadsPool();
    if (count > 0) {
      setToastMessage(`✓ ${count} Bangladesh Web Developer & Agency leads added to pool! Domains synced.`);
    } else {
      setToastMessage(`ℹ All 212 Bangladesh leads are already in your pipeline pool.`);
    }
    setTimeout(() => setToastMessage(null), 4500);
  };

  // Extract unique countries
  const countries = useMemo(() => {
    const map = new Map<string, { iso: string; name: string; flag: string }>();
    leads.forEach((l) => {
      if (l.isoCode) {
        map.set(l.isoCode, { iso: l.isoCode, name: l.countryName, flag: l.flagEmoji });
      }
    });
    return Array.from(map.values());
  }, [leads]);

  // Compute duplicate lead IDs (leads sharing same phone or email)
  const duplicateLeadIds = useMemo(() => {
    const phoneMap = new Map<string, string[]>();
    const emailMap = new Map<string, string[]>();

    leads.forEach((l) => {
      const sanitized = l.phoneSanitized || (l.phoneRaw ? l.phoneRaw.replace(/\D/g, '') : '');
      if (sanitized && sanitized.length >= 6) {
        const arr = phoneMap.get(sanitized) || [];
        arr.push(l.id);
        phoneMap.set(sanitized, arr);
      }
      if (l.email && l.email.trim()) {
        const em = l.email.trim().toLowerCase();
        const arr = emailMap.get(em) || [];
        arr.push(l.id);
        emailMap.set(em, arr);
      }
    });

    const dupSet = new Set<string>();
    phoneMap.forEach((ids) => {
      if (ids.length > 1) ids.forEach((id) => dupSet.add(id));
    });
    emailMap.forEach((ids) => {
      if (ids.length > 1) ids.forEach((id) => dupSet.add(id));
    });

    return dupSet;
  }, [leads]);

  // Filtered Leads with Date Range Support
  const filteredLeads = useMemo(() => {
    const today = getTodayISO();
    return leads.filter((lead) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchName = lead.name.toLowerCase().includes(q);
        const matchPhone = lead.phoneRaw.includes(q);
        const matchCompany = lead.company?.toLowerCase().includes(q);
        const matchWebsite = lead.website?.toLowerCase().includes(q);
        const matchCountry = lead.countryName.toLowerCase().includes(q);
        const matchNiche = lead.niche?.toLowerCase().includes(q);
        const matchReport = lead.shortReport?.toLowerCase().includes(q);
        if (!matchName && !matchPhone && !matchCompany && !matchWebsite && !matchCountry && !matchNiche && !matchReport) return false;
      }

      if (filterStage !== 'all' && lead.currentStage !== parseInt(filterStage, 10)) {
        return false;
      }

      if (filterStatus === 'duplicates') {
        if (!duplicateLeadIds.has(lead.id)) return false;
      } else if (filterStatus === 'revivable') {
        const daysInactive = getDaysAgo(lead.updatedAt || lead.createdAt);
        const isDormant = lead.killSwitchStatus === 'completed' || lead.killSwitchStatus === 'not_interested';
        if (!isDormant || daysInactive < 25) return false;
      } else if (filterStatus !== 'all' && lead.killSwitchStatus !== filterStatus) {
        return false;
      }

      if (filterCountry !== 'all' && lead.isoCode !== filterCountry) {
        return false;
      }

      if (selectedNicheFilter !== 'all' && lead.niche !== selectedNicheFilter) {
        return false;
      }

      if (filterWebsiteOnly && !lead.website) {
        return false;
      }

      // Queue & Pipeline Pool Status Filter
      if (queueStatusFilter === 'pool') {
        if (lead.isQueuedForToday || lead.currentStage > 0 || lead.killSwitchStatus !== 'active') {
          return false;
        }
      } else if (queueStatusFilter === 'queued') {
        if (!lead.isQueuedForToday || lead.currentStage > 0 || lead.killSwitchStatus !== 'active') {
          return false;
        }
      } else if (queueStatusFilter === 'in_cadence') {
        if (lead.currentStage === 0 || lead.killSwitchStatus !== 'active') {
          return false;
        }
      }

      // Exact date or range filter
      if (filterExactDate) {
        const createdDate = (lead.createdAt || lead.updatedAt || '').split('T')[0];
        if (createdDate !== filterExactDate) return false;
      } else if (filterDate !== 'all') {
        const createdDate = (lead.createdAt || lead.updatedAt || '').split('T')[0];
        if (filterDate === 'today' && createdDate !== today) return false;
        if (filterDate === 'yesterday' && createdDate !== addDays(today, -1)) return false;
        if (filterDate === '7d' && createdDate < addDays(today, -7)) return false;
        if (filterDate === '15d' && createdDate < addDays(today, -15)) return false;
        if (filterDate === '30d' && createdDate < addDays(today, -30)) return false;
      }

      // Warmth Priority filter
      if (filterWarmth !== 'all') {
        const warmth = calculateLeadWarmth(lead, stages);
        if (warmth.level !== filterWarmth) return false;
      }

      return true;
    });
  }, [leads, stages, searchQuery, filterStage, filterStatus, filterCountry, selectedNicheFilter, filterDate, filterExactDate, filterWarmth, duplicateLeadIds, queueStatusFilter, filterWebsiteOnly]);

  const availableNicheOptions = useMemo(() => {
    const set = new Set<string>();
    for (const n of niches) {
      if (n.name?.trim()) set.add(n.name.trim());
    }
    for (const l of leads) {
      if (l.niche?.trim()) set.add(l.niche.trim());
    }
    return Array.from(set);
  }, [niches, leads]);

  const isAllSelected =
    filteredLeads.length > 0 && filteredLeads.every((l) => selectedLeadIds.has(l.id));

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedLeadIds(new Set());
    } else {
      setSelectedLeadIds(new Set(filteredLeads.map((l) => l.id)));
    }
  };

  const handleToggleLead = (id: string) => {
    setSelectedLeadIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Floating Real-time Success Toast */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-2xl shadow-emerald-950/80 border border-emerald-400/40 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-white" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-zinc-100 tracking-tight flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-400" />
            Leads Directory &amp; Intake Pool ({filteredLeads.length})
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Store all uploaded prospects in this pool, review websites, and selectively queue leads into Today&apos;s Work
          </p>
        </div>

        {/* View mode toggle & Add */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex rounded-xl border border-zinc-800 bg-zinc-900 p-1">
            <button
              onClick={() => setViewMode('table')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                viewMode === 'table' ? 'bg-zinc-800 text-zinc-100 shadow' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                viewMode === 'kanban' ? 'bg-zinc-800 text-zinc-100 shadow' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>

          <button
            onClick={() => exportLeadsToCSV(filteredLeads)}
            title="Export filtered leads to CSV"
            className="flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800/80 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-700 hover:text-white transition-all active:scale-95 shadow-sm"
          >
            <Download className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>

          <button
            onClick={handleAutoClassifyAll}
            title="Auto-classify all leads in your pipeline into 'Website Development Agency' or 'Website Developer'"
            className="flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-950/30 px-3 py-1.5 text-xs font-bold text-cyan-300 hover:bg-cyan-900/50 hover:text-white transition-all active:scale-95 shadow-sm cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden md:inline">⚡ Auto-Classify Niches</span>
            <span className="md:hidden">Classify</span>
          </button>

          <button
            onClick={handleImportBDLeads}
            title="Sync all 212 verified Dhaka Web Developer & Agency leads (domains cleaned & null marked)"
            className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-900/50 hover:text-white transition-all active:scale-95 shadow-sm cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden md:inline">🇧🇩 Sync BD Leads (212)</span>
            <span className="md:hidden">🇧🇩 BD Leads</span>
          </button>

          <button
            onClick={onOpenNewLead}
            className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-md hover:bg-emerald-500 transition-all active:scale-95 cursor-pointer"
          >
            + Add Target Lead
          </button>
        </div>
      </div>

      {/* Pool vs Today's Work Queue Switcher Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-zinc-900/60 p-2.5 sm:p-3 rounded-2xl border border-zinc-800/80">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider pl-1 mr-1 flex items-center gap-1">
            <Zap className="h-3 w-3 text-amber-400" />
            Today&apos;s Work Filter:
          </span>
          <button
            type="button"
            onClick={() => setQueueStatusFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              queueStatusFilter === 'all'
                ? 'bg-zinc-200 text-zinc-900 shadow-sm'
                : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            All Leads ({leads.length})
          </button>

          <button
            type="button"
            onClick={() => setQueueStatusFilter('queued')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              queueStatusFilter === 'queued'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-950/50 ring-1 ring-amber-400/40'
                : 'bg-amber-950/20 text-amber-300 border border-amber-500/30 hover:bg-amber-900/30'
            }`}
            title="Leads currently added to Today's Work queue for immediate outreach"
          >
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            <span>⚡ Added to Today&apos;s Work ({queuedTodayCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setQueueStatusFilter('pool')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              queueStatusFilter === 'pool'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/50 ring-1 ring-emerald-400/40'
                : 'bg-emerald-950/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-900/30'
            }`}
            title="Fresh leads not yet queued into Today's Work (available in pool)"
          >
            <span>📥 Not Added / In Pool ({poolCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setQueueStatusFilter('in_cadence')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              queueStatusFilter === 'in_cadence'
                ? 'bg-cyan-600 text-white shadow-md shadow-cyan-950/50 ring-1 ring-cyan-400/40'
                : 'bg-cyan-950/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-900/30'
            }`}
            title="Leads that completed initial outreach and are in active follow-up intervals"
          >
            <span>🔁 In Follow-up Cadence ({cadenceActiveCount})</span>
          </button>
        </div>

        {/* Quick Batch Push to Today's Work Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              const added = queueFromPool(5, 'Website Development Agency');
              setToastMessage(
                added > 0
                  ? `✓ Added ${added} Agencies to Today's Work!`
                  : 'No fresh agencies waiting in Leads Pool.'
              );
              setTimeout(() => setToastMessage(null), 3000);
            }}
            className="px-2.5 py-1.5 rounded-xl border border-cyan-500/30 bg-cyan-950/30 hover:bg-cyan-900/40 text-cyan-300 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
            title="Queue 5 fresh agencies from pool into Today's Work"
          >
            <Building2 className="h-3.5 w-3.5 text-cyan-400" />
            <span>+ Queue 5 Agencies</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const added = queueFromPool(5, 'Website Developer');
              setToastMessage(
                added > 0
                  ? `✓ Added ${added} Developers to Today's Work!`
                  : 'No fresh developers waiting in Leads Pool.'
              );
              setTimeout(() => setToastMessage(null), 3000);
            }}
            className="px-2.5 py-1.5 rounded-xl border border-emerald-500/30 bg-emerald-950/30 hover:bg-emerald-900/40 text-emerald-300 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
            title="Queue 5 fresh developers from pool into Today's Work"
          >
            <Code className="h-3.5 w-3.5 text-emerald-400" />
            <span>+ Queue 5 Developers</span>
          </button>
        </div>
      </div>

      {/* Quick Niche & Website Pills Bar */}
      <div className="flex items-center justify-between gap-2 flex-wrap bg-zinc-900/40 p-2 rounded-2xl border border-zinc-800/70">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider pl-1.5 mr-1 flex items-center gap-1">
            <Filter className="h-3 w-3 text-emerald-400" />
            Niche Filter:
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedNicheFilter('all');
              setFilterWebsiteOnly(false);
            }}
            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedNicheFilter === 'all' && !filterWebsiteOnly
                ? 'bg-zinc-200 text-zinc-900 shadow-sm'
                : 'bg-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
            }`}
          >
            All Niches ({leads.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedNicheFilter('Website Development Agency');
              setFilterWebsiteOnly(false);
            }}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              selectedNicheFilter === 'Website Development Agency' && !filterWebsiteOnly
                ? 'bg-cyan-600 text-white shadow-md shadow-cyan-950/50 ring-1 ring-cyan-400/40'
                : 'bg-cyan-950/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-900/30'
            }`}
          >
            <Building2 className="h-3.5 w-3.5 text-cyan-400" />
            <span>Website Development Agency ({agencyCount})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedNicheFilter('Website Developer');
              setFilterWebsiteOnly(false);
            }}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              selectedNicheFilter === 'Website Developer' && !filterWebsiteOnly
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/50 ring-1 ring-emerald-400/40'
                : 'bg-emerald-950/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-900/30'
            }`}
          >
            <Code className="h-3.5 w-3.5 text-emerald-400" />
            <span>Website Developer ({developerCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setFilterWebsiteOnly((prev) => !prev)}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              filterWebsiteOnly
                ? 'bg-blue-600 text-white shadow-md shadow-blue-950/50 ring-1 ring-blue-400/40'
                : 'bg-blue-950/20 text-blue-300 border border-blue-500/30 hover:bg-blue-900/30'
            }`}
          >
            <Globe className="h-3.5 w-3.5 text-blue-400" />
            <span>With Website ({websiteCount})</span>
          </button>
        </div>
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 bg-zinc-900/60 p-2.5 sm:p-3 rounded-2xl border border-zinc-800/80">
        <Filter className="h-4 w-4 text-zinc-400 shrink-0 ml-1 hidden xs:block" />

        {/* Today's Work Queue Filter Dropdown */}
        <select
          value={queueStatusFilter}
          onChange={(e) => setQueueStatusFilter(e.target.value as any)}
          className={`flex-1 min-w-[170px] sm:flex-initial rounded-xl border px-3 py-1.5 text-xs font-bold focus:outline-none transition-all ${
            queueStatusFilter === 'queued'
              ? 'border-amber-500/60 bg-amber-950/40 text-amber-300 ring-1 ring-amber-500/40'
              : queueStatusFilter === 'pool'
              ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-300'
              : queueStatusFilter === 'in_cadence'
              ? 'border-cyan-500/60 bg-cyan-950/40 text-cyan-300'
              : 'border-zinc-700 bg-zinc-800 text-zinc-200'
          }`}
        >
          <option value="all">⚡ All Today&apos;s Work Statuses</option>
          <option value="queued">⚡ Added to Today&apos;s Work ({queuedTodayCount})</option>
          <option value="pool">📥 Not Added (In Pool: {poolCount})</option>
          <option value="in_cadence">🔁 In Follow-up Cadence ({cadenceActiveCount})</option>
        </select>

        {/* Stage Filter */}
        <select
          value={filterStage}
          onChange={(e) => setFilterStage(e.target.value)}
          className="flex-1 min-w-[130px] sm:flex-initial rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200 focus:outline-none"
        >
          <option value="all">All Stages</option>
          <option value="0">Stage 0: Initial Outreach</option>
          <option value="1">Stage 1: Follow-up 1</option>
          <option value="2">Stage 2: Follow-up 2</option>
          <option value="3">Stage 3: Follow-up 3</option>
          <option value="4">Stage 4: Follow-up 4</option>
          <option value="5">Stage 5: Follow-up 5 (Breakup)</option>
        </select>

        {/* Status / Kill Switch Filter */}
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className={`flex-1 min-w-[130px] sm:flex-initial rounded-xl border px-3 py-1.5 text-xs focus:outline-none transition-all ${
            filterStatus === 'duplicates'
              ? 'border-rose-500/60 bg-rose-950/40 text-rose-200 font-bold'
              : 'border-zinc-700 bg-zinc-800 text-zinc-200'
          }`}
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Outreach Loop</option>
          <option value="booked_meeting">Booked Meeting</option>
          <option value="not_interested">Not Interested / Opt-Out</option>
          <option value="wrong_number">Wrong Number</option>
          <option value="completed">Completed Cadence</option>
          <option value="revivable">♻️ Dormant / Revivable (25d+)</option>
          {duplicateLeadIds.size > 0 && (
            <option value="duplicates">⚠️ Duplicate Contacts ({duplicateLeadIds.size})</option>
          )}
        </select>

        {/* Country Filter */}
        <select
          value={filterCountry}
          onChange={(e) => setFilterCountry(e.target.value)}
          className="flex-1 min-w-[120px] sm:flex-initial rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200 focus:outline-none"
        >
          <option value="all">All Countries</option>
          {countries.map((c) => (
            <option key={c.iso} value={c.iso}>
              {c.flag} {c.name} ({c.iso})
            </option>
          ))}
        </select>

        {/* Niche Filter */}
        <select
          value={selectedNicheFilter}
          onChange={(e) => setSelectedNicheFilter(e.target.value)}
          className="flex-1 min-w-[140px] sm:flex-initial rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200 focus:outline-none font-medium"
        >
          <option value="all">All Niches ({leads.length})</option>
          {availableNicheOptions.map((nicheName) => (
            <option key={nicheName} value={nicheName}>
              {nicheName}
            </option>
          ))}
        </select>

        {/* Exact Date Picker + Collected Count */}
        <div className="flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-950/25 px-2.5 py-1 text-xs">
          <span className="text-[11px] font-bold text-cyan-300">Date:</span>
          <input
            type="date"
            value={filterExactDate}
            onChange={(e) => {
              setFilterExactDate(e.target.value);
              if (e.target.value) setFilterDate('all');
            }}
            className="bg-transparent text-xs text-zinc-100 focus:outline-none cursor-pointer"
          />
          {filterExactDate && (
            <button
              type="button"
              onClick={() => setFilterExactDate('')}
              className="text-[10px] text-zinc-400 hover:text-white cursor-pointer"
              title="Clear date filter"
            >
              ✕
            </button>
          )}
          <span className="ml-1 rounded-lg bg-cyan-500/20 px-2 py-0.5 text-[10px] font-mono font-bold text-cyan-200">
            {filterExactDate ? `${filteredLeads.length} collected` : `Total: ${filteredLeads.length}`}
          </span>
        </div>

        {/* Date Range Filter */}
        <select
          value={filterDate}
          onChange={(e) => {
            setFilterDate(e.target.value);
            if (e.target.value !== 'all') setFilterExactDate('');
          }}
          className="flex-1 min-w-[130px] sm:flex-initial rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200 focus:outline-none font-medium"
        >
          <option value="all">📅 All Dates</option>
          <option value="today">📅 Collected Today</option>
          <option value="yesterday">📅 Yesterday</option>
          <option value="7d">📅 Last 7 Days</option>
          <option value="15d">📅 Last 15 Days</option>
          <option value="30d">📅 Last 30 Days</option>
        </select>

        {/* Warmth Priority Filter */}
        <select
          value={filterWarmth}
          onChange={(e) => setFilterWarmth(e.target.value)}
          className="flex-1 min-w-[125px] sm:flex-initial rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200 focus:outline-none font-bold"
        >
          <option value="all">🔥 All Warmth</option>
          <option value="hot">🔥 Hot Leads</option>
          <option value="warm">⚡ Warm Leads</option>
          <option value="cold">❄️ Cold Leads</option>
        </select>
      </div>

      {/* Sticky Bulk Action Bar for Selected Leads */}
      {selectedLeadIds.size > 0 && (
        <div className="sticky top-4 z-40 flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-zinc-900/95 border border-emerald-500/50 shadow-2xl backdrop-blur animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
            </span>
            <span className="text-xs font-bold text-zinc-100">
              {selectedLeadIds.size} Lead{selectedLeadIds.size > 1 ? 's' : ''} Selected
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                const count = queueBatchLeadsForToday(Array.from(selectedLeadIds));
                setSelectedLeadIds(new Set());
                setToastMessage(`⚡ Added ${count} leads to Today's Work!`);
                setTimeout(() => setToastMessage(null), 3500);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <Zap className="h-3.5 w-3.5 text-amber-300" />
              <span>+ Add Selected to Today&apos;s Work</span>
            </button>

            <button
              type="button"
              onClick={() => {
                selectedLeadIds.forEach((id) => removeFromTodayQueue(id));
                setSelectedLeadIds(new Set());
                setToastMessage(`✓ Moved selected leads back to Leads Pool.`);
                setTimeout(() => setToastMessage(null), 3500);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition-all active:scale-95 cursor-pointer"
            >
              <span>Move to Leads Pool</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedLeadIds(new Set())}
              className="text-xs text-zinc-400 hover:text-zinc-200 px-2 py-1 transition-colors cursor-pointer"
            >
              Clear Selection
            </button>
          </div>
        </div>
      )}

      {/* Duplicate Leads Alert Banner */}
      {duplicateLeadIds.size > 0 && filterStatus !== 'duplicates' && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-950/20 p-3 text-xs text-amber-200 animate-in fade-in">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0" />
            <span>
              <strong>⚠️ {duplicateLeadIds.size} Duplicate Contacts Detected</strong> in your pipeline sharing phone numbers or emails.
            </span>
          </div>
          <button
            onClick={() => setFilterStatus('duplicates')}
            className="rounded-lg bg-amber-500/20 border border-amber-500/40 px-3 py-1 text-[11px] font-bold text-amber-300 hover:bg-amber-500/30 transition-all shrink-0 cursor-pointer"
          >
            Review Duplicates ({duplicateLeadIds.size})
          </button>
        </div>
      )}

      {filterStatus === 'duplicates' && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/50 bg-rose-950/25 p-3.5 text-xs text-rose-200 animate-in fade-in">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0" />
            <span>
              <strong>Filtering Duplicate Records ({filteredLeads.length}):</strong> Review each lead below to clean or merge repeated outreach records.
            </span>
          </div>
          <button
            onClick={() => setFilterStatus('all')}
            className="rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-1 text-[11px] font-bold text-zinc-300 hover:bg-zinc-700 transition-all shrink-0 cursor-pointer"
          >
            ✕ Clear Filter
          </button>
        </div>
      )}

      {/* Empty State */}
      {filteredLeads.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-12 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400">
            <Users className="h-6 w-6" />
          </div>
          <h4 className="font-bold text-zinc-200 text-base">Pipeline is Clean & Ready!</h4>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto">
            No leads currently in your pipeline. Click &ldquo;+ Add Target Lead&rdquo; or use &ldquo;Bulk Import&rdquo; to add prospects for your target niches.
          </p>
          <div className="pt-2">
            <button
              onClick={onOpenNewLead}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-950/50 hover:bg-emerald-500 transition-all active:scale-95 cursor-pointer"
            >
              <Users className="h-3.5 w-3.5" />
              <span>+ Add First Target Lead</span>
            </button>
          </div>
        </div>
      ) : viewMode === 'table' ? (
        <div className="space-y-3">
          {/* Mobile Card List (sm:hidden) */}
          <div className="sm:hidden space-y-3">
            {filteredLeads.map((lead) => {
              const prevStageNum = lead.currentStage > 0 ? lead.currentStage - 1 : 0;
              const targetStage =
                lead.currentStage > 0
                  ? stages.find((s) => s.leadId === lead.id && s.stageNumber === prevStageNum) ||
                    stages.find((s) => s.leadId === lead.id && s.stageNumber === lead.currentStage)
                  : stages.find((s) => s.leadId === lead.id && s.stageNumber === 0);

              const isDormant =
                (lead.killSwitchStatus === 'completed' || lead.killSwitchStatus === 'not_interested') &&
                getDaysAgo(lead.updatedAt || lead.createdAt) >= 25;

              return (
                <div
                  key={lead.id}
                  className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 shadow-xl space-y-3 backdrop-blur"
                >
                  {/* Card Header: Lead Name, Country, Time, Status */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleToggleLead(lead.id)}
                        className="mt-0.5 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer shrink-0"
                        title={selectedLeadIds.has(lead.id) ? 'Deselect lead' : 'Select lead'}
                      >
                        {selectedLeadIds.has(lead.id) ? (
                          <CheckSquare className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <Square className="h-4 w-4 text-zinc-600" />
                        )}
                      </button>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h4 className="font-bold text-zinc-100 text-sm truncate">
                            {lead.name}
                          </h4>
                          {duplicateLeadIds.has(lead.id) && (
                            <span className="rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 px-2 py-0.5 text-[9px] font-bold flex items-center gap-1 shrink-0">
                              <ShieldAlert className="h-3 w-3" /> Duplicate
                            </span>
                          )}
                          <CountryBadge country={lead} size="sm" showName={false} />
                          <ProspectTimeBadge isoCode={lead.isoCode} />
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap text-xs text-zinc-400">
                          {lead.company && <span className="font-medium text-zinc-300">{lead.company}</span>}
                          <LeadWarmthBadge lead={lead} stages={stages} />
                        </div>
                        {/* Prominently Visual Website Domain & Dropdown Niche Selector */}
                        <div className="pt-1.5 flex items-center justify-between gap-2 flex-wrap">
                          <DomainBadge leadId={lead.id} website={lead.website} email={lead.email} leadName={lead.name} />
                          <NicheDropdown
                            leadId={lead.id}
                            leadName={lead.name}
                            currentNiche={lead.niche}
                            size="sm"
                            onChange={(n) => {
                              setToastMessage(`✓ "${lead.name}" classified as "${n}".`);
                              setTimeout(() => setToastMessage(null), 2500);
                            }}
                          />
                        </div>
                        <LeadMetaBadges lead={lead} className="pt-1.5" />
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                          lead.killSwitchStatus === 'active'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : lead.killSwitchStatus === 'booked_meeting'
                            ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                            : lead.killSwitchStatus === 'not_interested'
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : 'bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        {lead.killSwitchStatus.replace('_', ' ')}
                      </span>
                      {isDormant && (
                        <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.2 text-[9px] font-bold text-amber-300">
                          ⏳ {getDaysAgo(lead.updatedAt || lead.createdAt)}d Dormant
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Phone & Stage Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-800/60">
                    <PhoneBadge
                      phone={lead.phoneRaw}
                      sanitizedPhone={lead.phoneSanitized}
                      flagEmoji={lead.flagEmoji}
                      isoCode={lead.isoCode}
                      prefilledText={targetStage?.templateScript || 'Hello!'}
                      onClick={() => {
                        if (lead.currentStage === 0 && !lead.isQueuedForToday) {
                          queueLeadForToday(lead.id);
                        }
                      }}
                    />

                    <span className="rounded-lg bg-zinc-800/80 px-2.5 py-1 text-[10px] font-bold text-zinc-300 border border-zinc-700/60">
                      {lead.currentStage === 0
                        ? lead.isQueuedForToday
                          ? "⚡ Today's Work"
                          : '📥 Leads Pool'
                        : STAGE_TITLES[lead.currentStage]}
                    </span>
                  </div>

                  {/* Pool Intake / Queue Action */}
                  {lead.currentStage === 0 && !lead.isQueuedForToday && (
                    <div className="pt-2 border-t border-zinc-800/60">
                      <button
                        type="button"
                        onClick={() => {
                          queueLeadForToday(lead.id);
                          setToastMessage(`⚡ "${lead.name}" added to Today's Work!`);
                          setTimeout(() => setToastMessage(null), 3000);
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2 px-3 transition-all active:scale-95 shadow-md shadow-emerald-950/40 cursor-pointer"
                      >
                        <Zap className="h-3.5 w-3.5 text-amber-300" />
                        <span>+ Add to Today&apos;s Work</span>
                      </button>
                    </div>
                  )}

                  {lead.currentStage === 0 && lead.isQueuedForToday && (
                    <div className="pt-2 border-t border-zinc-800/60 space-y-2">
                      <div className="flex items-center justify-between bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-1.5 text-xs text-amber-300 font-semibold">
                        <span className="flex items-center gap-1.5">
                          <Zap className="h-3.5 w-3.5 text-amber-400" />
                          <span>⚡ Added to Today&apos;s Work</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            removeFromTodayQueue(lead.id);
                            setToastMessage(`✓ "${lead.name}" moved back to Leads Pool.`);
                            setTimeout(() => setToastMessage(null), 3000);
                          }}
                          className="text-zinc-400 hover:text-rose-400 text-xs font-bold cursor-pointer"
                        >
                          ✕ Remove
                        </button>
                      </div>
                      {lead.killSwitchStatus === 'active' && (
                        <button
                          type="button"
                          onClick={() => handleMessageSent(lead)}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold py-2 px-3 transition-all active:scale-95 shadow-md shadow-emerald-950/40 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                          <span>Sent → Advance to Follow-up 1</span>
                        </button>
                      )}
                    </div>
                  )}

                  {lead.currentStage > 0 && lead.killSwitchStatus === 'active' && lead.currentStage < 5 && (
                    <div className="pt-2 border-t border-zinc-800/60">
                      <button
                        type="button"
                        onClick={() => handleMessageSent(lead)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2 px-3 transition-all active:scale-95 shadow-md shadow-emerald-950/40 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                        <span>Message Sent → Follow-up {lead.currentStage + 1}</span>
                      </button>
                    </div>
                  )}

                  {/* Short Report if available */}
                  <div className="bg-zinc-950/70 p-2 rounded-xl border border-cyan-500/20 text-[11px]">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 mb-0.5">
                      Short Report
                    </div>
                    {editingReportLeadId === lead.id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={tempReportText}
                          onChange={(e) => setTempReportText(e.target.value)}
                          placeholder="Write short report..."
                          className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-[11px] text-zinc-100 focus:outline-none focus:border-cyan-500"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => {
                            updateLead(lead.id, { shortReport: tempReportText.trim() || undefined });
                            setEditingReportLeadId(null);
                          }}
                          className="px-2 py-1 rounded-lg bg-cyan-600 text-white text-[10px] font-bold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <span className={lead.shortReport ? 'text-zinc-200 line-clamp-2' : 'text-zinc-500 italic'}>
                          {lead.shortReport || 'No short report yet'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingReportLeadId(lead.id);
                            setTempReportText(lead.shortReport || '');
                          }}
                          className="text-[10px] text-cyan-400 hover:underline shrink-0 cursor-pointer"
                        >
                          {lead.shortReport ? 'Edit' : '+ Add'}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Notes if available */}
                  {lead.notes && (
                    <p className="text-[11px] text-zinc-400 bg-zinc-950/60 p-2 rounded-xl border border-zinc-800/60 italic flex items-center gap-1.5">
                      <FileEdit className="h-3 w-3 text-emerald-400 shrink-0" />
                      <span className="line-clamp-2">{lead.notes}</span>
                    </p>
                  )}

                  {/* Engagement Status Pill Row */}
                  {targetStage && (
                    <div className="grid grid-cols-4 gap-1 pt-2 border-t border-zinc-800/60">
                      {(['unseen', 'seen', 'replied', 'rejected'] as StageViewStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            setStageViewStatus(targetStage.id, st);
                            setToastMessage(`✓ ${lead.name} marked as ${st.toUpperCase()}.`);
                            setTimeout(() => setToastMessage(null), 2500);
                          }}
                          className={`py-1.5 text-[10px] font-bold rounded-lg border text-center transition-all cursor-pointer ${
                            targetStage.viewStatus === st
                              ? st === 'replied'
                                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                                : st === 'seen'
                                ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                                : st === 'rejected'
                                ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                                : 'bg-zinc-800 border-zinc-600 text-zinc-200'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                          }`}
                        >
                          {st === 'unseen' ? '⏳ Unseen' : st === 'seen' ? '👁️ Seen' : st === 'replied' ? '💬 Reply' : '❌ Reject'}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Card Actions Footer */}
                  <div className="pt-2 border-t border-zinc-800/60 flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedObjectionLead(lead)}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-2 py-1 text-[10px] font-bold text-amber-300 transition-all cursor-pointer shadow-sm"
                        title="Instant Objections"
                      >
                        <ShieldAlert className="h-3 w-3 text-amber-400" />
                        <span>Objection</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const stage = stages.find((s) => s.leadId === lead.id && s.stageNumber === lead.currentStage);
                          if (stage) setSnoozeTarget({ lead, stage });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 px-2 py-1 text-[10px] font-bold text-purple-300 transition-all cursor-pointer shadow-sm"
                        title="Snooze"
                      >
                        <Clock className="h-3 w-3 text-purple-400" />
                        <span>Snooze</span>
                      </button>
                      {isDormant && (
                        <button
                          type="button"
                          onClick={() => handleRevive(lead)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-2 py-1 text-[10px] font-bold text-amber-300 transition-all cursor-pointer shadow-sm"
                          title="Revive Dormant Lead"
                        >
                          <RotateCcw className="h-3 w-3 text-amber-400" />
                          <span>Revive</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onScheduleMeeting(lead.id)}
                        title="Schedule Meeting"
                        className="rounded-lg bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 p-2 transition-colors cursor-pointer"
                      >
                        <Calendar className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => deleteLead(lead.id)}
                        title="Delete Lead"
                        className="rounded-lg text-zinc-500 hover:bg-rose-950/40 hover:text-rose-400 p-2 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table View (hidden sm:block) */}
          <div className="hidden sm:block overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/60 shadow-xl backdrop-blur">
            <table className="w-full text-left text-xs min-w-[880px]">
              <thead className="border-b border-zinc-800 bg-zinc-900/90 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-3 py-3 w-10 text-center">
                    <button
                      type="button"
                      onClick={handleToggleSelectAll}
                      className="text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
                      title={isAllSelected ? 'Deselect All' : 'Select All'}
                    >
                      {isAllSelected ? (
                        <CheckSquare className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <Square className="h-4 w-4" />
                      )}
                    </button>
                  </th>
                  <th className="px-4 py-3">Business Name</th>
                  <th className="px-4 py-3">Website Domain</th>
                  <th className="px-4 py-3">Report (Problems)</th>
                  <th className="px-4 py-3">Niches</th>
                  <th className="px-4 py-3">WhatsApp Number</th>
                  <th className="px-4 py-3">Facebook Page</th>
                  <th className="px-4 py-3">Instagram</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Country</th>
                  <th className="px-4 py-3">Queue &amp; Cadence</th>
                  <th className="px-4 py-3">Message Status</th>
                  <th className="px-4 py-3">Pipeline Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filteredLeads.map((lead) => {
                const prevStageNum = lead.currentStage > 0 ? (lead.currentStage - 1) : 0;
                const targetStage =
                  lead.currentStage > 0
                    ? stages.find((s) => s.leadId === lead.id && s.stageNumber === prevStageNum) ||
                      stages.find((s) => s.leadId === lead.id && s.stageNumber === lead.currentStage)
                    : stages.find((s) => s.leadId === lead.id && s.stageNumber === 0);

                return (
                  <tr key={lead.id} className="hover:bg-zinc-800/40 transition-colors">
                    <td className="px-3 py-3.5 text-center w-10">
                      <button
                        type="button"
                        onClick={() => handleToggleLead(lead.id)}
                        className="text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
                        title={selectedLeadIds.has(lead.id) ? 'Deselect' : 'Select'}
                      >
                        {selectedLeadIds.has(lead.id) ? (
                          <CheckSquare className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <Square className="h-4 w-4 text-zinc-600" />
                        )}
                      </button>
                    </td>

                    {/* Business Name */}
                    <td className="px-4 py-3.5 max-w-[220px]">
                      <div className="flex items-start gap-1.5 flex-wrap">
                        <span
                          className="font-bold text-zinc-100 text-xs line-clamp-2"
                          title={lead.company || lead.name}
                        >
                          {lead.company || lead.name}
                        </span>
                        {duplicateLeadIds.has(lead.id) && (
                          <span className="rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 px-2 py-0.5 text-[9px] font-bold flex items-center gap-1 shrink-0">
                            <ShieldAlert className="h-3 w-3" /> Duplicate
                          </span>
                        )}
                      </div>
                      {lead.createdAt && (
                        <span className="text-[10px] text-zinc-500 font-mono block mt-0.5">
                          {lead.createdAt.split('T')[0]}
                        </span>
                      )}
                    </td>

                    {/* Website Domain ONLY */}
                    <td className="px-4 py-3.5">
                      <DomainBadge
                        leadId={lead.id}
                        website={lead.website}
                        leadName={lead.name}
                      />
                    </td>

                    {/* 2. Report (Problems / Short Report) */}
                    <td className="px-4 py-3.5 max-w-[240px]">
                      {editingReportLeadId === lead.id ? (
                        <div className="space-y-1.5">
                          <textarea
                            rows={2}
                            value={tempReportText}
                            onChange={(e) => setTempReportText(e.target.value)}
                            placeholder="Write problems / short report..."
                            className="w-full rounded-lg bg-zinc-950 border border-cyan-500/50 px-2 py-1 text-[11px] text-zinc-100 focus:outline-none"
                            autoFocus
                          />
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                updateLead(lead.id, { shortReport: tempReportText.trim() || undefined });
                                setEditingReportLeadId(null);
                              }}
                              className="px-2 py-0.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-[10px] font-bold cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingReportLeadId(null)}
                              className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 text-[10px] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        (() => {
                          const auditFromNotes = lead.notes?.includes('Audit:')
                            ? lead.notes.split('Audit:').pop()?.trim()
                            : undefined;
                          const displayReport = lead.shortReport || auditFromNotes;
                          return (
                            <div className="group flex items-start justify-between gap-1.5">
                              <p className={`text-[11px] leading-snug line-clamp-3 ${displayReport ? 'text-zinc-200' : 'text-zinc-500 italic'}`}>
                                {displayReport || 'Add report...'}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingReportLeadId(lead.id);
                                  setTempReportText(displayReport || '');
                                }}
                                className="text-[10px] text-cyan-400 hover:underline shrink-0 cursor-pointer"
                                title="Edit short report"
                              >
                                {displayReport ? 'Edit' : '+'}
                              </button>
                            </div>
                          );
                        })()
                      )}
                    </td>

                    {/* 3. Niches */}
                    <td className="px-4 py-3.5">
                      <NicheDropdown
                        leadId={lead.id}
                        leadName={lead.name}
                        currentNiche={lead.niche}
                        size="md"
                        onChange={(newNiche) => {
                          setToastMessage(`✓ "${lead.name}" classified as "${newNiche}".`);
                          setTimeout(() => setToastMessage(null), 2500);
                        }}
                      />
                    </td>

                    {/* 4. WhatsApp Number */}
                    <td className="px-4 py-3.5">
                      <PhoneBadge
                        phone={lead.whatsappNumber || lead.phoneRaw}
                        sanitizedPhone={lead.phoneSanitized}
                        flagEmoji={lead.flagEmoji}
                        isoCode={lead.isoCode}
                        prefilledText={targetStage?.templateScript || 'Hello!'}
                        onClick={() => {
                          if (lead.currentStage === 0 && !lead.isQueuedForToday) {
                            queueLeadForToday(lead.id);
                          }
                        }}
                      />
                    </td>

                    {/* 5. Facebook Page */}
                    <td className="px-4 py-3.5">
                      {lead.facebookPage ? (
                        <a
                          href={lead.facebookPage.startsWith('http') ? lead.facebookPage : `https://${lead.facebookPage}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-500/15 border border-blue-500/30 px-2.5 py-1 text-[11px] font-semibold text-blue-300 hover:bg-blue-500/25 transition whitespace-nowrap"
                        >
                          <span>Facebook</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-zinc-600 text-xs">-</span>
                      )}
                    </td>

                    {/* 6. Instagram */}
                    <td className="px-4 py-3.5">
                      {lead.instagram ? (
                        <a
                          href={lead.instagram.startsWith('http') ? lead.instagram : `https://${lead.instagram}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-pink-500/15 border border-pink-500/30 px-2.5 py-1 text-[11px] font-semibold text-pink-300 hover:bg-pink-500/25 transition whitespace-nowrap"
                        >
                          <span>Instagram</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-zinc-600 text-xs">-</span>
                      )}
                    </td>

                    {/* 7. Email */}
                    <td className="px-4 py-3.5">
                      {lead.email ? (
                        <a
                          href={`mailto:${lead.email}`}
                          className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-300 hover:underline max-w-[180px] truncate"
                          title={lead.email}
                        >
                          <span>{lead.email}</span>
                        </a>
                      ) : (
                        <span className="text-zinc-600 text-xs">-</span>
                      )}
                    </td>

                    {/* 8. Country */}
                    <td className="px-4 py-3.5">
                      <CountryBadge country={lead} size="sm" showName={true} />
                    </td>

                    <td className="px-4 py-3.5">
                      {lead.currentStage === 0 ? (
                        !lead.isQueuedForToday ? (
                          <div className="flex flex-col gap-1.5 items-start">
                            <span className="rounded-lg bg-zinc-800/90 text-zinc-300 border border-zinc-700/60 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap">
                              📥 Not Added / In Pool
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                queueLeadForToday(lead.id);
                                setToastMessage(`⚡ "${lead.name}" added to Today's Work!`);
                                setTimeout(() => setToastMessage(null), 3000);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/40 px-2.5 py-1 text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-sm whitespace-nowrap"
                              title="Add to Today's Work queue to message today"
                            >
                              <Zap className="h-3 w-3 text-amber-400" />
                              <span>+ Add to Today&apos;s Work</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-1.5 items-start">
                            <div className="flex items-center gap-1.5">
                              <span className="rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 text-[11px] font-bold whitespace-nowrap flex items-center gap-1">
                                <Zap className="h-3 w-3 text-amber-400" />
                                <span>⚡ Added to Today&apos;s Work</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  removeFromTodayQueue(lead.id);
                                  setToastMessage(`✓ "${lead.name}" moved back to Leads Pool.`);
                                  setTimeout(() => setToastMessage(null), 3000);
                                }}
                                className="text-zinc-400 hover:text-rose-400 text-xs font-bold cursor-pointer transition-colors"
                                title="Remove from Today's Work and return to Pool"
                              >
                                ✕
                              </button>
                            </div>
                            {lead.killSwitchStatus === 'active' && (
                              <button
                                type="button"
                                onClick={() => handleMessageSent(lead)}
                                title="Mark message as sent and schedule Follow-up 1 (+2 days)"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-2.5 py-1 text-xs font-bold transition-all active:scale-95 shadow cursor-pointer whitespace-nowrap"
                              >
                                <CheckCircle2 className="h-3 w-3 text-white" />
                                <span>Sent → FU 1 (Eligible)</span>
                              </button>
                            )}
                          </div>
                        )
                      ) : (
                        <div className="flex flex-col gap-1.5 items-start">
                          <span className="rounded-lg bg-cyan-950/40 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 text-[11px] font-bold whitespace-nowrap">
                            🔁 {STAGE_TITLES[lead.currentStage]}
                          </span>
                          {targetStage?.scheduledDate && (
                            <span className="text-[10px] text-zinc-400 font-mono">
                              Due: {targetStage.scheduledDate}
                            </span>
                          )}
                          {lead.killSwitchStatus === 'active' && lead.currentStage < 5 && (
                            <button
                              type="button"
                              onClick={() => handleMessageSent(lead)}
                              title={`Click to mark message as sent and automatically advance lead to Follow-up ${lead.currentStage + 1}`}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 text-xs font-bold transition-all active:scale-95 shadow cursor-pointer whitespace-nowrap"
                            >
                              <CheckCircle2 className="h-3 w-3 text-white" />
                              <span>Sent → FU {lead.currentStage + 1}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      {targetStage ? (
                        <div className="flex flex-col gap-1">
                          <select
                            value={targetStage.viewStatus || 'unseen'}
                            onChange={(e) => {
                              const newStatus = e.target.value as StageViewStatus;
                              setStageViewStatus(targetStage.id, newStatus);
                              const stageLabel = STAGE_TITLES[targetStage.stageNumber];
                              setToastMessage(
                                newStatus === 'replied'
                                  ? `💬 Client Replied! "${lead.name}" cadence auto-paused & snoozed (+7d).`
                                  : `✓ "${lead.name}"'s ${stageLabel} marked as "${newStatus.toUpperCase()}".`
                              );
                              setTimeout(() => setToastMessage(null), 3500);
                            }}
                            className={`rounded-lg px-2.5 py-1 text-xs font-bold border transition-all cursor-pointer ${
                              targetStage.viewStatus === 'replied'
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                : targetStage.viewStatus === 'seen'
                                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                                : targetStage.viewStatus === 'rejected'
                                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                : 'bg-zinc-800 text-zinc-300 border-zinc-700'
                            }`}
                          >
                            <option value="unseen">⏳ Unseen</option>
                            <option value="seen">👁️ Seen</option>
                            <option value="replied">💬 Replied</option>
                            <option value="rejected">❌ Rejected</option>
                          </select>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] text-zinc-400 font-medium whitespace-nowrap">
                              {lead.currentStage > 0
                                ? `Last Msg (${STAGE_TITLES[targetStage.stageNumber]})`
                                : 'Initial Outreach'}
                            </span>
                            {lead.isCadencePaused && (
                              <span className="inline-flex items-center text-[9px] text-teal-300 font-bold bg-teal-500/15 border border-teal-500/30 px-1.5 py-0.2 rounded">
                                💬 Paused
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="text-zinc-600 text-xs">-</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            lead.killSwitchStatus === 'active'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : lead.killSwitchStatus === 'booked_meeting'
                              ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                              : lead.killSwitchStatus === 'not_interested'
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              : 'bg-zinc-800 text-zinc-400'
                          }`}
                        >
                          {lead.killSwitchStatus.replace('_', ' ')}
                        </span>
                        {((lead.killSwitchStatus === 'completed' || lead.killSwitchStatus === 'not_interested') && getDaysAgo(lead.updatedAt || lead.createdAt) >= 25) && (
                          <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[9px] font-bold text-amber-300">
                            ⏳ {getDaysAgo(lead.updatedAt || lead.createdAt)}d Dormant
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {((lead.killSwitchStatus === 'completed' || lead.killSwitchStatus === 'not_interested') && getDaysAgo(lead.updatedAt || lead.createdAt) >= 25) && (
                          <button
                            type="button"
                            onClick={() => handleRevive(lead)}
                            title="Revive Dormant Lead (30-Day Win-Back Engine)"
                            className="rounded-lg bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 p-1.5 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedObjectionLead(lead)}
                          title="Instant Objection Responses & Voice Note Scripts"
                          className="rounded-lg bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 p-1.5 transition-colors cursor-pointer"
                        >
                          <ShieldAlert className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const stage = stages.find((s) => s.leadId === lead.id && s.stageNumber === lead.currentStage);
                            if (stage) setSnoozeTarget({ lead, stage });
                          }}
                          title="Snooze / Reschedule Follow-up"
                          className="rounded-lg bg-purple-500/20 hover:bg-purple-500/40 text-purple-300 p-1.5 transition-colors cursor-pointer"
                        >
                          <Clock className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onScheduleMeeting(lead.id)}
                          title="Schedule Intelligent Meeting"
                          className="rounded-lg bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 p-1.5 transition-colors"
                        >
                          <Calendar className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => deleteLead(lead.id)}
                          title="Delete Lead"
                          className="rounded-lg text-zinc-500 hover:bg-rose-950/40 hover:text-rose-400 p-1.5 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    ) : (
        /* Render Mode: Kanban by Cadence Stage */
        <div className="space-y-3">
          {/* Mobile Stage Switcher Pills */}
          <div className="md:hidden flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setMobileKanbanStage('all')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold shrink-0 transition-all ${
                mobileKanbanStage === 'all'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/40'
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-400'
              }`}
            >
              All Columns
            </button>
            {([0, 1, 2, 3, 4, 5] as CadenceStageNumber[]).map((num) => (
              <button
                key={num}
                onClick={() => setMobileKanbanStage(num)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold shrink-0 transition-all ${
                  mobileKanbanStage === num
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/40'
                    : 'bg-zinc-900 border border-zinc-800 text-zinc-400'
                }`}
              >
                {num === 0 ? 'Initial' : num === 5 ? 'Breakup' : `FU ${num}`}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 overflow-x-auto pb-4">
            {([0, 1, 2, 3, 4, 5] as CadenceStageNumber[]).map((stageNum) => {
              if (mobileKanbanStage !== 'all' && stageNum !== mobileKanbanStage) {
                return null;
              }
              const stageLeads = filteredLeads.filter((l) => l.currentStage === stageNum);
              return (
                <div
                  key={stageNum}
                  className="flex flex-col rounded-2xl border border-zinc-800 bg-zinc-900/40 p-3 min-w-[220px]"
                >
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-800">
                  <h4 className="text-xs font-bold text-zinc-200">
                    {stageNum === 0 ? 'Initial' : stageNum === 5 ? 'Breakup' : `FU ${stageNum}`}
                  </h4>
                  <span className="rounded-full bg-zinc-800 px-2 py-0.2 text-[10px] font-bold text-zinc-400">
                    {stageLeads.length}
                  </span>
                </div>

                <div className="space-y-2 flex-1 overflow-y-auto max-h-[600px]">
                  {stageLeads.map((lead) => {
                    const prevStageNum = lead.currentStage > 0 ? (lead.currentStage - 1) : 0;
                    const targetStage =
                      lead.currentStage > 0
                        ? stages.find(
                            (s) => s.leadId === lead.id && s.stageNumber === prevStageNum
                          ) ||
                          stages.find(
                            (s) => s.leadId === lead.id && s.stageNumber === lead.currentStage
                          )
                        : stages.find((s) => s.leadId === lead.id && s.stageNumber === 0);

                    return (
                      <div
                        key={lead.id}
                        className="rounded-xl border border-zinc-800 bg-zinc-900/90 p-3 shadow space-y-2 hover:border-zinc-700 transition-all"
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span className="font-bold text-zinc-100 text-xs truncate max-w-[120px]">
                            {lead.name}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <LeadWarmthBadge lead={lead} stages={stages} showText={false} />
                            <span className="text-sm">{lead.flagEmoji}</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-1 flex-wrap">
                          {lead.company && (
                            <p className="text-[11px] text-zinc-300 font-medium truncate max-w-[110px]">{lead.company}</p>
                          )}
                          <ProspectTimeBadge isoCode={lead.isoCode} className="text-[9px] py-0 px-1" />
                        </div>
                        {/* Prominently Visual Website Domain & Niche Dropdown in Kanban */}
                        <div className="pt-1 space-y-1.5">
                          <DomainBadge leadId={lead.id} website={lead.website} email={lead.email} leadName={lead.name} className="max-w-full" />
                          <div className="flex items-center justify-between gap-1 flex-wrap">
                            <NicheDropdown
                              leadId={lead.id}
                              leadName={lead.name}
                              currentNiche={lead.niche}
                              size="sm"
                              className="w-full"
                              onChange={(n) => {
                                setToastMessage(`✓ "${lead.name}" classified as "${n}".`);
                                setTimeout(() => setToastMessage(null), 2500);
                              }}
                            />
                          </div>
                        </div>
                        <PhoneBadge
                          phone={lead.phoneRaw}
                          sanitizedPhone={lead.phoneSanitized}
                          flagEmoji={lead.flagEmoji}
                          isoCode={lead.isoCode}
                          className="text-[10px] py-0.5 px-1.5"
                        />

                        {/* Quick Note Editor */}
                        <div className="pt-1.5 border-t border-zinc-800/60">
                          {editingNoteLeadId === lead.id ? (
                            <div className="space-y-1.5 animate-in fade-in">
                              <textarea
                                value={tempNoteText}
                                onChange={(e) => setTempNoteText(e.target.value)}
                                placeholder="Add note..."
                                rows={2}
                                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-emerald-500 font-sans"
                              />
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingNoteLeadId(null)}
                                  className="rounded px-1.5 py-0.5 text-[9px] text-zinc-400 hover:text-zinc-200"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setLeadNote(lead.id, tempNoteText);
                                    setEditingNoteLeadId(null);
                                    setToastMessage(`✓ Note saved for "${lead.name}".`);
                                    setTimeout(() => setToastMessage(null), 3000);
                                  }}
                                  className="rounded bg-emerald-600 hover:bg-emerald-500 px-2 py-0.5 text-[9px] font-bold text-white transition-all shadow cursor-pointer"
                                >
                                  Save
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div
                              onClick={() => {
                                setEditingNoteLeadId(lead.id);
                                setTempNoteText(lead.notes || '');
                              }}
                              className="group flex items-center justify-between gap-1 p-1 rounded-lg bg-zinc-950/40 hover:bg-zinc-800/40 border border-zinc-800/40 hover:border-zinc-700/60 cursor-pointer transition-all"
                              title="Click to edit prospect note"
                            >
                              <div className="flex items-center gap-1 min-w-0">
                                <FileEdit className="h-2.5 w-2.5 text-emerald-400 shrink-0" />
                                <span className="text-[10px] text-zinc-400 group-hover:text-zinc-200 truncate">
                                  {lead.notes ? lead.notes : 'Add note...'}
                                </span>
                              </div>
                              <span className="text-[9px] text-zinc-500 group-hover:text-emerald-400 font-semibold shrink-0">
                                {lead.notes ? 'Edit' : '+'}
                              </span>
                            </div>
                          )}
                        </div>

                        {targetStage && (
                          <div className="pt-1.5 border-t border-zinc-800/60 space-y-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] text-zinc-400 font-semibold truncate">
                                {lead.currentStage > 0
                                  ? `Last (${STAGE_TITLES[targetStage.stageNumber]}):`
                                  : 'Status:'}
                              </span>
                              <select
                                value={targetStage.viewStatus || 'unseen'}
                                onChange={(e) => {
                                  const newStatus = e.target.value as StageViewStatus;
                                  setStageViewStatus(targetStage.id, newStatus);
                                  const stageLabel = STAGE_TITLES[targetStage.stageNumber];
                                  setToastMessage(
                                    newStatus === 'replied'
                                      ? `💬 Client Replied! "${lead.name}" cadence auto-paused & snoozed (+7d).`
                                      : `✓ "${lead.name}"'s ${stageLabel} marked as "${newStatus.toUpperCase()}".`
                                  );
                                  setTimeout(() => setToastMessage(null), 3500);
                                }}
                                className={`rounded-lg px-2 py-0.5 text-[10px] font-bold border transition-all cursor-pointer ${
                                  targetStage.viewStatus === 'replied'
                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                    : targetStage.viewStatus === 'seen'
                                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                                    : targetStage.viewStatus === 'rejected'
                                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                    : 'bg-zinc-800 text-zinc-300 border-zinc-700'
                                }`}
                              >
                                <option value="unseen">⏳ Unseen</option>
                                <option value="seen">👁️ Seen</option>
                                <option value="replied">💬 Replied</option>
                                <option value="rejected">❌ Rejected</option>
                              </select>
                            </div>
                          </div>
                        )}

                        {lead.isCadencePaused ? (
                          <div className="w-full mt-2 p-1.5 rounded-lg bg-teal-950/40 border border-teal-500/30 text-teal-300 text-[10px] font-bold text-center flex items-center justify-center gap-1">
                            <span>💬 Client Engaged (Cadence Paused)</span>
                          </div>
                        ) : (
                          lead.killSwitchStatus === 'active' && lead.currentStage < 5 && (
                            <button
                              type="button"
                              onClick={() => handleMessageSent(lead)}
                              title={`Click to mark message as sent and automatically advance lead to Follow-up ${lead.currentStage + 1}`}
                              className="w-full mt-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold py-1.5 px-2 transition-all active:scale-95 shadow-md shadow-emerald-950/40 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                              <span>Message Sent → FU {lead.currentStage + 1}</span>
                            </button>
                          )
                        )}

                        {((lead.killSwitchStatus === 'completed' || lead.killSwitchStatus === 'not_interested') && getDaysAgo(lead.updatedAt || lead.createdAt) >= 25) && (
                          <button
                            type="button"
                            onClick={() => handleRevive(lead)}
                            title="Revive Dormant Lead (30-Day Win-Back Engine)"
                            className="w-full mt-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-emerald-600 hover:from-amber-500 hover:to-emerald-500 text-white text-[11px] font-bold py-1.5 px-2 transition-all active:scale-95 shadow-md shadow-amber-950/40 cursor-pointer ring-1 ring-amber-400/30"
                          >
                            <RotateCcw className="h-3.5 w-3.5 text-white" />
                            <span>♻️ Revive (Win-Back)</span>
                          </button>
                        )}

                        {/* Card Footer: Objections, Snooze & Delete */}
                        <div className="pt-2 flex items-center justify-between gap-1 border-t border-zinc-800/60 mt-2">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedObjectionLead(lead)}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 transition-all cursor-pointer shadow-sm"
                              title="Instant objection responses & 30-sec voice note scripts"
                            >
                              <ShieldAlert className="h-2.5 w-2.5 text-amber-400" />
                              <span>Objection</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const stage = stages.find((s) => s.leadId === lead.id && s.stageNumber === lead.currentStage);
                                if (stage) setSnoozeTarget({ lead, stage });
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 px-1.5 py-0.5 text-[9px] font-bold text-purple-300 transition-all cursor-pointer shadow-sm"
                              title="Snooze / Reschedule Follow-up"
                            >
                              <Clock className="h-2.5 w-2.5 text-purple-400" />
                              <span>Snooze</span>
                            </button>
                            {((lead.killSwitchStatus === 'completed' || lead.killSwitchStatus === 'not_interested') && getDaysAgo(lead.updatedAt || lead.createdAt) >= 25) && (
                              <button
                                type="button"
                                onClick={() => handleRevive(lead)}
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 transition-all cursor-pointer shadow-sm"
                                title="Revive Dormant Lead (30-Day Win-Back Engine)"
                              >
                                <RotateCcw className="h-2.5 w-2.5 text-amber-400" />
                                <span>Revive</span>
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => deleteLead(lead.id)}
                            title="Delete Lead"
                            className="text-zinc-600 hover:text-rose-400 p-1 transition-colors cursor-pointer rounded"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    )}

      {/* Floating Batch Selection Bar */}
      {selectedLeadIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-zinc-900/95 backdrop-blur border border-emerald-500/50 shadow-2xl shadow-emerald-950/80 px-4 py-2.5 rounded-2xl animate-in fade-in slide-in-from-bottom-4">
          <span className="text-xs font-bold text-zinc-200">
            <strong className="text-emerald-400">{selectedLeadIds.size}</strong> selected
          </span>
          <button
            type="button"
            onClick={() => {
              const ids = Array.from(selectedLeadIds);
              queueBatchLeadsForToday(ids);
              setToastMessage(`✓ Added ${ids.length} lead${ids.length === 1 ? '' : 's'} to Today's Work!`);
              setSelectedLeadIds(new Set());
              setTimeout(() => setToastMessage(null), 3000);
            }}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md shadow-emerald-950 cursor-pointer"
          >
            <Zap className="h-3.5 w-3.5 text-amber-300" />
            <span>Add to Today&apos;s Work</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedLeadIds(new Set())}
            className="text-xs text-zinc-400 hover:text-zinc-200 px-2 py-1 cursor-pointer font-medium"
          >
            Deselect
          </button>
        </div>
      )}

      {/* Instant Objection Playbook & Voice Note Scripts Modal */}
      <ObjectionBusterModal
        isOpen={Boolean(selectedObjectionLead)}
        onClose={() => setSelectedObjectionLead(null)}
        lead={selectedObjectionLead}
      />

      {/* Follow-up Snooze & Reschedule Modal */}
      <SnoozeModal
        isOpen={Boolean(snoozeTarget)}
        onClose={() => setSnoozeTarget(null)}
        lead={snoozeTarget?.lead}
        stage={snoozeTarget?.stage}
        onSnoozed={(leadName, date) => {
          setToastMessage(`✓ Follow-up for "${leadName}" snoozed to ${date}.`);
          setTimeout(() => setToastMessage(null), 3500);
        }}
      />
    </div>
  );
};
