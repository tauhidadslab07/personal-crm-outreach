import { JobPost, JobCategory, JobBusinessType } from '@/types/crm';
import { getTodayISO } from './date-utils';

/**
 * Rule validation:
 * 1. Tracking (Server-side Tracking, GTM, Meta Pixel): NO industry restriction ("tracking er khetre kon dhora bada nai")
 * 2. Paid Media / Google Ads / Facebook Ads: STRICTLY Local Businesses ("paid media er jonno shusumatro local busness gula ami tray korbo")
 */
export function evaluateJobRule(
  category: JobCategory,
  businessType: JobBusinessType,
  industry?: string
): { eligible: boolean; note: string } {
  const isTracking = category === 'server_side_tracking' || category === 'gtm_pixel';

  if (isTracking) {
    return {
      eligible: true,
      note: '✅ Eligible: Tracking Role — Open to all industries (E-com, Agency, SaaS, Local)',
    };
  }

  // Paid media roles (Google Ads, Facebook Ads, Paid Media Specialist)
  if (businessType === 'local_business') {
    return {
      eligible: true,
      note: `✅ Eligible: Paid Media for Local Business (${industry || 'Verified Local Service'})`,
    };
  }

  return {
    eligible: false,
    note: '❌ Filtered: Paid Media must be for Local Business only (Enterprise/E-com excluded)',
  };
}

export function generateCustomProposalPitch(job: JobPost): string {
  const isTracking = job.category === 'server_side_tracking' || job.category === 'gtm_pixel';

  if (isTracking) {
    return `Hi ${job.company} Team,

I came across your opening for "${job.title}" and noticed you're looking for precise conversion data and server-side tracking infrastructure.

I specialize in Server-Side Tracking (Meta Conversions API via Stape/Cloudflare and GA4 Server Containers) with Google Tag Manager. With iOS 17 and Safari ITP causing 30-40% conversion loss on standard browser pixels, I help agencies and businesses restore 95%+ event match quality, eliminate duplicate events, and achieve 100% cookie lifetime recovery.

Key strengths I bring:
1. First-Party Domain Server Container setup (GTM + Cloud Server).
2. Meta CAPI + GA4 Server event deduplication (event_id passing).
3. 0ms website speed impact with asynchronous server event pipelines.
4. Clean data layer architecture and audit guarantee.

I am ready to start immediately and can share live case studies. Are you free for a quick 10-minute sync this week?

Best regards,
Tauhid
Server-Side Tracking & Analytics Specialist`;
  }

  // Paid Media for Local Business
  return `Hi ${job.company} Team,

I noticed your requirement for "${job.title}" to scale high-intent local customer acquisition for your ${job.businessIndustry || 'local business'}.

I specialize exclusively in Paid Media for Local Businesses (Google Local Services Ads, Search Ads with negative keyword sculpting, and Meta Hyper-Local Lead Gen). For local services, the goal isn't just clicks—it's high-ticket booked appointments, incoming phone calls, and clean cost-per-lead (CPL) tracking.

What I'll set up for ${job.company}:
1. Hyper-local geo-targeted Google Search Ads (capturing high-intent "near me" customers).
2. Local Meta Ads targeting homeowners / local clients with direct booking lead forms.
3. CallRail / Dynamic Call Tracking & Google Maps optimization.
4. Weekly transparent ROAS & booked lead reporting.

Let's do a quick audit of your current ad spend to identify wasted budget. When would be a good time to connect?

Best regards,
Tauhid
Local Business Paid Media Growth Partner`;
}

const RAW_JOBS: JobPost[] = [
  // 1. USA - Server-Side Tracking (Any Industry - E-com/Agency)
  {
    id: 'job-usa-trk-1',
    title: 'Meta Conversions API (CAPI) & Server-Side Tracking Specialist',
    company: 'Apex Digital Growth Studio',
    country: 'USA',
    countryFlag: '🇺🇸',
    location: 'Remote (USA / Eastern Time)',
    category: 'server_side_tracking',
    businessType: 'agency',
    businessIndustry: 'E-commerce & Growth Agency',
    isLocalBusiness: false,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Tracking Role — Open to all industries (E-com, Agency, SaaS, Local)',
    jobType: 'Contract',
    salaryOrRate: '$50 - $70 / hr',
    applyUrl: 'https://www.linkedin.com/jobs/search/?keywords=meta+conversions+api+server+side+tracking&location=United+States',
    source: 'LinkedIn',
    postedDate: getTodayISO(),
    postedTime: '08:45 AM',
    discoveredAt: `${getTodayISO()}T08:45:00Z`,
    description: 'Looking for a dedicated tracking specialist to migrate 20+ Shopify and WooCommerce clients from browser pixel to first-party server container (GTM + Cloudflare/Stape). Must ensure 8.5+ Event Quality Score.',
    requiredSkills: ['Server-Side Tracking', 'Meta CAPI', 'GTM Server Container', 'GA4', 'Shopify Plus'],
    status: 'new',
    proposalPitch: '',
  },

  // 2. USA - Local Business Google Ads (Dental Clinic)
  {
    id: 'job-usa-loc-1',
    title: 'Google Ads (PPC) Specialist for Dental & Orthodontic Clinics',
    company: 'SmileCare Family Dentistry Network',
    country: 'USA',
    countryFlag: '🇺🇸',
    location: 'Remote (USA / Austin, TX)',
    category: 'google_ads',
    businessType: 'local_business',
    businessIndustry: 'Dental & Healthcare Clinic',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Local Business (Dental Clinic)',
    jobType: 'Part-time',
    salaryOrRate: '$40 - $55 / hr ($2,200/mo retainer)',
    applyUrl: 'https://www.indeed.com/jobs?q=google+ads+dental+clinic&l=United+States',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:50 AM',
    discoveredAt: `${getTodayISO()}T08:50:00Z`,
    description: 'Local dental group with 4 locations needs an expert to manage Google Search Ads, Call Only campaigns, and Local Services Ads (LSA). Goal: generate booked patient appointments and dental implant inquiries.',
    requiredSkills: ['Google Search Ads', 'Call Tracking', 'Local PPC', 'Google Business Profile', 'Dental Marketing'],
    status: 'new',
    proposalPitch: '',
  },

  // 3. Canada - GTM & Server Container (SaaS/Ecom)
  {
    id: 'job-can-trk-1',
    title: 'Google Tag Manager & Server-Side Analytics Engineer',
    company: 'NorthDigital Cloud Analytics',
    country: 'Canada',
    countryFlag: '🇨🇦',
    location: 'Toronto, ON (Remote Canada)',
    category: 'server_side_tracking',
    businessType: 'saas',
    businessIndustry: 'Cloud Analytics & Tech Studio',
    isLocalBusiness: false,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Tracking Role — Open to all industries (E-com, Agency, SaaS, Local)',
    jobType: 'Contract',
    salaryOrRate: '$50 - $65 CAD / hr',
    applyUrl: 'https://www.linkedin.com/jobs/search/?keywords=google+tag+manager+server+side&location=Canada',
    source: 'LinkedIn',
    postedDate: getTodayISO(),
    postedTime: '08:55 AM',
    discoveredAt: `${getTodayISO()}T08:55:00Z`,
    description: 'Contract project to audit, clean up, and migrate client tag containers to server-side Google Tag Manager on Google Cloud Platform. Setup e-commerce purchase tracking and deduplicated events.',
    requiredSkills: ['Google Tag Manager', 'GCP Server GTM', 'GA4 E-commerce', 'JavaScript', 'DataLayer'],
    status: 'new',
    proposalPitch: '',
  },

  // 4. Canada - Local Business Facebook Ads (Home Services / Roofing)
  {
    id: 'job-can-loc-1',
    title: 'Facebook Ads & Meta Lead Gen Specialist (Roofing & Home Improvement)',
    company: 'MapleShield Roofing & Exterior Pros',
    country: 'Canada',
    countryFlag: '🇨🇦',
    location: 'Vancouver, BC (Remote Canada)',
    category: 'facebook_ads',
    businessType: 'local_business',
    businessIndustry: 'Roofing & Home Contracting',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Local Business (Roofing Contractor)',
    jobType: 'Freelance',
    salaryOrRate: '$1,800 - $2,500 CAD / mo',
    applyUrl: 'https://www.upwork.com/nx/search/jobs/?q=facebook+ads+roofing+contractor',
    source: 'Upwork',
    postedDate: getTodayISO(),
    postedTime: '09:00 AM',
    discoveredAt: `${getTodayISO()}T09:00:00Z`,
    description: 'We need an experienced Meta ads buyer to generate qualified residential roofing estimate requests in Greater Vancouver. Must know instant forms, automated SMS notifications, and local retargeting.',
    requiredSkills: ['Facebook Ads', 'Meta Instant Forms', 'Local Lead Generation', 'Zapier Automation', 'Home Services'],
    status: 'new',
    proposalPitch: '',
  },

  // 5. Australia - Server-Side Tracking (Any Industry - E-com)
  {
    id: 'job-aus-trk-1',
    title: 'Server-Side Meta CAPI & GA4 Implementation Specialist',
    company: 'Pacific Commerce Collective',
    country: 'Australia',
    countryFlag: '🇦🇺',
    location: 'Sydney, NSW (Remote Australia / APAC)',
    category: 'server_side_tracking',
    businessType: 'ecommerce',
    businessIndustry: 'E-commerce Retail Brand',
    isLocalBusiness: false,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Tracking Role — Open to all industries (E-com, Agency, SaaS, Local)',
    jobType: 'Contract',
    salaryOrRate: '$65 - $85 AUD / hr',
    applyUrl: 'https://www.linkedin.com/jobs/search/?keywords=meta+capi+tracking&location=Australia',
    source: 'LinkedIn',
    postedDate: getTodayISO(),
    postedTime: '08:40 AM',
    discoveredAt: `${getTodayISO()}T08:40:00Z`,
    description: 'Need a fast turnaround tracking expert to implement Meta CAPI via Stape.io custom loader and GA4 measurement protocol for our Australian direct-to-consumer online store.',
    requiredSkills: ['Stape.io', 'Meta CAPI', 'GA4 Server Container', 'Event Deduplication', 'Cookie Recovery'],
    status: 'new',
    proposalPitch: '',
  },

  // 6. Australia - Local Business Paid Media (HVAC & Plumbing)
  {
    id: 'job-aus-loc-1',
    title: 'Paid Media Specialist (Google Ads & Meta) for HVAC & Emergency Plumbing',
    company: 'Sydney Metro Home Services Group',
    country: 'Australia',
    countryFlag: '🇦🇺',
    location: 'Sydney, NSW (Remote Australia)',
    category: 'paid_media',
    businessType: 'local_business',
    businessIndustry: 'Plumbing & Air Conditioning',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Local Business (HVAC & Plumbing)',
    jobType: 'Contract',
    salaryOrRate: '$2,800 AUD / mo fixed retainer',
    applyUrl: 'https://au.indeed.com/jobs?q=google+ads+plumbing+hvac&l=Australia',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:52 AM',
    discoveredAt: `${getTodayISO()}T08:52:00Z`,
    description: 'Looking for a paid media contractor to drive phone calls and emergency callouts for air conditioning and plumbing across Western Sydney and Eastern suburbs. Strict call tracking required.',
    requiredSkills: ['Google Local Ads', 'Call Tracking', 'Meta Retargeting', 'Negative Keywords', 'Local SEO & PPC'],
    status: 'new',
    proposalPitch: '',
  },

  // 7. Ireland - Web Analytics & Facebook Pixel (Any Industry)
  {
    id: 'job-ire-trk-1',
    title: 'Facebook Pixel & Google Tag Manager Analytics Auditor',
    company: 'Celtic Growth Lab Ltd',
    country: 'Ireland',
    countryFlag: '🇮🇪',
    location: 'Dublin, Ireland (Remote EU/UK/IRL)',
    category: 'gtm_pixel',
    businessType: 'agency',
    businessIndustry: 'Digital Marketing & Analytics',
    isLocalBusiness: false,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Tracking Role — Open to all industries (E-com, Agency, SaaS, Local)',
    jobType: 'Contract',
    salaryOrRate: '€45 - €60 / hr',
    applyUrl: 'https://ie.indeed.com/jobs?q=google+tag+manager+pixel&l=Ireland',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:48 AM',
    discoveredAt: `${getTodayISO()}T08:48:00Z`,
    description: 'Irish agency managing 15 client accounts needs an audit of existing Meta Pixel and GTM setups. Must fix event deduplication errors, ensure GDPR consent mode v2 compliance, and setup server containers.',
    requiredSkills: ['GTM', 'Consent Mode v2', 'Meta Pixel', 'GA4 Server Container', 'GDPR Tracking'],
    status: 'new',
    proposalPitch: '',
  },

  // 8. Ireland - Local Business Paid Media (Medical Aesthetics & Wellness Clinic)
  {
    id: 'job-ire-loc-1',
    title: 'Facebook & Instagram Ads Manager for Medical Aesthetics Clinics',
    company: 'Emerald Skin & Laser Clinic',
    country: 'Ireland',
    countryFlag: '🇮🇪',
    location: 'Cork & Dublin, Ireland (Remote)',
    category: 'facebook_ads',
    businessType: 'local_business',
    businessIndustry: 'Medical Aesthetics & Clinic',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Local Business (Medical Clinic)',
    jobType: 'Part-time',
    salaryOrRate: '€1,500 - €2,200 / mo',
    applyUrl: 'https://www.upwork.com/nx/search/jobs/?q=facebook+ads+clinic+ireland',
    source: 'Upwork',
    postedDate: getTodayISO(),
    postedTime: '08:58 AM',
    discoveredAt: `${getTodayISO()}T08:58:00Z`,
    description: 'Premier aesthetic clinic with branches in Dublin and Cork needs a Facebook/Instagram ads manager to drive high-value consultation bookings for Botox, dermal fillers, and laser skin treatments.',
    requiredSkills: ['Meta Ads', 'Clinic Lead Gen', 'Instagram Story Ads', 'Local Geo-targeting', 'HIPAA/GDPR Compliance'],
    status: 'new',
    proposalPitch: '',
  },

  // 9. USA - Local Business Google Ads (Law Firm / Personal Injury)
  {
    id: 'job-usa-loc-2',
    title: 'Google Search Ads Manager for Local Personal Injury & Family Law',
    company: 'Apex Legal & Family Law Group',
    country: 'USA',
    countryFlag: '🇺🇸',
    location: 'Tampa, FL (Remote USA)',
    category: 'google_ads',
    businessType: 'local_business',
    businessIndustry: 'Legal & Law Firm',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Local Business (Law Firm)',
    jobType: 'Contract',
    salaryOrRate: '$45 - $65 / hr',
    applyUrl: 'https://www.linkedin.com/jobs/search/?keywords=google+ads+law+firm&location=United+States',
    source: 'LinkedIn',
    postedDate: getTodayISO(),
    postedTime: '08:35 AM',
    discoveredAt: `${getTodayISO()}T08:35:00Z`,
    description: 'Manage high-budget localized Google Search and Call-Only campaigns for an established Florida law practice. Must know how to minimize high-CPC click fraud and optimize for phone inquiries.',
    requiredSkills: ['Google Search Ads', 'Legal PPC', 'Negative Keyword Sculpting', 'CallRail', 'Landing Page A/B Testing'],
    status: 'new',
    proposalPitch: '',
  },

  // 10. Australia - Local Business Paid Media (Real Estate Agency)
  {
    id: 'job-aus-loc-2',
    title: 'Paid Media Specialist (Meta & Google Ads) - Local Real Estate',
    company: 'Queensland Local Living Real Estate',
    country: 'Australia',
    countryFlag: '🇦🇺',
    location: 'Brisbane, QLD (Remote Australia)',
    category: 'paid_media',
    businessType: 'local_business',
    businessIndustry: 'Local Real Estate & Property',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Local Business (Real Estate)',
    jobType: 'Part-time',
    salaryOrRate: '$45 - $60 AUD / hr',
    applyUrl: 'https://au.indeed.com/jobs?q=google+ads+real+estate&l=Australia',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:42 AM',
    discoveredAt: `${getTodayISO()}T08:42:00Z`,
    description: 'Looking for a paid media specialist to manage property listing ads and seller lead generation campaigns across Google Search and Meta Ads in Brisbane North suburbs.',
    requiredSkills: ['Meta Ads Lead Gen', 'Google Local Search', 'Real Estate Marketing', 'Canva Ad Creatives'],
    status: 'new',
    proposalPitch: '',
  },
];

export const DEFAULT_JOB_POSTS: JobPost[] = RAW_JOBS.map((j) => ({
  ...j,
  proposalPitch: j.proposalPitch || generateCustomProposalPitch(j),
}));
