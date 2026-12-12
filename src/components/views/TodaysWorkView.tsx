'use client';

import React, { useState, useEffect } from 'react';
import { useCRMStore, pullEngagementFromDisk } from '@/lib/store';
import { VelocityBar } from '../common/VelocityBar';
import { PhoneBadge } from '../common/PhoneBadge';
import { CountryBadge } from '../common/CountryBadge';
import { ProspectTimeBadge } from '../common/ProspectTimeBadge';
import { LeadWarmthBadge } from '../common/LeadWarmthBadge';
import { DomainBadge } from '../common/DomainBadge';
import { LeadMetaBadges } from '../common/LeadMetaBadges';
import { NicheDropdown } from '../common/NicheDropdown';
import { calculateLeadWarmth } from '@/lib/warmth';
import { ObjectionBusterModal } from '../modals/ObjectionBusterModal';
import { SnoozeModal } from '../modals/SnoozeModal';
import { SCRIPT_VARIANTS_MAP, interpolateTemplate, buildWhatsAppUrl, WIN_BACK_TEMPLATES, buildQuickMeetPitch, getPrefilledMessageForStage } from '@/lib/whatsapp';
import { getTodayISO, isOverdue, getDaysDifferenceFromToday, formatTime12h, STAGE_TITLES, getDaysAgo, addDays } from '@/lib/date-utils';
import { downloadDatabaseBackup, isWeeklyBackupDue } from '@/lib/backup';
import { Lead, CadenceStage, CadenceStageNumber, KillSwitchStatus, Task, SocialPost } from '@/types/crm';
import { SocialPostModal } from '../modals/SocialPostModal';
import {
  Send,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Video,
  Clock,
  Edit2,
  ShieldBan,
  CheckSquare,
  Square,
  Plus,
  Flame,
  ArrowRight,
  MessageCircle,
  Layers,
  CalendarPlus,
  Download,
  Volume2,
  Bell,
  FileEdit,
  ShieldAlert,
  Mic,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Copy,
  Smartphone,
  RotateCcw,
  Globe,
  ExternalLink,
  Building2,
  Code,
  Zap,
  AlertTriangle,
  UploadCloud,
  UserPlus,
  Share2,
  BarChart3,
  Check,
  Trash2,
  Edit3,
  RefreshCw,
  Briefcase,
} from 'lucide-react';
import { buildGoogleCalendarUrl, downloadICSFile } from '@/lib/calendar';

interface TodaysWorkViewProps {
  onScheduleMeetingForLead: (leadId: string) => void;
  onOpenMeetingOutcome: (meeting: any) => void;
  onOpenNewTask: () => void;
  onEditTask?: (task: Task) => void;
  onOpenBulkImport?: () => void;
  onOpenNewLead?: () => void;
}

export const TodaysWorkView: React.FC<TodaysWorkViewProps> = ({
  onScheduleMeetingForLead,
  onOpenMeetingOutcome,
  onOpenNewTask,
  onEditTask,
  onOpenBulkImport,
  onOpenNewLead,
}) => {
  const setActiveTab = useCRMStore((s) => s.setActiveTab);
  const leads = useCRMStore((s) => s.leads);
  const stages = useCRMStore((s) => s.stages);
  const meetings = useCRMStore((s) => s.meetings);
  const tasks = useCRMStore((s) => s.tasks);
  const projects = useCRMStore((s) => s.projects);
  const niches = useCRMStore((s) => s.niches);
  const selectedNicheFilter = useCRMStore((s) => s.selectedNicheFilter);
  const setSelectedNicheFilter = useCRMStore((s) => s.setSelectedNicheFilter);
  const searchQuery = useCRMStore((s) => s.searchQuery);
  const sendAndAutoAdvance = useCRMStore((s) => s.sendAndAutoAdvance);
  const markSentAndAdvance = useCRMStore((s) => s.markSentAndAdvance);
  const setStageViewStatus = useCRMStore((s) => s.setStageViewStatus);
  const setKillSwitch = useCRMStore((s) => s.setKillSwitch);
  const toggleTask = useCRMStore((s) => s.toggleTask);
  const setLeadNote = useCRMStore((s) => s.setLeadNote);
  const resumeCadence = useCRMStore((s) => s.resumeCadence);
  const reviveLead = useCRMStore((s) => s.reviveLead);
  const senderProfiles = useCRMStore((s) => s.senderProfiles);
  const activeSenderProfileId = useCRMStore((s) => s.activeSenderProfileId);
  const setActiveSenderProfile = useCRMStore((s) => s.setActiveSenderProfile);
  const queueFromPool = useCRMStore((s) => s.queueFromPool);
  const templates = useCRMStore((s) => s.templates);
  const moveAllUnsentStage0ToPool = useCRMStore((s) => s.moveAllUnsentStage0ToPool);
  const socialPosts = useCRMStore((s) => s.socialPosts) || [];
  const toggleSocialPostPublished = useCRMStore((s) => s.toggleSocialPostPublished);
  const deleteSocialPost = useCRMStore((s) => s.deleteSocialPost);
  const mergeSocialPosts = useCRMStore((s) => s.mergeSocialPosts);
  const jobs = useCRMStore((s) => s.jobs) || [];

  const [activeBucket, setActiveBucket] = useState<'all' | 'engaged' | 'revival' | CadenceStageNumber>('all');
  const [warmthFilter, setWarmthFilter] = useState<'all' | 'hot' | 'warm' | 'cold'>('all');
  const [editingNoteLeadId, setEditingNoteLeadId] = useState<string | null>(null);
  const [tempNoteText, setTempNoteText] = useState<string>('');
  const [selectedObjectionLead, setSelectedObjectionLead] = useState<Lead | null>(null);
  const [snoozeTarget, setSnoozeTarget] = useState<{ lead: Lead; stage: CadenceStage } | null>(null);
  const [expandedVariantLeadId, setExpandedVariantLeadId] = useState<string | null>(null);
  const [selectedCustomScripts, setSelectedCustomScripts] = useState<Record<string, string>>({});
  const [selectedRevivalAngle, setSelectedRevivalAngle] = useState<Record<string, string>>({});
  const [showBackupAlert, setShowBackupAlert] = useState(false);
  const [isSocialModalOpen, setIsSocialModalOpen] = useState(false);
  const [editingSocialPost, setEditingSocialPost] = useState<SocialPost | undefined>(undefined);
  const [isSyncingSocial, setIsSyncingSocial] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);
  const [hunterAlert, setHunterAlert] = useState<{
    message: string;
    count: number;
    target: number;
    dateBD: string;
  } | null>(null);
  const [dismissedHunterAlert, setDismissedHunterAlert] = useState(false);
  const today = getTodayISO();
  const [selectedReportDate, setSelectedReportDate] = useState<string>(today);
  const isViewingToday = selectedReportDate === today;

  const handleSyncSocialAutomation = async (showToast = true) => {
    try {
      setIsSyncingSocial(true);
      const res = await fetch('/api/social-posts/sync');
      const data = await res.json();
      if (data.success && Array.isArray(data.posts) && data.posts.length > 0) {
        mergeSocialPosts(data.posts);
        if (showToast) {
          setToastMessage(`✓ Social posts synced with GitHub! (Day ${data.currentDay || ''} Live)`);
          setTimeout(() => setToastMessage(null), 3500);
        }
      }
    } catch {
      if (showToast) {
        setToastMessage('⚠️ Could not sync social posts from GitHub');
        setTimeout(() => setToastMessage(null), 3000);
      }
    } finally {
      setIsSyncingSocial(false);
    }
  };

  useEffect(() => {
    if (isWeeklyBackupDue()) {
      setShowBackupAlert(true);
    }

    // Auto-sync social automation posts from GitHub on load
    handleSyncSocialAutomation(false);

    // Check 24/7 Lead Hunter status for Dashboard Alert Highlight
    fetch('/api/hunter-sync', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        const hl = d?.huntedLeads;
        if (!hl) return;
        const leadsArr = Array.isArray(hl.leads) ? hl.leads : [];
        const target = hl.lastRunTarget || 10;
        const todayCount =
          typeof hl.lastRunCollected === 'number'
            ? hl.lastRunCollected
            : leadsArr.filter((l: { huntedDateBD?: string; huntedAt?: string }) =>
                (l.huntedDateBD || l.huntedAt || '').startsWith(today)
              ).length;
        const runDate = hl.lastRunDateBD || today;

        if (hl.lastRunAlert) {
          setHunterAlert({ message: hl.lastRunAlert, count: todayCount, target, dateBD: runDate });
        } else if (todayCount < target) {
          setHunterAlert({
            message:
              todayCount === 0
                ? `🚨 আজকের (${runDate}) অটো-হান্টে কোনো নতুন লিড পাওয়া যায়নি (0/${target})! নতুন শহর বা নিশ সেট করুন।`
                : `⚠️ আজকে (${runDate}) ${target}টির মধ্যে মাত্র ${todayCount}টি নতুন লিড পাওয়া গেছে! ব্যাকআপ শহর/নিশ যোগ করার সময় হয়েছে।`,
            count: todayCount,
            target,
            dateBD: runDate,
          });
        }
      })
      .catch(() => {});

    // Auto-sync 24/7 Lead Hunter leads into Leads Pool on load
    fetch('/api/hunter-sync', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        const rawLeads = d?.huntedLeads?.leads;
        if (d?.success && Array.isArray(rawLeads) && rawLeads.length > 0) {
          useCRMStore.getState().mergeHuntedLeads(rawLeads);
        }
      })
      .catch(() => {});

    // Pull Seen/Replied updates from disk first, then sync browser state back to disk
    let isCancelled = false;
    const syncWithDisk = async () => {
      const updated = await pullEngagementFromDisk();
      if (!isCancelled && updated > 0) {
        setToastMessage(`👀 Synced ${updated} WhatsApp Seen/Replied status update${updated > 1 ? 's' : ''}!`);
        setTimeout(() => setToastMessage(null), 3500);
      }
      if (isCancelled) return;
      try {
        const s = useCRMStore.getState();
        fetch('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system: 'Nexus CRM - WhatsApp Outreach Cadence Engine',
            version: '2.0.0',
            data: {
              leads: s.leads,
              stages: s.stages,
              meetings: s.meetings,
              projects: s.projects,
              tasks: s.tasks,
              templates: s.templates,
              niches: s.niches,
              senderProfiles: s.senderProfiles,
              socialPosts: s.socialPosts,
              jobs: s.jobs,
              activeSenderProfileId: s.activeSenderProfileId,
              dailyGoal: s.dailyGoal,
              streakDays: s.streakDays,
            },
          }),
        }).catch(() => {});
      } catch {}
    };

    syncWithDisk();

    const handleFocus = () => {
      pullEngagementFromDisk().then((updated) => {
        if (!isCancelled && updated > 0) {
          setToastMessage(`👀 Synced ${updated} WhatsApp Seen/Replied status update${updated > 1 ? 's' : ''}!`);
          setTimeout(() => setToastMessage(null), 3500);
        }
      });
    };
    window.addEventListener('focus', handleFocus);
    return () => {
      isCancelled = true;
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const handleQuickBackup = () => {
    const templates = useCRMStore.getState().templates;
    downloadDatabaseBackup({
      leads,
      stages,
      meetings,
      projects,
      tasks,
      niches,
      templates,
    });
    setShowBackupAlert(false);
    setToastMessage('✓ Weekly JSON Backup downloaded safely!');
    setTimeout(() => setToastMessage(null), 4000);
  };

  const playOverdueChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch {
      // Audio context blocked by browser
    }
  };

  // Find all stages that are scheduled for today OR overdue, and NOT sent, for active leads
  const activeLeadMap = new Map(leads.map((l) => [l.id, l]));

  const relevantStages = stages.filter((stg) => {
    const lead = activeLeadMap.get(stg.leadId);
    if (!lead || lead.killSwitchStatus !== 'active') return false;

    // Filter by search query if any
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = lead.name.toLowerCase().includes(q);
      const matchPhone = lead.phoneRaw.includes(q);
      const matchCompany = lead.company?.toLowerCase().includes(q);
      const matchCountry = lead.countryName.toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchCompany && !matchCountry) return false;
    }

    // Filter by Niche if selected
    if (selectedNicheFilter !== 'all' && lead.niche !== selectedNicheFilter) {
      return false;
    }

    return true;
  });

  // Calculate velocity progress for today:
  // Only Stage 0 if explicitly queued for today, and follow-up stages (1-5) when their scheduledDate arrives
  const stagesDueTodayOrOverdue = relevantStages.filter((s) => {
    if (s.isSent || !s.scheduledDate) return false;
    const isDue = s.scheduledDate === today || isOverdue(s.scheduledDate);
    if (!isDue) return false;
    const lead = activeLeadMap.get(s.leadId);
    if (!lead) return false;
    if (s.stageNumber === 0) {
      return lead.isQueuedForToday === true;
    }
    return true;
  });

  const poolLeadsCount = leads.filter(
    (l) => l.killSwitchStatus === 'active' && l.currentStage === 0 && !l.isQueuedForToday
  ).length;

  // Track completely fresh leads that have received zero outreach messages
  const sentLeadIdSet = new Set(stages.filter((s) => s.isSent).map((s) => s.leadId));
  const untouchedFreshLeads = leads.filter(
    (l) => l.killSwitchStatus === 'active' && l.currentStage === 0 && !sentLeadIdSet.has(l.id)
  );
  const untouchedFreshCount = untouchedFreshLeads.length;
  const isLowLeadStock = untouchedFreshCount < 15;

  const unsentStage0QueuedCount = leads.filter(
    (l) => l.currentStage === 0 && l.isQueuedForToday
  ).length;

  const stagesSentToday = stages.filter(
    (s) => s.isSent && s.sentDate && s.sentDate.startsWith(today)
  );

  const totalTodayGoal = stagesDueTodayOrOverdue.length + stagesSentToday.length;
  const completedTodayCount = stagesSentToday.length;

  const overdueStages = stagesDueTodayOrOverdue.filter((s) => isOverdue(s.scheduledDate));

  // Automatically chime if overdue follow-ups are waiting
  useEffect(() => {
    if (overdueStages.length > 0) {
      const timer = setTimeout(() => {
        playOverdueChime();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [overdueStages.length]);

  // Bucketed & Warmth filtered stages:
  // Find all stages where lead is actively engaged (replied / cadence paused)
  const engagedStages = relevantStages.filter((s) => {
    const lead = activeLeadMap.get(s.leadId);
    if (!lead || lead.killSwitchStatus !== 'active') return false;
    return (
      lead.isCadencePaused ||
      s.viewStatus === 'replied' ||
      stages.some((st) => st.leadId === lead.id && st.viewStatus === 'replied')
    );
  });

  // 30-Day Win-Back Engine: Find all dormant / ghosted leads (25-30d+ since last touch)
  const revivableLeads = leads.filter((lead) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = lead.name.toLowerCase().includes(q);
      const matchPhone = lead.phoneRaw.includes(q);
      const matchCompany = lead.company?.toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchCompany) return false;
    }
    if (selectedNicheFilter !== 'all' && lead.niche !== selectedNicheFilter) {
      return false;
    }

    const daysInactive = getDaysAgo(lead.updatedAt || lead.createdAt);
    const isInactiveEnough = daysInactive >= 25;

    const isDormantStatus =
      lead.killSwitchStatus === 'completed' ||
      lead.killSwitchStatus === 'not_interested';

    const hasLostMeeting = meetings.some(
      (m) => m.leadId === lead.id && m.outcome === 'lost'
    );

    return (isDormantStatus || hasLostMeeting) && isInactiveEnough;
  });

  const baseStagesToFilter =
    activeBucket === 'engaged'
      ? engagedStages
      : stagesDueTodayOrOverdue.filter(
          (s) => activeBucket === 'all' || s.stageNumber === activeBucket
        );

  const filteredStages = baseStagesToFilter.filter((s) => {
    if (warmthFilter !== 'all') {
      const lead = activeLeadMap.get(s.leadId);
      if (!lead) return false;
      const warmth = calculateLeadWarmth(lead, stages);
      if (warmth.level !== warmthFilter) return false;
    }
    return true;
  });

  // Today's meetings
  const todayMeetings = meetings.filter((m) => m.meetingDate === today);

  // Today's tasks + overdue pending tasks
  const todayTasks = tasks.filter(
    (t) => t.dueDate === today || (!t.isCompleted && isOverdue(t.dueDate))
  );

  const formatTaskTime = (timeStr?: string) => {
    if (!timeStr) return '';
    try {
      const [h, m] = timeStr.split(':');
      const hour = parseInt(h, 10);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const formattedHour = hour % 12 || 12;
      return `${formattedHour}:${m} ${ampm}`;
    } catch {
      return timeStr;
    }
  };

  // Today's project deadlines
  const todayProjectDeadlines = projects.filter((p) => p.deliveryDeadline === today);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Handle "Direct Message Sent" (moves lead to next follow-up stage without opening WhatsApp popup)
  const handleDirectMessageSent = (stage: CadenceStage, leadName: string) => {
    markSentAndAdvance(stage.id);
    const nextLabel =
      stage.stageNumber < 5 ? `Follow-up ${stage.stageNumber + 1}` : 'Completed';
    setToastMessage(`✓ Message Sent! "${leadName}" automatically moved to ${nextLabel}.`);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Handle "Send on WhatsApp & Complete Stage"
  const handleSendAndAdvance = (stage: CadenceStage, leadName: string, customMessage?: string) => {
    const lead = activeLeadMap.get(stage.leadId);
    const messageToSend =
      customMessage ||
      selectedCustomScripts[stage.leadId] ||
      (lead ? getPrefilledMessageForStage(lead, stage.stageNumber, templates) : stage.templateScript);
    const { whatsappUrl } = sendAndAutoAdvance(stage.id, messageToSend);
    const nextLabel =
      stage.stageNumber < 5 ? `Follow-up ${stage.stageNumber + 1}` : 'Completed';
    setToastMessage(`✓ Message Sent on WhatsApp! "${leadName}" moved to ${nextLabel}.`);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
    // Launch universal WhatsApp link in new window/tab
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  // Handle Kill-Switch
  const handleKillSwitchChange = (leadId: string, status: KillSwitchStatus) => {
    if (status === 'booked_meeting') {
      onScheduleMeetingForLead(leadId);
    } else {
      setKillSwitch(leadId, status);
    }
  };

  // Metrics based on selectedReportDate
  const reportSocialPosts = socialPosts.filter((p) => p.scheduledDate === selectedReportDate);
  const publishedSocialOnDate = reportSocialPosts.filter((p) => p.status === 'published');
  const scheduledSocialOnDate = reportSocialPosts.filter((p) => p.status !== 'published');

  const stagesSentOnReportDate = stages.filter(
    (s) => s.isSent && s.sentDate && s.sentDate.startsWith(selectedReportDate)
  );
  const completedMessagesOnDate = stagesSentOnReportDate.length;
  const newProspectsSentOnDate = stagesSentOnReportDate.filter((s) => s.stageNumber === 0).length;
  const followupsSentOnDate = stagesSentOnReportDate.filter((s) => s.stageNumber > 0).length;

  const tasksForReportDate = tasks.filter(
    (t) => t.dueDate === selectedReportDate || (isViewingToday && !t.isCompleted && isOverdue(t.dueDate))
  );
  const completedTasksOnDate = tasksForReportDate.filter((t) => t.isCompleted);

  const meetingsOnReportDate = meetings.filter((m) => m.meetingDate === selectedReportDate);

  // Copy Daily Work & Activity Execution Report to clipboard
  const handleCopyDailyReport = () => {
    const reportLines = [
      `📊 *DAILY ACTIVITY & EXECUTION REPORT* (${selectedReportDate}${isViewingToday ? ' - Today' : ''})`,
      `───────────────────────────────`,
      `🚀 *WhatsApp Outreach:*`,
      `  • Fresh Outreach Sent: ${newProspectsSentOnDate}`,
      `  • Cadence Follow-ups: ${followupsSentOnDate}`,
      `  • Total Messages: ${completedMessagesOnDate}`,
      ``,
      `📱 *Social Media Posts:*`,
      `  • Published: ${publishedSocialOnDate.length} of ${reportSocialPosts.length}`,
      ...(reportSocialPosts.length > 0
        ? reportSocialPosts.map(
            (p) =>
              `    - [${p.platform.toUpperCase()}] ${p.title} (${
                p.status === 'published' ? '✅ Published' : '⏳ Scheduled'
              })`
          )
        : [`    - No posts logged for ${selectedReportDate}`]),
      ``,
      `✅ *Operational Tasks:*`,
      `  • Completed: ${completedTasksOnDate.length} of ${tasksForReportDate.length}`,
      ...(tasksForReportDate.length > 0
        ? tasksForReportDate.map((t) => `    - [${t.isCompleted ? '✓' : ' '}] ${t.title}`)
        : [`    - No tasks scheduled for ${selectedReportDate}`]),
      ``,
      `📅 *Meetings on Date:* ${meetingsOnReportDate.length}`,
      `🎯 *Pipeline Active Leads:* ${leads.filter((l) => l.killSwitchStatus === 'active').length}`,
      `───────────────────────────────`,
      `System: Nexus CRM Outreach Engine`,
    ];

    navigator.clipboard.writeText(reportLines.join('\n'));
    setCopiedReport(true);
    setToastMessage(`📋 Report for ${selectedReportDate} copied to clipboard!`);
    setTimeout(() => {
      setCopiedReport(false);
      setToastMessage(null);
    }, 3500);
  };

  const getPlatformBadge = (platform: string) => {
    switch (platform) {
      case 'linkedin':
        return { label: 'LinkedIn', color: 'text-blue-400', bg: 'bg-blue-950/40 border-blue-500/30' };
      case 'facebook':
        return { label: 'Facebook', color: 'text-sky-400', bg: 'bg-sky-950/40 border-sky-500/30' };
      case 'twitter':
        return { label: 'X / Twitter', color: 'text-zinc-200', bg: 'bg-zinc-800/60 border-zinc-700' };
      case 'instagram':
        return { label: 'Instagram', color: 'text-pink-400', bg: 'bg-pink-950/40 border-pink-500/30' };
      case 'youtube':
        return { label: 'YouTube', color: 'text-rose-400', bg: 'bg-rose-950/40 border-rose-500/30' };
      case 'tiktok':
        return { label: 'TikTok', color: 'text-teal-400', bg: 'bg-teal-950/40 border-teal-500/30' };
      default:
        return { label: 'Other', color: 'text-emerald-400', bg: 'bg-zinc-800 border-zinc-700' };
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Weekly JSON Safety Backup Reminder Banner */}
      {showBackupAlert && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 shadow-lg shadow-amber-950/20 animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <Download className="h-4 w-4 text-amber-400 shrink-0" />
            <span className="text-xs font-semibold">
              <strong>💾 Weekly Backup Reminder:</strong> Protect your client pipeline! Click to download your weekly JSON snapshot so you never lose data if browser cache clears.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleQuickBackup}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white px-3 py-1.5 text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Backup Now</span>
            </button>
            <button
              type="button"
              onClick={() => setShowBackupAlert(false)}
              className="text-xs text-zinc-400 hover:text-zinc-200 px-2 py-1 transition-colors cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* 1. Daily Velocity Progress Tracker */}
      <VelocityBar
        completed={completedTodayCount}
        total={totalTodayGoal}
        overdueCount={overdueStages.length}
      />

      {/* Overdue Follow-up Audio Alert Banner */}
      {overdueStages.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 shadow-lg shadow-rose-950/20 animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 animate-pulse" />
            <span className="text-xs font-bold">
              ⚠️ Attention: You have {overdueStages.length} overdue follow-up{overdueStages.length === 1 ? '' : 's'} requiring immediate outreach!
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playOverdueChime();
                setToastMessage('🔔 Audio chime played.');
                setTimeout(() => setToastMessage(null), 2500);
              }}
              title="Play gentle chime alert"
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/50 hover:bg-rose-900/70 px-3 py-1.5 text-xs font-bold text-rose-200 transition-all active:scale-95 cursor-pointer shadow-sm"
            >
              <Volume2 className="h-3.5 w-3.5 text-rose-400" />
              <span>Chime Alert</span>
            </button>
          </div>
        </div>
      )}

      {/* ⚠️ Low Lead Inventory Alert (< 15 Untouched Fresh Leads) */}
      {isLowLeadStock && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-amber-950/50 via-amber-900/25 to-zinc-900 border-2 border-amber-500/50 text-amber-200 shadow-xl shadow-amber-950/30 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 rounded-xl border border-amber-500/40 text-amber-400 shrink-0 animate-pulse">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-200 flex items-center gap-2 flex-wrap">
                <span>⚠️ Need to collect new lead! (Pipeline Stock Low)</span>
                <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2.5 py-0.5 rounded-full font-extrabold uppercase tracking-wide">
                  Only {untouchedFreshCount} Untouched Left
                </span>
              </p>
              <p className="text-xs text-amber-300/80 mt-1">
                আপনার সিস্টেমে এখনো কোনো মেসেজ না পাওয়া ফ্রেশ লিডের সংখ্যা <strong>{untouchedFreshCount} টিতে</strong> নেমে এসেছে (১৫টির কম)। দৈনিক ক্যাডেন্স অবিরাম চালু রাখতে নতুন লিড সংগ্রহ ও আপলোড করুন!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            {onOpenBulkImport && (
              <button
                type="button"
                onClick={onOpenBulkImport}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white px-3.5 py-2 text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
              >
                <UploadCloud className="h-4 w-4" />
                <span>Bulk Import (B)</span>
              </button>
            )}
            {onOpenNewLead && (
              <button
                type="button"
                onClick={onOpenNewLead}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-950/40 hover:bg-amber-900/60 text-amber-200 px-3 py-2 text-xs font-bold transition-all active:scale-95 cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Add Lead (N)</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Floating Real-time Success Toast */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-2xl shadow-emerald-950/80 border border-emerald-400/40 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-white" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Highlighted 24/7 Lead Hunter Alert Banner (when 0 or <10 leads found) */}
      {hunterAlert && !dismissedHunterAlert && (
        <div className="rounded-2xl border-2 border-amber-500/80 ring-4 ring-amber-500/15 bg-gradient-to-r from-amber-950/70 via-rose-950/40 to-zinc-900 p-4 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 shrink-0 animate-pulse">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500 text-zinc-950 animate-pulse">
                  LEAD HUNTER NOTIFICATION
                </span>
                <span className="text-[11px] font-mono text-amber-300">
                  {hunterAlert.count} / {hunterAlert.target} leads ({hunterAlert.dateBD})
                </span>
              </div>
              <p className="text-xs sm:text-sm font-bold text-amber-100 mt-1">
                {hunterAlert.message}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('leads')}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-black transition cursor-pointer"
            >
              Open Leads →
            </button>
            <button
              type="button"
              onClick={() => setDismissedHunterAlert(true)}
              className="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* 2. Daily Execution Report / দৈনিক কাজের রিপোর্ট */}
      <div className="rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-900/90 via-zinc-900/70 to-zinc-950 p-4 sm:p-5 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-800/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 shrink-0">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                  <span>Daily Execution Report</span>
                  <span className="text-xs font-normal text-zinc-400">(দৈনিক কাজের রিপোর্ট)</span>
                </h2>

                {/* Interactive Date Selector */}
                <div className="flex items-center gap-1 bg-zinc-950/90 border border-zinc-700/80 rounded-xl p-0.5 shadow-inner">
                  <button
                    type="button"
                    onClick={() => setSelectedReportDate(addDays(selectedReportDate, -1))}
                    title="Previous day"
                    className="p-1 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>

                  <label className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-zinc-800/90 hover:bg-zinc-800 border border-zinc-700/80 cursor-pointer group transition-all" title="Click to choose any date from calendar">
                    <Calendar className="h-3.5 w-3.5 text-cyan-400 group-hover:text-cyan-300 shrink-0" />
                    <input
                      type="date"
                      value={selectedReportDate}
                      onChange={(e) => {
                        if (e.target.value) {
                          setSelectedReportDate(e.target.value);
                        }
                      }}
                      className="bg-transparent text-[11px] font-mono font-bold text-zinc-200 focus:outline-none cursor-pointer [color-scheme:dark]"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setSelectedReportDate(addDays(selectedReportDate, 1))}
                    title="Next day"
                    className="p-1 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>

                  {!isViewingToday && (
                    <button
                      type="button"
                      onClick={() => setSelectedReportDate(today)}
                      title="Jump back to Today"
                      className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-600/40 transition-all cursor-pointer"
                    >
                      Today
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                আপনার আজকের হোয়াটসঅ্যাপ আউটরিচ, সোশ্যাল মিডিয়া পোস্ট ও কমপ্লিট করা টাস্কের রিয়েল-টাইম সারসংক্ষেপ।
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleCopyDailyReport}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer ${
                copiedReport
                  ? 'bg-emerald-600 text-white border border-emerald-400 shadow-emerald-950/50'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 hover:text-white'
              }`}
              title="Copy formatted daily work report to clipboard"
            >
              {copiedReport ? (
                <>
                  <Check className="h-4 w-4 text-emerald-200" />
                  <span>✓ Report Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-emerald-400" />
                  <span>Copy Daily Report</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('jobs')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600/20 hover:bg-teal-600/30 border border-teal-500/40 text-teal-300 px-3.5 py-2 text-xs font-bold transition-all active:scale-95 cursor-pointer"
              title="Open 9 AM Global Job Hunter Feed"
            >
              <Briefcase className="h-4 w-4" />
              <span>Job Feed ({jobs.filter((j) => j.status === 'new').length} New)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingSocialPost(undefined);
                setIsSocialModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 px-3.5 py-2 text-xs font-bold transition-all active:scale-95 cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
              <span>+ Log Social Post</span>
            </button>
          </div>
        </div>

        {/* 5 Execution Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-4">
          {/* Card 1: WhatsApp Outreach */}
          <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800 hover:border-zinc-700 transition-colors">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
              <span className="font-semibold flex items-center gap-1.5">
                <MessageCircle className="h-3.5 w-3.5 text-emerald-400" /> WhatsApp Outreach
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                {isViewingToday
                  ? (completedMessagesOnDate >= (totalTodayGoal || 20) ? '🎯 Goal Met' : 'In Progress')
                  : `${completedMessagesOnDate} Sent`}
              </span>
            </div>
            <div className="text-2xl font-black text-zinc-100 font-mono tracking-tight">
              {completedMessagesOnDate}
              <span className="text-xs font-normal text-zinc-500 ml-1.5">
                {isViewingToday ? `/ ${totalTodayGoal > 0 ? totalTodayGoal : 20} sent` : 'sent'}
              </span>
            </div>
            <div className="text-[11px] text-zinc-400 mt-1 flex items-center gap-2">
              <span>{newProspectsSentOnDate} Fresh</span>
              <span>•</span>
              <span>{followupsSentOnDate} Follow-ups</span>
            </div>
          </div>

          {/* Card 2: Social Media Posts */}
          <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800 hover:border-zinc-700 transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
                <span className="font-semibold flex items-center gap-1.5">
                  <Share2 className="h-3.5 w-3.5 text-blue-400" /> Social Media Posts
                </span>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                  publishedSocialOnDate.length > 0
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                    : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                }`}>
                  {publishedSocialOnDate.length > 0 ? `${publishedSocialOnDate.length} Live` : 'Pending'}
                </span>
              </div>

              <ul className="space-y-1.5 text-xs">
                {[
                  {
                    label: 'Facebook Ads',
                    done: publishedSocialOnDate.some(
                      (p) => p.id.includes('facebook_ads') || p.title.toLowerCase().includes('facebook ads')
                    ),
                  },
                  {
                    label: 'Google Ads',
                    done: publishedSocialOnDate.some(
                      (p) => p.id.includes('google_ads') || p.title.toLowerCase().includes('google ads')
                    ),
                  },
                  {
                    label: 'Server-Side Tracking',
                    done: publishedSocialOnDate.some(
                      (p) =>
                        p.id.includes('server_side') ||
                        p.title.toLowerCase().includes('server-side') ||
                        p.title.toLowerCase().includes('server side')
                    ),
                  },
                ].map((slot) => (
                  <li key={slot.label} className="flex items-center justify-between gap-2">
                    <span className={`flex items-center gap-1.5 ${slot.done ? 'text-zinc-100 font-semibold' : 'text-zinc-400'}`}>
                      <span className={slot.done ? 'text-emerald-400' : 'text-zinc-600'}>•</span>
                      <span>{slot.label}</span>
                    </span>
                    {slot.done ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <span className="h-3.5 w-3.5 rounded-full border border-zinc-700 shrink-0" />
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="text-[11px] text-zinc-400 mt-2.5 pt-1.5 border-t border-zinc-800/70 flex items-center justify-between">
              <span>{publishedSocialOnDate.length} published</span>
              <button
                type="button"
                onClick={() => {
                  setEditingSocialPost(undefined);
                  setIsSocialModalOpen(true);
                }}
                className="text-cyan-400 hover:underline cursor-pointer"
              >
                + Add Post
              </button>
            </div>
          </div>

          {/* Card 3: Operational Tasks */}
          <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800 hover:border-zinc-700 transition-colors">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
              <span className="font-semibold flex items-center gap-1.5">
                <CheckSquare className="h-3.5 w-3.5 text-amber-400" /> Operational Tasks
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                {tasksForReportDate.length === 0 ? 'Clear' : `${completedTasksOnDate.length}/${tasksForReportDate.length} Done`}
              </span>
            </div>
            <div className="text-2xl font-black text-zinc-100 font-mono tracking-tight">
              {completedTasksOnDate.length}
              <span className="text-xs font-normal text-zinc-500 ml-1.5">/ {tasksForReportDate.length} done</span>
            </div>
            <div className="text-[11px] text-zinc-400 mt-1 flex items-center gap-2">
              <span>{tasksForReportDate.length - completedTasksOnDate.length} Pending</span>
              <span>•</span>
              <button
                type="button"
                onClick={onOpenNewTask}
                className="text-amber-400 hover:underline cursor-pointer"
              >
                + New Task
              </button>
            </div>
          </div>

          {/* Card 4: Pipeline Health */}
          <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800 hover:border-zinc-700 transition-colors">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
              <span className="font-semibold flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-purple-400" /> Pipeline & Meetings
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20">
                {meetingsOnReportDate.length} Meetings
              </span>
            </div>
            <div className="text-2xl font-black text-zinc-100 font-mono tracking-tight">
              {leads.filter((l) => l.killSwitchStatus === 'active').length}
              <span className="text-xs font-normal text-zinc-500 ml-1.5">active prospects</span>
            </div>
            <div className="text-[11px] text-zinc-400 mt-1 flex items-center gap-2">
              <span>{leads.filter((l) => l.killSwitchStatus === 'booked_meeting').length} Converted Deals</span>
            </div>
          </div>

          {/* Card 5: 9 AM Job Opportunities */}
          <div
            onClick={() => setActiveTab('jobs')}
            className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800 hover:border-teal-500/50 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
              <span className="font-semibold flex items-center gap-1.5 group-hover:text-teal-300 transition-colors">
                <Briefcase className="h-3.5 w-3.5 text-teal-400" /> 9 AM Job Feed
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-teal-500/10 text-teal-300 border border-teal-500/20">
                {jobs.filter((j) => j.status === 'new').length} Ready
              </span>
            </div>
            <div className="text-2xl font-black text-zinc-100 font-mono tracking-tight group-hover:text-teal-200 transition-colors">
              {jobs.filter((j) => j.status === 'new').length}
              <span className="text-xs font-normal text-zinc-500 ml-1.5">fresh jobs</span>
            </div>
            <div className="text-[11px] text-teal-400/90 mt-1 flex items-center gap-1">
              <span>Tracking & Local Ads</span>
              <span className="text-zinc-600">•</span>
              <span className="underline group-hover:text-teal-200">Open Jobs (J) →</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Today's Meetings Quick Strip */}
      {todayMeetings.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-wider flex items-center gap-2">
              <Calendar className="h-4 w-4 text-cyan-400" />
              Today&apos;s Scheduled Meetings ({todayMeetings.length})
            </h3>
            <span className="text-xs text-zinc-400">Strict 60-min buffer protected</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {todayMeetings.map((meeting) => (
              <div
                key={meeting.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 shadow-lg backdrop-blur space-y-3 hover:border-zinc-700 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base select-none">{meeting.leadFlagEmoji || '🌐'}</span>
                      <h4 className="font-bold text-zinc-100 text-sm">{meeting.leadName}</h4>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-cyan-400 font-mono mt-1">
                      <Clock className="h-3.5 w-3.5" />
                      <span>
                        {formatTime12h(meeting.startTime)} - {formatTime12h(meeting.endTime)}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      meeting.outcome === 'closed_won'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : meeting.outcome === 'lost'
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}
                  >
                    {meeting.outcome.replace('_', ' ')}
                  </span>
                </div>

                {meeting.locationNotes && (
                  <p className="text-xs text-zinc-400 line-clamp-1">{meeting.locationNotes}</p>
                )}

                <div className="flex items-center gap-2 pt-2 border-t border-zinc-800">
                  {meeting.meetingLink && (
                    <a
                      href={meeting.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/30 py-1.5 text-xs font-semibold transition-all"
                    >
                      <Video className="h-3.5 w-3.5" />
                      Join Call
                    </a>
                  )}
                  <a
                    href={buildGoogleCalendarUrl({
                      title: 'Outreach Strategy Call',
                      leadName: meeting.leadName,
                      meetingDate: meeting.meetingDate,
                      startTime: meeting.startTime,
                      endTime: meeting.endTime,
                      location: meeting.meetingLink || meeting.locationNotes,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Add to Google Calendar"
                    className="rounded-xl border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 p-2 text-xs font-semibold transition-all inline-flex items-center justify-center cursor-pointer"
                  >
                    <CalendarPlus className="h-3.5 w-3.5 text-emerald-400" />
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      downloadICSFile({
                        title: 'Outreach Strategy Call',
                        leadName: meeting.leadName,
                        meetingDate: meeting.meetingDate,
                        startTime: meeting.startTime,
                        endTime: meeting.endTime,
                        location: meeting.meetingLink || meeting.locationNotes,
                      })
                    }
                    title="Download .ics Calendar File"
                    className="rounded-xl border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 p-2 text-xs font-semibold transition-all inline-flex items-center justify-center cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-cyan-400" />
                  </button>
                  <button
                    onClick={() => onOpenMeetingOutcome(meeting)}
                    className="flex-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 py-1.5 text-xs font-semibold transition-all"
                  >
                    Log Outcome
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Action Buckets / Tabs */}
      <section className="space-y-4">
        {/* Niche Filter Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none bg-zinc-900/50 p-2.5 rounded-2xl border border-zinc-800/80">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider shrink-0 flex items-center gap-1.5 ml-1">
            <Layers className="h-3.5 w-3.5 text-emerald-400" />
            Niche:
          </span>
          <button
            onClick={() => setSelectedNicheFilter('all')}
            className={`rounded-xl px-2.5 py-1 text-xs font-semibold shrink-0 transition-all ${
              selectedNicheFilter === 'all'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'border border-zinc-700/60 bg-zinc-800/80 text-zinc-300 hover:text-white'
            }`}
          >
            All Niches
          </button>
          {niches.map((n) => {
            const isSelected = selectedNicheFilter === n.name;
            return (
              <button
                key={n.id}
                onClick={() => setSelectedNicheFilter(n.name)}
                className={`rounded-xl px-2.5 py-1 text-xs font-semibold shrink-0 transition-all ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'border border-zinc-700/60 bg-zinc-800/80 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {n.name}
              </button>
            );
          })}
        </div>

        {/* Multi-WhatsApp Sender Profile & Account Safety Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-zinc-900/60 p-2.5 sm:p-3 rounded-2xl border border-zinc-800/80">
          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5 shrink-0">
              <Smartphone className="h-3.5 w-3.5 text-emerald-400" />
              Active WhatsApp Line:
            </span>
            <select
              value={activeSenderProfileId}
              onChange={(e) => {
                setActiveSenderProfile(e.target.value);
                const selected = senderProfiles.find((p) => p.id === e.target.value);
                if (selected) {
                  setToastMessage(`📱 Switched sender to: ${selected.name} (${selected.phone})`);
                  setTimeout(() => setToastMessage(null), 3000);
                }
              }}
              className="flex-1 sm:flex-initial rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-bold text-emerald-400 focus:outline-none focus:border-emerald-500 cursor-pointer shadow-inner min-w-[180px]"
            >
              {senderProfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} • {p.phone} {p.isDefault ? '(Default)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="text-[11px] text-zinc-400 hidden sm:flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Anti-Spam Safety: Switch lines across outbound batches</span>
          </div>
        </div>

        {/* Leads Pool Intake Banner: Pick leads into Today's Work */}
        {poolLeadsCount > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-emerald-950/40 via-zinc-900 to-zinc-900/90 border border-emerald-500/40 p-3 sm:p-3.5 rounded-2xl shadow-lg shadow-emerald-950/30 animate-in fade-in">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 bg-emerald-500/20 rounded-xl border border-emerald-500/30 text-emerald-400 shrink-0">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-zinc-100 flex items-center gap-2 flex-wrap">
                  <span>📥 {poolLeadsCount} Fresh Prospect{poolLeadsCount === 1 ? '' : 's'} in Leads Pool</span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.2 rounded-full font-bold">
                    Controlled Daily Flow
                  </span>
                </p>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Pick leads into Today&apos;s Work when you are ready to message, preventing queue clutter.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const added = queueFromPool(5, selectedNicheFilter === 'all' ? undefined : selectedNicheFilter);
                  setToastMessage(`✓ Added ${added} leads from pool into Today's Work!`);
                  setTimeout(() => setToastMessage(null), 3500);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md shadow-emerald-950/50 cursor-pointer active:scale-95"
              >
                <Zap className="h-3.5 w-3.5 text-white" />
                <span>+ Pick Top 5 for Today</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('leads')}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition-all cursor-pointer"
              >
                <span>Browse Leads Pool →</span>
              </button>

              {unsentStage0QueuedCount > 10 && (
                <button
                  type="button"
                  onClick={() => {
                    const moved = moveAllUnsentStage0ToPool();
                    setToastMessage(`✓ Moved ${moved} un-messaged leads back to Leads Pool.`);
                    setTimeout(() => setToastMessage(null), 3500);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-[11px] font-medium transition-all cursor-pointer"
                  title="Move un-messaged Stage 0 leads back to Leads Pool to focus on 5-streak"
                >
                  <span>🧹 Move Unsent to Pool ({unsentStage0QueuedCount})</span>
                </button>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-3">
          <div>
            <h2 className="text-lg font-bold text-zinc-100 tracking-tight flex items-center gap-2">
              Action Queues Due Today
              {selectedNicheFilter !== 'all' && (
                <span className="text-xs font-normal text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  Niche: {selectedNicheFilter}
                </span>
              )}
            </h2>
            <p className="text-xs text-zinc-400">
              Zero-friction click-to-chat with automatic follow-up stage advancement
            </p>
          </div>

          {/* Bucket filter pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setActiveBucket('all')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                activeBucket === 'all'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/40'
                  : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              All Due ({stagesDueTodayOrOverdue.length})
            </button>

            {/* Engaged / Replied Bucket */}
            <button
              onClick={() => setActiveBucket('engaged')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                activeBucket === 'engaged'
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-950/40 ring-1 ring-teal-400/40'
                  : 'bg-zinc-900 text-teal-400 hover:text-teal-300 hover:bg-zinc-800 border border-teal-500/20'
              }`}
              title="Prospects who replied / in active 1-on-1 conversations (Cadence auto-paused)"
            >
              <span>💬 Engaged</span>
              {engagedStages.length > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    activeBucket === 'engaged' ? 'bg-white/20 text-white' : 'bg-teal-950 text-teal-300 border border-teal-500/30'
                  }`}
                >
                  {engagedStages.length}
                </span>
              )}
            </button>

            {/* 30-Day Win-Back Revival Bucket */}
            <button
              onClick={() => setActiveBucket('revival')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                activeBucket === 'revival'
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-950/40 ring-1 ring-amber-400/40'
                  : 'bg-zinc-900 text-amber-400 hover:text-amber-300 hover:bg-zinc-800 border border-amber-500/20'
              }`}
              title="30-Day Win-Back Engine: Re-engage ghosted & lost leads with fresh case studies"
            >
              <span>♻️ Win-Back</span>
              {revivableLeads.length > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    activeBucket === 'revival' ? 'bg-white/20 text-white' : 'bg-amber-950 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {revivableLeads.length}
                </span>
              )}
            </button>
            {([0, 1, 2, 3, 4, 5] as CadenceStageNumber[]).map((stgNum) => {
              const count = stagesDueTodayOrOverdue.filter((s) => s.stageNumber === stgNum).length;
              return (
                <button
                  key={stgNum}
                  onClick={() => setActiveBucket(stgNum)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                    activeBucket === stgNum
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/40'
                      : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                  }`}
                >
                  <span>{stgNum === 0 ? 'Initial Outreach' : stgNum === 5 ? 'Follow-up 5 (Breakup)' : `Follow-up ${stgNum}`}</span>
                  {count > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                        activeBucket === stgNum ? 'bg-white/20 text-white' : 'bg-zinc-800 text-emerald-400'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Warmth Priority Quick Filter */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider shrink-0 flex items-center gap-1.5">
            <Flame className="h-3.5 w-3.5 text-amber-400" />
            Priority:
          </span>
          {[
            { id: 'all', label: 'All Leads' },
            { id: 'hot', label: '🔥 Hot Priority', activeColor: 'bg-rose-500 text-white' },
            { id: 'warm', label: '⚡ Warm Touchpoints', activeColor: 'bg-cyan-500 text-white' },
            { id: 'cold', label: '❄️ Cold Outreach', activeColor: 'bg-zinc-700 text-zinc-100' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setWarmthFilter(item.id as any)}
              className={`rounded-xl px-3 py-1 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                warmthFilter === item.id
                  ? `${item.activeColor || 'bg-amber-500 text-zinc-950'} shadow-md`
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Lead Cards List */}
        {activeBucket === 'revival' ? (
          <div className="space-y-4">
            {/* Win-Back Explanation Banner */}
            <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-950/40 via-zinc-900/90 to-amber-950/30 p-4 shadow-xl space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    <RotateCcw className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                      30-Day Ghosted & Lost Lead Win-Back Engine
                      <span className="rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold px-2 py-0.5 border border-amber-500/30">
                        {revivableLeads.length} Dormant Leads
                      </span>
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Prospects who completed Breakup Stage 5 or dropped off 25-30+ days ago. Revive them with fresh case studies and teardowns to close extra deals without scraping new leads.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {revivableLeads.length === 0 ? (
              <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/30 p-12 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h4 className="font-bold text-zinc-200 text-base">No Dormant Leads Right Now!</h4>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                  Leads will automatically appear here once they have been dormant for 25-30+ days after cadence completion or lost meetings.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {revivableLeads.map((lead) => {
                  const daysInactive = getDaysAgo(lead.updatedAt || lead.createdAt);
                  const activeAngleId = selectedRevivalAngle[lead.id] || WIN_BACK_TEMPLATES[0].id;
                  const activeTemplate =
                    WIN_BACK_TEMPLATES.find((t) => t.id === activeAngleId) || WIN_BACK_TEMPLATES[0];
                  const personalizedMessage = interpolateTemplate(activeTemplate.content, {
                    name: lead.name,
                    company: lead.company,
                  });

                  return (
                    <div
                      key={lead.id}
                      className="relative flex flex-col justify-between rounded-2xl border border-amber-500/40 bg-gradient-to-br from-amber-950/20 via-zinc-900/90 to-zinc-950 p-4 sm:p-5 shadow-xl hover:border-amber-500/60 transition-all space-y-3"
                    >
                      {/* Top Bar */}
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-bold text-zinc-100 text-base truncate">
                                {lead.name}
                              </h4>
                              <CountryBadge country={lead} size="sm" showName={true} />
                              <ProspectTimeBadge isoCode={lead.isoCode} showDetails />
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              {lead.company && (
                                <span className="text-xs text-zinc-300 font-medium truncate max-w-[180px]">
                                  {lead.company}
                                </span>
                              )}
                              {lead.website && (
                                <a
                                  href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-md bg-cyan-950/40 border border-cyan-500/30 px-1.5 py-0.5 text-[11px] font-mono text-cyan-300 hover:text-cyan-200 hover:bg-cyan-900/40 transition-colors"
                                  title={lead.website}
                                >
                                  <Globe className="h-3 w-3 text-cyan-400 shrink-0" />
                                  <span className="truncate max-w-[140px]">
                                    {lead.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
                                  </span>
                                  <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                              ⏳ {daysInactive}d Dormant
                            </span>
                            <span className="text-[10px] text-zinc-400">
                              {lead.killSwitchStatus === 'completed'
                                ? 'Stage 5 Completed'
                                : lead.killSwitchReason || 'Lost Lead'}
                            </span>
                          </div>
                        </div>

                        {/* Phone, Website Domain & Dropdown Niche Selector */}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                          <PhoneBadge
                            phone={lead.phoneRaw}
                            sanitizedPhone={lead.phoneSanitized}
                            flagEmoji={lead.flagEmoji}
                            isoCode={lead.isoCode}
                            prefilledText={personalizedMessage}
                          />
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <DomainBadge
                              leadId={lead.id}
                              website={lead.website}
                              email={lead.email}
                              leadName={lead.name}
                            />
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
                        </div>

                        {/* Win-Back Angle Selector */}
                        <div className="pt-2 border-t border-zinc-800/80 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] uppercase font-bold text-amber-400 flex items-center gap-1">
                              <Sparkles className="h-3 w-3" />
                              Select Win-Back Hook:
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(personalizedMessage);
                                setToastMessage(`✓ Win-back script copied for "${lead.name}".`);
                                setTimeout(() => setToastMessage(null), 2500);
                              }}
                              className="text-[10px] text-zinc-400 hover:text-zinc-200 flex items-center gap-1 cursor-pointer"
                            >
                              <Copy className="h-2.5 w-2.5" />
                              <span>Copy Script</span>
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                            {WIN_BACK_TEMPLATES.map((tmpl) => (
                              <button
                                key={tmpl.id}
                                type="button"
                                onClick={() =>
                                  setSelectedRevivalAngle((prev) => ({
                                    ...prev,
                                    [lead.id]: tmpl.id,
                                  }))
                                }
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                                  activeAngleId === tmpl.id
                                    ? 'bg-amber-600 text-white shadow-sm ring-1 ring-amber-400/40'
                                    : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
                                }`}
                              >
                                {tmpl.label.split(':')[1]?.trim() || tmpl.label}
                              </button>
                            ))}
                          </div>

                          <p className="text-[11px] text-zinc-300 leading-relaxed font-sans bg-zinc-950/80 p-2.5 rounded-xl border border-zinc-800 italic">
                            &ldquo;{personalizedMessage}&rdquo;
                          </p>
                        </div>
                      </div>

                      {/* Bottom Action: Revive & Send on WhatsApp */}
                      <div className="pt-3 border-t border-zinc-800 flex flex-col xs:flex-row items-stretch xs:items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const dummyStage: CadenceStage = {
                              id: `stg-${lead.id}-revive-snooze`,
                              leadId: lead.id,
                              stageNumber: 0,
                              title: 'Initial Outreach',
                              scheduledDate: today,
                              isSent: false,
                              viewStatus: 'unseen',
                              templateScript: personalizedMessage,
                            };
                            setSnoozeTarget({ lead, stage: dummyStage });
                          }}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800/80 hover:bg-zinc-700 px-3.5 py-2.5 text-xs font-semibold text-zinc-300 hover:text-white transition-all cursor-pointer"
                        >
                          <Clock className="h-3.5 w-3.5 text-zinc-400" />
                          <span>Snooze +30d</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const { whatsappUrl } = reviveLead(lead.id, personalizedMessage);
                            setToastMessage(`✓ "${lead.name}" revived into active pipeline Stage 0!`);
                            setTimeout(() => setToastMessage(null), 3500);
                            window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-amber-950/50 hover:from-amber-500 hover:to-emerald-500 transition-all active:scale-95 cursor-pointer ring-1 ring-amber-400/30 whitespace-nowrap"
                        >
                          <Send className="h-3.5 w-3.5 text-white" />
                          <span className="xs:hidden">🚀 Revive on WhatsApp</span>
                          <span className="hidden xs:inline">🚀 Revive & Send on WhatsApp</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : filteredStages.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/30 p-12 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h4 className="font-bold text-zinc-200 text-base">Queue Cleared!</h4>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto">
              No pending messages in this bucket. Add more leads or check back tomorrow for auto-scheduled follow-ups!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredStages.map((stage) => {
              const lead = activeLeadMap.get(stage.leadId)!;
              const isLate = isOverdue(stage.scheduledDate);
              const lateDays = Math.abs(getDaysDifferenceFromToday(stage.scheduledDate));
              const isEngaged = Boolean(
                lead?.isCadencePaused ||
                stage.viewStatus === 'replied' ||
                stages.some((st) => st.leadId === lead?.id && st.viewStatus === 'replied')
              );

              return (
                <div
                  key={stage.id}
                  className={`relative flex flex-col justify-between rounded-2xl border p-4 sm:p-5 shadow-xl transition-all ${
                    isEngaged
                      ? 'border-teal-500/60 bg-gradient-to-br from-teal-950/30 via-zinc-900/90 to-zinc-950 shadow-teal-950/30 ring-1 ring-teal-500/40'
                      : isLate
                      ? 'border-rose-500/40 bg-gradient-to-br from-rose-950/20 via-zinc-900/90 to-zinc-900 shadow-rose-950/20'
                      : 'border-zinc-800 bg-gradient-to-br from-zinc-900/90 via-zinc-900/70 to-zinc-950 hover:border-zinc-700'
                  }`}
                >
                  {/* Top Bar: Lead details & badges */}
                  <div className="space-y-3">
                    {/* Client Engaged & Auto-Cadence Paused Highlight Banner */}
                    {isEngaged && (
                      <div className="rounded-xl border border-teal-500/40 bg-teal-950/40 p-2.5 space-y-2 animate-in fade-in">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75" />
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-400" />
                            </span>
                            <span className="text-xs font-bold text-teal-300">
                              💬 Client Engaged & Talking!
                            </span>
                          </div>
                          <span className="rounded-full bg-teal-500/20 text-teal-300 text-[10px] font-bold px-2 py-0.5 border border-teal-500/30">
                            Cadence Auto-Snoozed (+7d)
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-300 leading-snug">
                          Automated follow-up cadence is auto-paused so you can chat 1-on-1 freely without sending canned scripts.
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-teal-500/20">
                          <button
                            type="button"
                            onClick={() => {
                              const pitch = buildQuickMeetPitch(lead.name);
                              const url = buildWhatsAppUrl(lead.phoneSanitized || lead.phoneRaw, pitch);
                              window.open(url, '_blank', 'noopener,noreferrer');
                              setToastMessage(`✓ 10-Min Meet Pitch opened for "${lead.name}"!`);
                              setTimeout(() => setToastMessage(null), 3500);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white px-2.5 py-1 text-xs font-bold transition-all shadow-sm cursor-pointer"
                            title="Send recommended 10-minute Google Meet pitch to close the call"
                          >
                            <Video className="h-3 w-3" />
                            <span>Send 10-Min Meet Pitch</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onScheduleMeetingForLead(lead.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 text-xs font-bold transition-all shadow-sm cursor-pointer"
                          >
                            <Calendar className="h-3 w-3" />
                            <span>Book Meeting</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              resumeCadence(lead.id);
                              setToastMessage(`✓ Automated cadence resumed for "${lead.name}".`);
                              setTimeout(() => setToastMessage(null), 3000);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-2 py-1 text-xs font-semibold transition-all cursor-pointer"
                            title="Resume automated follow-ups if client went cold"
                          >
                            <span>▶️ Resume Cadence</span>
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-bold text-zinc-100 text-base truncate">
                            {lead.name}
                          </h4>
                          <CountryBadge country={lead} size="sm" showName={true} />
                          <ProspectTimeBadge isoCode={lead.isoCode} showDetails />
                        </div>
                        <div className="flex items-center gap-2 flex-wrap text-xs">
                          {lead.company && (
                            <span className="text-zinc-300 font-medium truncate max-w-[180px]">
                              {lead.company}
                            </span>
                          )}
                        </div>
                        {/* Prominently Visual Website Domain & Dropdown Niche Selector */}
                        <div className="pt-1 flex items-center gap-2 flex-wrap">
                          <DomainBadge
                            leadId={lead.id}
                            website={lead.website}
                            email={lead.email}
                            leadName={lead.name}
                          />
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
                        <LeadMetaBadges lead={lead} className="pt-1" />
                      </div>

                      {/* Stage, Warmth & Overdue indicator */}
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <div className="flex items-center gap-1.5">
                          <LeadWarmthBadge lead={lead} stages={stages} />
                          <span className="rounded-lg bg-zinc-800 px-2 py-0.5 text-[10px] font-bold text-zinc-300 border border-zinc-700/60 uppercase">
                            {STAGE_TITLES[stage.stageNumber]}
                          </span>
                        </div>
                        {isLate && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-400 border border-rose-500/40 animate-pulse">
                            <AlertCircle className="h-3 w-3" />
                            Overdue ({lateDays}d late)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Stage 0 Sequence Clarifier Banner */}
                    {stage.stageNumber === 0 && (
                      <div className="rounded-xl bg-emerald-950/30 border border-emerald-500/30 p-2.5 text-xs text-emerald-300 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 font-semibold text-[11px]">
                          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                          <span>
                            <strong>Stage 0 (Initial Outreach):</strong> Clicking &ldquo;Send WhatsApp&rdquo; or &ldquo;Mark Sent&rdquo; automatically advances this lead to <strong>Follow-up 1</strong> (scheduled in 2 days).
                          </span>
                        </span>
                      </div>
                    )}

                    {/* Phone & Tools row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <PhoneBadge
                        phone={lead.phoneRaw}
                        sanitizedPhone={lead.phoneSanitized}
                        flagEmoji={lead.flagEmoji}
                        isoCode={lead.isoCode}
                        prefilledText={selectedCustomScripts[lead.id] || stage.templateScript}
                      />
                      <div className="flex items-center gap-1.5">
                        {lead.niche && (
                          <span className="rounded-md bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
                            {lead.niche}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedObjectionLead(lead)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300 transition-all cursor-pointer shadow-sm"
                          title="Instant objection responses & 30-sec voice note scripts"
                        >
                          <ShieldAlert className="h-3 w-3 text-amber-400" />
                          <span>Objections</span>
                          <span className="text-[9px] text-cyan-400 font-bold">• 🎙️ Voice</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSnoozeTarget({ lead, stage })}
                          className="inline-flex items-center gap-1 rounded-lg border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 px-2 py-0.5 text-[10px] font-bold text-purple-300 transition-all cursor-pointer shadow-sm"
                          title="Snooze / Reschedule this follow-up stage"
                        >
                          <Clock className="h-3 w-3 text-purple-400" />
                          <span>Snooze</span>
                        </button>
                      </div>
                    </div>

                    {/* Quick Prospect Note & Timeline */}
                    <div className="pt-2 border-t border-zinc-800/60">
                      {editingNoteLeadId === lead.id ? (
                        <div className="space-y-1.5 animate-in fade-in">
                          <textarea
                            value={tempNoteText}
                            onChange={(e) => setTempNoteText(e.target.value)}
                            placeholder="E.g., Client requested call back after 5pm, asked for case study..."
                            rows={2}
                            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-emerald-500 font-sans"
                          />
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingNoteLeadId(null)}
                              className="rounded-lg px-2 py-0.5 text-[10px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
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
                              className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-0.5 text-[10px] font-bold text-white transition-all shadow cursor-pointer"
                            >
                              Save Note
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => {
                            setEditingNoteLeadId(lead.id);
                            setTempNoteText(lead.notes || '');
                          }}
                          className="group flex items-center justify-between gap-2 p-1.5 rounded-xl bg-zinc-950/40 hover:bg-zinc-800/40 border border-zinc-800/40 hover:border-zinc-700/60 cursor-pointer transition-all"
                          title="Click to edit prospect note"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <FileEdit className="h-3 w-3 text-emerald-400 shrink-0" />
                            <span className="text-[11px] text-zinc-400 group-hover:text-zinc-200 truncate">
                              {lead.notes ? lead.notes : 'Add quick prospect note...'}
                            </span>
                          </div>
                          <span className="text-[10px] text-zinc-500 group-hover:text-emerald-400 font-semibold shrink-0">
                            {lead.notes ? 'Edit' : '+ Note'}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Dynamic WhatsApp Script Variant Selector & Live Preview */}
                    <div className="pt-2 border-t border-zinc-800/60 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedVariantLeadId(
                              expandedVariantLeadId === lead.id ? null : lead.id
                            )
                          }
                          className="text-[11px] font-bold text-teal-400 hover:text-teal-300 flex items-center gap-1 cursor-pointer"
                        >
                          <Sparkles className="h-3 w-3" />
                          <span>
                            {expandedVariantLeadId === lead.id
                              ? 'Hide Message Script'
                              : 'Script Variant (A/B/C)'}
                          </span>
                          {expandedVariantLeadId === lead.id ? (
                            <ChevronUp className="h-3 w-3" />
                          ) : (
                            <ChevronDown className="h-3 w-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const text =
                              selectedCustomScripts[lead.id] || stage.templateScript;
                            navigator.clipboard.writeText(text);
                            setToastMessage(`✓ Message script copied for "${lead.name}".`);
                            setTimeout(() => setToastMessage(null), 2500);
                          }}
                          className="text-[10px] text-zinc-400 hover:text-zinc-200 flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="h-2.5 w-2.5" />
                          <span>Copy Script</span>
                        </button>
                      </div>

                      {expandedVariantLeadId === lead.id && (
                        <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-2.5 space-y-2 animate-in fade-in">
                          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                            <span className="text-[10px] font-bold text-zinc-500 uppercase">
                              Angle:
                            </span>
                            {(SCRIPT_VARIANTS_MAP[stage.stageNumber] || []).map((variant, idx) => {
                              const personalized = interpolateTemplate(variant.content, {
                                name: lead.name,
                                company: lead.company,
                              });
                              const isSelected =
                                (selectedCustomScripts[lead.id] || stage.templateScript) ===
                                personalized;

                              return (
                                <button
                                  key={variant.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedCustomScripts((prev) => ({
                                      ...prev,
                                      [lead.id]: personalized,
                                    }));
                                  }}
                                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                                    isSelected
                                      ? 'bg-teal-600 text-white shadow-sm'
                                      : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
                                  }`}
                                  title={variant.label}
                                >
                                  {`Var ${String.fromCharCode(65 + idx)}: ${variant.label.split(':')[1]?.trim() || variant.label}`}
                                </button>
                              );
                            })}
                          </div>
                          <p className="text-[11px] text-zinc-300 leading-relaxed font-sans bg-zinc-900/60 p-2 rounded-lg border border-zinc-800/60 italic">
                            &ldquo;
                            {selectedCustomScripts[lead.id] || stage.templateScript}
                            &rdquo;
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Message Engagement Status Switcher */}
                    {(() => {
                      const prevStageNum = stage.stageNumber > 0 ? stage.stageNumber - 1 : 0;
                      const targetStage =
                        stage.stageNumber > 0
                          ? stages.find(
                              (s) => s.leadId === stage.leadId && s.stageNumber === prevStageNum
                            ) || stage
                          : stage;

                      return (
                        <div className="flex items-center justify-between flex-wrap gap-2 pt-2.5 border-t border-zinc-800/80">
                          <div className="flex flex-col">
                            <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">
                              {stage.stageNumber > 0 ? 'Last Message Outcome:' : 'Message Status:'}
                            </span>
                            {stage.stageNumber > 0 && (
                              <span className="text-[10px] text-zinc-500 font-medium">
                                Updates: {STAGE_TITLES[targetStage.stageNumber]}
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-2 xs:grid-cols-4 sm:flex sm:items-center gap-1.5 w-full sm:w-auto">
                            {/* Unseen / Sent */}
                            <button
                              type="button"
                              onClick={() => {
                                setStageViewStatus(targetStage.id, 'unseen');
                                setToastMessage(
                                  `✓ ${lead.name}'s ${STAGE_TITLES[targetStage.stageNumber]} marked as UNSEEN.`
                                );
                                setTimeout(() => setToastMessage(null), 3000);
                              }}
                              className={`px-2 py-1.5 sm:px-2.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] font-bold border transition-all cursor-pointer text-center flex items-center justify-center ${
                                targetStage.viewStatus === 'unseen' ||
                                targetStage.viewStatus === 'unchecked'
                                  ? 'bg-zinc-800 border-zinc-600 text-zinc-200 ring-1 ring-zinc-500/30'
                                  : 'bg-zinc-900/60 border-zinc-800/80 text-zinc-500 hover:text-zinc-300'
                              }`}
                              title="Message sent but not opened / unseen"
                            >
                              ⏳ Unseen
                            </button>

                            {/* Seen */}
                            <button
                              type="button"
                              onClick={() => {
                                setStageViewStatus(targetStage.id, 'seen');
                                setToastMessage(
                                  `✓ ${lead.name}'s ${STAGE_TITLES[targetStage.stageNumber]} marked as SEEN.`
                                );
                                setTimeout(() => setToastMessage(null), 3000);
                              }}
                              className={`px-2 py-1.5 sm:px-2.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] font-bold border transition-all cursor-pointer text-center flex items-center justify-center ${
                                targetStage.viewStatus === 'seen'
                                  ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300 ring-1 ring-cyan-500/40'
                                  : 'bg-zinc-900/60 border-zinc-800/80 text-zinc-500 hover:text-cyan-300'
                              }`}
                              title="Message read / double blue tick"
                            >
                              👁️ Seen
                            </button>

                            {/* Replied / Knock */}
                            <button
                              type="button"
                              onClick={() => {
                                setStageViewStatus(targetStage.id, 'replied');
                                setToastMessage(
                                  `💬 Client Replied! "${lead.name}" cadence auto-paused & snoozed (+7d) to protect 1-on-1 chat.`
                                );
                                setTimeout(() => setToastMessage(null), 4000);
                              }}
                              className={`px-2 py-1.5 sm:px-2.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] font-bold border transition-all cursor-pointer text-center flex items-center justify-center ${
                                targetStage.viewStatus === 'replied'
                                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 ring-1 ring-emerald-500/40'
                                  : 'bg-zinc-900/60 border-zinc-800/80 text-zinc-500 hover:text-emerald-300'
                              }`}
                              title="Client responded / knocked back — Cadence auto-pauses & snoozes +7d"
                            >
                              💬 Replied
                            </button>

                            {/* Rejected */}
                            <button
                              type="button"
                              onClick={() => {
                                setStageViewStatus(targetStage.id, 'rejected');
                                setToastMessage(
                                  `✓ ${lead.name}'s ${STAGE_TITLES[targetStage.stageNumber]} marked as REJECTED.`
                                );
                                setTimeout(() => setToastMessage(null), 3000);
                              }}
                              className={`px-2 py-1.5 sm:px-2.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] font-bold border transition-all cursor-pointer text-center flex items-center justify-center ${
                                targetStage.viewStatus === 'rejected'
                                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-300 ring-1 ring-rose-500/40'
                                  : 'bg-zinc-900/60 border-zinc-800/80 text-zinc-500 hover:text-rose-300'
                              }`}
                              title="Client declined / rejected"
                            >
                              ❌ Rejected
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Bottom Actions: Send & Auto-Advance + Kill-Switch dropdown */}
                  <div className="pt-3 mt-3 border-t border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    {/* Kill Switch Selector */}
                    <div className="w-full sm:w-auto">
                      <select
                        onChange={(e) =>
                          handleKillSwitchChange(lead.id, e.target.value as KillSwitchStatus)
                        }
                        defaultValue=""
                        className="w-full sm:w-auto rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-xs text-zinc-400 hover:text-zinc-200 focus:border-zinc-700 focus:outline-none cursor-pointer"
                      >
                        <option value="" disabled>
                          Pipeline Action...
                        </option>
                        <option value="booked_meeting">📅 Booked Meeting</option>
                        <option value="not_interested">🚫 Not Interested / Opt-Out</option>
                        <option value="wrong_number">⚠️ Wrong / Invalid Number</option>
                      </select>
                    </div>

                    {/* Actions: Message Sent & WhatsApp Launch or Engaged 1-on-1 Mode */}
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      {isEngaged ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              const cleanUrl = buildWhatsAppUrl(lead.phoneSanitized, '');
                              window.open(cleanUrl, '_blank', 'noopener,noreferrer');
                            }}
                            title="Open WhatsApp chat for manual 1-on-1 messaging without canned script"
                            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-500/40 bg-teal-500/20 hover:bg-teal-500/30 text-xs font-bold text-teal-300 px-3 py-2.5 transition-all cursor-pointer whitespace-nowrap"
                          >
                            <MessageCircle className="h-3.5 w-3.5 text-teal-400" />
                            <span>1-on-1 Chat</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onScheduleMeetingForLead(lead.id)}
                            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-lg transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                          >
                            <Calendar className="h-3.5 w-3.5 text-white" />
                            <span>Book Meeting</span>
                          </button>
                        </>
                      ) : (
                        <>
                          {/* Copy Personalized Message Script */}
                          <button
                            type="button"
                            onClick={() => {
                              const text =
                                selectedCustomScripts[lead.id] ||
                                getPrefilledMessageForStage(lead, stage.stageNumber, templates);
                              navigator.clipboard.writeText(text);
                              setToastMessage(`✓ Copied ready script for "${lead.name}".`);
                              setTimeout(() => setToastMessage(null), 3000);
                            }}
                            title="Copy ready-to-paste WhatsApp message text to clipboard"
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800/90 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 hover:text-white px-3 py-2.5 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                          >
                            <Copy className="h-3.5 w-3.5 text-teal-400" />
                            <span className="hidden xs:inline">Copy Script</span>
                          </button>

                          {/* Secondary WhatsApp Launch Button */}
                          <button
                            type="button"
                            onClick={() => handleSendAndAdvance(stage, lead.name)}
                            title="Open WhatsApp chat with prefilled template & advance stage"
                            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-950/40 hover:bg-emerald-900/50 text-xs font-bold text-emerald-300 hover:text-white px-3.5 py-2.5 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                          >
                            <Send className="h-3.5 w-3.5 text-emerald-400" />
                            <span>WhatsApp</span>
                          </button>

                          {/* Primary "Message Sent" Auto-Advance Button */}
                          <button
                            type="button"
                            onClick={() => handleDirectMessageSent(stage, lead.name)}
                            title={
                              stage.stageNumber === 0
                                ? 'Click to mark 1st message as sent and make lead eligible for Follow-up 1 (+2 days)'
                                : `Click to mark message as sent and automatically advance lead to Follow-up ${stage.stageNumber + 1}`
                            }
                            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 sm:px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-950/60 hover:from-emerald-500 hover:to-teal-500 hover:shadow-emerald-900/80 transition-all active:scale-95 cursor-pointer ring-1 ring-emerald-400/30 whitespace-nowrap"
                          >
                            <CheckCircle2 className="h-4 w-4 text-emerald-100 shrink-0" />
                            <span>
                              {stage.stageNumber === 0
                                ? 'Sent → FU 1 (Eligible)'
                                : stage.stageNumber < 5
                                ? `Sent → FU ${stage.stageNumber + 1}`
                                : 'Sent & Complete'}
                            </span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Bottom Grid: Today's Tasks & Project Deadlines */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4 border-t border-zinc-800">
        {/* Daily Tasks Checklist */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-wider flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-emerald-400" />
                Today&apos;s Operational Tasks ({todayTasks.length})
              </h3>
              {todayTasks.some((t) => !t.isCompleted && isOverdue(t.dueDate) && t.dueDate !== today) && (
                <span className="text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30 px-1.5 py-0.5 rounded-full">
                  Overdue
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab('tasks')}
                className="text-[11px] font-semibold text-zinc-400 hover:text-emerald-400 transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                View All <ArrowRight className="h-3 w-3" />
              </button>
              <button
                onClick={onOpenNewTask}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 border border-emerald-500/30 hover:bg-emerald-600/30 px-2.5 py-1 text-xs font-semibold text-emerald-300 transition-all cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                New Task
              </button>
            </div>
          </div>

          {todayTasks.length === 0 ? (
            <div className="py-4 text-center rounded-xl bg-zinc-950/40 border border-zinc-800/60">
              <p className="text-xs text-zinc-500">No tasks scheduled for today.</p>
              <button
                onClick={onOpenNewTask}
                className="mt-2 text-xs font-semibold text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3 w-3" /> Add a task for today
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {todayTasks.map((task) => {
                const timeLabel = formatTaskTime(task.dueTime);
                const isTaskOverdue = !task.isCompleted && isOverdue(task.dueDate) && task.dueDate !== today;

                return (
                  <div
                    key={task.id}
                    className={`group flex items-center justify-between p-2.5 sm:p-3 rounded-xl border transition-all ${
                      task.isCompleted
                        ? 'border-zinc-800/60 bg-zinc-900/30 opacity-60'
                        : isTaskOverdue
                        ? 'border-rose-500/40 bg-zinc-900/90 shadow-sm'
                        : 'border-zinc-800 bg-zinc-900/80 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        className="text-zinc-500 hover:text-emerald-400 transition-colors cursor-pointer shrink-0"
                      >
                        {task.isCompleted ? (
                          <CheckSquare className="h-4 w-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Square className="h-4 w-4 text-zinc-500 shrink-0" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            onClick={() => toggleTask(task.id)}
                            className={`text-xs font-semibold select-none cursor-pointer truncate ${
                              task.isCompleted ? 'line-through text-zinc-500' : 'text-zinc-200 hover:text-emerald-300'
                            }`}
                          >
                            {task.title}
                          </span>

                          {timeLabel && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-cyan-300 bg-cyan-950/60 border border-cyan-500/30 px-1.5 py-0.2 rounded-md">
                              <Clock className="h-2.5 w-2.5 text-cyan-400" />
                              {timeLabel}
                            </span>
                          )}

                          {isTaskOverdue && (
                            <span className="text-[10px] font-mono font-bold text-rose-400 bg-rose-950/60 border border-rose-500/30 px-1.5 py-0.2 rounded-md">
                              Overdue ({task.dueDate})
                            </span>
                          )}
                        </div>

                        {(task.clientName || task.category) && (
                          <div className="flex items-center gap-2 text-[10px] text-zinc-400 mt-0.5">
                            {task.category && <span className="text-zinc-500">[{task.category}]</span>}
                            {task.clientName && <span className="text-zinc-300 font-medium">👤 {task.clientName}</span>}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                          task.priority === 'high'
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            : task.priority === 'medium'
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        {task.priority}
                      </span>

                      {onEditTask && (
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          title="Edit task"
                          className="opacity-0 group-hover:opacity-100 p-1 text-zinc-400 hover:text-cyan-300 transition-opacity rounded hover:bg-zinc-800 cursor-pointer"
                        >
                          <Edit2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Today's Social Media Posts Tracker */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-wider flex items-center gap-2">
                <Share2 className="h-4 w-4 text-blue-400" />
                {isViewingToday
                  ? `Today's Social Media Posts (${reportSocialPosts.length})`
                  : `Social Media Posts (${selectedReportDate}) [${reportSocialPosts.length}]`}
              </h3>
              {publishedSocialOnDate.length > 0 && (
                <span className="text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30 px-1.5 py-0.5 rounded-full">
                  {publishedSocialOnDate.length} Live
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSyncSocialAutomation(true)}
                disabled={isSyncingSocial}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-800/80 border border-zinc-700/80 hover:bg-zinc-800 hover:border-zinc-600 px-2.5 py-1 text-xs font-semibold text-zinc-300 hover:text-white transition-all cursor-pointer disabled:opacity-50"
                title="Sync latest posts from GitHub Social Automation"
              >
                <RefreshCw className={`h-3 w-3 text-cyan-400 ${isSyncingSocial ? 'animate-spin' : ''}`} />
                <span>{isSyncingSocial ? 'Syncing...' : 'Sync Automation'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingSocialPost(undefined);
                  setIsSocialModalOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600/20 border border-blue-500/30 hover:bg-blue-600/30 px-2.5 py-1 text-xs font-semibold text-blue-300 transition-all cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Log Post
              </button>
            </div>
          </div>

          {reportSocialPosts.length === 0 ? (
            <div className="py-4 text-center rounded-xl bg-zinc-950/40 border border-zinc-800/60">
              <p className="text-xs text-zinc-500">
                No social media posts scheduled for {isViewingToday ? 'today' : selectedReportDate}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingSocialPost(undefined);
                  setIsSocialModalOpen(true);
                }}
                className="mt-2 text-xs font-semibold text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3 w-3" /> Log a social post for this date
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {reportSocialPosts.map((post) => {
                const style = getPlatformBadge(post.platform);
                const isPublished = post.status === 'published';

                return (
                  <div
                    key={post.id}
                    className={`group flex items-center justify-between p-2.5 sm:p-3 rounded-xl border transition-all ${
                      isPublished
                        ? 'border-zinc-800 bg-zinc-900/80 hover:border-zinc-700'
                        : 'border-zinc-800/80 bg-zinc-900/40 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {/* One-click Status Toggle Button */}
                      <button
                        type="button"
                        onClick={() => {
                          toggleSocialPostPublished(post.id);
                          setToastMessage(
                            isPublished
                              ? `Post "${post.title}" set to Scheduled.`
                              : `✓ Post "${post.title}" marked as Published!`
                          );
                          setTimeout(() => setToastMessage(null), 3000);
                        }}
                        title={isPublished ? 'Click to mark as Scheduled' : 'Click to mark as Published'}
                        className="text-zinc-500 hover:text-emerald-400 transition-colors cursor-pointer shrink-0"
                      >
                        {isPublished ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Square className="h-4 w-4 text-zinc-500 shrink-0" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-xs font-semibold truncate ${
                              isPublished ? 'text-zinc-200' : 'text-zinc-400'
                            }`}
                          >
                            {post.title}
                          </span>

                          {/* Platform Badge */}
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${style.bg} ${style.color}`}
                          >
                            {style.label}
                          </span>

                          {/* Time */}
                          {post.scheduledTime && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-cyan-300 bg-cyan-950/60 border border-cyan-500/30 px-1.5 py-0.2 rounded-md">
                              <Clock className="h-2.5 w-2.5 text-cyan-400" />
                              {post.scheduledTime}
                            </span>
                          )}

                          {/* Status */}
                          <span
                            className={`text-[9px] font-mono uppercase px-1.5 py-0.2 rounded-full border ${
                              isPublished
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                : post.notes?.startsWith('❌')
                                ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                                : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                            }`}
                          >
                            {isPublished ? 'Live' : post.notes?.startsWith('❌') ? 'Failed' : 'Scheduled'}
                          </span>
                        </div>

                        {post.postUrl && (
                          <div className="mt-1">
                            <a
                              href={post.postUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] text-cyan-400 hover:underline inline-flex items-center gap-1 truncate max-w-xs"
                            >
                              <ExternalLink className="h-2.5 w-2.5" />
                              <span>{post.postUrl}</span>
                            </a>
                          </div>
                        )}

                        {post.notes?.startsWith('❌') && (
                          <p className="text-[10px] text-rose-400 truncate max-w-xs sm:max-w-md mt-0.5 font-mono">
                            {post.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {/* Edit Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSocialPost(post);
                          setIsSocialModalOpen(true);
                        }}
                        title="Edit post details"
                        className="opacity-0 group-hover:opacity-100 p-1 text-zinc-400 hover:text-cyan-300 transition-opacity rounded hover:bg-zinc-800 cursor-pointer"
                      >
                        <Edit2 className="h-3 w-3" />
                      </button>

                      {/* Delete Button */}
                      <button
                        type="button"
                        onClick={() => {
                          deleteSocialPost(post.id);
                          setToastMessage(`Post deleted.`);
                          setTimeout(() => setToastMessage(null), 2500);
                        }}
                        title="Delete post"
                        className="opacity-0 group-hover:opacity-100 p-1 text-zinc-500 hover:text-rose-400 transition-opacity rounded hover:bg-zinc-800 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Project Delivery Deadlines */}
      {todayProjectDeadlines.length > 0 && (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-wider flex items-center gap-2">
              <Flame className="h-4 w-4 text-amber-400" />
              Project Deadlines Due Today ({todayProjectDeadlines.length})
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {todayProjectDeadlines.map((proj) => (
              <div
                key={proj.id}
                className="p-3 rounded-xl border border-amber-500/30 bg-amber-950/15 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-100">{proj.projectName}</span>
                  <span className="text-xs font-mono font-bold text-amber-400">
                    ${proj.totalOrderValue.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>Client: {proj.clientName}</span>
                  <span className="capitalize text-emerald-400 font-semibold">{proj.status.replace('_', ' ')}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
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

      {/* Social Media Post Modal */}
      <SocialPostModal
        isOpen={isSocialModalOpen}
        onClose={() => {
          setIsSocialModalOpen(false);
          setEditingSocialPost(undefined);
        }}
        existingPost={editingSocialPost}
      />
    </div>
  );
};
