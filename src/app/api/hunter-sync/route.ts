import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const DEFAULT_GITHUB_REPO = process.env.HUNTER_GITHUB_REPO || 'tauhidadslab07/personal-crm-outreach';
const DEFAULT_GITHUB_BRANCH = process.env.HUNTER_GITHUB_BRANCH || 'main';

async function fetchGitHubJson(repo: string, branch: string, filePath: string) {
  // Try GitHub Contents API first (zero-cache)
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${filePath}?ref=${encodeURIComponent(branch)}`;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Nexus-CRM-Hunter-Sync',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const res = await fetch(apiUrl, { headers, cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      if (json.content) {
        const decoded = Buffer.from(json.content, 'base64').toString('utf-8');
        return { data: JSON.parse(decoded), source: 'github_api' };
      }
    }
  } catch {}

  // Fallback to raw.githubusercontent.com (with cache-busting query)
  try {
    const rawUrl = `https://raw.githubusercontent.com/${repo}/${branch}/${filePath}?t=${Date.now()}`;
    const rawRes = await fetch(rawUrl, { cache: 'no-store' });
    if (rawRes.ok) {
      return { data: await rawRes.json(), source: 'github_raw' };
    }
  } catch {}

  // Fallback to local disk
  const localPath = path.join(process.cwd(), filePath);
  if (fs.existsSync(localPath)) {
    return { data: JSON.parse(fs.readFileSync(localPath, 'utf-8')), source: 'local_disk' };
  }

  return { data: null, source: 'none' };
}

export async function GET(req: NextRequest) {
  const repo = req.nextUrl.searchParams.get('repo') || DEFAULT_GITHUB_REPO;
  const branch = req.nextUrl.searchParams.get('branch') || DEFAULT_GITHUB_BRANCH;

  const [hunted, state] = await Promise.all([
    fetchGitHubJson(repo, branch, 'hunted_leads.json'),
    fetchGitHubJson(repo, branch, 'outreach_state.json'),
  ]);

  return NextResponse.json({
    success: Boolean(hunted.data || state.data),
    repo,
    branch,
    sources: {
      hunted_leads: hunted.source,
      outreach_state: state.source,
    },
    huntedLeads: hunted.data,
    outreachState: state.data,
  });
}
