/**
 * ============================================================================
 * Nexus CRM - 24/7 WhatsApp Lead Hunter & Outreach Sync Engine
 * ============================================================================
 * Supports BOTH sync formats:
 *   1. Direct CRM Webhook POST:
 *      https://personal-crm-outreach-k9nr.vercel.app/api/leads
 *      Fields: { name, company, phone, website, email, niche, notes, source }
 *   2. GitHub Repository JSON Logs:
 *      Saves & pushes `hunted_leads.json` and `outreach_state.json`
 *
 * Modes:
 *   node scripts/lead_hunter_24_7.cjs --dry-run      (Test & preview without external POST)
 *   node scripts/lead_hunter_24_7.cjs                (Hunt once + Webhook POST + GitHub Sync)
 *   node scripts/lead_hunter_24_7.cjs --sync-only    (Push pending leads to Webhook + GitHub)
 *   node scripts/lead_hunter_24_7.cjs --daemon       (Run 24/7 loop on VPS/PC)
 * ============================================================================
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.join(__dirname, '..');
const CONFIG_FILE = path.join(ROOT_DIR, 'hunter_config.json');
const HUNTED_FILE = path.join(ROOT_DIR, 'hunted_leads.json');
const STATE_FILE = path.join(ROOT_DIR, 'outreach_state.json');
const ENV_LOCAL_FILE = path.join(ROOT_DIR, '.env.local');

// Load .env.local if running locally
if (fs.existsSync(ENV_LOCAL_FILE)) {
  const lines = fs.readFileSync(ENV_LOCAL_FILE, 'utf-8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const k = trimmed.slice(0, eqIdx).trim();
      const v = trimmed.slice(eqIdx + 1).trim();
      if (k && !process.env[k]) process.env[k] = v;
    }
  }
}

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------
function readJsonSafe(filePath, fallback) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }
  } catch (err) {
    console.warn(`⚠️ Failed to read ${path.basename(filePath)}: ${err.message}`);
  }
  return fallback;
}

function writeJsonSafe(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

function normalizePhoneDigits(raw) {
  if (!raw) return '';
  let digits = String(raw).replace(/[^\d]/g, '');
  if (digits.startsWith('01') && digits.length === 11) {
    digits = '88' + digits;
  }
  return digits;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getBDDateISO(date = new Date()) {
  const bdMs = date.getTime() + 6 * 60 * 60 * 1000;
  return new Date(bdMs).toISOString().slice(0, 10);
}

function extractCleanDomain(rawUrl) {
  if (!rawUrl) return '';
  try {
    const normalized = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
    return new URL(normalized).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return '';
  }
}

// ----------------------------------------------------------------------------
// Google Ads Transparency Center Verifier (adstransparency.google.com)
// ----------------------------------------------------------------------------
async function checkGoogleAdsTransparency(page, lead, region = 'AE') {
  const domain = extractCleanDomain(lead.website);
  if (!domain) return { isActive: false, transparencyUrl: '' };

  const transparencyUrl = `https://adstransparency.google.com/?region=${encodeURIComponent(region)}&domain=${encodeURIComponent(domain)}`;
  try {
    await page.goto(transparencyUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await sleep(3500);

    const status = await page.evaluate(() => {
      const bodyText = (document.body?.innerText || '').toLowerCase();
      if (
        bodyText.includes('no ads matched') ||
        bodyText.includes('0 ads') ||
        bodyText.includes("didn't match any ads")
      ) {
        return { isActive: false, reason: 'no_ads' };
      }

      const creatives = document.querySelectorAll(
        'creative-preview, material-card, a[href*="/advertiser/"], [data-creative-id], .creative-container'
      );
      if (creatives.length > 0) {
        return { isActive: true, count: creatives.length };
      }

      // Fallback check: look for "ads" count text like "12 ads" or "~20 ads"
      const match = bodyText.match(/(\d+)\s+ads?\b/);
      if (match && parseInt(match[1], 10) > 0) {
        return { isActive: true, count: parseInt(match[1], 10) };
      }

      return { isActive: false, reason: 'empty' };
    });

    return {
      isActive: Boolean(status.isActive),
      adCount: status.count || 0,
      transparencyUrl,
    };
  } catch (err) {
    console.warn(`   ⚠️ Transparency check error for ${domain}: ${err.message}`);
    return { isActive: false, transparencyUrl };
  }
}

// ----------------------------------------------------------------------------
// Landing Page & Google Ads Technical Audit (Speed, Tracking, Mobile, Relevance)
// ----------------------------------------------------------------------------
async function auditWebsiteForGoogleAds(page, lead, targetQuery = '') {
  if (!lead.website) return null;
  let url = lead.website.trim();
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

  try {
    await page.setViewportSize({ width: 390, height: 844 });
    const startMs = Date.now();
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForLoadState('load', { timeout: 10000 }).catch(() => {});
    const loadTimeMs = Date.now() - startMs;
    const loadTimeSec = Math.round((loadTimeMs / 1000) * 10) / 10;
    const isFastUnder3s = loadTimeSec <= 3.0;

    const finalUrl = page.url();
    let landingPageType = 'Home Page';
    try {
      const pathName = new URL(finalUrl).pathname.replace(/\/+$/, '');
      if (pathName && pathName !== '' && pathName !== '/en' && pathName !== '/ar') {
        landingPageType = 'Dedicated Landing Page';
      }
    } catch {}

    const keywords = (targetQuery || lead.niche || 'car coating ceramic ppf detailing')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3 && !['the', 'and', 'for', 'dubai', 'uae', 'service'].includes(w));

    const evalRes = await page.evaluate((kwList) => {
      const html = document.documentElement?.innerHTML || '';
      const lowerHtml = html.toLowerCase();
      const bodyText = (document.body?.innerText || '').toLowerCase();
      const title = (document.title || '').toLowerCase();

      const hasConversionTracking =
        /aw-\d{6,}/i.test(html) ||
        lowerHtml.includes('googleadservices.com/pagead/conversion') ||
        lowerHtml.includes('gtag(') ||
        /gtm-[a-z0-9]+/i.test(html);

      const hasRemarketing =
        lowerHtml.includes('viewthroughconversion') ||
        lowerHtml.includes('googleads.g.doubleclick.net') ||
        lowerHtml.includes('google_remarketing_only') ||
        /aw-\d{6,}/i.test(html);

      const viewportMeta = document.querySelector('meta[name="viewport"]');
      const noOverflow = document.documentElement.scrollWidth <= window.innerWidth + 12;
      const isMobileFriendly = Boolean(viewportMeta) && noOverflow;

      const combinedText = `${title} ${bodyText.slice(0, 3000)}`;
      const matchedKeywords = kwList.filter((kw) => combinedText.includes(kw));
      const isKeywordRelevant = matchedKeywords.length >= 1;

      return {
        hasConversionTracking,
        hasRemarketing,
        isMobileFriendly,
        isKeywordRelevant,
      };
    }, keywords);

    await page.setViewportSize({ width: 1280, height: 850 }).catch(() => {});

    const adsAudit = {
      loadTimeSec,
      isFastUnder3s,
      hasConversionTracking: evalRes.hasConversionTracking,
      hasRemarketing: evalRes.hasRemarketing,
      isMobileFriendly: evalRes.isMobileFriendly,
      isKeywordRelevant: evalRes.isKeywordRelevant,
      landingPageType,
    };

    const issues = [];
    if (!isFastUnder3s) issues.push(`Slow ${loadTimeSec}s (>3s)`);
    if (!evalRes.hasConversionTracking) issues.push('Missing Conv. Tracking');
    if (!evalRes.hasRemarketing) issues.push('Missing Remarketing');
    if (!evalRes.isMobileFriendly) issues.push('Not Mobile-Friendly');
    if (!evalRes.isKeywordRelevant) issues.push('Low Keyword Relevance');
    if (landingPageType === 'Home Page') issues.push('Ads land on Home Page (No Dedicated LP)');

    const shortReport =
      issues.length > 0
        ? `Gaps: ${issues.join(' | ')} (Speed: ${loadTimeSec}s)`
        : `Strong setup: Fast ${loadTimeSec}s, Conv. Tracking & Remarketing active, Mobile OK, Dedicated LP`;

    const summaryParts = [
      `Speed: ${loadTimeSec}s (${isFastUnder3s ? '<=3s OK' : '>3s SLOW'})`,
      `ConvTracking: ${evalRes.hasConversionTracking ? 'Yes' : 'NO'}`,
      `Remarketing: ${evalRes.hasRemarketing ? 'Yes' : 'NO'}`,
      `Mobile: ${evalRes.isMobileFriendly ? 'Yes' : 'NO'}`,
      `Relevance: ${evalRes.isKeywordRelevant ? 'High' : 'Low'}`,
      `Page: ${landingPageType}`,
    ];
    lead.adsAudit = adsAudit;
    lead.shortReport = shortReport;
    lead.notes = `${lead.notes ? lead.notes + ' | ' : ''}Audit: ${summaryParts.join(', ')}`;
    console.log(`   📊 Audit -> ${summaryParts.join(' | ')}`);
    return adsAudit;
  } catch (err) {
    console.warn(`   ⚠️ Website audit warning for ${url}: ${err.message}`);
    await page.setViewportSize({ width: 1280, height: 850 }).catch(() => {});
    return null;
  }
}

// ----------------------------------------------------------------------------
// Telegram 9 AM Lead Hunter Notification
// ----------------------------------------------------------------------------
async function sendTelegramReport({ collectedLeads, syncedCount, totalStored, dateBD }) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.log('ℹ️ TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not set — skipping Telegram notification.');
    return { sent: false, reason: 'missing_credentials' };
  }

  const lines = [
    `🤖 <b>Nexus CRM — 24/7 Lead Hunter Report (${dateBD})</b>`,
    ``,
    `📥 <b>নতুন কালেক্টেড লিড:</b> ${collectedLeads.length}টি`,
    `☁️ <b>CRM সিঙ্ক সম্পন্ন:</b> ${syncedCount}টি`,
    `📦 <b>মোট রিজার্ভ লিড:</b> ${totalStored}টি`,
  ];

  if (collectedLeads.length > 0) {
    lines.push('', '<b>আজকের লিড তালিকা:</b>');
    collectedLeads.slice(0, 10).forEach((l, i) => {
      const extras = [l.city, l.email ? 'Email' : '', l.whatsappNumber ? 'WA' : '', l.instagram ? 'IG' : '', l.facebookPage ? 'FB' : '']
        .filter(Boolean)
        .join(', ');
      lines.push(`${i + 1}. <b>${l.name}</b> (${l.phone})${extras ? ` [${extras}]` : ''}`);
    });
  } else {
    lines.push('', '⚠️ আজকে নতুন কোনো ইউনিক লিড পাওয়া যায়নি।');
  }

  lines.push('', `🔗 <a href="https://personal-crm-outreach-k9nr.vercel.app">Open Nexus CRM Leads</a>`);

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: lines.join('\n'),
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Telegram API error (${res.status}): ${errText}`);
  }

  console.log('📲 Telegram 9 AM report sent successfully!');
  return { sent: true };
}

// ----------------------------------------------------------------------------
// 1A. Website Contact Extractor (Email + WhatsApp + Instagram + Facebook)
// ----------------------------------------------------------------------------
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const WA_LINK_REGEX = /(?:wa\.me\/|api\.whatsapp\.com\/send\?[^\s"'<>]*phone=)(\+?\d{8,15})/gi;
const IG_LINK_REGEX = /https?:\/\/(?:www\.)?instagram\.com\/([a-zA-Z0-9._]+)/gi;
const FB_LINK_REGEX = /https?:\/\/(?:www\.|m\.)?facebook\.com\/([a-zA-Z0-9.\-_]+)/gi;
const IGNORED_EMAIL_DOMAINS = ['example.com', 'sentry.io', 'wixpress.com', 'w3.org', 'schema.org'];
const IGNORED_IG_PATHS = new Set(['p', 'reel', 'reels', 'explore', 'accounts', 'share', 'stories']);
const IGNORED_FB_PATHS = new Set(['sharer', 'sharer.php', 'tr', 'plugins', 'share', 'dialog', 'groups']);

function inferCityFromTarget(target, address = '') {
  if (target?.city) return target.city;
  const inMatch = (target?.query || '').match(/\bin\s+([A-Za-z\s]+)$/i);
  if (inMatch && inMatch[1]) return inMatch[1].trim();
  if (address) {
    const parts = address.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) return parts[parts.length - 2];
  }
  return '';
}

function extractContactsFromHtml(html) {
  if (!html) return { email: '', whatsapp: '', instagram: '', facebookPage: '' };

  // Extract clean emails
  const rawEmails = html.match(EMAIL_REGEX) || [];
  const validEmail = rawEmails.find((e) => {
    const lower = e.toLowerCase();
    if (/\.(png|jpg|jpeg|gif|svg|webp|css|js)$/i.test(lower)) return false;
    return !IGNORED_EMAIL_DOMAINS.some((d) => lower.includes(d));
  }) || '';

  // Extract direct WhatsApp number from wa.me / api.whatsapp.com links
  let whatsapp = '';
  const waMatch = WA_LINK_REGEX.exec(html);
  WA_LINK_REGEX.lastIndex = 0;
  if (waMatch && waMatch[1]) {
    whatsapp = waMatch[1].replace(/[^\d+]/g, '');
  }

  // Extract Instagram profile URL
  let instagram = '';
  let igMatch;
  while ((igMatch = IG_LINK_REGEX.exec(html)) !== null) {
    const handle = igMatch[1].toLowerCase();
    if (!IGNORED_IG_PATHS.has(handle)) {
      instagram = `https://instagram.com/${igMatch[1]}`;
      break;
    }
  }
  IG_LINK_REGEX.lastIndex = 0;

  // Extract Facebook Page URL
  let facebookPage = '';
  let fbMatch;
  while ((fbMatch = FB_LINK_REGEX.exec(html)) !== null) {
    const slug = fbMatch[1].toLowerCase();
    if (!IGNORED_FB_PATHS.has(slug)) {
      facebookPage = `https://facebook.com/${fbMatch[1]}`;
      break;
    }
  }
  FB_LINK_REGEX.lastIndex = 0;

  return { email: validEmail, whatsapp, instagram, facebookPage };
}

async function fetchHtmlQuick(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; NexusCRMLeadHunter/1.0)' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return '';
  return await res.text();
}

async function enrichLeadFromWebsite(lead) {
  if (!lead.website) return lead;

  let baseUrl = lead.website.trim();
  if (!/^https?:\/\//i.test(baseUrl)) {
    baseUrl = `https://${baseUrl}`;
  }

  try {
    const homeHtml = await fetchHtmlQuick(baseUrl);
    let contacts = extractContactsFromHtml(homeHtml);

    // If homepage didn't have all fields, check /contact
    if (!contacts.email || !contacts.whatsapp || !contacts.instagram || !contacts.facebookPage) {
      const origin = new URL(baseUrl).origin;
      for (const suffix of ['/contact', '/contact-us']) {
        try {
          const contactHtml = await fetchHtmlQuick(`${origin}${suffix}`);
          const sub = extractContactsFromHtml(contactHtml);
          if (!contacts.email && sub.email) contacts.email = sub.email;
          if (!contacts.whatsapp && sub.whatsapp) contacts.whatsapp = sub.whatsapp;
          if (!contacts.instagram && sub.instagram) contacts.instagram = sub.instagram;
          if (!contacts.facebookPage && sub.facebookPage) contacts.facebookPage = sub.facebookPage;
          if (contacts.email && contacts.whatsapp && contacts.instagram && contacts.facebookPage) break;
        } catch {}
      }
    }

    if (contacts.email && !lead.email) {
      lead.email = contacts.email;
    }
    if (contacts.instagram && !lead.instagram) {
      lead.instagram = contacts.instagram;
    }
    if (contacts.facebookPage && !lead.facebookPage) {
      lead.facebookPage = contacts.facebookPage;
    }
    if (contacts.whatsapp) {
      const waDigits = normalizePhoneDigits(contacts.whatsapp);
      if (waDigits) {
        lead.whatsappNumber = `+${waDigits}`;
        if (waDigits !== normalizePhoneDigits(lead.phone)) {
          lead.notes = lead.notes
            ? `${lead.notes} | WhatsApp Direct: +${waDigits}`
            : `WhatsApp Direct: +${waDigits}`;
        }
      }
    }
  } catch {}

  return lead;
}

// ----------------------------------------------------------------------------
// 1B. Google Maps Lead Hunter (Playwright)
// ----------------------------------------------------------------------------
async function huntSerperMapsLeads(target) {
  const apiKey = process.env.SERPER_API_KEY?.trim();
  if (!apiKey) return [];

  const { query, niche, maxLeadsPerRun = 10, city = 'Dubai', country = 'United Arab Emirates' } = target;
  console.log(`\n⚡ Hunting leads via Serper.dev Google Maps API: "${query}" (Limit: ${maxLeadsPerRun})...`);

  try {
    const res = await fetch('https://google.serper.dev/maps', {
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ q: query }),
    });

    if (!res.ok) {
      console.warn(`   ⚠️ Serper API HTTP ${res.status}`);
      return [];
    }

    const data = await res.json();
    const places = Array.isArray(data?.places) ? data.places : [];
    const results = [];

    for (const p of places) {
      if (results.length >= maxLeadsPerRun) break;
      const phone = (p.phoneNumber || '').trim();
      if (!phone) continue;

      results.push({
        name: p.title || 'Unknown Business',
        company: p.title || 'Unknown Business',
        phone,
        website: p.website || '',
        address: p.address || '',
        city: city || 'Dubai',
        country,
        rating: p.rating ? String(p.rating) : '',
        niche: niche || 'Car Coating Service',
        source: 'Serper Google Maps API',
        notes: [
          p.address ? `Address: ${p.address}` : '',
          p.rating ? `Rating: ${p.rating}★ (${p.ratingCount || 0} reviews)` : '',
        ]
          .filter(Boolean)
          .join(' | '),
      });
    }

    console.log(`   ✅ Serper API returned ${results.length} leads with phone numbers.`);
    return results;
  } catch (err) {
    console.warn(`   ⚠️ Serper API error: ${err.message}`);
    return [];
  }
}

async function huntGoogleMapsLeads(target, headless = true) {
  const { query, niche, maxLeadsPerRun = 10 } = target;
  console.log(`\n🔎 Hunting leads on Google Maps: "${query}" (Limit: ${maxLeadsPerRun})...`);

  const browser = await chromium.launch({
    headless,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled'],
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 850 },
    locale: 'en-US',
  });
  const page = await context.newPage();
  const results = [];

  try {
    const searchUrl = `https://www.google.com/maps/search/${encodeURIComponent(query)}`;
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await sleep(4000);

    // Collect listing links from the left feed
    const feedSelector = 'div[role="feed"]';
    await page.waitForSelector(feedSelector, { timeout: 20000 }).catch(() => null);

    for (let scroll = 0; scroll < 4; scroll++) {
      await page.evaluate((sel) => {
        const feed = document.querySelector(sel);
        if (feed) feed.scrollBy(0, 1200);
      }, feedSelector);
      await sleep(1500);
    }

    const placeLinks = await page.evaluate(() => {
      const anchors = Array.from(document.querySelectorAll('div[role="feed"] a[href*="/maps/place/"]'));
      return Array.from(new Set(anchors.map((a) => a.href)));
    });

    console.log(`   Found ${placeLinks.length} candidate listings. Extracting up to ${maxLeadsPerRun}...`);

    for (const link of placeLinks) {
      if (results.length >= maxLeadsPerRun) break;

      try {
        await page.goto(link, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await sleep(2200);

        const data = await page.evaluate(() => {
          const nameEl = document.querySelector('h1.DUwDvf, h1');
          const name = nameEl ? nameEl.textContent.trim() : '';

          const phoneBtn = document.querySelector('button[data-item-id^="phone:tel:"]');
          const phone = phoneBtn
            ? (phoneBtn.getAttribute('data-item-id') || '').replace('phone:tel:', '').trim()
            : '';

          const webLink = document.querySelector('a[data-item-id="authority"]');
          const website = webLink ? webLink.getAttribute('href') : '';

          const addrBtn = document.querySelector('button[data-item-id="address"]');
          const address = addrBtn ? (addrBtn.getAttribute('aria-label') || '').replace(/^Address:\s*/i, '').trim() : '';

          const ratingEl = document.querySelector('div.F7nice span[aria-hidden="true"]');
          const rating = ratingEl ? ratingEl.textContent.trim() : '';

          return { name, phone, website, address, rating };
        });

        if (!data.name || !data.phone) continue;

        const notesParts = [];
        if (data.rating) notesParts.push(`Rating: ${data.rating}`);
        if (data.address) notesParts.push(`Address: ${data.address}`);
        notesParts.push(`Maps: ${link.split('?')[0]}`);

        results.push({
          name: data.name,
          company: data.name,
          phone: data.phone,
          website: data.website || '',
          email: '',
          whatsappNumber: '',
          city: inferCityFromTarget(target, data.address),
          instagram: '',
          facebookPage: '',
          niche: niche || 'Website Development Agency',
          notes: notesParts.join(' | '),
          source: '24/7 Lead Hunter',
          huntedAt: new Date().toISOString(),
          syncedToCrm: false,
        });

        console.log(`   ✓ [${results.length}/${maxLeadsPerRun}] ${data.name} (${data.phone})`);
      } catch (err) {
        console.warn(`   ⚠️ Skipped listing: ${err.message}`);
      }
    }
  } catch (err) {
    console.error(`❌ Google Maps hunt error: ${err.message}`);
  } finally {
    await browser.close();
  }

  return results;
}

// ----------------------------------------------------------------------------
// 1C. UAE YellowPages Directory Hunter (Playwright)
// ----------------------------------------------------------------------------
async function huntYellowPagesUaeLeads(target, headless = true) {
  const { query, niche, maxLeadsPerRun = 10 } = target;
  console.log(`\n📒 Hunting leads on YellowPages UAE: "${query}" (Limit: ${maxLeadsPerRun})...`);

  const browser = await chromium.launch({
    headless,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled'],
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 850 },
    locale: 'en-US',
  });
  const page = await context.newPage();
  const results = [];

  try {
    const slug = query.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const searchUrl = `https://www.yellowpages-uae.com/uae/${slug}`;
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 35000 });
    await sleep(3000);

    const extracted = await page.evaluate((limit) => {
      const items = [];
      const cards = document.querySelectorAll('.listing-box, .company-card, article, .row.box');
      for (const card of cards) {
        if (items.length >= limit) break;
        const nameEl = card.querySelector('h2 a, h3 a, .company-name, .title a');
        const telEl = card.querySelector('a[href^="tel:"]');
        const webEl = card.querySelector('a[href^="http"]:not([href*="yellowpages"])');
        const locEl = card.querySelector('.location, .address, address');

        const name = nameEl ? nameEl.textContent.trim() : '';
        const phone = telEl ? telEl.getAttribute('href').replace('tel:', '').trim() : '';
        const website = webEl ? webEl.getAttribute('href') : '';
        const address = locEl ? locEl.textContent.trim() : '';

        if (name && phone) {
          items.push({ name, phone, website, address });
        }
      }
      return items;
    }, maxLeadsPerRun);

    for (const item of extracted) {
      results.push({
        name: item.name,
        company: item.name,
        phone: item.phone,
        website: item.website || '',
        email: '',
        whatsappNumber: '',
        city: inferCityFromTarget(target, item.address),
        instagram: '',
        facebookPage: '',
        niche: niche || 'Website Development Agency',
        notes: item.address ? `YellowPages UAE | Address: ${item.address}` : 'YellowPages UAE',
        source: '24/7 Lead Hunter (Directory)',
        huntedAt: new Date().toISOString(),
        syncedToCrm: false,
      });
      console.log(`   ✓ [${results.length}/${maxLeadsPerRun}] ${item.name} (${item.phone})`);
    }
  } catch (err) {
    console.warn(`⚠️ YellowPages UAE hunt warning: ${err.message}`);
  } finally {
    await browser.close();
  }

  return results;
}

// ----------------------------------------------------------------------------
// 2. Direct CRM Webhook POST (Format 1)
// ----------------------------------------------------------------------------
async function postToCrmWebhook(webhookUrl, leads) {
  if (!leads || leads.length === 0) {
    console.log('ℹ️ No new unsynced leads to POST to CRM Webhook.');
    return { syncedCount: 0, error: null };
  }

  const payload = leads.map((l) => ({
    name: l.name,
    company: l.company || l.name,
    phone: l.phone,
    website: l.website || undefined,
    email: l.email || undefined,
    whatsappNumber: l.whatsappNumber || l.phone || undefined,
    city: l.city || undefined,
    instagram: l.instagram || undefined,
    facebookPage: l.facebookPage || undefined,
    adsAudit: l.adsAudit || undefined,
    shortReport: l.shortReport || undefined,
    niche: l.niche,
    notes: l.notes,
    source: l.source || '24/7 Lead Hunter',
  }));

  console.log(`\n📤 Posting ${payload.length} lead(s) to CRM Webhook: ${webhookUrl}`);

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}

  if (!response.ok || (json && json.success === false)) {
    throw new Error(`Webhook HTTP ${response.status}: ${json?.error || text}`);
  }

  console.log(`✅ CRM Webhook accepted ${json?.count ?? payload.length} lead(s)!`);
  return { syncedCount: json?.count ?? payload.length, response: json };
}

// ----------------------------------------------------------------------------
// 3. GitHub Repository JSON State Sync (Format 2)
// ----------------------------------------------------------------------------
async function pushFileToGitHub({ repo, branch = 'main', filePathInRepo, contentObj, token }) {
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${filePathInRepo}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'Nexus-CRM-24-7-Lead-Hunter',
  };

  // Get existing SHA if file exists on branch
  let sha;
  const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
  if (getRes.ok) {
    const existing = await getRes.json();
    sha = existing.sha;
  }

  const encodedContent = Buffer.from(JSON.stringify(contentObj, null, 2), 'utf-8').toString('base64');
  const putBody = {
    message: `chore(hunter): sync ${filePathInRepo} [${new Date().toISOString()}]`,
    content: encodedContent,
    branch,
    ...(sha ? { sha } : {}),
  };

  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers,
    body: JSON.stringify(putBody),
  });

  if (!putRes.ok) {
    const errText = await putRes.text();
    throw new Error(`GitHub PUT ${filePathInRepo} failed (${putRes.status}): ${errText}`);
  }

  console.log(`☁️  Synced ${filePathInRepo} to GitHub (${repo}@${branch})`);
}

// ----------------------------------------------------------------------------
// Main Cycle
// ----------------------------------------------------------------------------
async function runCycle(options) {
  const { isDryRun, isSyncOnly, skipGitHub, customQuery, customNiche, customLimit, headless } = options;

  const config = readJsonSafe(CONFIG_FILE, {
    crmWebhookUrl: 'https://personal-crm-outreach-k9nr.vercel.app/api/leads',
    githubRepo: 'tauhidadslab07/personal-crm-outreach',
    githubBranch: 'main',
    targets: [],
  });

  const huntedStore = readJsonSafe(HUNTED_FILE, {
    version: '1.0.0',
    lastUpdatedAt: null,
    totalHunted: 0,
    leads: [],
  });

  const outreachState = readJsonSafe(STATE_FILE, {
    version: '1.0.0',
    lastRunAt: null,
    dailyQuota: { date: null, newLeadsSent: 0, followUpsSent: 0 },
    stats: { totalSent: 0, totalSeen: 0, totalReplied: 0, totalSyncedToCrm: 0 },
    history: [],
  });

  console.log('\n=============================================================');
  console.log('   NEXUS CRM - 24/7 LEAD HUNTER & OUTREACH SYNC ENGINE      ');
  console.log('=============================================================');
  console.log(`🔗 Webhook URL : ${config.crmWebhookUrl}`);
  console.log(`📦 GitHub Repo : ${config.githubRepo} (${config.githubBranch})`);
  console.log(`📁 Stored Leads: ${huntedStore.leads.length} in hunted_leads.json`);

  const existingPhones = new Set(huntedStore.leads.map((l) => normalizePhoneDigits(l.phone)));
  const existingEmails = new Set(huntedStore.leads.map((l) => (l.email || '').trim().toLowerCase()).filter(Boolean));
  const existingDomains = new Set(huntedStore.leads.map((l) => extractCleanDomain(l.website)).filter(Boolean));
  const dailyLimit = customLimit || config.dailyCollectLimit || 10;
  const requireAds = Boolean(config.requireGoogleAdsActive);
  const adsRegion = config.adsTransparencyRegion || 'AE';
  const dateBD = getBDDateISO();
  const alreadyCollectedToday = huntedStore.leads.filter((l) => l.huntedDateBD === dateBD).length;
  const remainingQuotaToday = Math.max(0, dailyLimit - alreadyCollectedToday);
  const newlyCollectedLeads = [];

  if (!isSyncOnly && !isDryRun && !customQuery && remainingQuotaToday <= 0) {
    console.log(`\n✅ Already collected ${alreadyCollectedToday}/${dailyLimit} leads for ${dateBD}. Skipping duplicate run (0 API credits used).`);
    return;
  }

  // Step 1: Hunt new leads unless --sync-only or --dry-run
  if (!isSyncOnly && !isDryRun) {
    const effectiveLimit = customQuery ? dailyLimit : remainingQuotaToday;
    const targets = customQuery
      ? [{ query: customQuery, niche: customNiche || 'Car Coating Service', maxLeadsPerRun: requireAds ? 30 : effectiveLimit }]
      : config.targets || [];

    // Open single browser for Google Ads Transparency verification if enabled
    let adsBrowser = null;
    let adsPage = null;
    if (requireAds) {
      console.log(`🔎 Google Ads Transparency verification ENABLED (Region: ${adsRegion})`);
      adsBrowser = await chromium.launch({
        headless,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled'],
      });
      const adsCtx = await adsBrowser.newContext({ viewport: { width: 1280, height: 850 }, locale: 'en-US' });
      adsPage = await adsCtx.newPage();
    }

    try {
      for (const target of targets) {
        if (newlyCollectedLeads.length >= effectiveLimit) break;

        const sourceType = target.sourceType || 'google_maps';
        const remaining = effectiveLimit - newlyCollectedLeads.length;
        const scopedTarget = {
          ...target,
          maxLeadsPerRun: requireAds ? target.maxLeadsPerRun || 30 : Math.min(target.maxLeadsPerRun || effectiveLimit, remaining),
        };

        let found = [];
        if (sourceType === 'yellowpages_uae') {
          found = await huntYellowPagesUaeLeads(scopedTarget, headless);
        } else if (process.env.SERPER_API_KEY) {
          found = await huntSerperMapsLeads(scopedTarget);
          if (found.length === 0) {
            found = await huntGoogleMapsLeads(scopedTarget, headless);
          }
        } else {
          found = await huntGoogleMapsLeads(scopedTarget, headless);
        }

        for (const lead of found) {
          if (newlyCollectedLeads.length >= effectiveLimit) break;

          const digits = normalizePhoneDigits(lead.phone);
          const emailNorm = (lead.email || '').trim().toLowerCase();
          const domainNorm = extractCleanDomain(lead.website);
          if (!digits || digits.length < 8 || existingPhones.has(digits)) continue;
          if (emailNorm && existingEmails.has(emailNorm)) continue;
          if (domainNorm && existingDomains.has(domainNorm)) continue;

          // Option A: Verify active Google Ads in Google Ads Transparency Center
          const targetAdsRegion = target.region || adsRegion;
          if (requireAds && adsPage) {
            if (!lead.website) {
              console.log(`   ⏩ Skipped ${lead.name} (No website for Google Ads Transparency check)`);
              continue;
            }
            const adsCheck = await checkGoogleAdsTransparency(adsPage, lead, targetAdsRegion);
            if (!adsCheck.isActive) {
              console.log(`   ⏩ Skipped ${lead.name} (No active Google Ads found in ${targetAdsRegion})`);
              continue;
            }
            lead.googleAdsActive = true;
            lead.notes = `${lead.notes ? lead.notes + ' | ' : ''}Google Ads: Active (${adsCheck.transparencyUrl})`;
            console.log(`   🎯 QUALIFIED (Active Google Ads!): ${lead.name}`);
          }

          if (lead.website) {
            await enrichLeadFromWebsite(lead);
            if (adsPage) {
              await auditWebsiteForGoogleAds(adsPage, lead, target.query);
            }
          }

          lead.huntedDateBD = dateBD;
          existingPhones.add(digits);
          huntedStore.leads.push(lead);
          newlyCollectedLeads.push(lead);
        }
      }
    } finally {
      if (adsBrowser) await adsBrowser.close();
    }

    huntedStore.totalHunted = huntedStore.leads.length;
    huntedStore.lastUpdatedAt = new Date().toISOString();
    huntedStore.lastRunDateBD = dateBD;
    huntedStore.lastRunCollected = newlyCollectedLeads.length;
    huntedStore.lastRunTarget = dailyLimit;
    huntedStore.lastRunAlert =
      newlyCollectedLeads.length === 0
        ? `🚨 আজকের অটো-হান্টে কোনো নতুন লিড পাওয়া যায়নি (0/${dailyLimit})! নতুন শহর বা নিশ যোগ করুন।`
        : newlyCollectedLeads.length < dailyLimit
          ? `⚠️ আজকে ${dailyLimit}টির মধ্যে মাত্র ${newlyCollectedLeads.length}টি নতুন লিড পাওয়া গেছে! ব্যাকআপ শহর/নিশ যোগ করার সময় হয়েছে।`
          : null;
    writeJsonSafe(HUNTED_FILE, huntedStore);
    console.log(`\n📥 Newly hunted & qualified: ${newlyCollectedLeads.length}/${dailyLimit} lead(s).`);

    outreachState.history.unshift({
      timestamp: new Date().toISOString(),
      date: dateBD,
      action: 'HUNT_CYCLE',
      count: newlyCollectedLeads.length,
      status: 'SUCCESS',
      details: `Collected ${newlyCollectedLeads.length} Google Ads-verified lead(s) (target ${dailyLimit}/day)`,
      leadNames: newlyCollectedLeads.map((l) => l.name),
    });
  }

  // Step 2: Sync unsynced leads to CRM Webhook
  const unsyncedLeads = huntedStore.leads.filter((l) => !l.syncedToCrm);

  if (isDryRun) {
    console.log(`\n🔍 [DRY-RUN] Unsynced leads queued for Webhook POST: ${unsyncedLeads.length}`);
    if (unsyncedLeads.length > 0) {
      console.log('   Sample Webhook Payload:', JSON.stringify({
        name: unsyncedLeads[0].name,
        company: unsyncedLeads[0].company,
        phone: unsyncedLeads[0].phone,
        website: unsyncedLeads[0].website,
        email: unsyncedLeads[0].email,
        niche: unsyncedLeads[0].niche,
        notes: unsyncedLeads[0].notes,
        source: unsyncedLeads[0].source,
      }, null, 2));
    }
    console.log('✓ Dry-run completed cleanly.');
    return;
  }

  let syncedCountNow = 0;

  if (unsyncedLeads.length > 0 && config.crmWebhookUrl) {
    try {
      const { syncedCount } = await postToCrmWebhook(config.crmWebhookUrl, unsyncedLeads);
      syncedCountNow = syncedCount;
      const now = new Date().toISOString();
      for (const l of unsyncedLeads) {
        l.syncedToCrm = true;
        l.syncedAt = now;
      }
      huntedStore.lastUpdatedAt = now;
      writeJsonSafe(HUNTED_FILE, huntedStore);

      outreachState.stats.totalSyncedToCrm = (outreachState.stats.totalSyncedToCrm || 0) + syncedCount;
      outreachState.history.unshift({
        timestamp: now,
        date: dateBD,
        action: 'WEBHOOK_SYNC',
        count: syncedCount,
        status: 'SUCCESS',
        details: `Auto-uploaded ${syncedCount} lead(s) to Nexus CRM Leads Pool`,
      });
      outreachState.history = outreachState.history.slice(0, 200);
    } catch (err) {
      console.error(`❌ Webhook sync failed: ${err.message}`);
      outreachState.history.unshift({
        timestamp: new Date().toISOString(),
        date: dateBD,
        action: 'WEBHOOK_SYNC',
        count: unsyncedLeads.length,
        status: 'FAILED',
        error: err.message,
      });
    }
  }

  // Send 9 AM Telegram report
  if (!isSyncOnly) {
    try {
      const tgResult = await sendTelegramReport({
        collectedLeads: newlyCollectedLeads,
        syncedCount: syncedCountNow,
        totalStored: huntedStore.leads.length,
        dateBD,
      });
      if (tgResult.sent) {
        outreachState.history.unshift({
          timestamp: new Date().toISOString(),
          date: dateBD,
          action: 'TELEGRAM_REPORT',
          count: newlyCollectedLeads.length,
          status: 'SUCCESS',
          details: `Sent 9 AM Telegram notification (${newlyCollectedLeads.length} leads)`,
        });
      }
    } catch (err) {
      console.error(`❌ Telegram report failed: ${err.message}`);
      outreachState.history.unshift({
        timestamp: new Date().toISOString(),
        date: dateBD,
        action: 'TELEGRAM_REPORT',
        count: 0,
        status: 'FAILED',
        error: err.message,
      });
    }
  }

  outreachState.history = outreachState.history.slice(0, 200);
  // Update outreach_state.json timestamp
  outreachState.lastRunAt = new Date().toISOString();
  writeJsonSafe(STATE_FILE, outreachState);

  // Step 3: Push JSON logs to GitHub if GITHUB_TOKEN is provided
  const githubToken = process.env.GITHUB_TOKEN;
  if (!skipGitHub && githubToken && config.githubRepo) {
    try {
      await pushFileToGitHub({
        repo: config.githubRepo,
        branch: config.githubBranch || 'main',
        filePathInRepo: 'hunted_leads.json',
        contentObj: huntedStore,
        token: githubToken,
      });
      await pushFileToGitHub({
        repo: config.githubRepo,
        branch: config.githubBranch || 'main',
        filePathInRepo: 'outreach_state.json',
        contentObj: outreachState,
        token: githubToken,
      });
    } catch (err) {
      console.error(`❌ GitHub sync error: ${err.message}`);
    }
  } else if (!skipGitHub && !githubToken) {
    console.log('ℹ️ GITHUB_TOKEN not set — JSON logs saved locally (hunted_leads.json & outreach_state.json).');
  }

  console.log('\n✅ Cycle complete!\n');
}

// ----------------------------------------------------------------------------
// Entrypoint
// ----------------------------------------------------------------------------
async function main() {
  const args = process.argv.slice(2);
  const getArgVal = (prefix) => {
    const found = args.find((a) => a.startsWith(prefix));
    return found ? found.slice(prefix.length) : null;
  };

  const options = {
    isDryRun: args.includes('--dry-run') || args.includes('-d'),
    isSyncOnly: args.includes('--sync-only'),
    skipGitHub: args.includes('--skip-github'),
    isDaemon: args.includes('--daemon'),
    headless: !args.includes('--show'),
    customQuery: getArgVal('--query='),
    customNiche: getArgVal('--niche='),
    customLimit: parseInt(getArgVal('--limit=') || '10', 10),
  };

  if (options.isDaemon) {
    const config = readJsonSafe(CONFIG_FILE, { daemonIntervalMinutes: 360 });
    const intervalMs = (config.daemonIntervalMinutes || 360) * 60 * 1000;
    console.log(`🔁 Starting 24/7 Daemon mode (Interval: ${config.daemonIntervalMinutes || 360} minutes)...`);

    while (true) {
      try {
        await runCycle(options);
      } catch (err) {
        console.error('Daemon cycle error:', err);
      }
      console.log(`💤 Sleeping ${config.daemonIntervalMinutes || 360} minutes until next 24/7 hunt cycle...`);
      await sleep(intervalMs);
    }
  } else {
    await runCycle(options);
  }
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
