import { NextRequest, NextResponse } from 'next/server';

const GEMINI_MODELS = [
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
  'gemini-2.5-pro',
];

type AgentMode = 'personalize_outreach' | 'objection_reply' | 'job_proposal' | 'agent_chat';

interface AIRequestBody {
  mode?: AgentMode;
  payload?: Record<string, unknown>;
}

const SYSTEM_PERSONA = `You are the Autonomous AI Sales & Conversion Tracking Agent inside Nexus CRM for Tauhid's Ads Lab (Md Tauhidul Islam).
Expertise:
- Google Ads & Meta (Facebook/Instagram) Ads for high-ticket local businesses (foundation repair, septic, epoxy flooring, pool remodeling, marine detailing, auto detailing studios, etc.).
- Server-Side Tracking (sGTM / Stape.io), Meta Conversions API (CAPI) with event_id deduplication, GA4 Enhanced Conversions, and iOS 17 / Safari ITP signal recovery.
Style:
- Concise, natural, peer-to-peer, zero fluff, zero spammy hype.
- Focus on booked calls, qualified leads, lower CPA, and accurate conversion measurement.`;

function buildPrompt(mode: AgentMode, payload: Record<string, unknown>): string {
  switch (mode) {
    case 'personalize_outreach': {
      const name = String(payload.name || 'Prospect');
      const company = String(payload.company || name);
      const website = String(payload.website || 'Not provided');
      const niche = String(payload.niche || 'Local Business');
      const notes = String(payload.notes || 'No audit notes provided');
      const stage = String(payload.stageLabel || 'Stage 0: Initial Outreach');
      const channel = String(payload.channel || 'WhatsApp');

      return `${SYSTEM_PERSONA}

Task: Write a personalized ${channel} outreach message for:
- Contact/Business: ${name} (${company})
- Website: ${website}
- Niche: ${niche}
- Audit / Notes: ${notes}
- Cadence Stage: ${stage}

Rules:
- For WhatsApp: keep under 75 words, conversational, reference 1 specific detail from their website or audit notes, end with a low-friction yes/no question.
- For Email: include a crisp Subject line + short body under 110 words.
- Output ONLY the ready-to-send message (no intro/outro explanation).`;
    }

    case 'objection_reply': {
      const prospectReply = String(payload.prospectReply || '');
      const context = String(payload.context || 'Local business / Agency prospect');
      return `${SYSTEM_PERSONA}

Task: A prospect replied with:
"${prospectReply}"

Context: ${context}

Provide 3 distinct, ready-to-send reply options (under 60 words each):
1. Option A (Direct Call Close)
2. Option B (Value / Proof Reframe)
3. Option C (Low-Friction Soft Follow-up)

Keep them natural for WhatsApp/Email.`;
    }

    case 'job_proposal': {
      const title = String(payload.title || '');
      const company = String(payload.company || 'Hiring Team');
      const country = String(payload.country || 'International');
      const industry = String(payload.industry || '');
      const description = String(payload.description || '');

      return `${SYSTEM_PERSONA}

Task: Write a tailored, high-converting job proposal / cover letter for:
- Role: ${title}
- Company: ${company} (${country})
- Industry: ${industry}
- Job Description: ${description}

Rules:
- Open by directly addressing their exact pain point from the job description.
- Highlight relevant Server-Side Tracking (Meta CAPI, sGTM, GA4) or High-Ticket Local Paid Media (Google Ads, Meta Lead Gen, CallRail) experience.
- Keep it concise (150-200 words), structured, and end with a 10-minute sync CTA.`;
    }

    case 'agent_chat':
    default: {
      const message = String(payload.message || '');
      const crmSummary = String(payload.crmSummary || '');
      return `${SYSTEM_PERSONA}

Live CRM Snapshot: ${crmSummary}

User Request: ${message}

Respond concisely, practically, and actionably (match the user's language if they write in Bengali/Banglish or English).`;
    }
  }
}

export async function GET(req: NextRequest) {
  void req.nextUrl.searchParams;
  const hasEnvKey = Boolean(process.env.GEMINI_API_KEY?.trim());
  return NextResponse.json({
    success: true,
    configured: hasEnvKey,
    model: 'gemini-2.5-flash',
  });
}

export async function POST(req: NextRequest) {
  try {
    const headerKey = req.headers.get('x-gemini-key')?.trim();
    const apiKey = headerKey || process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          needsKey: true,
          error: 'GEMINI_API_KEY is not configured. Connect your free Gemini API key to activate the AI Agent.',
        },
        { status: 400 }
      );
    }

    const body = (await req.json()) as AIRequestBody;
    const mode: AgentMode = body.mode || 'agent_chat';
    const payload = body.payload || {};
    const prompt = buildPrompt(mode, payload);

    let lastError = 'Gemini API request failed';
    for (const model of GEMINI_MODELS) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const geminiRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1024,
          },
        }),
      });

      const data = await geminiRes.json();

      if (!geminiRes.ok) {
        lastError = data?.error?.message || `Gemini API error (${geminiRes.status})`;
        // Retry next fallback model on transient 503 or 404 model unavailability
        if (geminiRes.status === 503 || geminiRes.status === 404 || geminiRes.status === 429) {
          continue;
        }
        return NextResponse.json({ success: false, error: lastError }, { status: 400 });
      }

      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text || '')
          .join('')
          .trim() || '';

      if (!text) {
        lastError = 'Empty response from Gemini API';
        continue;
      }

      return NextResponse.json({
        success: true,
        mode,
        output: text,
        model,
      });
    }

    return NextResponse.json({ success: false, error: lastError }, { status: 503 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal AI Agent error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
