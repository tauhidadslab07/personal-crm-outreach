import { NextRequest, NextResponse } from 'next/server';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '9160899537:AAEfztioL4NVG8c_RRUHYscLCcBGK2kAVIA';
const TELEGRAM_API = `https://api.telegram.org/bot${BOT_TOKEN}`;

async function sendTelegramMessage(
  chatId: number | string,
  text: string,
  replyMarkup?: Record<string, unknown>
) {
  try {
    const payload: Record<string, unknown> = {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: false,
    };
    if (replyMarkup) {
      payload.reply_markup = replyMarkup;
    }

    const res = await fetch(`${TELEGRAM_API}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (err) {
    console.error('Error sending Telegram message:', err);
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body || !body.message) {
      return NextResponse.json({ ok: true, note: 'No message in update' });
    }

    const message = body.message;
    const chatId = message.chat.id;
    const text = (message.text || '').trim();
    const firstName = message.from?.first_name || 'তৌহিদুল';

    // Handle /start
    if (text === '/start' || text.startsWith('/start')) {
      const welcomeText = `👋 <b>আসসালামু আলাইকুম, ${firstName} ভাই!</b>

আমি আপনার <b>Nexus CRM & Social Media Automation</b> বট। 🤖
আপনার সম্পূর্ণ সিস্টেম এখন মোবাইল থেকেই নিয়ন্ত্রণ করা যাবে।

<b>কমান্ডসমূহ:</b>
📱 /status — আজকের ফেসবুক ও লিঙ্কডইন পোস্ট স্ট্যাটাস ও লাইভ লিঙ্ক
🤖 /agent — Lead Hunter এজেন্ট এখন কী করছে ও আজকের কাজের তালিকা
🎯 /hunt_now — আজকের Lead Hunter ক্লাউডে রান করা
📊 /crm — নেক্সাস সিআরএম-এর আজকের কাজের সারসংক্ষেপ
🚀 /post_now — ক্লাউড অটো-পোস্ট ইঞ্জিন ট্রিগার করা
ℹ️ /help — সাহায্য ও ব্যবহারের নির্দেশিকা

<i>আপনার Chat ID: <code>${chatId}</code></i>`;

      const keyboard = {
        keyboard: [
          [{ text: '🤖 Agent Status' }, { text: '📱 Check Post Status' }],
          [{ text: '🎯 Hunt Leads Now' }, { text: '📊 CRM Daily Report' }],
          [{ text: '🚀 Trigger Post' }, { text: '🌐 Open Nexus CRM' }],
        ],
        resize_keyboard: true,
      };

      await sendTelegramMessage(chatId, welcomeText, keyboard);
      return NextResponse.json({ ok: true });
    }

    // Handle /status or "📱 Check Post Status"
    if (text === '/status' || text === '📱 Check Post Status') {
      try {
        let pubRes = await fetch(
          'https://api.github.com/repos/tauhidadslab07/Social-Media-Automation/contents/published_state.json',
          {
            headers: {
              Accept: 'application/vnd.github.raw+json',
              'User-Agent': 'Nexus-CRM-Telegram',
            },
            cache: 'no-store',
          }
        );
        if (!pubRes.ok) {
          pubRes = await fetch(
            'https://raw.githubusercontent.com/tauhidadslab07/Social-Media-Automation/master/published_state.json',
            { cache: 'no-store' }
          );
        }
        const pubData = await pubRes.json();
        const history = pubData.history || [];
        const latest = history[history.length - 1];

        if (!latest) {
          await sendTelegramMessage(chatId, '⚠️ কোনো পাবলিশড পোস্টের তথ্য পাওয়া যায়নি।');
          return NextResponse.json({ ok: true });
        }

        const isPublished = latest.status === 'PUBLISHED';
        const fbUrl = latest.facebook_post_id
          ? `https://www.facebook.com/1325501797313655/posts/${latest.facebook_post_id.replace('1325501797313655_', '')}`
          : 'N/A';
        const liUrl = latest.linkedin_post_id
          ? `https://www.linkedin.com/feed/update/${latest.linkedin_post_id}`
          : 'N/A';

        const statusText = `📱 <b>Social Media Automation Status</b>
──────────────────
📅 <b>তারিখ:</b> ${latest.date}
📌 <b>টপিক:</b> Day ${latest.day}: ${latest.item}
⚡ <b>স্ট্যাটাস:</b> ${isPublished ? '🟢 <b>PUBLISHED (Live)</b>' : '🔴 <b>FAILED</b>'}

${
  isPublished
    ? `🔗 <b>লাইভ পোস্ট লিঙ্ক:</b>
📘 <a href="${fbUrl}">ফেসবুক পোস্ট ওপেন করুন</a>
💼 <a href="${liUrl}">লিঙ্কডইন পোস্ট ওপেন করুন</a>`
    : `⚠️ <b>এরর কারণ:</b> ${latest.error || 'Unknown error'}`
}

⏳ <b>পরবর্তী পোস্ট:</b> Day ${pubData.current_day + 1} (আগামীকাল রাত ৮:৩০ BST)
──────────────────
<i>Nexus CRM & Social Media Automation Engine</i>`;

        const inlineButtons = isPublished
          ? {
              inline_keyboard: [
                [
                  { text: '📘 View Facebook', url: fbUrl },
                  { text: '💼 View LinkedIn', url: liUrl },
                ],
              ],
            }
          : undefined;

        await sendTelegramMessage(chatId, statusText, inlineButtons);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        await sendTelegramMessage(chatId, `⚠️ ডেটা ফেচ করতে সমস্যা হয়েছে: ${message}`);
      }
      return NextResponse.json({ ok: true });
    }

    // Handle /agent, "🤖 Agent Status", or natural Bengali query
    const lowerText = text.toLowerCase();
    if (
      text === '/agent' ||
      text === '🤖 Agent Status' ||
      lowerText.includes('ki kor') ||
      text.includes('কী কর') ||
      text.includes('এখন পর্যন্ত')
    ) {
      try {
        const ghHeaders = {
          Accept: 'application/vnd.github.raw+json',
          'User-Agent': 'Nexus-CRM-Telegram',
        };
        const [huntedRes, stateRes, runsRes] = await Promise.all([
          fetch('https://api.github.com/repos/tauhidadslab07/personal-crm-outreach/contents/hunted_leads.json', {
            headers: ghHeaders,
            cache: 'no-store',
          }),
          fetch('https://api.github.com/repos/tauhidadslab07/personal-crm-outreach/contents/outreach_state.json', {
            headers: ghHeaders,
            cache: 'no-store',
          }),
          fetch('https://api.github.com/repos/tauhidadslab07/personal-crm-outreach/actions/runs?per_page=1', {
            headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Nexus-CRM-Telegram' },
            cache: 'no-store',
          }),
        ]);

        const huntedData = huntedRes.ok ? await huntedRes.json() : { leads: [] };
        const stateData = stateRes.ok ? await stateRes.json() : { history: [] };
        const runsData = runsRes.ok ? await runsRes.json() : { workflow_runs: [] };

        const bdNow = new Date(Date.now() + 6 * 60 * 60 * 1000);
        const todayBD = bdNow.toISOString().slice(0, 10);

        const allLeads: Array<{
          name?: string;
          whatsappNumber?: string;
          phone?: string;
          huntedDateBD?: string;
          huntedAt?: string;
        }> = Array.isArray(huntedData.leads) ? huntedData.leads : [];
        const todayLeads = allLeads.filter(
          (l) => (l.huntedDateBD || (l.huntedAt ? l.huntedAt.slice(0, 10) : '')) === todayBD
        );

        const allHistory: Array<{
          date?: string;
          timestamp?: string;
          status?: string;
          details?: string;
          action?: string;
          count?: number;
        }> = Array.isArray(stateData.history) ? stateData.history : [];
        const todayHistory = allHistory.filter(
          (h) => (h.date || (h.timestamp ? h.timestamp.slice(0, 10) : '')) === todayBD
        );

        const latestRun = runsData?.workflow_runs?.[0];
        const liveState =
          latestRun?.status === 'in_progress' || latestRun?.status === 'queued'
            ? '🟢 এখন ক্লাউডে লিড হান্ট চলছে (Running)...'
            : `✅ Idle (সর্বশেষ রান: ${stateData.lastRunAt ? new Date(stateData.lastRunAt).toLocaleString() : 'N/A'})`;

        const lines = [
          `🤖 <b>Lead Hunter Agent — লাইভ স্ট্যাটাস (${todayBD})</b>`,
          `──────────────────`,
          `⚡ <b>বর্তমান অবস্থা:</b> ${liveState}`,
          `📥 <b>আজকে কালেক্টেড লিড:</b> ${todayLeads.length}টি`,
          `📦 <b>মোট কালেক্টেড লিড:</b> ${allLeads.length}টি`,
          ``,
          `📋 <b>আজকে এখন পর্যন্ত যা যা করেছে (${todayHistory.length}):</b>`,
        ];

        if (todayHistory.length === 0) {
          lines.push('• আজকে এখনো কোনো অ্যাক্টিভিটি লগ নেই।');
        } else {
          todayHistory.slice(0, 8).forEach((item) => {
            const icon = item.status === 'SUCCESS' ? '✅' : '⚠️';
            lines.push(`${icon} ${item.details || `${item.action} (${item.count ?? 0})`}`);
          });
        }

        if (todayLeads.length > 0) {
          lines.push('', '<b>আজকের লিড:</b>');
          todayLeads.slice(0, 5).forEach((l, i) => {
            lines.push(`${i + 1}. ${l.name} (${l.whatsappNumber || l.phone})`);
          });
        }

        await sendTelegramMessage(chatId, lines.join('\n'), {
          inline_keyboard: [
            [{ text: '🌐 Open AI Agent & Leads', url: 'https://personal-crm-outreach-k9nr.vercel.app' }],
          ],
        });
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        await sendTelegramMessage(chatId, `⚠️ এজেন্ট স্ট্যাটাস আনতে সমস্যা হয়েছে: ${message}`);
      }
      return NextResponse.json({ ok: true });
    }

    // Handle /crm or "📊 CRM Daily Report"
    if (text === '/crm' || text === '📊 CRM Daily Report') {
      const crmSummaryText = `📊 <b>Nexus CRM - Daily Operations Report</b>
──────────────────
📅 <b>তারিখ:</b> ${new Date().toISOString().slice(0, 10)}
🎯 <b>অ্যাক্টিভ প্রসপেক্টস:</b> ২০১+ (Leads in Pipeline)
🚀 <b>হোয়াটসঅ্যাপ ক্যাডেন্স:</b> Stage 0 to Follow-up 4 সচল
📱 <b>সোশ্যাল মিডিয়া ট্র্যাকার:</b> ক্লাউড অটো-সিঙ্ক অ্যাক্টিভ

👉 আপনার ফুল সিআরএম ড্যাশবোর্ড ওপেন করতে নিচের বাটনে চাপুন:`;

      const keyboard = {
        inline_keyboard: [
          [{ text: '🌐 Open Nexus CRM WebApp', url: 'https://personal-crm-outreach-k9nr.vercel.app' }],
        ],
      };

      await sendTelegramMessage(chatId, crmSummaryText, keyboard);
      return NextResponse.json({ ok: true });
    }

    // Handle "🌐 Open Nexus CRM"
    if (text === '🌐 Open Nexus CRM') {
      await sendTelegramMessage(chatId, '🌐 <b>Nexus CRM লিঙ্ক:</b>\nhttps://personal-crm-outreach-k9nr.vercel.app', {
        inline_keyboard: [
          [{ text: '🚀 Open Dashboard', url: 'https://personal-crm-outreach-k9nr.vercel.app' }],
        ],
      });
      return NextResponse.json({ ok: true });
    }

    // Handle /hunt_now or "🎯 Hunt Leads Now"
    if (text === '/hunt_now' || text === '🎯 Hunt Leads Now') {
      try {
        const baseUrl = req.nextUrl.origin;
        const cronRes = await fetch(`${baseUrl}/api/cron/lead-hunter`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ force: false }),
        });
        const cronData = await cronRes.json();

        if (cronData.status === 'triggered') {
          await sendTelegramMessage(
            chatId,
            `🎯 <b>Lead Hunter ক্লাউডে চালু হয়েছে!</b>\n📅 তারিখ: ${cronData.todayBD}\n⏳ কয়েক মিনিটের মধ্যেই ১০টি লিড কালেক্ট হয়ে CRM ও Telegram-এ চলে আসবে।`
          );
        } else if (cronData.status === 'already_completed') {
          await sendTelegramMessage(
            chatId,
            `✅ আজকের (${cronData.todayBD}) টার্গেট ইতিমধ্যেই পূরণ হয়েছে (${cronData.todayCount}/10 টি লিড সংগৃহীত)।`
          );
        } else if (cronData.status === 'already_running') {
          await sendTelegramMessage(
            chatId,
            `🟢 Lead Hunter ইতিমধ্যেই ক্লাউডে চলছে (${cronData.todayBD})। শেষ হলে অটোমেটিক রিপোর্ট পাবেন।`
          );
        } else {
          const url =
            cronData.manualDispatchUrl ||
            'https://github.com/tauhidadslab07/personal-crm-outreach/actions/workflows/lead-hunter-24-7.yml';
          await sendTelegramMessage(
            chatId,
            `🎯 <b>Lead Hunter রান করতে নিচের বাটনে চাপুন:</b>\n\n(অটো-ট্রিগারের জন্য Vercel-এ <code>GITHUB_TOKEN</code> সেট থাকলে ১-ক্লিকেই সরাসরি চালু হবে।)`,
            {
              inline_keyboard: [[{ text: '⚡ Run Lead Hunter on GitHub', url }]],
            }
          );
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        await sendTelegramMessage(chatId, `⚠️ Lead Hunter ট্রিগার করতে সমস্যা হয়েছে: ${message}`);
      }
      return NextResponse.json({ ok: true });
    }

    // Handle /post_now or "🚀 Trigger Post"
    if (text === '/post_now' || text === '🚀 Trigger Post') {
      const dispatchText = `🚀 <b>Cloud Auto-Post Engine ট্রিগার</b>
──────────────────
পোস্ট ইঞ্জিনটি GitHub Actions ক্লাউডে কনফিগার করা রয়েছে। আপনি মোবাইল থেকেই ১-ক্লিকে এটি ক্লাউডে রান করতে পারেন:

১. নিচের লিঙ্কে ক্লিক করুন।
২. <b>"Run workflow"</b> বাটনে চাপুন।
৩. স্বয়ংক্রিয়ভাবে ফেসবুক ও লিঙ্কডইনে পোস্ট পাবলিশ হয়ে যাবে এবং সিআরএমে আপডেট চলে যাবে!

👉 <a href="https://github.com/tauhidadslab07/Social-Media-Automation/actions/workflows/timeless_daily_post.yml">GitHub Actions ক্লাউড রানার ওপেন করুন</a>`;

      await sendTelegramMessage(chatId, dispatchText, {
        inline_keyboard: [
          [
            {
              text: '⚡ Open GitHub Actions Runner',
              url: 'https://github.com/tauhidadslab07/Social-Media-Automation/actions/workflows/timeless_daily_post.yml',
            },
          ],
        ],
      });
      return NextResponse.json({ ok: true });
    }

    // Default / Help handler
    const defaultHelpText = `🤖 <b>Tauhid Personal CRM Bot Help</b>

আপনি নিচের বাটনগুলো চেপে অথবা সরাসরি কমান্ড পাঠিয়ে সিস্টেম পরিচালনা করতে পারেন:
• /status — আজকের পোস্টের লাইভ লিংক ও স্ট্যাটাস
• /agent — Lead Hunter এজেন্ট এখন কী করছে ও আজকের কাজের তালিকা
• /hunt_now — আজকের Lead Hunter ক্লাউডে চালু করা
• /crm — সিআরএম-এর রিয়েল-টাইম তথ্য
• /post_now — ক্লাউড থেকে তাৎক্ষণিক পোস্ট রান করা
• /start — মেনু রিলোড করা`;

    await sendTelegramMessage(chatId, defaultHelpText);
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Telegram Webhook error:', err);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    status: 'online',
    bot: 'tauhid_personal_crm_bot',
    connected: true,
  });
}
