export type CountryInfo = {
  isoCode: string; // e.g. "US", "BD", "GB"
  countryCode: string; // e.g. "+1", "+880", "+44"
  countryName: string; // e.g. "United States", "Bangladesh"
  flagEmoji: string; // e.g. "🇺🇸", "🇧🇩"
  isValid: boolean;
  formattedInternational: string;
  e164: string;
};

export type CadenceStageNumber = 0 | 1 | 2 | 3 | 4 | 5;

export type StageViewStatus = 'unseen' | 'seen' | 'replied' | 'rejected' | 'unchecked';

export type CadenceStage = {
  id: string;
  leadId: string;
  stageNumber: CadenceStageNumber; // 0 = Initial Outreach, 1 = FU 1, 2 = FU 2, 3 = FU 3, 4 = FU 4, 5 = FU 5 (Breakup)
  title: string;
  scheduledDate: string; // YYYY-MM-DD
  sentDate?: string; // YYYY-MM-DDTHH:mm:ss
  isSent: boolean;
  viewStatus: StageViewStatus;
  templateScript: string;
  notes?: string;
};

export type KillSwitchStatus = 'active' | 'booked_meeting' | 'not_interested' | 'wrong_number' | 'completed';

export type LeadSource = 'LinkedIn' | 'Cold Inbound' | 'Referral' | 'Website' | 'Twitter/X' | 'Upwork' | 'Conference' | 'Other';

export type LeadResponseStatus = 'none' | 'interested' | 'later' | 'not_interested';

export type LeadAdsAudit = {
  loadTimeSec?: number;
  isFastUnder3s?: boolean;
  hasConversionTracking?: boolean;
  hasRemarketing?: boolean;
  isMobileFriendly?: boolean;
  isKeywordRelevant?: boolean;
  landingPageType?: 'Dedicated Landing Page' | 'Home Page' | string;
};

export type Lead = {
  id: string;
  name: string;
  phoneRaw: string;
  phoneSanitized: string; // e.g. "8801712345678"
  isoCode: string; // "BD"
  countryCode: string; // "+880"
  countryName: string; // "Bangladesh"
  flagEmoji: string; // "🇧🇩"
  company?: string;
  email?: string;
  website?: string;
  whatsappNumber?: string;
  city?: string;
  instagram?: string;
  facebookPage?: string;
  adsAudit?: LeadAdsAudit;
  shortReport?: string;
  source: LeadSource;
  niche?: string;
  currentStage: CadenceStageNumber;
  killSwitchStatus: KillSwitchStatus;
  killSwitchReason?: string;
  responseStatus?: LeadResponseStatus;
  isCadencePaused?: boolean;
  cadencePauseReason?: string;
  isQueuedForToday?: boolean;
  notes?: string;
  value?: number; // Potential deal size in USD
  tags: string[];
  createdAt: string;
  updatedAt: string;
};

export type ScriptVariant = {
  id: string;
  label: string; // e.g. "Direct Value", "Case Study", "Quick Question"
  content: string;
};

export type MeetingOutcome = 'pending' | 'closed_won' | 'followup_needed' | 'lost';

export type Meeting = {
  id: string;
  leadId: string;
  leadName: string;
  leadPhone: string;
  leadIsoCode?: string;
  leadFlagEmoji?: string;
  meetingDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  meetingLink?: string;
  locationNotes?: string;
  outcome: MeetingOutcome;
  dealValue?: number;
  rescheduleNotes?: string;
  createdAt: string;
};

export type ProjectStatus = 'in_progress' | 'delivered' | 'revision' | 'completed';

export type Project = {
  id: string;
  leadId?: string;
  clientName: string;
  projectName: string;
  acquisitionDate: string; // YYYY-MM-DD
  deliveryDeadline: string; // YYYY-MM-DD
  totalOrderValue: number;
  paidAmount: number;
  remainingBalance: number;
  status: ProjectStatus;
  notes?: string;
  createdAt: string;
};

export type TaskPriority = 'low' | 'medium' | 'high';

export type Task = {
  id: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm (optional/non-mandatory time)
  priority: TaskPriority;
  isCompleted: boolean;
  leadId?: string;
  clientName?: string;
  notes?: string;
  category?: string;
  createdAt: string;
};

export type SocialPlatform = 'facebook' | 'linkedin' | 'twitter' | 'instagram' | 'youtube' | 'tiktok' | 'other';
export type SocialPostStatus = 'published' | 'scheduled' | 'draft';

export type SocialPost = {
  id: string;
  platform: SocialPlatform;
  title: string; // e.g. "Server-Side Tracking benefits for E-commerce"
  content?: string; // caption / post body / hook
  postUrl?: string; // live link to the post
  mediaType?: 'text' | 'image' | 'video' | 'carousel';
  status: SocialPostStatus;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime?: string; // HH:mm
  publishedAt?: string; // ISO string / time
  metrics?: {
    views?: number;
    likes?: number;
    comments?: number;
    shares?: number;
  };
  notes?: string;
  createdAt: string;
};

export type CadenceTemplate = {
  id: string;
  stageNumber: CadenceStageNumber;
  name: string;
  niche?: string; // 'Website Development Agency' | 'Website Developer' | 'general'
  content: string; // Supports {name}, {company}, {service}, {my_name}
};

export type AnalyticsTimeRange = 'today' | 'yesterday' | '7d' | '15d' | '30d' | 'all' | 'custom';

export type Niche = {
  id: string;
  name: string;
  description?: string;
  color?: string; // Accent color theme e.g. "emerald", "cyan", "amber", "purple"
  icon?: string;
  targetAudience?: string;
};

export type UserRole = 'admin' | 'hunter' | 'closer' | 'member';

export type UserAccount = {
  id: string;
  name: string;
  email: string;
  passwordHash: string; // Admin-assigned password
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
};

export type CRMTab = 'today' | 'leads' | 'jobs' | 'ad_updates' | 'ai_agent' | 'tasks' | 'niches' | 'templates' | 'meetings' | 'projects' | 'analytics' | 'users';

export type AdPlatform =
  | 'Google Ads'
  | 'Facebook Ads'
  | 'Server-Side Tracking'
  | 'YouTube Ads'
  | 'TikTok Ads'
  | 'Pinterest Ads';

export type AdUpdate = {
  id: string;
  platform: AdPlatform;
  title: string;
  summary: string;
  impact?: string;
  sourceName: string;
  sourceUrl: string;
  publishedDate: string;
  collectedAt: string;
  verified: boolean;
  isRead?: boolean;
  tags?: string[];
};

export type JobCategory =
  | 'server_side_tracking' // Server-side Tracking, Meta CAPI, GA4 Server Container, Stape
  | 'gtm_pixel'            // Google Tag Manager, Meta Pixel, Web Tracking
  | 'google_ads'           // Google Search, Local Services Ads (LSA), PMax
  | 'facebook_ads'         // Meta Ads, Instagram Ads, Local Lead Gen
  | 'paid_media';          // Paid Media Specialist, Multi-channel PPC

export type JobTargetCountry = 'USA' | 'Canada' | 'Australia' | 'Ireland' | 'UK' | 'Remote';

export type JobBusinessType =
  | 'local_business' // Clinics, Dental, Home Services, HVAC, Plumbing, Roofing, Salons, Real Estate, Legal, Restaurants
  | 'agency'
  | 'ecommerce'
  | 'saas'
  | 'enterprise'
  | 'other';

export type JobStatus = 'new' | 'applied' | 'interviewing' | 'saved' | 'archived';

export type JobPost = {
  id: string;
  title: string;
  company: string;
  country: JobTargetCountry;
  countryFlag: string; // 🇺🇸, 🇨🇦, 🇦🇺, 🇮🇪, 🇬🇧
  location: string; // e.g. "Dallas, TX (Remote)", "Toronto, ON", "Sydney, NSW"
  category: JobCategory;
  businessType: JobBusinessType;
  businessIndustry?: string; // e.g. "Dental Clinic", "Roofing Contractor", "E-commerce Agency", "SaaS"
  isLocalBusiness: boolean;
  isEligibleByRule: boolean; // Tracking = ANY industry; Paid Media = ONLY Local Business
  ruleEligibilityNote: string;
  jobType: 'Contract' | 'Full-time' | 'Part-time' | 'Freelance';
  salaryOrRate?: string; // e.g. "$45 - $60 / hr", "$3,000 / mo"
  applyUrl: string; // Direct application URL (LinkedIn, Indeed, ZipRecruiter, Glassdoor, Career page)
  source: 'LinkedIn' | 'Indeed' | 'ZipRecruiter' | 'Glassdoor' | 'Google Jobs' | 'Direct';
  postedDate: string; // YYYY-MM-DD
  postedTime?: string; // e.g. "08:30 AM"
  discoveredAt: string; // ISO string / 9 AM scan
  description: string;
  requiredSkills: string[];
  status: JobStatus;
  appliedAt?: string;
  notes?: string;
  proposalPitch?: string; // Ready-to-copy customized cover letter pitch
};

export type SenderProfile = {
  id: string;
  name: string; // e.g. "Primary WhatsApp (Alex)", "UK Line (Hunter 2)"
  phone: string; // e.g. "+1 (555) 019-2831"
  isDefault?: boolean;
};
