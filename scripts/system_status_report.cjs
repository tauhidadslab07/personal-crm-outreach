/**
 * Nexus CRM — Unified System Health & Daily Operations Reporter
 * Usage: node scripts/system_status_report.cjs  (or: npm run report)
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

function getBDDateISO(date = new Date()) {
  const bdMs = date.getTime() + 6 * 60 * 60 * 1000;
  return new Date(bdMs).toISOString().slice(0, 10);
}

function readJsonSafe(filePath, fallback) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }
  } catch {}
  return fallback;
}

function loadEnvKeys() {
  const envPath = path.join(ROOT, '.env.local');
  const keys = {};
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
    for (const line of lines) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const idx = t.indexOf('=');
      if (idx > 0) {
        keys[t.slice(0, idx).trim()] = Boolean(t.slice(idx + 1).trim());
      }
    }
  }
  return keys;
}

async function fetchSocialStatus(todayBD) {
  const apiUrl =
    'https://api.github.com/repos/tauhidadslab07/Social-Media-Automation/contents/published_state.json';
  const rawUrl =
    'https://raw.githubusercontent.com/tauhidadslab07/Social-Media-Automation/master/published_state.json';

  let data = null;
  let source = 'none';

  try {
    const res = await fetch(apiUrl, {
      headers: { Accept: 'application/vnd.github.raw+json', 'User-Agent': 'Nexus-CRM-Reporter' },
    });
    if (res.ok) {
      data = await res.json();
      source = 'github_api';
    }
  } catch {}

  if (!data) {
    try {
      const res = await fetch(rawUrl);
      if (res.ok) {
        data = await res.json();
        source = 'github_raw';
      }
    } catch {}
  }

  const history = Array.isArray(data?.history) ? data.history : [];
  const todayItems = history.filter((h) => h.date === todayBD && h.status === 'PUBLISHED');

  const slots = {
    facebook_ads: todayItems.some((h) => h.slot === 'facebook_ads'),
    google_ads: todayItems.some((h) => h.slot === 'google_ads'),
    server_side: todayItems.some((h) => h.slot === 'server_side'),
  };

  return {
    reachable: Boolean(data),
    source,
    paused: Boolean(data?.paused),
    currentDay: data?.current_day || null,
    todayPublishedCount: todayItems.length,
    slots,
  };
}

async function main() {
  const todayBD = getBDDateISO();
  const envKeys = loadEnvKeys();

  const hunted = readJsonSafe(path.join(ROOT, 'hunted_leads.json'), { leads: [] });
  const huntedLeads = Array.isArray(hunted.leads) ? hunted.leads : [];
  const huntedToday = huntedLeads.filter((l) => (l.huntedDateBD || l.huntedAt || '').startsWith(todayBD));

  const crmDb = readJsonSafe(path.join(ROOT, 'crm_database.json'), { data: { leads: [], stages: [] } });
  const crmLeads = Array.isArray(crmDb?.data?.leads) ? crmDb.data.leads : [];
  const crmStages = Array.isArray(crmDb?.data?.stages) ? crmDb.data.stages : [];

  const outreachState = readJsonSafe(path.join(ROOT, 'outreach_state.json'), { stats: {}, history: [] });

  const allLeads = [...huntedLeads, ...crmLeads];
  const withEmail = allLeads.filter((l) => Boolean(l.email && String(l.email).trim())).length;
  const withWhatsapp = allLeads.filter((l) => Boolean(l.whatsappNumber || l.phone || l.phoneRaw)).length;
  const withShortReport = allLeads.filter((l) => Boolean(l.shortReport && String(l.shortReport).trim())).length;

  const sentToday = crmStages.filter((s) => s.isSent && s.sentDate && s.sentDate.startsWith(todayBD)).length;
  const pendingDue = crmStages.filter((s) => !s.isSent && s.scheduledDate && s.scheduledDate <= todayBD).length;

  const requiredRoutes = [
    'src/app/api/ai/route.ts',
    'src/app/api/leads/route.ts',
    'src/app/api/hunter-sync/route.ts',
    'src/app/api/social-posts/sync/route.ts',
    'src/app/api/telegram/route.ts',
  ];
  const routesStatus = {};
  for (const r of requiredRoutes) {
    routesStatus[r] = fs.existsSync(path.join(ROOT, r));
  }

  const social = await fetchSocialStatus(todayBD);

  const report = {
    generatedAtBD: todayBD,
    systemHealth: {
      envKeys: {
        GEMINI_API_KEY: Boolean(envKeys.GEMINI_API_KEY),
        SERPER_API_KEY: Boolean(envKeys.SERPER_API_KEY),
        NEXT_PUBLIC_SUPABASE_URL: Boolean(envKeys.NEXT_PUBLIC_SUPABASE_URL),
        NEXT_PUBLIC_SUPABASE_ANON_KEY: Boolean(envKeys.NEXT_PUBLIC_SUPABASE_ANON_KEY),
      },
      apiRoutesOk: Object.values(routesStatus).every(Boolean),
      routesStatus,
    },
    socialMedia: social,
    leadCollection: {
      huntedTotal: huntedLeads.length,
      huntedToday: huntedToday.length,
      crmLocalTotal: crmLeads.length,
      withWhatsapp,
      withEmail,
      withShortReport,
    },
    outreach: {
      sentTodayLocal: sentToday,
      pendingDueLocal: pendingDue,
      cloudOutreachStats: outreachState.stats || {},
    },
  };

  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error('Report error:', err);
  process.exit(1);
});
