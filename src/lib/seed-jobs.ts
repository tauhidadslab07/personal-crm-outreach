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
  // 10 PAID MEDIA PROJECTS (STRICTLY LOCAL BUSINESS)
  // ==========================================

  // 11. USA - Paid Media Local #1 (Dental Clinic)
  {
    id: 'job-loc-1',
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

  // 12. USA - Paid Media Local #2 (Roofing Contractor)
  {
    id: 'job-loc-2',
    title: 'Facebook & Meta Ads Lead Gen Manager for Roofing Contractors',
    company: 'Suncoast Roofing & Exterior Pros',
    country: 'USA',
    countryFlag: '🇺🇸',
    location: 'Tampa, FL (Remote USA)',
    category: 'facebook_ads',
    businessType: 'local_business',
    businessIndustry: 'Roofing & Home Contracting',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Local Business (Roofing Contractor)',
    jobType: 'Contract',
    salaryOrRate: '$2,000 - $2,800 / mo retainer',
    applyUrl: 'https://www.ziprecruiter.com/jobs-search?search=facebook+ads+roofing&location=Tampa%2C+FL',
    source: 'ZipRecruiter',
    postedDate: getTodayISO(),
    postedTime: '08:56 AM',
    discoveredAt: `${getTodayISO()}T08:56:00Z`,
    description: 'We need an experienced Meta ads buyer to generate qualified residential roofing estimate requests in Greater Tampa Bay. Must know instant forms, automated SMS notifications, and local retargeting.',
    requiredSkills: ['Meta Lead Gen Ads', 'Instant Forms', 'Home Services Marketing', 'CallRail', 'Local PPC'],
    status: 'new',
    proposalPitch: '',
  },

  // 13. USA - Paid Media Local #3 (Law Firm / Personal Injury)
  {
    id: 'job-loc-3',
    title: 'Google Search Ads Manager for Personal Injury & Family Law',
    company: 'Apex Legal & Injury Attorneys',
    country: 'USA',
    countryFlag: '🇺🇸',
    location: 'Miami, FL (Remote USA)',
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
    requiredSkills: ['High-CPC Search Ads', 'Call-Only Ads', 'Negative Keywords', 'Landing Page CRO', 'Legal PPC'],
    status: 'new',
    proposalPitch: '',
  },

  // 14. Canada - Paid Media Local #4 (HVAC & Heating)
  {
    id: 'job-loc-4',
    title: 'Paid Search & Call Ads Specialist for Local HVAC & Plumbing',
    company: 'TrueNorth Heating & Air Conditioning',
    country: 'Canada',
    countryFlag: '🇨🇦',
    location: 'Toronto, ON (Remote Canada)',
    category: 'google_ads',
    businessType: 'local_business',
    businessIndustry: 'HVAC & Plumbing Services',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Local Business (HVAC & Plumbing)',
    jobType: 'Part-time',
    salaryOrRate: '$45 - $60 CAD / hr',
    applyUrl: 'https://ca.indeed.com/jobs?q=google+ads+hvac&l=Canada',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:44 AM',
    discoveredAt: `${getTodayISO()}T08:44:00Z`,
    description: 'Drive furnace replacement and emergency heating repair calls in the Greater Toronto Area. Configure Google Local Services Ads, search campaign negative lists, and call tracking metrics.',
    requiredSkills: ['Emergency Google Ads', 'Call Tracking', 'Local Service Ads', 'Geo-Targeting'],
    status: 'new',
    proposalPitch: '',
  },

  // 15. Canada - Paid Media Local #5 (Physio & Chiro Clinic)
  {
    id: 'job-loc-5',
    title: 'Local Google Ads & Map Pack Lead Gen Specialist (Physio & Chiro)',
    company: 'WestCoast Physiotherapy & Wellness Clinics',
    country: 'Canada',
    countryFlag: '🇨🇦',
    location: 'Vancouver, BC (Remote Canada)',
    category: 'google_ads',
    businessType: 'local_business',
    businessIndustry: 'Physiotherapy & Chiropractic Clinic',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Local Business (Physiotherapy Clinic)',
    jobType: 'Freelance',
    salaryOrRate: '$35 - $50 CAD / hr ($1,800/mo)',
    applyUrl: 'https://ca.indeed.com/jobs?q=google+ads+clinic&l=Vancouver%2C+BC',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:58 AM',
    discoveredAt: `${getTodayISO()}T08:58:00Z`,
    description: 'Local wellness group with clinics across Vancouver needs targeted Google Search and Map Ads to capture local patients searching for sports injury recovery, ICBC claims, and physio.',
    requiredSkills: ['Google Local Ads', 'Google Maps / GMB', 'Patient Booking Funnels', 'PPC'],
    status: 'new',
    proposalPitch: '',
  },

  // 16. Australia - Paid Media Local #6 (Emergency Plumbing)
  {
    id: 'job-loc-6',
    title: 'Paid Media Specialist (Google Local Ads & Meta) for Emergency Plumbing',
    company: 'Sydney Metro Emergency Plumbing Group',
    country: 'Australia',
    countryFlag: '🇦🇺',
    location: 'Sydney, NSW (Remote Australia)',
    category: 'paid_media',
    businessType: 'local_business',
    businessIndustry: 'Emergency Plumbing & Drains',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Local Business (HVAC & Plumbing)',
    jobType: 'Contract',
    salaryOrRate: '$2,800 AUD / mo fixed retainer',
    applyUrl: 'https://au.indeed.com/jobs?q=google+ads+plumbing&l=Australia',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:52 AM',
    discoveredAt: `${getTodayISO()}T08:52:00Z`,
    description: 'Looking for a paid media contractor to drive phone calls and emergency callouts for blocked drains and hot water repair across Sydney suburbs. Strict call tracking required.',
    requiredSkills: ['Google Call Ads', 'Local Search PPC', 'Meta Retargeting', 'Emergency Lead Gen'],
    status: 'new',
    proposalPitch: '',
  },

  // 17. Australia - Paid Media Local #7 (Real Estate Agency)
  {
    id: 'job-loc-7',
    title: 'Paid Media Specialist (Meta & Google Ads) - Local Real Estate Agency',
    company: 'Queensland Local Living Real Estate',
    country: 'Australia',
    countryFlag: '🇦🇺',
    location: 'Brisbane, QLD (Remote Australia)',
    category: 'paid_media',
    businessType: 'local_business',
    businessIndustry: 'Local Real Estate Agency',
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
    description: 'Looking for a paid media specialist to manage property listing ads and seller appraisal lead generation campaigns across Google Search and Meta Ads in Brisbane North suburbs.',
    requiredSkills: ['Meta Listing Ads', 'Google Local Search', 'Seller Lead Gen', 'Canva Creatives'],
    status: 'new',
    proposalPitch: '',
  },

  // 18. Ireland - Paid Media Local #8 (Medical Aesthetics Clinic)
  {
    id: 'job-loc-8',
    title: 'Facebook & Instagram Ads Manager for Medical Aesthetics Clinic',
    company: 'Emerald Skin & Laser Clinic',
    country: 'Ireland',
    countryFlag: '🇮🇪',
    location: 'Dublin & Cork (Remote Ireland)',
    category: 'facebook_ads',
    businessType: 'local_business',
    businessIndustry: 'Medical Aesthetics & Laser Clinic',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Local Business (Medical Clinic)',
    jobType: 'Part-time',
    salaryOrRate: '€1,500 - €2,200 / mo retainer',
    applyUrl: 'https://www.linkedin.com/jobs/search/?keywords=social+media+ads+clinic&location=Ireland',
    source: 'LinkedIn',
    postedDate: getTodayISO(),
    postedTime: '08:58 AM',
    discoveredAt: `${getTodayISO()}T08:58:00Z`,
    description: 'Premier aesthetic clinic with branches in Dublin and Cork needs a Facebook/Instagram ads manager to drive consultation bookings for Botox, dermal fillers, and laser skin treatments.',
    requiredSkills: ['Instagram Story Ads', 'High-Ticket Consultation Ads', 'Local Geo-targeting', 'Meta Ads'],
    status: 'new',
    proposalPitch: '',
  },

  // 19. USA - Paid Media Local #9 (MedSpa & Cosmetic Surgery)
  {
    id: 'job-loc-9',
    title: 'High-Ticket Google Search & Meta Ads Manager for MedSpa & Laser Center',
    company: 'Beverly Hills MedSpa & Laser Institute',
    country: 'USA',
    countryFlag: '🇺🇸',
    location: 'Los Angeles, CA (Remote USA)',
    category: 'paid_media',
    businessType: 'local_business',
    businessIndustry: 'MedSpa & Cosmetic Surgery Clinic',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Local Business (MedSpa Clinic)',
    jobType: 'Contract',
    salaryOrRate: '$3,000 / mo retainer',
    applyUrl: 'https://www.indeed.com/jobs?q=medspa+google+ads&l=United+States',
    source: 'Indeed',
    postedDate: getTodayISO(),
    postedTime: '08:32 AM',
    discoveredAt: `${getTodayISO()}T08:32:00Z`,
    description: 'Manage $15k/mo paid advertising spend across Google Search, Performance Max, and Meta lead ads for luxury medical aesthetics and body contouring clinic. High patient LTV focus.',
    requiredSkills: ['MedSpa Lead Gen', 'Google Search Ads', 'Meta Retargeting', 'Patient CRM Integration'],
    status: 'new',
    proposalPitch: '',
  },

  // 20. USA - Paid Media Local #10 (Chiropractic & Wellness)
  {
    id: 'job-loc-10',
    title: 'Local Services Ads (LSA) & Meta Ads Specialist for Chiropractic Clinics',
    company: 'Precision Spine & Wellness Center',
    country: 'USA',
    countryFlag: '🇺🇸',
    location: 'Dallas, TX (Remote USA)',
    category: 'google_ads',
    businessType: 'local_business',
    businessIndustry: 'Chiropractic & Wellness Clinic',
    isLocalBusiness: true,
    isEligibleByRule: true,
    ruleEligibilityNote: '✅ Eligible: Paid Media for Local Business (Chiropractic Clinic)',
    jobType: 'Part-time',
    salaryOrRate: '$40 - $55 / hr',
    applyUrl: 'https://www.linkedin.com/jobs/search/?keywords=google+ads+chiropractor&location=United+States',
    source: 'LinkedIn',
    postedDate: getTodayISO(),
    postedTime: '08:46 AM',
    discoveredAt: `${getTodayISO()}T08:46:00Z`,
    description: 'Run targeted local new patient acquisition campaigns across Google Local Services Ads, Search Ads with call extensions, and Facebook Ads promotional offers for back pain relief.',
    requiredSkills: ['Google LSA', 'Google Search Ads', 'Local Offer Ads', 'CallRail'],
    status: 'new',
    proposalPitch: '',
  },
];

export const DEFAULT_JOB_POSTS: JobPost[] = RAW_JOBS.map((j) => ({
  ...j,
  proposalPitch: j.proposalPitch || generateCustomProposalPitch(j),
}));
