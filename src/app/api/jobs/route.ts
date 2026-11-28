import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_JOB_POSTS, generateCustomProposalPitch } from '@/lib/seed-jobs';
import { JobCategory, JobPost, JobTargetCountry } from '@/types/crm';
import { getTodayISO } from '@/lib/date-utils';

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-rapidapi-key',
    },
  });
}

interface JSearchJob {
  job_id: string;
  job_title?: string;
  employer_name?: string;
  job_publisher?: string;
  job_apply_link?: string;
  job_description?: string;
  job_city?: string;
  job_state?: string;
  job_country?: string;
  job_is_remote?: boolean;
  job_employment_type?: string;
  job_min_salary?: number | null;
  job_max_salary?: number | null;
  job_salary_currency?: string | null;
  job_salary_period?: string | null;
  job_posted_at_datetime_utc?: string | null;
  job_required_skills?: string[] | null;
}

interface JSearchCacheEntry {
  timestamp: number;
  jobs: JobPost[];
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours cache to preserve free 200 req/month RapidAPI quota

const globalForCache = globalThis as typeof globalThis & {
  __jsearchJobsCache?: JSearchCacheEntry;
};

function mapCountry(code?: string): { country: JobTargetCountry; flag: string } {
  const upper = (code || '').toUpperCase();
  switch (upper) {
    case 'US':
      return { country: 'USA', flag: '🇺🇸' };
    case 'CA':
      return { country: 'Canada', flag: '🇨🇦' };
    case 'AU':
      return { country: 'Australia', flag: '🇦🇺' };
    case 'IE':
      return { country: 'Ireland', flag: '🇮🇪' };
    case 'GB':
    case 'UK':
      return { country: 'UK', flag: '🇬🇧' };
    default:
      return { country: 'Remote', flag: '🌐' };
  }
}

function mapSource(publisher?: string): JobPost['source'] {
  const p = (publisher || '').toLowerCase();
  if (p.includes('linkedin')) return 'LinkedIn';
  if (p.includes('indeed')) return 'Indeed';
  if (p.includes('ziprecruiter')) return 'ZipRecruiter';
  if (p.includes('glassdoor')) return 'Glassdoor';
  if (p.includes('google')) return 'Google Jobs';
  return 'Direct';
}

function mapJobType(type?: string): JobPost['jobType'] {
  const t = (type || '').toUpperCase();
  if (t.includes('CONTRACT')) return 'Contract';
  if (t.includes('PART')) return 'Part-time';
  if (t.includes('FULL')) return 'Full-time';
  return 'Contract';
}

function formatSalary(item: JSearchJob): string {
  if (item.job_min_salary || item.job_max_salary) {
    const curr = item.job_salary_currency || '$';
    const min = item.job_min_salary ? item.job_min_salary.toLocaleString() : '';
    const max = item.job_max_salary ? item.job_max_salary.toLocaleString() : '';
    const range = min && max ? `${curr}${min} - ${curr}${max}` : `${curr}${min || max}`;
    const period = item.job_salary_period ? ` / ${item.job_salary_period.toLowerCase()}` : '';
    return `${range}${period}`;
  }
  return 'Competitive / Disclosed on Apply';
}

function detectBlueOceanIndustry(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes('foundation') || lower.includes('crawlspace') || lower.includes('crawl space') || lower.includes('waterproof')) {
    return 'Foundation Repair & Basement Waterproofing';
  }
  if (lower.includes('septic') || lower.includes('drain field') || lower.includes('leach field')) {
    return 'Septic Tank & Drain Field Services';
  }
  if (lower.includes('hood cleaning') || lower.includes('fire suppression') || lower.includes('nfpa')) {
    return 'Commercial Kitchen Hood & Fire Suppression';
  }
  if (lower.includes('yacht') || lower.includes('marine') || lower.includes('boat')) {
    return 'Marine & Yacht Detailing / Upholstery';
  }
  if (lower.includes('epoxy') || lower.includes('polyaspartic') || lower.includes('garage floor')) {
    return 'Commercial Epoxy & Garage Flooring';
  }
  if (lower.includes('tree removal') || lower.includes('arborist') || lower.includes('tree service')) {
    return 'Hazardous Tree Removal & Arborist Services';
  }
  if (lower.includes('stairlift') || lower.includes('stair lift') || lower.includes('accessibility') || lower.includes('wheelchair ramp')) {
    return 'Residential Stairlift & Accessibility';
  }
  if (lower.includes('popcorn ceiling') || lower.includes('acoustic ceiling') || lower.includes('drywall')) {
    return 'Acoustic & Popcorn Ceiling Removal';
  }
  if (lower.includes('pool') || lower.includes('outdoor living') || lower.includes('outdoor kitchen')) {
    return 'Luxury Pool Remodeling & Outdoor Living';
  }
  return 'Verified Local Service Business';
}

function classifyCategory(title: string, description: string, bucket: 'tracking' | 'local_ads'): JobCategory {
  const text = `${title} ${description}`.toLowerCase();
  if (bucket === 'tracking') {
    if (text.includes('server') || text.includes('capi') || text.includes('conversions api') || text.includes('stape')) {
      return 'server_side_tracking';
    }
    return 'gtm_pixel';
  }
  if (text.includes('facebook') || text.includes('meta ads') || text.includes('instagram')) {
    return 'facebook_ads';
  }
  if (text.includes('google ads') || text.includes('ppc') || text.includes('adwords') || text.includes('local services')) {
    return 'google_ads';
  }
  return 'paid_media';
}

async function fetchJSearchQuery(
  apiKey: string,
  query: string,
  country: string,
  datePosted: string
): Promise<JSearchJob[]> {
  const url = new URL('https://jsearch.p.rapidapi.com/search');
  url.searchParams.set('query', query);
  url.searchParams.set('page', '1');
  url.searchParams.set('num_pages', '1');
  url.searchParams.set('country', country);
  url.searchParams.set('date_posted', datePosted);

  const res = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      'x-rapidapi-key': apiKey,
      'x-rapidapi-host': 'jsearch.p.rapidapi.com',
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`JSearch API ${res.status}: ${errText.slice(0, 200)}`);
  }

  const json = await res.json();
  return Array.isArray(json?.data) ? json.data : [];
}

function mapJSearchToJobPost(item: JSearchJob, bucket: 'tracking' | 'local_ads'): JobPost | null {
  const applyUrl = item.job_apply_link || '';
  const publisher = item.job_publisher || '';

  // Strictly exclude Upwork per user's instruction
  if (publisher.toLowerCase().includes('upwork') || applyUrl.toLowerCase().includes('upwork.com')) {
    return null;
  }
  if (!applyUrl || !item.job_title) {
    return null;
  }

  const { country, flag } = mapCountry(item.job_country);
  const source = mapSource(publisher);
  const fullText = `${item.job_title} ${item.job_description || ''}`;
  const category = classifyCategory(item.job_title, item.job_description || '', bucket);
  const isTracking = bucket === 'tracking';

  const businessIndustry = isTracking
    ? 'Digital Marketing / E-commerce / SaaS / Agency'
    : detectBlueOceanIndustry(fullText);

  const rawDesc = (item.job_description || '').trim();
  const description = rawDesc.length > 900 ? `${rawDesc.slice(0, 900)}...` : rawDesc;

  const locationParts = [item.job_city, item.job_state, item.job_country].filter(Boolean);
  const location =
    locationParts.length > 0
      ? `${locationParts.join(', ')}${item.job_is_remote ? ' (Remote)' : ''}`
      : item.job_is_remote
        ? `Remote (${country})`
        : country;

  const postedDate = item.job_posted_at_datetime_utc
    ? item.job_posted_at_datetime_utc.split('T')[0]
    : getTodayISO();

  const post: JobPost = {
    id: `jsearch-${item.job_id}`,
    title: item.job_title,
    company: item.employer_name || 'Verified Employer',
    country,
    countryFlag: flag,
    location,
    category,
    businessType: isTracking ? 'agency' : 'local_business',
    businessIndustry,
    isLocalBusiness: !isTracking,
    isEligibleByRule: true,
    ruleEligibilityNote: isTracking
      ? `✅ Live (${source}): Tracking Role — Open to all industries`
      : `✅ Live (${source}): Blue-Ocean Local Paid Media (${businessIndustry})`,
    jobType: mapJobType(item.job_employment_type),
    salaryOrRate: formatSalary(item),
    applyUrl,
    source,
    postedDate,
    postedTime: 'Live API',
    discoveredAt: item.job_posted_at_datetime_utc || new Date().toISOString(),
    description,
    requiredSkills:
      Array.isArray(item.job_required_skills) && item.job_required_skills.length > 0
        ? item.job_required_skills.slice(0, 5)
        : isTracking
          ? ['Google Tag Manager', 'Meta CAPI', 'GA4 Server-Side', 'Conversion Tracking']
          : ['Google Ads', 'Meta Ads', 'Local Lead Gen', 'Call Tracking'],
    status: 'new',
    proposalPitch: '',
  };

  post.proposalPitch = generateCustomProposalPitch(post);
  return post;
}

// GET /api/jobs - fetches live jobs from RapidAPI JSearch if key is configured, otherwise returns template fallback
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const countryFilter = searchParams.get('country');
  const categoryFilter = searchParams.get('category');
  const localOnly = searchParams.get('localOnly');
  const forceRefresh = searchParams.get('force') === 'true';

  const apiKey = req.headers.get('x-rapidapi-key')?.trim() || process.env.RAPIDAPI_JSEARCH_KEY?.trim();

  if (!apiKey) {
    let fallback = [...DEFAULT_JOB_POSTS];
    if (countryFilter && countryFilter !== 'all') {
      fallback = fallback.filter((j) => j.country.toLowerCase() === countryFilter.toLowerCase());
    }
    if (categoryFilter && categoryFilter !== 'all') {
      fallback = fallback.filter((j) => j.category.toLowerCase() === categoryFilter.toLowerCase());
    }
    if (localOnly === 'true') {
      fallback = fallback.filter((j) => j.isLocalBusiness);
    }

    return NextResponse.json(
      {
        success: true,
        mode: 'template_fallback',
        apiKeyConfigured: false,
        scanTime: '09:00 AM',
        rule: 'Tracking: Any Industry | Paid Media: Blue-Ocean Local Business Only',
        count: fallback.length,
        jobs: fallback,
      },
      {
        headers: { 'Access-Control-Allow-Origin': '*' },
      }
    );
  }

  // Return server cache if fresh and not forced
  const now = Date.now();
  if (!forceRefresh && globalForCache.__jsearchJobsCache && now - globalForCache.__jsearchJobsCache.timestamp < CACHE_TTL_MS) {
    let cachedResults = [...globalForCache.__jsearchJobsCache.jobs];
    if (countryFilter && countryFilter !== 'all') {
      cachedResults = cachedResults.filter((j) => j.country.toLowerCase() === countryFilter.toLowerCase());
    }
    if (categoryFilter && categoryFilter !== 'all') {
      cachedResults = cachedResults.filter((j) => j.category.toLowerCase() === categoryFilter.toLowerCase());
    }
    if (localOnly === 'true') {
      cachedResults = cachedResults.filter((j) => j.isLocalBusiness);
    }

    return NextResponse.json(
      {
        success: true,
        mode: 'live_jsearch',
        apiKeyConfigured: true,
        cached: true,
        scanTime: '09:00 AM',
        rule: 'Tracking: Any Industry | Paid Media: Blue-Ocean Local Business Only',
        count: cachedResults.length,
        jobs: cachedResults,
      },
      {
        headers: { 'Access-Control-Allow-Origin': '*' },
      }
    );
  }

  // 4 smart batched queries to get 10 Tracking + 10 Blue-Ocean Local Paid Media jobs
  const queries = [
    {
      bucket: 'tracking' as const,
      query: 'Google Tag Manager OR Server Side Tracking OR Meta CAPI OR Meta Pixel',
      country: 'us',
      datePosted: 'week',
    },
    {
      bucket: 'tracking' as const,
      query: 'Google Tag Manager OR Conversion Tracking OR Meta Pixel',
      country: 'ca',
      datePosted: 'month',
    },
    {
      bucket: 'local_ads' as const,
      query: 'Google Ads OR Facebook Ads foundation repair OR septic OR epoxy OR pool',
      country: 'us',
      datePosted: 'month',
    },
    {
      bucket: 'local_ads' as const,
      query: 'Google Ads OR Paid Media tree service OR marine yacht OR stairlift OR hood cleaning',
      country: 'us',
      datePosted: 'month',
    },
  ];

  const responses = await Promise.allSettled(
    queries.map((q) => fetchJSearchQuery(apiKey, q.query, q.country, q.datePosted))
  );

  const seenIds = new Set<string>();
  const trackingJobs: JobPost[] = [];
  const localJobs: JobPost[] = [];
  const errors: string[] = [];

  responses.forEach((result, idx) => {
    const bucket = queries[idx].bucket;
    if (result.status === 'rejected') {
      errors.push(String(result.reason));
      return;
    }
    for (const raw of result.value) {
      if (!raw.job_id || seenIds.has(raw.job_id)) continue;
      const mapped = mapJSearchToJobPost(raw, bucket);
      if (!mapped) continue;
      seenIds.add(raw.job_id);
      if (bucket === 'tracking' && trackingJobs.length < 10) {
        trackingJobs.push(mapped);
      } else if (bucket === 'local_ads' && localJobs.length < 10) {
        localJobs.push(mapped);
      }
    }
  });

  const combinedLiveJobs = [...trackingJobs, ...localJobs];

  // If all queries failed (e.g. invalid API key), return error with details
  if (combinedLiveJobs.length === 0 && errors.length > 0) {
    return NextResponse.json(
      {
        success: false,
        mode: 'error',
        apiKeyConfigured: true,
        error: errors[0],
        jobs: [],
      },
      {
        status: 400,
        headers: { 'Access-Control-Allow-Origin': '*' },
      }
    );
  }

  globalForCache.__jsearchJobsCache = {
    timestamp: now,
    jobs: combinedLiveJobs,
  };

  let finalResults = [...combinedLiveJobs];
  if (countryFilter && countryFilter !== 'all') {
    finalResults = finalResults.filter((j) => j.country.toLowerCase() === countryFilter.toLowerCase());
  }
  if (categoryFilter && categoryFilter !== 'all') {
    finalResults = finalResults.filter((j) => j.category.toLowerCase() === categoryFilter.toLowerCase());
  }
  if (localOnly === 'true') {
    finalResults = finalResults.filter((j) => j.isLocalBusiness);
  }

  return NextResponse.json(
    {
      success: true,
      mode: 'live_jsearch',
      apiKeyConfigured: true,
      cached: false,
      scanTime: '09:00 AM',
      rule: 'Tracking: Any Industry | Paid Media: Blue-Ocean Local Business Only',
      count: finalResults.length,
      jobs: finalResults,
    },
    {
      headers: { 'Access-Control-Allow-Origin': '*' },
    }
  );
}
