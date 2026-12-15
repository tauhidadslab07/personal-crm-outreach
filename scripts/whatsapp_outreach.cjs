/**
 * ============================================================================
 * Nexus CRM - WhatsApp Cadence Auto-Advancing Outreach Engine
 * ============================================================================
 * - Reads directly from crm_database.json (or leads_queue.csv)
 * - Identifies due Follow-ups (FU 1, FU 2, FU 3, FU 4, FU 5) automatically
 * - Picks safe batch of new leads (Stage 0: 3 to 10 per day)
 * - Automatically advances stage numbers (0 -> 1 -> 2 -> 3 -> 4 -> 5 -> Completed)
 * - Automatically calculates and schedules next follow-up dates (+2d, +4d, +5d, +6d, +7d)
 * - Anti-spam delays (3-6 minutes per message + 5-8 min coffee break every 3 messages)
 * - Saves updated state back to crm_database.json after every single message
 * ============================================================================
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// ----------------------------------------------------------------------------
// Configuration Defaults
// ----------------------------------------------------------------------------
const CONFIG = {
  crmDbFile: path.join(__dirname, '..', 'crm_database.json'),
  queueFileCsv: path.join(__dirname, '..', 'leads_queue.csv'),
  sessionDir: path.join(__dirname, '..', '.whatsapp_session'),
  historyLogFile: path.join(__dirname, '..', 'outreach_history.log'),

  // Anti-Spam Delays
  minDelaySec: 180,       // 3 minutes
  maxDelaySec: 360,       // 6 minutes
  breakAfterCount: 3,     // Coffee break every 3 messages
  breakDurationMin: 5,    // 5 minutes
  breakDurationMax: 8,    // 8 minutes
  defaultNewLeadsPerDay: 3, // Safe ramp-up start (3 new leads)
  maxNewLeadsPerDay: 10,  // Hard daily ceiling
};

// Interval schedule (Days after previous message)
const CADENCE_INTERVAL_DAYS = {
  0: 2, // Stage 0 -> FU 1 in +2 days (Day 3)
  1: 4, // Stage 1 -> FU 2 in +4 days (Day 7)
  2: 5, // Stage 2 -> FU 3 in +5 days (Day 12)
  3: 6, // Stage 3 -> FU 4 in +6 days (Day 18)
  4: 7, // Stage 4 -> FU 5 (Breakup) in +7 days (Day 25)
};

const STAGE_TITLES = {
  0: 'Initial Outreach',
  1: 'Follow-up 1',
  2: 'Follow-up 2',
  3: 'Follow-up 3',
  4: 'Follow-up 4',
  5: 'Follow-up 5 (Breakup)',
};

// ----------------------------------------------------------------------------
// Date Helpers
// ----------------------------------------------------------------------------
function getTodayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDaysISO(dateStr, days) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ----------------------------------------------------------------------------
// Bangla B2B Outreach Templates
// ----------------------------------------------------------------------------
const GREETINGS = [
  'আসসালামুয়ালাইকুম!',
  'আসসালামু আলাইকুম, আশা করি ভালো আছেন।',
  'আসসালামুয়ালাইকুম ভাইয়া,',
  'আসসালামু আলাইকুম! কেমন আছেন?',
];

function getRandomGreeting() {
  return GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
}

const TEMPLATES = {
  0: (lead) => {
    const greeting = getRandomGreeting();
    const company = lead.company || lead.name || 'আপনাদের এজেন্সি';
    return `${greeting}

${company}-এর রিসেন্ট কিছু ওয়েব প্রজেক্ট দেখলাম ডিজাইন ও ওয়েবসাইট স্পীড সত্যিই চমৎকার।

একটি B2B পার্টনারশিপের জন্য নক দেওয়া—আপনাদের ক্লায়েন্টদের ওয়েবসাইট ডেলিভারির পর অ্যাড ট্র্যাকিংয়ের জন্য কি কোনো ডেডিকেটেড ট্র্যাকিং টিম আছে?

আমি বিভিন্ন ওয়েব এজেন্সির সাথে অন-ডিমান্ড ট্র্যাকিং পার্টনার (White-label) হিসেবে কাজ করি। আপনাদের ক্লায়েন্টদের সম্পূর্ণ Server-Side Tracking (Meta CAPI, GA4) সেটআপ আমরা হ্যান্ডেল করব আপনাদের এজেন্সির নামেই। আর প্রতিটি প্রজেক্টের টোটাল অর্ডারের ১০% ফ্ল্যাট রেভিনিউ শেয়ার সরাসরি ${company}-এর প্রফিট থাকবে।

কোনো বাড়তি টিম হায়ার না করেই এজেন্সির সার্ভিস ভ্যালু বাড়ানোর এই মডেলটি কি এক্সপ্লোর করা যায় ভাইয়া?`;
  },

  1: (lead) => {
    const greeting = getRandomGreeting();
    const company = lead.company || lead.name || 'আপনাদের এজেন্সি';
    return `${greeting}

এই B2B পার্টনারশিপের বড় সুবিধা হলো—${company}-এর কোনো ইন-হাউস রিসোর্স বা ডেভেলপারদের সময় নষ্ট হবে না।

আপনারা জাস্ট আপনাদের ওয়েব প্যাকেজে 'Complete Tracking for Ads Setup' অ্যাড করবেন। টেকনিক্যাল পুরো ডেলিভারি আমার, আর প্রতিটি অর্ডারের ১০% প্রফিট সরাসরি এজেন্সির একাউন্টে।

এই মাসে কি এমন কোনো ক্লায়েন্টের প্রজেক্ট আছে যেখানে এটি দিয়ে টেস্ট রান করা যায়?`;
  },

  2: (lead) => {
    const greeting = getRandomGreeting();
    const company = lead.company || lead.name || 'আপনাদের প্রতিষ্ঠান';
    return `${greeting}

এজেন্সির ক্ষেত্রে ব্র্যান্ড রেপুটেশন সবচেয়ে গুরুত্বপূর্ণ, তাই ছোট্ট একটি নিশ্চয়তা—

১. পুরো ডেলিভারি হবে ১০০% White-Label (ক্লায়েন্ট জানবে এটি ${company}-এর নিজস্ব ইন-হাউস স্পেশালিস্টের কাজ)।
২. ক্লাউড সার্ভার ও GTM দিয়ে সেটআপ করায় সাইটের স্পিড ১ মিলিসেকেন্ডও ড্রপ করবে না।

এতে ক্লায়েন্টের বিজ্ঞাপন নির্ভুল ট্র্যাক হবে এবং ${company}-এর প্রতি তাদের লয়্যালটি বাড়বে। সাথে এজেন্সির ১০% নিশ্চিত রেভিনিউ তো থাকছেই।

ফ্রি থাকলে জানাবেন প্লিজ!`;
  },

  3: (lead) => {
    const greeting = getRandomGreeting();
    const company = lead.company || lead.name || 'আপনাদের এজেন্সি';
    return `${greeting}

নতুন কোনো পার্টনারের সাথে এজেন্সির সুনাম ঝুঁকিতে না ফেলাটাই বুদ্ধিমানের কাজ। তাই ${company}-এর জন্য একটি ১০০% ঝুঁকিমুক্ত অফার—

আপনাদের যেকোনো ১টি ক্লায়েন্টের প্রজেক্টে আমাদের ব্যাকএন্ড সাপোর্ট টেস্ট করে দেখুন। কাজ আপনাদের টিম কোয়ালিটি-চেক করবে, ক্লায়েন্ট শতভাগ স্যাটিসফাইড হবে—তারপর পেমেন্ট ও ১০% শেয়ারের হিসাব। কোনো অ্যাডভান্স পেমেন্ট ছাড়াই।

এই মাসে কি এমন কোনো সাইট লাইভ হচ্ছে?`;
  },

  4: (lead) => {
    const greeting = getRandomGreeting();
    const company = lead.company || lead.name || 'আপনাদের এজেন্সি';
    return `${greeting}

${company}-এর কোনো ক্লায়েন্টের জন্য যদি অন-ডিমান্ড সার্ভার ট্র্যাকিং সাপোর্ট এর প্রয়োজন হয়, আমাকে জাস্ট একটি টেক্সট দিয়ে রাখবেন।

আমরা সবসময় রেডি আছি!`;
  },

  5: (lead) => {
    const greeting = getRandomGreeting();
    const company = lead.company || lead.name || 'আপনাদের এজেন্সি';
    return `${greeting}

রেসপন্স না পাওয়ায় বুঝতে পারছি এজেন্সির ক্লায়েন্ট ও টিম ম্যানেজমেন্ট নিয়ে বেশ ব্যস্ত আছেন।

আমি আর ইনবক্সে ডিস্টার্ব করব না। আপনাদের নাম্বারটি সেভ রাখলাম। ভবিষ্যতে কখনো জটিল ট্র্যাকিং সমস্যা বা ইন-হাউস টিমের ওভারফ্লো সাপোর্টে একজন ট্র্যাকিং পার্টনার লাগলে নির্দ্বিধায় নক দিতে পারেন।

আপনার ও ${company}-এর উত্তরোত্তর সাফল্যের জন্য অনেক শুভকামনা!`;
  },
};

// ----------------------------------------------------------------------------
// English Dubai Car Coating & PPF Follow-up Templates
// ----------------------------------------------------------------------------
function cleanGreetingName(rawName) {
  const base = (rawName || 'Team').split(/\s*[|–—-]\s*/)[0].trim();
  if (!base || base.toLowerCase() === 'team') return 'Team';
  return `${base} Team`;
}

const CAR_COATING_TEMPLATES = {
  0: (lead) => {
    const name = cleanGreetingName(lead.name || lead.company);
    return `Hey ${name}, just came across your ceramic coating reel on IG — seriously clean work!\n\nLove the attention to detail on the finish.`;
  },
  1: (lead) => {
    const name = cleanGreetingName(lead.name || lead.company);
    const auditHint =
      lead.adsAudit && !lead.adsAudit.isFastUnder3s && lead.adsAudit.loadTimeSec
        ? `Saw your mobile page takes ${lead.adsAudit.loadTimeSec}s to load & clicks go straight to the homepage instead of a dedicated Ceramic/PPF quote flow (in Dubai that usually wastes 30–40% of ad spend).`
        : `Saw that clicks go straight to your homepage instead of a dedicated Ceramic/PPF quote flow (in Dubai that usually wastes 30–40% of ad spend).`;
    return `Hey ${name}, quick follow-up — noticed your Google Ad while researching Dubai detailing studios today.\n\n${auditHint}`;
  },
  2: (lead) => {
    const name = cleanGreetingName(lead.name || lead.company);
    return `Hey ${name}, quick question on those Google Ads — are those clicks converting into actual Ceramic/PPF bookings, or mostly price-shoppers right now?`;
  },
  3: (lead) => {
    const name = cleanGreetingName(lead.name || lead.company);
    return `Hey ${name}, I spent 60 seconds reviewing your ad landing flow and recorded a quick 90-sec breakdown showing the exact 2 tweaks we use for detailing studios to cut wasted Dubai ad spend by 30%+ (mobile speed + PPF/Coating quote flow).\n\nMind if I send the video over?`;
  },
  4: (lead) => {
    const biz = cleanGreetingName(lead.company || lead.name).replace(/\s+Team$/, '') || 'your studio';
    return `No worries if you're busy or not big on video links!\n\nBasically, sending ad clicks to a simple 'Get Ceramic/PPF Quote on WhatsApp' page with proper conversion tracking usually cuts wasted ad spend in Dubai by 30%+.\n\nHappy to map out the exact setup for ${biz} on a quick 10-min call for free — just let me know if you'd like to see it!`;
  },
  5: (lead) => {
    const name = cleanGreetingName(lead.name || lead.company);
    const biz = cleanGreetingName(lead.company || lead.name).replace(/\s+Team$/, '') || 'your studio';
    return `Hey ${name}, I won't take up any more of your time!\n\nBefore I go, I put together a complete A-to-Z playlist on how to set up and run Google Ads profitably for detailing studios — happy to drop the link anytime if you'd like it.\n\nWishing ${biz} a massive month ahead and lots more luxury builds! 🙏`;
  },
};

function getMessageForLead(lead, stageNumber) {
  const phone = cleanPhone(lead.phoneSanitized || lead.phoneRaw || '');
  const isDubaiOrCarCoating =
    (lead.niche && lead.niche.toLowerCase().includes('coating')) ||
    lead.isoCode === 'AE' ||
    phone.startsWith('971');
  const pool = isDubaiOrCarCoating ? CAR_COATING_TEMPLATES : TEMPLATES;
  const fn = pool[stageNumber] || pool[0];
  return fn(lead);
}

// ----------------------------------------------------------------------------
// Engagement Scanner (Blue Ticks / Seen & Reply Detection)
// ----------------------------------------------------------------------------
async function scanEngagement(crm, page) {
  console.log('🔍 Scanning WhatsApp chat list for Seen (Blue Ticks) & Replies...');
  try {
    await page.waitForSelector('#pane-side', { timeout: 15000 });
    await sleep(2500);

    // Load hunted_leads.json as fallback lookup if crm_database.json is empty
    const huntedFile = path.join(__dirname, '..', 'hunted_leads.json');
    let huntedLeads = [];
    if (fs.existsSync(huntedFile)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(huntedFile, 'utf-8').replace(/^\uFEFF/, ''));
        huntedLeads = Array.isArray(parsed?.leads) ? parsed.leads : [];
      } catch {}
    }

    // Scroll #pane-side to capture recent + yesterday's chats (up to ~50 chats)
    const chatMap = new Map();
    for (let s = 0; s < 5; s++) {
      const batch = await page.evaluate(() => {
        const results = [];
        const chatRows = document.querySelectorAll(
          '#pane-side div[role="listitem"], #pane-side div[role="row"], #pane-side div[tabindex="-1"]'
        );

        chatRows.forEach((row) => {
          const textContent = row.innerText || '';
          const lines = textContent.split('\n').map((t) => t.trim()).filter(Boolean);
          if (lines.length === 0) return;

          const title = lines[0];
          if (!title) return;

          const preview = lines.slice(1).join(' | ').slice(0, 80);

          const blueAck = row.querySelector(
            'span[data-icon="msg-dblcheck-ack"], span[data-icon="status-dblcheck-ack"], span[aria-label*="Read"], span[aria-label*="read"]'
          );
          const dblCheck = row.querySelector('span[data-icon="msg-dblcheck"]');

          let isBlue = !!blueAck;
          if (!isBlue && dblCheck) {
            const svg = dblCheck.querySelector('svg');
            if (svg) {
              const color = (window.getComputedStyle(svg).color || '').toLowerCase();
              const html = svg.outerHTML.toLowerCase();
              if (
                color.includes('83, 189, 235') ||
                color.includes('53bdeb') ||
                color.includes('34b7f1') ||
                html.includes('53bdeb') ||
                html.includes('34b7f1')
              ) {
                isBlue = true;
              }
            }
          }

          const unreadBadge = row.querySelector(
            'span[data-icon="unread-count"], span[aria-label*="unread"], span[aria-label*="Unread"]'
          );
          const hasUnread = !!unreadBadge;

          const anyCheck = row.querySelector(
            'span[data-icon="msg-check"], span[data-icon="msg-dblcheck"], span[data-icon="msg-dblcheck-ack"], span[data-icon="status-check"], span[data-icon="status-dblcheck"], span[data-icon="status-dblcheck-ack"]'
          );
          const hasOutgoingCheck = !!anyCheck || isBlue;

          results.push({
            title,
            preview,
            isSeen: isBlue,
            hasReply: hasUnread,
            hasOutgoingCheck,
          });
        });
        return results;
      });

      for (const item of batch) {
        if (!chatMap.has(item.title)) {
          chatMap.set(item.title, item);
        }
      }

      await page.evaluate(() => {
        const pane = document.querySelector('#pane-side');
        if (pane) pane.scrollBy(0, 480);
      });
      await sleep(900);
    }
    const chatStatuses = Array.from(chatMap.values());

    console.log(`📊 Scanned ${chatStatuses.length} visible WhatsApp chats:`);
    const seenChats = chatStatuses.filter((c) => c.isSeen);
    const unreadChats = chatStatuses.filter((c) => c.hasReply);
    const sentChats = chatStatuses.filter((c) => c.hasOutgoingCheck);
    console.log(
      `   📤 Outgoing Sent: ${sentChats.length} | 👀 Blue Tick (Seen): ${seenChats.length} | 💬 Unread/New Reply: ${unreadChats.length}`
    );

    if (unreadChats.length > 0) {
      console.log('   --- Unread / Replied Chats ---');
      unreadChats.slice(0, 10).forEach((c) => console.log(`   💬 ${c.title} -> ${c.preview}`));
    }
    if (seenChats.length > 0) {
      console.log('   --- Seen (Blue Tick) Chats ---');
      seenChats.slice(0, 10).forEach((c) => console.log(`   👀 ${c.title} -> ${c.preview}`));
    }

    let updatedCount = 0;
    const todayStr = getTodayISO();
    const yesterdayStr = addDaysISO(todayStr, -1);

    for (const res of chatStatuses) {
      const cleanTarget = res.title.replace(/[^\d]/g, '');
      const matchedLead = crm.leads.find((l) => {
        const p1 = cleanPhone(l.phoneSanitized || l.phoneRaw);
        const p2 = cleanPhone(l.whatsappNumber || '');
        return (
          (cleanTarget && cleanTarget.length >= 6 && (p1.includes(cleanTarget) || (p2 && p2.includes(cleanTarget)))) ||
          (l.name && res.title.toLowerCase().includes(l.name.toLowerCase()))
        );
      });

      if (matchedLead) {
        // Auto-advance Stage 0 -> FU 1 if WhatsApp shows an outgoing message was already sent manually
        if (matchedLead.currentStage === 0 && res.hasOutgoingCheck && !res.hasReply) {
          const isYesterday = res.preview.toLowerCase().includes('yesterday');
          const sentBaseDate = isYesterday ? yesterdayStr : todayStr;
          const fu1Date = addDaysISO(sentBaseDate, 2);

          let stg0 = crm.stages.find((s) => s.leadId === matchedLead.id && s.stageNumber === 0);
          if (stg0) {
            stg0.isSent = true;
            stg0.sentDate = stg0.sentDate || new Date().toISOString();
            if (res.isSeen) stg0.viewStatus = 'seen';
          }
          matchedLead.currentStage = 1;
          matchedLead.isQueuedForToday = false;
          matchedLead.updatedAt = todayStr;

          let stg1 = crm.stages.find((s) => s.leadId === matchedLead.id && s.stageNumber === 1);
          if (!stg1) {
            crm.stages.push({
              id: `stg-${matchedLead.id}-1`,
              leadId: matchedLead.id,
              stageNumber: 1,
              title: STAGE_TITLES[1],
              scheduledDate: fu1Date,
              isSent: false,
              viewStatus: 'unchecked',
            });
          } else if (!stg1.isSent) {
            stg1.scheduledDate = fu1Date;
          }
          console.log(`   📤 [AUTO-SYNCED SENT STAGE 0 -> FU 1] ${matchedLead.name} (${res.title}) | FU 1 scheduled: ${fu1Date}`);
          updatedCount++;
        }

        const currentStage = crm.stages.find(
          (s) => s.leadId === matchedLead.id && s.stageNumber === (matchedLead.currentStage > 0 ? matchedLead.currentStage - 1 : 0)
        );

        if (res.hasReply) {
          matchedLead.isCadencePaused = true;
          matchedLead.responseStatus = 'interested';
          if (currentStage) currentStage.viewStatus = 'replied';
          console.log(`   💬 [REPLIED DETECTED] ${matchedLead.name} replied! Cadence paused for 1-on-1 discussion.`);
          updatedCount++;
        } else if (res.isSeen && currentStage && currentStage.viewStatus !== 'seen') {
          currentStage.viewStatus = 'seen';
          console.log(`   👀 [BLUE TICK DETECTED] ${matchedLead.name} has SEEN your message! Elevated to Warm Lead.`);
          updatedCount++;
        }
      } else if (cleanTarget.length >= 6) {
        const matchedHunted = huntedLeads.find((h) => {
          const hp = cleanPhone(h.whatsappNumber || h.phone);
          return hp && hp.includes(cleanTarget);
        });
        if (matchedHunted && (res.hasReply || res.isSeen)) {
          console.log(
            `   📌 [HUNTED LEAD MATCH] ${matchedHunted.name} (${res.title}) -> ${res.hasReply ? 'REPLIED/UNREAD' : 'SEEN (Blue Tick)'}`
          );
        }
      }
    }

    if (updatedCount > 0) {
      crm.save();
      console.log(`✓ Updated engagement status for ${updatedCount} leads in crm_database.json!`);
    } else {
      console.log('✓ Chat scan complete.');
    }
  } catch (err) {
    console.warn(`⚠️ Engagement scan warning: ${err.message}`);
  }
}

function cleanPhone(raw) {
  if (!raw) return '';
  let cleaned = String(raw).replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+')) cleaned = cleaned.substring(1);
  if (cleaned.startsWith('01') && cleaned.length === 11) cleaned = '88' + cleaned;
  return cleaned;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function renderCountdown(seconds, label = 'Waiting before next message') {
  for (let s = seconds; s > 0; s--) {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    const timeFormatted = `${mins}m ${secs.toString().padStart(2, '0')}s`;
    process.stdout.write(`\r⏳ [Anti-Spam Safety] ${label}: ${timeFormatted} (${s}s) remaining...   `);
    await sleep(1000);
  }
  process.stdout.write(`\r✓ [Anti-Spam Safety] ${label} completed! Resuming...               \n`);
}

function appendHistoryLog(leadName, phone, stage, status, error = null) {
  const timestamp = new Date().toISOString();
  const line = `[${timestamp}] Stage:${stage} | ${leadName} (+${phone}) | Status:${status} ${error ? `| Error:${error}` : ''}\n`;
  try {
    fs.appendFileSync(CONFIG.historyLogFile, line, 'utf-8');
  } catch (err) {}
}

// ----------------------------------------------------------------------------
// Database Manager (CRM Data Sync)
// ----------------------------------------------------------------------------
class CRMDatabase {
  constructor(filePath) {
    this.filePath = filePath;
    this.rawJson = null;
    this.leads = [];
    this.stages = [];
  }

  load() {
    if (!fs.existsSync(this.filePath)) {
      return false;
    }
    const text = fs.readFileSync(this.filePath, 'utf-8').replace(/^\uFEFF/, '');
    this.rawJson = JSON.parse(text);
    this.leads = this.rawJson.data.leads || [];
    this.stages = this.rawJson.data.stages || [];
    return true;
  }

  save() {
    this.rawJson.data.leads = this.leads;
    this.rawJson.data.stages = this.stages;
    this.rawJson.exportedAt = new Date().toISOString();
    fs.writeFileSync(this.filePath, JSON.stringify(this.rawJson, null, 2), 'utf-8');
  }

  getTodayQueue(newLeadTarget = CONFIG.defaultNewLeadsPerDay) {
    const today = getTodayISO();
    const activeLeads = this.leads.filter((l) => l.killSwitchStatus === 'active' && !l.isCadencePaused);
    const leadMap = new Map(activeLeads.map((l) => [l.id, l]));

    // 1. Find Due Follow-ups (Stage 1 to 5)
    // Any stage scheduled on or before today that has not been sent
    const dueFollowUps = [];
    for (const stg of this.stages) {
      if (!stg.isSent && stg.stageNumber > 0 && stg.scheduledDate) {
        if (stg.scheduledDate <= today) {
          const lead = leadMap.get(stg.leadId);
          if (lead) {
            dueFollowUps.push({
              lead,
              stage: stg,
              stageNumber: stg.stageNumber,
              type: 'followup',
            });
          }
        }
      }
    }

    // 2. Find Fresh Stage 0 Leads
    const targetNew = Math.min(newLeadTarget, CONFIG.maxNewLeadsPerDay);
    const stage0Leads = [];
    for (const lead of activeLeads) {
      if (lead.currentStage === 0) {
        // Check if stage 0 was already sent
        const stg0 = this.stages.find((s) => s.leadId === lead.id && s.stageNumber === 0);
        if (!stg0 || !stg0.isSent) {
          stage0Leads.push({
            lead,
            stage: stg0 || null,
            stageNumber: 0,
            type: 'initial',
          });
          if (stage0Leads.length >= targetNew) break;
        }
      }
    }

    // Combined queue: Follow-ups have top priority, then fresh Stage 0 leads
    return [...dueFollowUps, ...stage0Leads];
  }

  advanceStage(leadId, currentStageNumber) {
    const today = getTodayISO();
    const now = new Date().toISOString();
    const lead = this.leads.find((l) => l.id === leadId);
    if (!lead) return;

    // 1. Mark current stage as sent
    let stageRecord = this.stages.find((s) => s.leadId === leadId && s.stageNumber === currentStageNumber);
    if (stageRecord) {
      stageRecord.isSent = true;
      stageRecord.sentDate = now;
      stageRecord.viewStatus = 'seen';
    } else {
      stageRecord = {
        id: `stg-${leadId}-${currentStageNumber}`,
        leadId,
        stageNumber: currentStageNumber,
        title: STAGE_TITLES[currentStageNumber] || `Stage ${currentStageNumber}`,
        scheduledDate: today,
        isSent: true,
        sentDate: now,
        viewStatus: 'seen',
      };
      this.stages.push(stageRecord);
    }

    // 2. Advance to next stage or complete
    if (currentStageNumber < 5) {
      const nextStageNum = currentStageNumber + 1;
      const intervalDays = CADENCE_INTERVAL_DAYS[currentStageNumber] || 2;
      const nextDate = addDaysISO(today, intervalDays);

      lead.currentStage = nextStageNum;
      lead.updatedAt = today;

      // Create or update next stage schedule
      let nextStageRecord = this.stages.find((s) => s.leadId === leadId && s.stageNumber === nextStageNum);
      if (nextStageRecord) {
        nextStageRecord.scheduledDate = nextDate;
        nextStageRecord.isSent = false;
      } else {
        nextStageRecord = {
          id: `stg-${leadId}-${nextStageNum}`,
          leadId,
          stageNumber: nextStageNum,
          title: STAGE_TITLES[nextStageNum],
          scheduledDate: nextDate,
          isSent: false,
          viewStatus: 'unchecked',
        };
        this.stages.push(nextStageRecord);
      }

      console.log(`   ➡️ Advanced: ${lead.name} -> Stage ${nextStageNum} (${STAGE_TITLES[nextStageNum]}), Scheduled for: ${nextDate} (+${intervalDays}d)`);
    } else {
      // Stage 5 completed (Breakup)
      lead.killSwitchStatus = 'completed';
      lead.updatedAt = today;
      console.log(`   🏁 Completed: ${lead.name} reached end of 5-stage cadence!`);
    }

    // 3. Immediately save to disk
    this.save();
  }
}

// ----------------------------------------------------------------------------
// Main Engine
// ----------------------------------------------------------------------------
async function main() {
  const args = process.argv.slice(2);
  const isDryRun = args.includes('--dry-run') || args.includes('-d');
  const isFollowupsOnly = args.includes('--followups-only');
  const isScanOnly = args.includes('--scan-only') || args.includes('-s');
  
  // Custom new leads target argument (e.g. --new=5 or --new=10)
  let newTarget = CONFIG.defaultNewLeadsPerDay;
  const newArg = args.find((a) => a.startsWith('--new='));
  if (newArg) {
    const val = parseInt(newArg.split('=')[1], 10);
    if (!isNaN(val)) newTarget = Math.min(Math.max(val, 1), CONFIG.maxNewLeadsPerDay);
  }

  console.log('\n=============================================================');
  console.log('   NEXUS CRM - WHATSAPP CADENCE AUTO-ADVANCING ENGINE       ');
  console.log('=============================================================');

  const crm = new CRMDatabase(CONFIG.crmDbFile);
  const hasCrmDb = crm.load();

  let queueItems = [];

  if (hasCrmDb) {
    console.log(`📁 Connected to CRM database: crm_database.json (${crm.leads.length} leads loaded)`);
    queueItems = crm.getTodayQueue(newTarget);

    if (args.includes('--only-new')) {
      queueItems = queueItems.filter((q) => q.type === 'initial');
    } else if (isFollowupsOnly) {
      queueItems = queueItems.filter((q) => q.type === 'followup');
    }

    const limitArg = args.find((a) => a.startsWith('--limit='));
    if (limitArg) {
      const lim = parseInt(limitArg.split('=')[1], 10);
      if (!isNaN(lim) && lim > 0) queueItems = queueItems.slice(0, lim);
    }
  } else {
    console.log(`⚠️ crm_database.json not found, falling back to leads_queue.csv`);
    // Fallback logic
    process.exit(1);
  }

  if (queueItems.length === 0 && !isScanOnly && (!isFollowupsOnly || isDryRun)) {
    console.log('\n✨ No messages due today! All cadences are up to date.');
    console.log('   Come back tomorrow or add new leads in the CRM.');
    process.exit(0);
  }

  const followUpCount = queueItems.filter((q) => q.type === 'followup').length;
  const newCount = queueItems.filter((q) => q.type === 'initial').length;

  console.log(`\n📋 Today's Queue Breakdown (${queueItems.length} total):`);
  console.log(`   - Due Follow-ups: ${followUpCount}`);
  console.log(`   - New Stage 0 Leads: ${newCount} (Today's quota: ${newTarget}, Max limit: 10)`);
  console.log(`⏱️  Safe Delay: ${Math.floor(CONFIG.minDelaySec / 60)} - ${Math.floor(CONFIG.maxDelaySec / 60)} minutes between messages.`);
  console.log(`☕ Break Schedule: 5-8 min break every 3 messages.`);

  // Check fresh untouched lead stock (< 15 inventory warning)
  const sentLeadIds = new Set(crm.stages.filter((s) => s.isSent).map((s) => s.leadId));
  const untouchedCount = crm.leads.filter(
    (l) => l.killSwitchStatus === 'active' && l.currentStage === 0 && !sentLeadIds.has(l.id)
  ).length;

  if (untouchedCount < 15) {
    console.warn(`\n⚠️  [PIPELINE ALERT] Low Fresh Leads Stock: Only ${untouchedCount} untouched leads remaining!`);
    console.warn(`   👉 Need to collect new leads to keep your daily cadence running smoothly!\n`);
  } else {
    console.log(`📦 Fresh Untouched Leads in Reserve: ${untouchedCount} leads ready in pipeline.\n`);
  }

  // --------------------------------------------------------------------------
  // Dry-Run Mode
  // --------------------------------------------------------------------------
  if (isDryRun) {
    console.log('-------------------------------------------------------------');
    console.log('🔍 [DRY-RUN MODE] Previewing today\'s scheduled messages:');
    console.log('-------------------------------------------------------------\n');

    queueItems.forEach((item, idx) => {
      const { lead, stageNumber, type } = item;
      const phone = cleanPhone(lead.phoneSanitized || lead.phoneRaw);
      const messageText = getMessageForLead(lead, stageNumber);

      console.log(`[#${idx + 1}] ${lead.name} (+${phone})`);
      console.log(`    Type: ${type.toUpperCase()} | Stage ${stageNumber}: ${STAGE_TITLES[stageNumber]}`);
      console.log(`    Company: ${lead.company || lead.name}`);
      console.log(`    Preview: ${messageText.split('\n')[0]}...`);
      console.log(`-------------------------------------------------------------`);
    });

    console.log('\n✓ Dry-run completed! To start sending for real, run: npm run outreach');
    process.exit(0);
  }

  // --------------------------------------------------------------------------
  // Live Playwright WhatsApp Session
  // --------------------------------------------------------------------------
  console.log(`🌐 Launching Chromium browser (Profile: .whatsapp_session)...`);
  if (!fs.existsSync(CONFIG.sessionDir)) {
    fs.mkdirSync(CONFIG.sessionDir, { recursive: true });
  }

  const context = await chromium.launchPersistentContext(CONFIG.sessionDir, {
    headless: false,
    viewport: { width: 1280, height: 850 },
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled'],
  });

  const page = context.pages().length > 0 ? context.pages()[0] : await context.newPage();

  console.log('🔄 Opening WhatsApp Web...');
  await page.goto('https://web.whatsapp.com', { waitUntil: 'domcontentloaded' });
  console.log('⏳ Waiting for WhatsApp Web session...');

  // Wait strictly for the chat list (authenticated state)
  try {
    await page.waitForSelector('#side, [data-testid="chat-list"], div[aria-label="Chat list"]', {
      timeout: 120000,
    });
    console.log('✓ WhatsApp Web logged in and ready!\n');
  } catch (err) {
    console.error('❌ Login timeout. WhatsApp Web QR code was not scanned in time.');
    await context.close();
    process.exit(1);
  }

  // --------------------------------------------------------------------------
  // Automatically scan sidebar for Seen (Blue Ticks) & Replies
  // --------------------------------------------------------------------------
  await scanEngagement(crm, page);

  if (isScanOnly || queueItems.length === 0) {
    console.log('\n✓ Engagement scan completed successfully. Exiting.');
    await sleep(3000);
    await context.close();
    process.exit(0);
  }

  // --------------------------------------------------------------------------
  // Outreach Dispatch Loop
  // --------------------------------------------------------------------------
  let sentCount = 0;

  for (let i = 0; i < queueItems.length; i++) {
    const item = queueItems[i];
    const { lead, stageNumber, type } = item;
    const phone = cleanPhone(lead.phoneSanitized || lead.phoneRaw);
    const messageText = getMessageForLead(lead, stageNumber);

    console.log(`\n=============================================================`);
    console.log(`[${i + 1}/${queueItems.length}] Processing: ${lead.name}`);
    console.log(`📞 Phone: +${phone} | Action: ${STAGE_TITLES[stageNumber]} (Stage ${stageNumber})`);
    console.log(`🏢 Company: ${lead.company || lead.name}`);

    const encodedText = encodeURIComponent(messageText);
    const targetUrl = `https://web.whatsapp.com/send?phone=${phone}&text=${encodedText}`;

    try {
      console.log(`🌐 Navigating to chat...`);
      await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });

      const inputSelector = 'footer div[contenteditable="true"], div[data-tab="10"]';
      const popupSelector = 'div[data-testid="popup-controls-ok"], button[data-testid="popup-controls-ok"], span:has-text("Phone number shared via url is invalid")';

      const matched = await Promise.race([
        page.waitForSelector(inputSelector, { timeout: 35000 }).then(() => 'input'),
        page.waitForSelector(popupSelector, { timeout: 35000 }).then(() => 'invalid'),
      ]).catch(() => null);

      if (matched === 'invalid') {
        console.error(`❌ Number +${phone} is not on WhatsApp! Skipping and marking as invalid.`);
        lead.killSwitchStatus = 'wrong_number';
        crm.save();
        appendHistoryLog(lead.name, phone, stageNumber, 'INVALID_NUMBER');
        continue;
      }

      if (matched !== 'input') {
        console.error(`❌ Chat input box not found for +${phone}. Message was NOT sent.`);
        appendHistoryLog(lead.name, phone, stageNumber, 'INPUT_NOT_FOUND');
        continue;
      }

      // Natural human pause before sending (3 to 7 seconds)
      const reviewPause = Math.floor(Math.random() * 4000) + 3000;
      console.log(`👀 Simulating human review (${Math.round(reviewPause / 1000)}s)...`);
      await sleep(reviewPause);

      // Focus input box
      const inputSelectorMain = 'footer div[contenteditable="true"], div[data-tab="10"]';
      const inputBox = await page.$(inputSelectorMain);
      const beforeOutCount = await page.$$eval('#main div.message-out', (els) => els.length).catch(() => 0);

      if (inputBox) {
        await inputBox.click();
      }

      // Click Send button specifically (avoid button[data-tab="11"] which matches "Schedule message"!)
      const sendButton = await page.$(
        'footer button[aria-label="Send"], footer span[data-icon="send"], footer button[data-testid="send"], footer span[data-icon="wds-ic-send-filled"]'
      );
      if (sendButton) {
        console.log('👆 Clicking Send button...');
        await sendButton.click();
      } else {
        console.log('⌨️ Pressing Enter on chat input...');
        await page.keyboard.press('Enter');
      }

      await sleep(2500);

      // Verify message actually left the input box or appeared as an outgoing bubble
      let afterOutCount = await page.$$eval('#main div.message-out', (els) => els.length).catch(() => 0);
      let remainingText = await page.$eval(inputSelectorMain, (el) => (el.innerText || '').trim()).catch(() => '');

      if (remainingText.length > 0 && afterOutCount <= beforeOutCount) {
        console.log('⚠️ Text still in input box, retrying with Enter...');
        if (inputBox) await inputBox.focus();
        await page.keyboard.press('Enter');
        await sleep(2500);
        afterOutCount = await page.$$eval('#main div.message-out', (els) => els.length).catch(() => 0);
        remainingText = await page.$eval(inputSelectorMain, (el) => (el.innerText || '').trim()).catch(() => '');
      }

      if (remainingText.length > 0 && afterOutCount <= beforeOutCount) {
        console.error(`❌ Message to ${lead.name} remained in Draft (NOT sent).`);
        appendHistoryLog(lead.name, phone, stageNumber, 'DRAFT_NOT_SENT');
        continue;
      }

      console.log(`📨 Message sent successfully to ${lead.name}!`);
      appendHistoryLog(lead.name, phone, stageNumber, 'SENT');
      sentCount++;

      // AUTO-ADVANCE STAGE IN CRM DATABASE
      crm.advanceStage(lead.id, stageNumber);

      // Dispatch cooldown
      await sleep(5000);

    } catch (err) {
      console.error(`❌ Error sending to ${lead.name}: ${err.message}`);
      appendHistoryLog(lead.name, phone, stageNumber, 'FAILED', err.message);
    }

    // Anti-spam delay between messages
    if (i < queueItems.length - 1) {
      if (sentCount > 0 && sentCount % CONFIG.breakAfterCount === 0) {
        const breakMins = Math.floor(Math.random() * (CONFIG.breakDurationMax - CONFIG.breakDurationMin + 1)) + CONFIG.breakDurationMin;
        console.log(`\n☕ [Coffee Break Protection] Completed ${sentCount} messages!`);
        console.log(`   Taking a relaxing ${breakMins}-minute break so WhatsApp behavior appears natural.`);
        await renderCountdown(breakMins * 60, 'Coffee Break');
      } else {
        const delaySec = Math.floor(Math.random() * (CONFIG.maxDelaySec - CONFIG.minDelaySec + 1)) + CONFIG.minDelaySec;
        await renderCountdown(delaySec, 'Anti-Spam Delay');
      }
    }
  }

  console.log('\n=============================================================');
  console.log(`🎉 ALL DONE! Successfully sent ${sentCount} messages today.`);
  console.log(`💾 CRM database auto-updated: crm_database.json`);
  console.log('=============================================================\n');

  await sleep(8000);
  await context.close();
}

main().catch((err) => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
