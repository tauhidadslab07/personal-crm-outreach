# Nexus CRM — Autonomous Operations & AI Agent SOP

This document defines the complete operating instructions for any AI Agent session working inside `c:\Users\HP\Documents\personal-crm`.

## 1. Communication & Language Rules
- Always respond to the user in **Bengali** (keep code identifiers, file paths, and technical terms in English).
- Never claim a task, post, or lead count without verifying it directly from files, APIs, or command output (`npm run report`).
- When reporting Social Media Post status, state clearly **whether each slot posted or is pending** without cluttering with unnecessary URLs unless requested.

## 2. Quick System Health & Daily Report Command
Whenever the user asks to check the system or generate a report ("system thik ache kina", "ajker report daw", "post hoiyeche kina"), run:
```bash
npm run report
```
(Executes `scripts/system_status_report.cjs`.)
Read its output and summarize in Bengali:
1. **Social Media Posts (Today BD Date):** Status of `Facebook Ads`, `Google Ads`, `Server-Side Tracking` (`Published` vs `Pending`/`Failed`).
2. **Lead & Email Collection:** Total leads in `hunted_leads.json` & `crm_database.json`, how many were collected today, how many have WhatsApp numbers, Email addresses, and `shortReport`.
3. **WhatsApp & Email Outreach:** Messages sent today, pending follow-ups, seen/replied counts.
4. **System Health:** Presence of `.env.local` keys (`GEMINI_API_KEY`, `SERPER_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`), API routes, and git status.

## 3. Lead & Email Collection Rules
When hunting or auditing leads (manually on command or via `scripts/lead_hunter_24_7.cjs`):
- **Qualification Criteria:** Prioritize businesses whose websites have:
  - Slow mobile loading time (`3s+`) or poor mobile friendliness
  - Missing/broken tracking (no Meta Pixel, GTM, or GA4)
  - Ads/traffic landing on generic homepage instead of dedicated service landing page
  - Missing lead/quotation form
  - Active Google Ads (checked via Google Ads Transparency / Search Ads)
- **Data to Extract:** Business Name, WhatsApp/Mobile Number, Email Address, Website, Facebook Page, Instagram, Owner/Management info, and a concise 1–2 line `shortReport`.
- **Storage & Sync:**
  - Save hunted leads to `hunted_leads.json` (auto-synced by `/api/hunter-sync` into `LeadsPipelineView.tsx`) and/or push to `POST /api/leads`.
  - Use `SERPER_API_KEY` (Serper.dev) for Google Maps discovery in `scripts/lead_hunter_24_7.cjs` and `.github/workflows/lead-hunter-24-7.yml`.

## 4. Personalized WhatsApp & Email Outreach Rules
- **5-Stage Cadence Timeline:**
  - Stage 0 (Day 1): Initial Message/Email
  - Stage 1 (Day 4, +3 days): Follow-up 1
  - Stage 2 (Day 8, +4 days): Follow-up 2
  - Stage 3 (Day 13, +5 days): Follow-up 3
  - Stage 4 (Day 19, +6 days): Break-up Email/Message
- **Safety Limits:** Ramp up gradually (start with 3–5 new leads/day, max 10/day) with 3–6 min delays and coffee breaks in `scripts/whatsapp_outreach.cjs`.
- **AI Personalization:** Use `src/app/api/ai/route.ts` (Gemini `x-goog-api-key` + `gemini-flash-latest` fallback) or review messages directly with the user before sending when requested.

## 5. Build & Deployment Verification
Before committing and pushing any code changes to `origin/main` (`https://github.com/tauhidadslab07/personal-crm-outreach.git`):
1. Run ESLint on modified files (`npx eslint <files>`).
2. Run `npm run build` and confirm exit code `0`.
3. Commit and push to `main` so Vercel (`personal-crm-outreach-k9nr.vercel.app`) auto-deploys.
