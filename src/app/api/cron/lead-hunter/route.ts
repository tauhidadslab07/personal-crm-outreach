import { NextRequest, NextResponse } from 'next/server';

const DEFAULT_REPO = process.env.HUNTER_GITHUB_REPO || 'tauhidadslab07/personal-crm-outreach';
const DEFAULT_BRANCH = process.env.HUNTER_GITHUB_BRANCH || 'main';
const WORKFLOW_FILE = 'lead-hunter-24-7.yml';
const DAILY_TARGET = 10;

function getBDDateISO(): string {
  const bdMs = Date.now() + 6 * 60 * 60 * 1000;
  return new Date(bdMs).toISOString().slice(0, 10);
}

function buildGitHubHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Nexus-CRM-Auto-Cron',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function checkAndTriggerLeadHunter(force = false) {
  const todayBD = getBDDateISO();
  const token = process.env.GITHUB_TOKEN;
  const headers = buildGitHubHeaders(token);

  // 1. Check today's hunted lead count from GitHub
  let todayCount = 0;
  let totalCount = 0;
  try {
    const huntedRes = await fetch(
      `https://api.github.com/repos/${DEFAULT_REPO}/contents/hunted_leads.json?ref=${encodeURIComponent(DEFAULT_BRANCH)}`,
      {
        headers: { ...headers, Accept: 'application/vnd.github.raw+json' },
        cache: 'no-store',
      }
    );
    if (huntedRes.ok) {
      const data = await huntedRes.json();
      const leads = Array.isArray(data?.leads) ? data.leads : [];
      totalCount = leads.length;
      todayCount = leads.filter(
        (l: { huntedDateBD?: string; huntedAt?: string }) =>
          (l.huntedDateBD || (l.huntedAt ? l.huntedAt.slice(0, 10) : '')) === todayBD
      ).length;
    }
  } catch {
    // Non-fatal: proceed to workflow check
  }

  if (!force && todayCount >= DAILY_TARGET) {
    return {
      status: 'already_completed',
      todayBD,
      todayCount,
      totalCount,
      triggered: false,
      message: `Today's target (${todayCount}/${DAILY_TARGET}) is already complete.`,
    };
  }

  // 2. Check if a workflow run is already active
  let isRunning = false;
  try {
    const runsRes = await fetch(
      `https://api.github.com/repos/${DEFAULT_REPO}/actions/workflows/${WORKFLOW_FILE}/runs?per_page=3`,
      { headers, cache: 'no-store' }
    );
    if (runsRes.ok) {
      const runsData = await runsRes.json();
      const runs = Array.isArray(runsData?.workflow_runs) ? runsData.workflow_runs : [];
      isRunning = runs.some(
        (r: { status?: string }) => r.status === 'in_progress' || r.status === 'queued'
      );
    }
  } catch {
    // Ignore read error
  }

  if (isRunning) {
    return {
      status: 'already_running',
      todayBD,
      todayCount,
      totalCount,
      triggered: false,
      message: 'Lead Hunter workflow is already running on GitHub Actions.',
    };
  }

  // 3. Dispatch GitHub Actions workflow if GITHUB_TOKEN is available
  if (!token) {
    return {
      status: 'missing_github_token',
      todayBD,
      todayCount,
      totalCount,
      triggered: false,
      message:
        'GITHUB_TOKEN is not configured in environment variables; cannot auto-dispatch GitHub Actions.',
      manualDispatchUrl: `https://github.com/${DEFAULT_REPO}/actions/workflows/${WORKFLOW_FILE}`,
    };
  }

  const dispatchRes = await fetch(
    `https://api.github.com/repos/${DEFAULT_REPO}/actions/workflows/${WORKFLOW_FILE}/dispatches`,
    {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ref: DEFAULT_BRANCH }),
    }
  );

  if (!dispatchRes.ok) {
    const errText = await dispatchRes.text().catch(() => '');
    return {
      status: 'dispatch_failed',
      todayBD,
      todayCount,
      totalCount,
      triggered: false,
      httpStatus: dispatchRes.status,
      message: `GitHub dispatch failed: ${errText || dispatchRes.statusText}`,
    };
  }

  return {
    status: 'triggered',
    todayBD,
    todayCount,
    totalCount,
    triggered: true,
    message: `Dispatched ${WORKFLOW_FILE} on ${DEFAULT_REPO} (${DEFAULT_BRANCH}).`,
  };
}

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.get('authorization');
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  const force = req.nextUrl.searchParams.get('force') === 'true';
  const result = await checkAndTriggerLeadHunter(force);
  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  let force = false;
  try {
    const body = await req.json();
    force = Boolean(body?.force);
  } catch {
    // Empty body is valid
  }

  const result = await checkAndTriggerLeadHunter(force);
  return NextResponse.json(result);
}
