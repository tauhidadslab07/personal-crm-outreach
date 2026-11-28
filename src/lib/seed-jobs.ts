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

I came across your opening for "${job.title}" and noticed you're looking for precise conversion tracking infrastructure.

I specialize in Server-Side Tracking (Meta Conversions API via Stape/Cloudflare and GA4 Server Containers) with Google Tag Manager. With iOS 17 and Safari ITP causing 30-40% conversion data loss on standard browser pixels, I help agencies and businesses restore 95%+ event match quality, eliminate duplicate events, and achieve 100% first-party cookie lifetime recovery.

Key strengths I bring to this project:
1. First-Party Domain Server Container setup (GTM + Cloud Server).
2. Meta CAPI + GA4 Server event deduplication (reliable event_id passing).
3. 0ms website speed impact with asynchronous server event pipelines.
4. Clean data layer architecture and full conversion audit.

I am available to start immediately. Are you free for a brief 10-minute sync this week?

Best regards,
Tauhid
Server-Side Tracking & Analytics Specialist`;
  }

  // Paid Media for Local Business
  return `Hi ${job.company} Team,

I noticed your opening for "${job.title}" to scale high-intent customer acquisition for your ${job.businessIndustry || 'local business'}.

I specialize exclusively in Paid Media for Local Businesses (Google Local Services Ads, Search Ads with negative keyword sculpting, and Meta Hyper-Local Lead Gen). For local service businesses, the goal isn't just vanity clicks—it's high-ticket booked appointments, incoming phone calls, and clean cost-per-lead (CPL) tracking.

What I'll deliver for ${job.company}:
1. Hyper-local geo-targeted Google Search Ads (capturing high-intent "near me" customers).
2. Local Meta Ads targeting high-income local clients with direct booking lead forms.
3. CallRail / Dynamic Call Tracking & Google Maps optimization.
4. Weekly transparent ROAS & booked lead reporting.

Let's do a quick audit of your current ad spend to identify wasted budget. When would be a good time to connect?

Best regards,
Tauhid
Local Business Paid Media Growth Partner`;
}

const RAW_JOBS: JobPost[] = [
  // ==========================================
  // 10 TRACKING PROJECTS (ANY INDUSTRY)
  // ==========================================

  // 1. USA - Tracking #1 (E-com/Agency)
  {
    id: 'job-trk-1',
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

  // 2. Canada - Tracking #2 (SaaS)
  {
    id: 'job-trk-2',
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

  // 3. Australia - Tracking #3 (E-com Store)
  {
    id: 'job-trk-3',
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

  // 4. Ireland - Tracking #4 (Agency)
  {
    id: 'job-trk-4',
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

  // 5. USA - Tracking #5 (Shopify Plus E-com)
  {
    id: 'job-trk-5',
    title: 'GA4 Measurement Protocol & Server-Side E-Commerce Architect',
    company: 'Horizon Direct Brands Inc.',
    country: 'USA',
    countryFlag: '🇺🇸',
    location: 'Los Angeles, CA (Remote USA)',
    category: 'server_side_tracking',
    businessType: 'ecommerce',
    businessIndustry: 'High-Volume DTC Brand',
    isLocalBusiness: false,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Tracking Role — Open to all industries (E-com, Agency, SaaS, Local)',
    jobType: 'Contract',
    salaryOrRate: '$60 - $80 / hr ($4,500 milestone)',
    applyUrl: 'https://www.linkedin.com/jobs/search/?keywords=ga4+server+side+tracking&location=United+States',
    source: 'LinkedIn',
    postedDate: getTodayISO(),
    postedTime: '08:35 AM',
    discoveredAt: `${getTodayISO()}T08:35:00Z`,
    description: 'Architect and execute server-side GA4 e-commerce tracking container with custom JavaScript variables, Cloudflare worker proxy, and offline purchase webhook ingest.',
    requiredSkills: ['GA4 Server Container', 'Measurement Protocol', 'BigQuery', 'Cloudflare Workers', 'Shopify'],
    status: 'new',
    proposalPitch: '',
  },

  // 6. USA - Tracking #6 (Fashion E-com)
  {
    id: 'job-trk-6',
    title: 'Shopify Meta CAPI & Klaviyo Server Event Tracking Consultant',
    company: 'Velox Apparel Group',
    country: 'USA',
    countryFlag: '🇺🇸',
    location: 'Miami, FL (Remote USA)',
    category: 'server_side_tracking',
    businessType: 'ecommerce',
    businessIndustry: 'Fashion Apparel & Accessories',
    isLocalBusiness: false,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Tracking Role — Open to all industries (E-com, Agency, SaaS, Local)',
    jobType: 'Freelance',
    salaryOrRate: '$1,800 - $2,500 fixed project',
    applyUrl: 'https://www.indeed.com/jobs?q=meta+conversions+api+shopify&l=United+States',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:30 AM',
    discoveredAt: `${getTodayISO()}T08:30:00Z`,
    description: 'Migrate tracking infrastructure for our multi-brand apparel site. Integrate Meta Conversions API gateway on AWS/Stape and ensure seamless checkout tracking with Klaviyo automated SMS/Email flows.',
    requiredSkills: ['Meta Conversions API', 'Klaviyo Server Events', 'Shopify Liquid', 'Event Quality Match'],
    status: 'new',
    proposalPitch: '',
  },

  // 7. Canada - Tracking #7 (Performance Agency)
  {
    id: 'job-trk-7',
    title: 'Stape.io & Cloudflare Custom Loader Tracking Engineer',
    company: 'Maple Metrics Digital',
    country: 'Canada',
    countryFlag: '🇨🇦',
    location: 'Montreal, QC (Remote Canada)',
    category: 'server_side_tracking',
    businessType: 'agency',
    businessIndustry: 'Performance Agency & Web Studio',
    isLocalBusiness: false,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Tracking Role — Open to all industries (E-com, Agency, SaaS, Local)',
    jobType: 'Contract',
    salaryOrRate: '$55 - $75 CAD / hr',
    applyUrl: 'https://ca.indeed.com/jobs?q=server+side+gtm&l=Canada',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:50 AM',
    discoveredAt: `${getTodayISO()}T08:50:00Z`,
    description: 'We build websites for mid-market brands and need a dedicated sub-contractor for Stape.io server GTM setup, custom loader routing to bypass ad blockers, and cookie lifetime extension.',
    requiredSkills: ['Stape.io Custom Domain', 'Cloudflare Workers', 'Cookie Lifetime Extension', 'GTM'],
    status: 'new',
    proposalPitch: '',
  },

  // 8. Australia - Tracking #8 (SaaS Platform)
  {
    id: 'job-trk-8',
    title: 'Full-Funnel Web Tracking & Conversion API Specialist',
    company: 'Melbourne Digital Ventures',
    country: 'Australia',
    countryFlag: '🇦🇺',
    location: 'Melbourne, VIC (Remote Australia)',
    category: 'gtm_pixel',
    businessType: 'saas',
    businessIndustry: 'Fintech & EdTech SaaS Platform',
    isLocalBusiness: false,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Tracking Role — Open to all industries (E-com, Agency, SaaS, Local)',
    jobType: 'Contract',
    salaryOrRate: '$70 - $90 AUD / hr',
    applyUrl: 'https://au.indeed.com/jobs?q=conversion+api+tracking&l=Australia',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:42 AM',
    discoveredAt: `${getTodayISO()}T08:42:00Z`,
    description: 'Looking for a senior tag tracking contractor to set up full-funnel attribution across Google Ads Enhanced Conversions, Meta CAPI, and TikTok Events API for SaaS signups.',
    requiredSkills: ['DataLayer Engineering', 'Meta CAPI', 'TikTok Events API', 'Google Ads Enhanced Conversions'],
    status: 'new',
    proposalPitch: '',
  },

  // 9. Ireland - Tracking #9 (Travel Agency)
  {
    id: 'job-trk-9',
    title: 'Meta Pixel & Server-Side Deduplication Troubleshooter',
    company: 'Shamrock Media Group',
    country: 'Ireland',
    countryFlag: '🇮🇪',
    location: 'Galway & Dublin (Remote Ireland)',
    category: 'gtm_pixel',
    businessType: 'agency',
    businessIndustry: 'Travel & Hospitality Portal',
    isLocalBusiness: false,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Tracking Role — Open to all industries (E-com, Agency, SaaS, Local)',
    jobType: 'Contract',
    salaryOrRate: '€40 - €55 / hr',
    applyUrl: 'https://ie.indeed.com/jobs?q=meta+pixel+tracking&l=Ireland',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:52 AM',
    discoveredAt: `${getTodayISO()}T08:52:00Z`,
    description: 'Diagnose and resolve duplicate Purchase and Lead events in Meta Events Manager. Verify event_id parameter generation between front-end pixel and server GTM container.',
    requiredSkills: ['Event ID Matching', 'Meta Pixel Helper', 'Server GTM', 'Browser Event Deduplication'],
    status: 'new',
    proposalPitch: '',
  },

  // 10. UK / Global - Tracking #10 (Global SaaS)
  {
    id: 'job-trk-10',
    title: 'First-Party Cookie Recovery & Server Container Consultant',
    company: 'Vanguard Analytics Global',
    country: 'UK',
    countryFlag: '🇬🇧',
    location: 'London, UK (Global Remote)',
    category: 'server_side_tracking',
    businessType: 'enterprise',
    businessIndustry: 'Global SaaS & Media Platform',
    isLocalBusiness: false,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Tracking Role — Open to all industries (E-com, Agency, SaaS, Local)',
    jobType: 'Contract',
    salaryOrRate: '£50 - £70 / hr',
    applyUrl: 'https://www.linkedin.com/jobs/search/?keywords=server+side+tracking+specialist&location=United+Kingdom',
    source: 'LinkedIn',
    postedDate: getTodayISO(),
    postedTime: '08:38 AM',
    discoveredAt: `${getTodayISO()}T08:38:00Z`,
    description: 'Enterprise consultant needed to implement server-side tracking protocols across UK/EU domains. Ensure ITP 2.3 cookie recovery, server-side CSP management, and GA4 privacy compliance.',
    requiredSkills: ['Safari ITP Bypassing', 'First-Party Cookies', 'Server GTM', 'GA4', 'Meta CAPI'],
    status: 'new',
    proposalPitch: '',
  },

  // ==========================================
  // 10 PAID MEDIA PROJECTS (BLUE-OCEAN LOCAL BUSINESSES ONLY)
  // ==========================================

  // 11. USA - Paid Media Local #1 (Foundation Repair & Crawl Space Encapsulation)
  {
    id: 'job-loc-1',
    title: 'Google Ads & Local Search Specialist for Foundation Repair & Crawlspace',
    company: 'Midwest Structural & Crawlspace Pros',
    country: 'USA',
    countryFlag: '🇺🇸',
    location: 'Columbus, OH (Remote USA)',
    category: 'google_ads',
    businessType: 'local_business',
    businessIndustry: 'Foundation Repair & Crawl Space Encapsulation',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Blue-Ocean Local Business (Foundation Repair)',
    jobType: 'Contract',
    salaryOrRate: '$2,500 - $3,500 / mo retainer',
    applyUrl: 'https://www.linkedin.com/jobs/search/?keywords=google+ads+foundation+repair&location=United+States',
    source: 'LinkedIn',
    postedDate: getTodayISO(),
    postedTime: '08:50 AM',
    discoveredAt: `${getTodayISO()}T08:50:00Z`,
    description: 'High-ticket residential foundation repair, basement waterproofing, and crawlspace encapsulation contractor ($10k-$30k avg job) needs a Google Ads specialist to generate urgent inspection calls.',
    requiredSkills: ['Google Search Ads', 'CallRail Tracking', 'High-Ticket Local PPC', 'Negative Keywords'],
    status: 'new',
    proposalPitch: '',
  },

  // 12. USA - Paid Media Local #2 (Septic Tank Installation & Drain Field Replacement)
  {
    id: 'job-loc-2',
    title: 'Google Call-Only & Local Ads Manager for Septic System Contractors',
    company: 'LoneStar Septic & Drain Field Solutions',
    country: 'USA',
    countryFlag: '🇺🇸',
    location: 'Austin & Rural TX (Remote USA)',
    category: 'google_ads',
    businessType: 'local_business',
    businessIndustry: 'Septic Tank Installation & Drain Field Replacement',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Blue-Ocean Local Business (Septic Systems)',
    jobType: 'Contract',
    salaryOrRate: '$2,200 - $3,000 / mo retainer',
    applyUrl: 'https://www.indeed.com/jobs?q=google+ads+septic+contractor&l=United+States',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:56 AM',
    discoveredAt: `${getTodayISO()}T08:56:00Z`,
    description: 'Suburban & rural septic installation and leach field replacement company ($8k-$25k/job) looking for an emergency Google Search & Call-Only Ads expert to capture urgent homeowner calls.',
    requiredSkills: ['Call-Only Google Ads', 'Emergency Local PPC', 'Geo-Fencing', 'Call Tracking'],
    status: 'new',
    proposalPitch: '',
  },

  // 13. USA - Paid Media Local #3 (Commercial Kitchen Hood Cleaning & Fire Suppression)
  {
    id: 'job-loc-3',
    title: 'B2B Local Paid Search & LinkedIn Ads Specialist - Commercial Hood Cleaning',
    company: 'ShieldFire NFPA Kitchen Exhaust & Suppression',
    country: 'USA',
    countryFlag: '🇺🇸',
    location: 'Chicago, IL (Remote USA)',
    category: 'paid_media',
    businessType: 'local_business',
    businessIndustry: 'Commercial Kitchen Hood Cleaning & Fire Suppression',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Blue-Ocean Local Business (NFPA Hood Cleaning)',
    jobType: 'Contract',
    salaryOrRate: '$45 - $65 / hr',
    applyUrl: 'https://www.ziprecruiter.com/jobs-search?search=paid+media+b2b+local+services&location=Chicago%2C+IL',
    source: 'ZipRecruiter',
    postedDate: getTodayISO(),
    postedTime: '08:35 AM',
    discoveredAt: `${getTodayISO()}T08:35:00Z`,
    description: 'Mandatory NFPA 96 commercial kitchen exhaust hood cleaning & fire suppression service looking to sign recurring quarterly restaurant contracts via targeted Google Search & B2B Meta/LinkedIn Ads.',
    requiredSkills: ['B2B Local Google Ads', 'Recurring Contract Funnels', 'LinkedIn Geo Ads', 'Lead Attribution'],
    status: 'new',
    proposalPitch: '',
  },

  // 14. USA - Paid Media Local #4 (Marine / Yacht Detailing & Boat Canvas Repair)
  {
    id: 'job-loc-4',
    title: 'Meta & Google Ads Specialist for Luxury Yacht Detailing & Marine Upholstery',
    company: 'GoldCoast Marine Detailing & Canvas Works',
    country: 'USA',
    countryFlag: '🇺🇸',
    location: 'Fort Lauderdale & Miami, FL (Remote USA)',
    category: 'facebook_ads',
    businessType: 'local_business',
    businessIndustry: 'Marine / Yacht Detailing & Boat Canvas Repair',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Blue-Ocean Local Business (Marine & Yacht)',
    jobType: 'Part-time',
    salaryOrRate: '$2,000 - $3,200 / mo retainer',
    applyUrl: 'https://www.indeed.com/jobs?q=facebook+ads+marine+yacht&l=Florida',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:44 AM',
    discoveredAt: `${getTodayISO()}T08:44:00Z`,
    description: 'High-net-worth boat & yacht detailing, gelcoat restoration, and marine upholstery studio in South Florida needs hyper-local Meta video ads and Google Search targeting marina owners.',
    requiredSkills: ['Affluent Audience Targeting', 'Meta Video Ads', 'Google Local Search', 'Marina Geo-Targeting'],
    status: 'new',
    proposalPitch: '',
  },

  // 15. Canada - Paid Media Local #5 (Commercial Epoxy & Polyaspartic Garage Flooring)
  {
    id: 'job-loc-5',
    title: 'Meta Before/After & Google Ads Buyer - Epoxy & Polyaspartic Flooring',
    company: 'NorthShield Epoxy & Concrete Coatings',
    country: 'Canada',
    countryFlag: '🇨🇦',
    location: 'Toronto & GTA, ON (Remote Canada)',
    category: 'facebook_ads',
    businessType: 'local_business',
    businessIndustry: 'Commercial Epoxy & Polyaspartic Garage Flooring',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Blue-Ocean Local Business (Epoxy Flooring)',
    jobType: 'Freelance',
    salaryOrRate: '$2,200 - $3,000 CAD / mo',
    applyUrl: 'https://ca.indeed.com/jobs?q=meta+ads+flooring+contractor&l=Toronto%2C+ON',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:58 AM',
    discoveredAt: `${getTodayISO()}T08:58:00Z`,
    description: 'Commercial warehouse epoxy and residential polyaspartic garage coating contractor ($4k-$20k projects) needs Meta Before/After transformation ads and Google Search quote funnels.',
    requiredSkills: ['Meta Lead Gen Ads', 'Before/After Video Creatives', 'Google Search PPC', 'CRM Lead Sync'],
    status: 'new',
    proposalPitch: '',
  },

  // 16. Canada - Paid Media Local #6 (Crane-Assisted Hazardous Tree Removal)
  {
    id: 'job-loc-6',
    title: 'Paid Media Specialist (Google Local Ads) - Crane-Assisted Tree Removal',
    company: 'Pacific Timber & Certified Arborists Ltd.',
    country: 'Canada',
    countryFlag: '🇨🇦',
    location: 'Vancouver, BC (Remote Canada)',
    category: 'google_ads',
    businessType: 'local_business',
    businessIndustry: 'Crane-Assisted Hazardous Tree Removal & Arborists',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Blue-Ocean Local Business (Tree Removal)',
    jobType: 'Contract',
    salaryOrRate: '$45 - $60 CAD / hr',
    applyUrl: 'https://www.linkedin.com/jobs/search/?keywords=google+ads+tree+service&location=Canada',
    source: 'LinkedIn',
    postedDate: getTodayISO(),
    postedTime: '08:52 AM',
    discoveredAt: `${getTodayISO()}T08:52:00Z`,
    description: 'Certified arborist team specializing in hazardous crane-assisted tree removal and storm damage cleanup ($3k-$10k/job) needs emergency Google Call Ads and Local Services Ads management.',
    requiredSkills: ['Google Local Services Ads', 'Emergency Call Ads', 'Negative Keyword Sculpting', 'Call Tracking'],
    status: 'new',
    proposalPitch: '',
  },

  // 17. Ireland - Paid Media Local #7 (Residential Stairlift & Home Accessibility)
  {
    id: 'job-loc-7',
    title: 'Google Search & Meta Ads Manager - Stairlifts & Mobility Modifications',
    company: 'Emerald Mobility & Stairlift Solutions',
    country: 'Ireland',
    countryFlag: '🇮🇪',
    location: 'Dublin & Cork (Remote Ireland)',
    category: 'paid_media',
    businessType: 'local_business',
    businessIndustry: 'Residential Stairlift & Home Accessibility Modification',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Blue-Ocean Local Business (Stairlift & Mobility)',
    jobType: 'Part-time',
    salaryOrRate: '€1,800 - €2,500 / mo retainer',
    applyUrl: 'https://ie.indeed.com/jobs?q=google+ads+mobility+healthcare&l=Ireland',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:42 AM',
    discoveredAt: `${getTodayISO()}T08:42:00Z`,
    description: 'Leading installer of residential stairlifts, wheelchair ramps, and accessible bathrooms ($4k-$15k projects) across Ireland looking for a Google Ads & Meta specialist targeting families.',
    requiredSkills: ['Google Search PPC', 'Meta Family Targeting', 'Phone Call Conversion', 'Offline Conversion Tracking'],
    status: 'new',
    proposalPitch: '',
  },

  // 18. Australia - Paid Media Local #8 (Acoustic Ceiling & Popcorn Ceiling Removal)
  {
    id: 'job-loc-8',
    title: 'Local Search & Meta Ads Specialist - Acoustic & Popcorn Ceiling Removal',
    company: 'Sydney SmoothCeilings & Asbestos-Safe Restoration',
    country: 'Australia',
    countryFlag: '🇦🇺',
    location: 'Sydney, NSW (Remote Australia)',
    category: 'paid_media',
    businessType: 'local_business',
    businessIndustry: 'Acoustic Ceiling & Popcorn Ceiling Removal',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Blue-Ocean Local Business (Ceiling Removal)',
    jobType: 'Part-time',
    salaryOrRate: '$45 - $60 AUD / hr',
    applyUrl: 'https://www.linkedin.com/jobs/search/?keywords=paid+media+home+renovation&location=Australia',
    source: 'LinkedIn',
    postedDate: getTodayISO(),
    postedTime: '08:58 AM',
    discoveredAt: `${getTodayISO()}T08:58:00Z`,
    description: 'Specialized contractor removing dated popcorn/acoustic ceilings, testing for asbestos, and delivering smooth modern drywall ($3.5k-$8k/job). Need Google Search and Meta retargeting.',
    requiredSkills: ['Google Search Ads', 'Homeowner Geo-Targeting', 'Meta Retargeting', 'Quote Funnel CRO'],
    status: 'new',
    proposalPitch: '',
  },

  // 19. USA - Paid Media Local #9 (Luxury In-Ground Pool Remodeling & Outdoor Living)
  {
    id: 'job-loc-9',
    title: 'High-Ticket Google & Meta Ads Manager - Luxury Pool & Outdoor Living',
    company: 'Sonoran Custom Pools & Outdoor Kitchens',
    country: 'USA',
    countryFlag: '🇺🇸',
    location: 'Scottsdale, AZ (Remote USA)',
    category: 'paid_media',
    businessType: 'local_business',
    businessIndustry: 'Luxury In-Ground Pool Remodeling & Outdoor Living',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Blue-Ocean Local Business (Luxury Pool Remodeling)',
    jobType: 'Contract',
    salaryOrRate: '$3,000 - $4,500 / mo retainer',
    applyUrl: 'https://www.ziprecruiter.com/jobs-search?search=paid+media+pool+construction&location=Scottsdale%2C+AZ',
    source: 'ZipRecruiter',
    postedDate: getTodayISO(),
    postedTime: '08:32 AM',
    discoveredAt: `${getTodayISO()}T08:32:00Z`,
    description: 'Manage $15k+/mo paid media spend across Google Search, PMax, and Meta Lead Ads for custom inground pool construction, pool resurfacing, and backyard outdoor kitchens ($40k-$120k projects).',
    requiredSkills: ['High-Ticket Lead Gen', 'Meta Carousel & Video', 'Google Search Ads', 'CRM Offline Conversion'],
    status: 'new',
    proposalPitch: '',
  },

  // 20. Australia - Paid Media Local #10 (Luxury Pool Resurfacing & Outdoor Living)
  {
    id: 'job-loc-10',
    title: 'Google Ads & Meta Lead Gen Specialist - Pool Resurfacing & Outdoor Living',
    company: 'Gold Coast Premier Pools & Alfresco Living',
    country: 'Australia',
    countryFlag: '🇦🇺',
    location: 'Gold Coast & Brisbane, QLD (Remote Australia)',
    category: 'facebook_ads',
    businessType: 'local_business',
    businessIndustry: 'Luxury In-Ground Pool Remodeling & Outdoor Living',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Blue-Ocean Local Business (Pool Resurfacing)',
    jobType: 'Contract',
    salaryOrRate: '$2,800 AUD / mo retainer',
    applyUrl: 'https://au.indeed.com/jobs?q=facebook+ads+home+improvement&l=Queensland',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:46 AM',
    discoveredAt: `${getTodayISO()}T08:46:00Z`,
    description: 'High-end pool resurfacing, glass fencing, and outdoor alfresco kitchen builder in Queensland looking for qualified homeowner consultation bookings via Meta Instant Forms and Google Ads.',
    requiredSkills: ['Meta Instant Forms', 'Google Search Ads', 'Affluent Zip-Code Targeting', 'Call Tracking'],
    status: 'new',
    proposalPitch: '',
  },
];

export const DEFAULT_JOB_POSTS: JobPost[] = RAW_JOBS.map((j) => ({
  ...j,
  proposalPitch: j.proposalPitch || generateCustomProposalPitch(j),
}));
