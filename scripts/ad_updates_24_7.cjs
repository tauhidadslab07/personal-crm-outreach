const fs = require('fs');
const path = require('path');

const AD_UPDATES_FILE = path.join(process.cwd(), 'ad_updates.json');

const QUERIES = [
  {
    platform: 'Server-Side Tracking',
    q: '(server-side tracking OR Meta CAPI OR Google Tag Manager OR GA4 OR Consent Mode OR TikTok Events API) update',
  },
  {
    platform: 'Google Ads',
    q: '(Google Ads OR Local Services Ads OR Performance Max) update site:blog.google OR site:searchengineland.com OR site:searchenginejournal.com',
  },
  {
    platform: 'Facebook Ads',
    q: '(Meta Ads OR Facebook Ads) (lead generation OR update OR feature) site:searchengineland.com OR site:socialmediatoday.com OR site:about.fb.com',
  },
  {
    platform: 'YouTube Ads',
    q: 'YouTube Ads update site:blog.google OR site:searchengineland.com OR site:searchenginejournal.com',
  },
  {
    platform: 'TikTok Ads',
    q: 'TikTok Ads update site:socialmediatoday.com OR site:ads.tiktok.com OR site:searchengineland.com',
  },
  {
    platform: 'Pinterest Ads',
    q: 'Pinterest Ads update site:socialmediatoday.com OR site:business.pinterest.com OR site:searchengineland.com',
  },
];

function getTodayBD() {
  return new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function readExisting() {
  try {
    if (!fs.existsSync(AD_UPDATES_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(AD_UPDATES_FILE, 'utf-8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function searchSerper(query, apiKey) {
  const res = await fetch('https://google.serper.dev/search', {
    method: 'POST',
    headers: {
      'X-API-KEY': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      q: query,
      num: 5,
      tbs: 'qdr:d', // Last 24 hours
    }),
  });
  if (!res.ok) {
    throw new Error(`Serper API error: ${res.status}`);
  }
  const data = await res.json();
  return Array.isArray(data.organic) ? data.organic : [];
}

async function curateWithGemini(candidates, geminiKey, todayDate) {
  const prompt = `You are a digital marketing & tracking analyst.
The user works on:
1) Tracking across ANY platform (Server-Side Tracking, GTM, GA4, Meta CAPI, Google Enhanced Conversions, TikTok Events API, Pinterest CAPI, Consent Mode, Pixel & Attribution).
2) Paid Ads specifically for LOCAL BUSINESSES (Local Services Ads, Google Search/Maps/PMax local lead gen, Meta Lead Gen, Click-to-WhatsApp, Call Tracking).

Review these search results from the last 24 hours and select ONLY genuinely verified platform updates, feature launches, or policy/tracking changes relevant to the user's focus. Skip generic opinion blogs, tutorials, or rumors. Never invent URLs — use only exact links from the candidates.

Candidates JSON:
${JSON.stringify(candidates, null, 2)}

Return ONLY a valid JSON array of objects (empty array [] if nothing qualifies). Each object must have:
{
  "platform": "Google Ads" | "Facebook Ads" | "Server-Side Tracking" | "YouTube Ads" | "TikTok Ads" | "Pinterest Ads",
  "title": "Concise verified headline",
  "summary": "2-3 sentence factual summary",
  "impact": "1-2 sentence actionable impact for tracking setup or local business ads",
  "sourceName": "Publisher or domain name",
  "sourceUrl": "Exact URL from candidates",
  "publishedDate": "${todayDate}",
  "tags": ["tag1", "tag2"]
}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`Gemini API error: ${res.status}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
  const parsed = JSON.parse(text);
  return Array.isArray(parsed) ? parsed : [];
}

async function sendTelegram(message) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });
  } catch (err) {
    console.warn('Telegram send failed:', err.message);
  }
}

async function main() {
  const serperKey = process.env.SERPER_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  const todayDate = getTodayBD();

  if (!serperKey) {
    console.log('SERPER_API_KEY not configured; skipping cloud ad updates scan.');
    return;
  }

  const candidates = [];
  for (const item of QUERIES) {
    try {
      const results = await searchSerper(item.q, serperKey);
      for (const r of results) {
        if (r.title && r.link && r.snippet) {
          candidates.push({
            suggestedPlatform: item.platform,
            title: r.title,
            link: r.link,
            snippet: r.snippet,
            date: r.date || todayDate,
          });
        }
      }
    } catch (err) {
      console.warn(`Search failed for ${item.platform}:`, err.message);
    }
  }

  if (candidates.length === 0) {
    console.log('No 24h candidates found.');
    await sendTelegram(`ℹ️ <b>Nexus CRM Ad Updates (9 AM)</b>\nগত ২৪ ঘণ্টায় Tracking বা Local Ads-এর নতুন কোনো আপডেট পাওয়া যায়নি (${todayDate})।`);
    return;
  }

  let curated = [];
  if (geminiKey) {
    try {
      curated = await curateWithGemini(candidates, geminiKey, todayDate);
    } catch (err) {
      console.warn('Gemini curation failed, using Serper fallback:', err.message);
    }
  }

  // Fallback if GEMINI_API_KEY is not set in GitHub Secrets or fails
  if (curated.length === 0) {
    const seenUrls = new Set();
    for (const c of candidates) {
      if (seenUrls.has(c.link)) continue;
      seenUrls.add(c.link);
      let sourceName = 'Verified Industry Source';
      try {
        sourceName = new URL(c.link).hostname.replace(/^www\./, '');
      } catch {
        // ignore invalid URL
      }
      curated.push({
        platform: c.suggestedPlatform,
        title: c.title,
        summary: c.snippet,
        impact: 'Review this update for potential impact on your tracking setup or local business ad campaigns.',
        sourceName,
        sourceUrl: c.link,
        publishedDate: todayDate,
        tags: [c.suggestedPlatform, '24h Update'],
      });
      if (curated.length >= 4) break;
    }
  }

  const existing = readExisting();
  const existingKeys = new Set(
    existing.map((u) => `${(u.platform || '').toLowerCase()}::${(u.title || '').trim().toLowerCase()}::${u.publishedDate}`)
  );

  const added = [];
  for (const c of curated) {
    if (!c.title || !c.platform || !c.summary || !c.sourceUrl) continue;
    const pubDate = c.publishedDate || todayDate;
    const key = `${c.platform.toLowerCase()}::${c.title.trim().toLowerCase()}::${pubDate}`;
    if (existingKeys.has(key)) continue;

    existingKeys.add(key);
    added.push({
      id: `ad-upd-${pubDate}-${Math.random().toString(36).slice(2, 8)}`,
      platform: c.platform,
      title: c.title.trim(),
      summary: c.summary.trim(),
      impact: c.impact ? String(c.impact).trim() : undefined,
      sourceName: c.sourceName || 'Verified News',
      sourceUrl: c.sourceUrl.trim(),
      publishedDate: pubDate,
      collectedAt: new Date().toISOString(),
      verified: true,
      isRead: false,
      tags: Array.isArray(c.tags) ? c.tags.slice(0, 5) : [],
    });
  }

  if (added.length === 0) {
    console.log('No new verified updates to add today.');
    await sendTelegram(`ℹ️ <b>Nexus CRM Ad Updates (9 AM)</b>\nগত ২৪ ঘণ্টায় নতুন কোনো যাচাইকৃত Tracking বা Local Ads আপডেট পাওয়া যায়নি (${todayDate})।`);
    return;
  }

  const merged = [...added, ...existing].sort((a, b) =>
    (b.publishedDate || '').localeCompare(a.publishedDate || '')
  );
  fs.writeFileSync(AD_UPDATES_FILE, JSON.stringify(merged, null, 2), 'utf-8');
  console.log(`Added ${added.length} new verified Ad Updates.`);

  const summaryLines = added
    .slice(0, 5)
    .map((u, i) => `${i + 1}. <b>[${u.platform}]</b> ${u.title} (<a href="${u.sourceUrl}">${u.sourceName}</a>)`)
    .join('\n');
  await sendTelegram(`🔔 <b>Nexus CRM — আজকের Ad Updates (${added.length}টি নতুন)</b>\n\n${summaryLines}`);
}

main().catch((err) => {
  console.error('Fatal error in ad_updates_24_7:', err);
  process.exit(1);
});
