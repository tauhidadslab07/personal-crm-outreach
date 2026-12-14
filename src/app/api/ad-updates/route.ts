import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { AdUpdate } from '@/types/crm';

const AD_UPDATES_FILE = path.join(/*turbopackIgnore: true*/ process.cwd(), 'ad_updates.json');
const GITHUB_REPO = process.env.HUNTER_GITHUB_REPO || 'tauhidadslab07/personal-crm-outreach';
const GITHUB_BRANCH = process.env.HUNTER_GITHUB_BRANCH || 'main';

function sortUpdates(updates: AdUpdate[]): AdUpdate[] {
  return [...updates].sort((a, b) => {
    const dateDiff = (b.publishedDate || '').localeCompare(a.publishedDate || '');
    if (dateDiff !== 0) return dateDiff;
    return (b.collectedAt || '').localeCompare(a.collectedAt || '');
  });
}

function readLocalUpdates(): AdUpdate[] {
  try {
    if (!fs.existsSync(AD_UPDATES_FILE)) return [];
    const raw = fs.readFileSync(AD_UPDATES_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function readGitHubUpdates(): Promise<AdUpdate[]> {
  try {
    const apiUrl = `https://api.github.com/repos/${GITHUB_REPO}/contents/ad_updates.json?ref=${encodeURIComponent(GITHUB_BRANCH)}`;
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Nexus-CRM-Ad-Updates',
    };
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }
    const res = await fetch(apiUrl, { headers, cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      if (json.content) {
        const decoded = Buffer.from(json.content, 'base64').toString('utf-8');
        const parsed = JSON.parse(decoded);
        return Array.isArray(parsed) ? parsed : [];
      }
    }
  } catch {
    // ignore and fallback
  }

  try {
    const rawUrl = `https://raw.githubusercontent.com/${GITHUB_REPO}/${GITHUB_BRANCH}/ad_updates.json?t=${Date.now()}`;
    const rawRes = await fetch(rawUrl, { cache: 'no-store' });
    if (rawRes.ok) {
      const parsed = await rawRes.json();
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore
  }

  return [];
}

function mergeUpdates(primary: AdUpdate[], secondary: AdUpdate[]): AdUpdate[] {
  const byId = new Map<string, AdUpdate>();
  for (const item of secondary) {
    if (item?.id) byId.set(item.id, item);
  }
  for (const item of primary) {
    if (item?.id) byId.set(item.id, item);
  }
  return sortUpdates(Array.from(byId.values()));
}

function writeLocalUpdates(updates: AdUpdate[]): AdUpdate[] {
  const sorted = sortUpdates(updates);
  try {
    fs.writeFileSync(AD_UPDATES_FILE, JSON.stringify(sorted, null, 2), 'utf-8');
  } catch {
    // Vercel serverless filesystem is read-only; ignore disk write errors in cloud
  }
  return sorted;
}

async function writeGitHubUpdates(updates: AdUpdate[]): Promise<void> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return;

  const sorted = sortUpdates(updates);
  const apiUrl = `https://api.github.com/repos/${GITHUB_REPO}/contents/ad_updates.json?ref=${encodeURIComponent(GITHUB_BRANCH)}`;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'User-Agent': 'Nexus-CRM-Ad-Updates',
    'Content-Type': 'application/json',
  };

  try {
    const getRes = await fetch(apiUrl, { headers, cache: 'no-store' });
    let sha: string | undefined;
    if (getRes.ok) {
      const json = await getRes.json();
      sha = json.sha;
    }

    await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/ad_updates.json`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: 'chore(ad-updates): persist read/delete state from CRM',
        content: Buffer.from(JSON.stringify(sorted, null, 2), 'utf-8').toString('base64'),
        branch: GITHUB_BRANCH,
        ...(sha ? { sha } : {}),
      }),
    });
  } catch {
    // non-fatal
  }
}

async function sendTelegramAlert(added: AdUpdate[]) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!botToken || !chatId || added.length === 0) return;

  const lines = added.slice(0, 5).map(
    (u, idx) =>
      `${idx + 1}. <b>[${u.platform}]</b> ${u.title}\n<i>${u.sourceName}</i>${u.sourceUrl ? ` — <a href="${u.sourceUrl}">Source</a>` : ''}`
  );
  const text = `🔔 <b>Nexus CRM — New Ad Updates (${added.length})</b>\n\n${lines.join('\n\n')}`;

  try {
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });
  } catch {
    // non-fatal
  }
}

export async function GET() {
  try {
    const [localUpdates, githubUpdates] = await Promise.all([
      Promise.resolve(readLocalUpdates()),
      readGitHubUpdates(),
    ]);
    const updates = mergeUpdates(localUpdates, githubUpdates);
    return NextResponse.json({ success: true, updates });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to read ad updates';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const incoming: Partial<AdUpdate>[] = Array.isArray(body?.updates)
      ? body.updates
      : body && typeof body === 'object'
        ? [body]
        : [];

    if (incoming.length === 0) {
      return NextResponse.json({ success: false, error: 'No updates provided' }, { status: 400 });
    }

    const existing = readLocalUpdates();
    const existingKeys = new Set(
      existing.map((u) => `${u.platform.toLowerCase()}::${u.title.trim().toLowerCase()}::${u.publishedDate}`)
    );
    const existingIds = new Set(existing.map((u) => u.id));

    const added: AdUpdate[] = [];
    for (const item of incoming) {
      if (!item.title || !item.platform || !item.summary) continue;

      const publishedDate = item.publishedDate || new Date().toISOString().slice(0, 10);
      const dedupeKey = `${item.platform.toLowerCase()}::${item.title.trim().toLowerCase()}::${publishedDate}`;
      const id = item.id || `ad-upd-${publishedDate}-${Math.random().toString(36).slice(2, 8)}`;

      if (existingIds.has(id) || existingKeys.has(dedupeKey)) {
        continue;
      }

      const record: AdUpdate = {
        id,
        platform: item.platform,
        title: item.title.trim(),
        summary: item.summary.trim(),
        impact: item.impact?.trim() || undefined,
        sourceName: item.sourceName?.trim() || 'Official / Industry Source',
        sourceUrl: item.sourceUrl?.trim() || '',
        publishedDate,
        collectedAt: item.collectedAt || new Date().toISOString(),
        verified: item.verified !== false,
        isRead: Boolean(item.isRead),
        tags: Array.isArray(item.tags) ? item.tags : [],
      };

      existingIds.add(record.id);
      existingKeys.add(dedupeKey);
      added.push(record);
    }

    const merged = writeLocalUpdates([...added, ...existing]);
    if (added.length > 0 && body?.notifyTelegram !== false) {
      await sendTelegramAlert(added);
    }

    return NextResponse.json({
      success: true,
      addedCount: added.length,
      updates: merged,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to save ad updates';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const [localUpdates, githubUpdates] = await Promise.all([
      Promise.resolve(readLocalUpdates()),
      readGitHubUpdates(),
    ]);
    const existing = mergeUpdates(localUpdates, githubUpdates);

    if (body?.markAllRead) {
      const updated = writeLocalUpdates(existing.map((u) => ({ ...u, isRead: true })));
      await writeGitHubUpdates(updated);
      return NextResponse.json({ success: true, updates: updated });
    }

    if (!body?.id) {
      return NextResponse.json({ success: false, error: 'Missing id' }, { status: 400 });
    }

    const updated = writeLocalUpdates(
      existing.map((u) => (u.id === body.id ? { ...u, isRead: Boolean(body.isRead) } : u))
    );
    await writeGitHubUpdates(updated);
    return NextResponse.json({ success: true, updates: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update status';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Missing id' }, { status: 400 });
    }
    const [localUpdates, githubUpdates] = await Promise.all([
      Promise.resolve(readLocalUpdates()),
      readGitHubUpdates(),
    ]);
    const existing = mergeUpdates(localUpdates, githubUpdates);
    const filtered = writeLocalUpdates(existing.filter((u) => u.id !== id));
    await writeGitHubUpdates(filtered);
    return NextResponse.json({ success: true, updates: filtered });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete ad update';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
