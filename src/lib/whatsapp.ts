import { sanitizePhoneForWhatsApp } from './phone';
import { CadenceStageNumber, CadenceTemplate, Lead, ScriptVariant } from '@/types/crm';

export const BD_AGENCY_TEMPLATES: CadenceTemplate[] = [
  {
    id: 'agency-stage-0',
    stageNumber: 0,
    niche: 'Website Development Agency',
    name: '1st Message: B2B Partnership Pitch (Stage 0)',
    content: `আসসালামুয়ালায়কুম! আশা করি ভালো আছেন।

{company}-এর রিসেন্ট কিছু ওয়েব প্রজেক্ট দেখলাম ডিজাইন ও ওয়েবসাইট স্পীড  সত্যিই চমৎকার।

একটি B2B পার্টনারশিপের জন্য নক দেওয়া—আপনাদের ক্লায়েন্টদের ওয়েবসাইট ডেলিভারির পর অ্যাড ট্র্যাকিংয়ের জন্য কি কোনো ডেডিকেটেড ট্র্যাকিং টিম আছে?

আমি বিভিন্ন ওয়েব এজেন্সির সাথে অন-ডিমান্ড ট্র্যাকিং পার্টনার (White-label) হিসেবে কাজ করি। আপনাদের ক্লায়েন্টদের সম্পূর্ণ Server-Side Tracking (Meta CAPI, GA4) সেটআপ আমরা হ্যান্ডেল করব আপনাদের এজেন্সির নামেই। আর প্রতিটি প্রজেক্টের টোটাল অর্ডারের ১০% ফ্ল্যাট রেভিনিউ শেয়ার সরাসরি {company}-এর প্রফিট থাকবে।

কোনো বাড়তি টিম হায়ার না করেই এজেন্সির সার্ভিস ভ্যালু বাড়ানোর এই মডেলটি কি এক্সপ্লোর করা যায় ভাইয়া?`,
  },
  {
    id: 'agency-stage-1',
    stageNumber: 1,
    niche: 'Website Development Agency',
    name: '1st Followup: No In-House Resource Drain (Day 3)',
    content: `আসসালামুয়ালাইকুম,

এই B2B পার্টনারশিপের বড় সুবিধা হলো—{company}-এর কোনো ইন-হাউস রিসোর্স বা ডেভেলপারদের সময় নষ্ট হবে না। 

আপনারা জাস্ট আপনাদের ওয়েব প্যাকেজে 'Complete Tracking for Ads Setup' অ্যাড করবেন। টেকনিক্যাল পুরো ডেলিভারি আমার, আর প্রতিটি অর্ডারের ১০% প্রফিট সরাসরি এজেন্সির একাউন্টে।

এই মাসে কি এমন কোনো ক্লায়েন্টের প্রজেক্ট আছে যেখানে এটি দিয়ে টেস্ট রান করা যায়?`,
  },
  {
    id: 'agency-stage-2',
    stageNumber: 2,
    niche: 'Website Development Agency',
    name: 'Followup 2: Brand Reputation & Zero Speed Drop (Day 7)',
    content: `আসসালামুয়ালাইকুম, 

এজেন্সির ক্ষেত্রে ব্র্যান্ড রেপুটেশন সবচেয়ে গুরুত্বপূর্ণ, তাই ছোট্ট একটি নিশ্চয়তা—

১. পুরো ডেলিভারি হবে ১০০% White-Label (ক্লায়েন্ট জানবে এটি {company}-এর নিজস্ব ইন-হাউস স্পেশালিস্টের কাজ)।
২. ক্লাউড সার্ভার ও GTM দিয়ে সেটআপ করায় সাইটের স্পিড ১ মিলিসেকেন্ডও ড্রপ করবে না।

এতে ক্লায়েন্টের বিজ্ঞাপন নির্ভুল ট্র্যাক হবে এবং {company}-এর প্রতি তাদের লয়্যালটি বাড়বে। সাথে এজেন্সির ১০% নিশ্চিত রেভিনিউ তো থাকছেই।

ফ্রি থাকলে জানাবেন প্লিজ!`,
  },
  {
    id: 'agency-stage-3',
    stageNumber: 3,
    niche: 'Website Development Agency',
    name: 'Followup 3: 100% Risk-Free 1-Project Trial (Day 12)',
    content: `আসসালামুয়ালাইকুম,

নতুন কোনো পার্টনারের সাথে এজেন্সির সুনাম ঝুঁকিতে না ফেলাটাই বুদ্ধিমানের কাজ। তাই {company}-এর জন্য একটি ১০০% ঝুঁকিমুক্ত অফার—

আপনাদের যেকোনো ১টি ক্লায়েন্টের প্রজেক্টে আমাদের ব্যাকএন্ড সাপোর্ট টেস্ট করে দেখুন। কাজ আপনাদের টিম কোয়ালিটি-চেক করবে, ক্লায়েন্ট শতভাগ স্যাটিসফাইড হবে—তারপর পেমেন্ট ও ১০% শেয়ারের হিসাব। কোনো অ্যাডভান্স পেমেন্ট ছাড়াই।

এই মাসে কি এমন কোনো সাইট লাইভ হচ্ছে?`,
  },
  {
    id: 'agency-stage-4',
    stageNumber: 4,
    niche: 'Website Development Agency',
    name: 'Followup 4: On-Demand Backend Support Buffer (Day 18)',
    content: `আসসালামুয়ালাইকুম, আশা করি এজেন্সির প্রজেক্ট ডেলিভারি নিয়ে ভালো সময় যাচ্ছে।

{company}- এর কোনো ক্লায়েন্টের জন্য যদি অন-ডিমান্ড সার্ভার ট্র্যাকিং সাপোর্ট এর প্রয়োজন হয়, আমাকে জাস্ট একটি টেক্সট দিয়ে রাখবেন। 

আমরা রেডি আছি!`,
  },
  {
    id: 'agency-stage-5',
    stageNumber: 5,
    niche: 'Website Development Agency',
    name: 'Followup 5: Clean Breakup & Contact Saved (Day 25)',
    content: `আসসালামুয়ালাইকুম!

রেসপন্স না পাওয়ায় বুঝতে পারছি এজেন্সির ক্লায়েন্ট ও টিম ম্যানেজমেন্ট নিয়ে বেশ ব্যস্ত আছেন। 

আমি আর ইনবক্সে ডিস্টার্ব করব না । আপনাদের নাম্বারটি সেভ রাখলাম। ভবিষ্যতে কখনো জটিল ট্র্যাকিং সমস্যা বা ইন-হাউস টিমের ওভারফ্লো সাপোর্টে একজন ট্র্যাকিং পার্টনার লাগলে নির্দ্বিধায় নক দিতে পারেন।


আপনার ও {company}-এর উত্তরোত্তর সাফল্যের জন্য অনেক শুভকামনা!`,
  },
];

export const BD_DEVELOPER_TEMPLATES: CadenceTemplate[] = [
  {
    id: 'dev-stage-0',
    stageNumber: 0,
    niche: 'Website Developer',
    name: '1st Message: Win-Win White-Label Offer (Stage 0)',
    content: `আস্সালামুআলাইকুম আশা করি ভালো আছেন।

আপনার  ওয়েব প্রজেক্টগুলো দেখলাম কোডিং ও স্পিড ফিনিশিং সত্যিই দারুণ।

একটি উইন-উইন পার্টনারশিপের জন্য নক দেওয়া—ওয়েবসাইট হ্যান্ডওভারের পর ক্লায়েন্টরা যখন ফেসবুক/গুগলে অ্যাড চালায়, তখন তাদের Server-Side Tracking (Meta CAPI, GA4) দরকার হয়। 

আপনি ক্লায়েন্টকে এই ট্র্যাকিং অফার করলে ব্যাকএন্ডের ফুল টেকনিক্যাল কাজ আমি আপনার নামেই (White-label) করে দেব। আর প্রজেক্টের টোটাল অর্ডারের ১০% রেভিনিউ শেয়ার সরাসরি আপনার নিট প্রফিট থাকবে।

আসন্ন কোনো প্রজেক্টে কি এই মডেলটি ট্রাই করা যায় ভাইয়া?`,
  },
  {
    id: 'dev-stage-1',
    stageNumber: 1,
    niche: 'Website Developer',
    name: 'Followup 1: Zero Coding Headache & 10% Profit (Day 3)',
    content: `আস্সালামুআলাইকুম, 

এই পার্টনারশিপে আপনার কোনো কোডিং বা ক্লায়েন্ট বোঝানোর প্যারা নেই। প্রজেক্টের বাজেট যাই হোক—ক্লায়েন্টের ট্র্যাকিং বিল থেকে ১০% ফ্ল্যাট রেভিনিউ শেয়ার কাজ শেষে সরাসরি আপনার পকেটে থাকবে।

এই মাসে কি আপনার এমন কোনো eCommerce সাইট লাইভ হচ্ছে যেখানে এটি শুরু করা যায়?`,
  },
  {
    id: 'dev-stage-2',
    stageNumber: 2,
    niche: 'Website Developer',
    name: 'Followup 2: Developer Guarantee - Zero Script Weight (Day 7)',
    content: `আস্সালামুআলাইকুম, 

একজন ডেভেলপার হিসেবে আপনি কোড কতটা যত্নে লেখেন তা আমি বুঝি। তাই ছোট্ট নিশ্চয়তা—ট্র্যাকিংয়ের জন্য আপনার সাইটে কোনো ভারী স্ক্রিপ্ট বসানো হবে না। পুরো কাজ GTM ও ক্লাউড সার্ভার দিয়ে বাইরে থেকে হবে, ফলে সাইট ১ মিলিসেকেন্ডও স্লো হবে না।

ক্লায়েন্টের ট্র্যাকিংও নিখুঁত হবে, আর আপনার ১০% শেয়ারও নিশ্চিত থাকবে।

ফ্রি থাকলে জানাবেন ভাইয়া!`,
  },
  {
    id: 'dev-stage-3',
    stageNumber: 3,
    niche: 'Website Developer',
    name: 'Followup 3: Zero-Risk Trial & Code Review (Day 12)',
    content: `আসসালামুয়ালাইকুম 

কাজের কোয়ালিটি নিয়ে দ্বিধা থাকা স্বাভাবিক, তাই সম্পূর্ণ জিরো-রিস্ক একটি অফার—

আপনার যেকোনো ১টি প্রজেক্টে আমাকে টেস্ট করান। কাজ আপনি নিজে কোড-রিভিউ করবেন, ক্লায়েন্ট সন্তুষ্ট হবে—তারপর পেমেন্ট ও ১০% শেয়ারের হিসাব। কোনো অগ্রিম টাকার প্রয়োজন নেই।

এই মাসে কি এমন কোনো ক্লায়েন্ট আছে ভাইয়া?`,
  },
  {
    id: 'dev-stage-4',
    stageNumber: 4,
    niche: 'Website Developer',
    name: 'Followup 4: Short Soft Ping (Day 18)',
    content: `আসসালামুয়ালাইকুম, আশা করি ব্যস্ততার মাঝে ভালো আছেন।

বেশি কথা বলব না কোনো ক্লায়েন্টের জন্য ট্র্যাকিং সাপোর্ট এবং প্রজেক্ট প্রতি ১০% নিশ্চিত রেভিনিউ শেয়ার করতে আমি প্রস্তুত আছি যাস্ট একটি টেক্সট দিয়ে রাখবেন। 

ফুল ব্যাকএন্ড হ্যান্ডেল করতে আমি রেডি আছি ভাইয়া!`,
  },
  {
    id: 'dev-stage-5',
    stageNumber: 5,
    niche: 'Website Developer',
    name: 'Followup 5: Friendly Closer & Respect (Day 25)',
    content: `আসসালামুয়ালাইকুম, 

রেসপন্স না পাওয়ায় বুঝতে পারছি প্রজেক্ট ডেলিভারি নিয়ে বেশ চাপে আছেন। তাই আর মেসেজ দিয়ে বিরক্ত করব না ভাইয়া।

নাম্বারটি সেভ রাখলাম। ভবিষ্যতে কখনো জটিল ট্র্যাকিং সমস্যা বা ক্লায়েন্ট সাপোর্টে কোনো হেল্প লাগলে নির্দ্বিধায় নক দিতে পারেন।

আপনার  জন্য অনেক শুভকামনা!`,
  },
];

export const GENERAL_ENGLISH_TEMPLATES: CadenceTemplate[] = [
  {
    id: 'stage-0-initial',
    stageNumber: 0,
    niche: 'general',
    name: 'Stage 0: Initial Pitch (Short & Direct)',
    content: "Hey {name}, came across {company}'s web builds—really clean UI/UX! 🔥 Quick question: when your web development clients ask for Server-Side Tracking (Meta CAPI / GA4) to fix iOS17 ad tracking loss, does your team handle it in-house, or do you turn those requests down?",
  },
  {
    id: 'stage-1-fu1',
    stageNumber: 1,
    niche: 'general',
    name: 'Stage 1: Value-Drop & Wholesale Margin (Day 3)',
    content: "Hi {name}, following up on my previous note! With iOS 17 and Safari ITP, e-commerce stores are losing 30-40% of their ad conversion data. We partner with web studios as a backend White-Label Tracking Partner: you charge clients $400–$600, we do 100% of the technical cloud setup for wholesale, and your agency keeps $250+ pure margin with zero code headache. Open to a 1-minute overview?",
  },
  {
    id: 'stage-2-fu2',
    stageNumber: 2,
    niche: 'general',
    name: 'Stage 2: Free 5-Min Audit Offer (Day 7)',
    content: "Hey {name}, to make this completely risk-free: if you have an active client website (Shopify/WooCommerce), I'd be happy to run a complimentary 5-minute tracking audit showing any data leaks or missing purchase events. Zero obligations—just pure data so you can inspect our work quality before ever partnering. Should I check one of your live stores?",
  },
  {
    id: 'stage-3-fu3',
    stageNumber: 3,
    niche: 'general',
    name: 'Stage 3: Soft Check-in on Launches (Day 12)',
    content: "Hi {name}, quick soft check-in! Do you have any new client websites or e-commerce stores launching this month that might need bulletproof GTM Server-Side or Meta CAPI tracking?",
  },
  {
    id: 'stage-4-fu4',
    stageNumber: 4,
    niche: 'general',
    name: 'Stage 4: Alternative Angle - Dev Bandwidth Backup (Day 18)',
    content: "Hey {name}, I know how intense web development project deadlines can get for agencies! If your in-house developers are currently maxed out with design and code delivery, we're always ready to jump in as your technical backend tracking backup under NDA. Would circling back next month make more sense for your schedule?",
  },
  {
    id: 'stage-5-fu5',
    stageNumber: 5,
    niche: 'general',
    name: 'Stage 5: The Breakup Message (Day 25)',
    content: "Hi {name}, I assume partnering for server-side tracking isn't a priority for {company} right now, and I completely respect your time! I'll close out your file so I don't clutter your WhatsApp. If you ever need a reliable backend partner for CAPI or broken tracking down the road, feel free to drop a message here. Wishing you continued growth! 🥂",
  },
];

export const DEFAULT_CADENCE_TEMPLATES: CadenceTemplate[] = [
  ...BD_AGENCY_TEMPLATES,
  ...BD_DEVELOPER_TEMPLATES,
  ...GENERAL_ENGLISH_TEMPLATES,
];

export const SCRIPT_VARIANTS_MAP: Record<CadenceStageNumber, ScriptVariant[]> = {
  0: [
    {
      id: 'stg-0-var-a',
      label: 'Variant A: Direct Value Pitch',
      content: "Hey {name}, hope you're having a productive week! I came across your work at {company}. We help high-ticket businesses streamline their client acquisition and follow-up loops. Would you be open to a 10-minute chat this Thursday to see what we could drive for your pipeline?",
    },
    {
      id: 'stg-0-var-b',
      label: 'Variant B: Case Study & Numbers',
      content: "Hi {name}, saw what you're building at {company}. We recently helped a team in your niche increase their booked calls by 42% in 3 weeks through a multi-touch cadence. Would you be curious to see the 2-minute teardown breakdown?",
    },
    {
      id: 'stg-0-var-c',
      label: 'Variant C: Casual Short Question',
      content: "Hey {name}, quick question: are you currently looking to ramp up qualified outreach and booked calls for {company} this month?",
    },
  ],
  1: [
    {
      id: 'stg-1-var-a',
      label: 'Variant A: Gentle Bump (Value Recap)',
      content: "Hi {name}, following up on my previous note! Wanted to make sure it didn't get buried under your WhatsApp chats. Are you currently taking on new clients this quarter?",
    },
    {
      id: 'stg-1-var-b',
      label: 'Variant B: 1-Liner Check-in',
      content: "Hey {name}, floating this back to the top of your inbox. Did you get a chance to review my note regarding {company}?",
    },
    {
      id: 'stg-1-var-c',
      label: 'Variant C: Resource Offer',
      content: "Hi {name}, put together a 1-page cheatsheet on 5-stage follow-up cadence benchmarks. Happy to drop the PDF here if you'd like to take a look!",
    },
  ],
  2: [
    {
      id: 'stg-2-var-a',
      label: 'Variant A: Social Proof & Results',
      content: "Hey {name}, quick question: how are you currently handling cold outreach and follow-ups? We just helped a partner double their booked meetings in 14 days using this exact system. Happy to share a quick 2-minute video breakdown if you're curious!",
    },
    {
      id: 'stg-2-var-b',
      label: 'Variant B: Common Bottleneck',
      content: "Hi {name}, most founders we speak with tell us that 70% of potential deals drop off after the 1st follow-up. Are you seeing similar retention drop-offs with your inbound leads at {company}?",
    },
    {
      id: 'stg-2-var-c',
      label: 'Variant C: Direct Question',
      content: "Hey {name}, are qualified client calls a bottleneck for your team right now, or is capacity completely maxed out?",
    },
  ],
  3: [
    {
      id: 'stg-3-var-a',
      label: 'Variant A: Low-Friction Resource Offer',
      content: "Hi {name}, dropping by with a quick resource. We put together a zero-friction Outreach Playbook specifically for high-growth operators. Can I send the direct link over?",
    },
    {
      id: 'stg-3-var-b',
      label: 'Variant B: Complimentary Audit',
      content: "Hey {name}, I'd be happy to take 5 minutes to audit your current outreach scripts and share 3 quick tweaks that could lift your response rate. Free of charge, no pitch. Open to that?",
    },
    {
      id: 'stg-3-var-c',
      label: 'Variant C: Quick Case Study',
      content: "Hi {name}, thought you might find this relevant: here's how one of our clients booked 18 high-ticket discovery calls in 10 days using WhatsApp cadences. Want me to send the breakdown?",
    },
  ],
  4: [
    {
      id: 'stg-4-var-a',
      label: 'Variant A: Timing & Priority Check',
      content: "Hey {name}, I know you're super busy running operations! If this isn't top of mind right now, totally understand. Would circling back next month make more sense for your schedule?",
    },
    {
      id: 'stg-4-var-b',
      label: 'Variant B: Quick Question on Priorities',
      content: "Hi {name}, is scaling your outbound client pipeline a priority for this quarter, or are you focused on other areas for now?",
    },
    {
      id: 'stg-4-var-c',
      label: 'Variant C: Soft Reconnect',
      content: "Hey {name}, just wanted to respect your time. Should I follow up in a few weeks, or should I take a pause for now?",
    },
  ],
  5: [
    {
      id: 'stg-5-var-a',
      label: 'Variant A: Permission to Close (Breakup)',
      content: "Hi {name}, I don't want to bug you if this isn't relevant to your current priorities. I'll close out your file for now, but feel free to ping me whenever you're looking to optimize your pipeline. Wishing you continued growth!",
    },
    {
      id: 'stg-5-var-b',
      label: 'Variant B: Final Sign-off',
      content: "Hey {name}, assuming this isn't the right time for us to connect! I'll leave the ball in your court. Reach out anytime if you want to optimize your outreach systems. Wishing you and {company} all the best!",
    },
    {
      id: 'stg-5-var-c',
      label: 'Variant C: Clean Loop Closer',
      content: "Hi {name}, closing the loop here so I don't clutter your WhatsApp. If you ever need help with conversion workflows down the line, my door is always open. Cheers!",
    },
  ],
};

/**
 * Interpolates variables into template script
 */
export function interpolateTemplate(
  template: string,
  variables: {
    name?: string;
    company?: string;
    service?: string;
    my_name?: string;
  }
): string {
  let result = template;
  const name = variables.name?.trim() || 'there';
  const company = variables.company?.trim() || 'your team';
  const service = variables.service?.trim() || 'our CRM & outreach engine';
  const myName = variables.my_name?.trim() || 'Alex';

  result = result.replace(/\{name\}/gi, name);
  result = result.replace(/\{company\}/gi, company);
  result = result.replace(/\{service\}/gi, service);
  result = result.replace(/\{my_name\}/gi, myName);

  return result;
}

/**
 * Builds Universal WhatsApp API Link:
 * https://api.whatsapp.com/send?phone=${sanitizedPhone}&text=${encodeURIComponent(text)}
 */
export function buildWhatsAppUrl(phone: string, message: string): string {
  const sanitized = sanitizePhoneForWhatsApp(phone);
  const encodedText = encodeURIComponent(message);
  return `https://api.whatsapp.com/send?phone=${sanitized}&text=${encodedText}`;
}

/**
 * Get prefilled message for a lead and stage, matching niche-specific templates
 */
export function getPrefilledMessageForStage(
  lead: Lead,
  stageNumber: CadenceStageNumber,
  customTemplates?: CadenceTemplate[]
): string {
  const templates = customTemplates || DEFAULT_CADENCE_TEMPLATES;
  
  // 1. First priority: match stage number AND lead's niche
  let match = lead.niche
    ? templates.find((t) => t.stageNumber === stageNumber && t.niche === lead.niche)
    : undefined;

  // 2. Second priority: match stage number with 'general' or undefined niche
  if (!match) {
    match = templates.find(
      (t) => t.stageNumber === stageNumber && (!t.niche || t.niche === 'general')
    );
  }

  // 3. Fallback: any template matching stage number
  if (!match) {
    match = templates.find((t) => t.stageNumber === stageNumber);
  }

  const templateStr = match ? match.content : DEFAULT_CADENCE_TEMPLATES[stageNumber]?.content || 'Hello {name}!';
  
  const companyVal = lead.company || lead.name || 'আপনার টিম';

  return interpolateTemplate(templateStr, {
    name: lead.name,
    company: companyVal,
  });
}

/**
 * Quick 10-Min Google Meet WhatsApp Pitch when a prospect replies
 */
export function buildQuickMeetPitch(leadName: string): string {
  const firstName = leadName ? leadName.split(' ')[0] : 'there';
  return `Great to hear from you, ${firstName}! Let's hop on a quick 10-minute Google Meet this week so I can share my screen and show you our exact GTM & CAPI workflow for agency partners. Does Wednesday or Thursday suit you better?`;
}

export const WIN_BACK_TEMPLATES: ScriptVariant[] = [
  {
    id: 'winback-case-study',
    label: 'Angle 1: New Case Study Win',
    content: "Hey {name}, was thinking about {company}. We recently rolled out a new client acquisition campaign in your niche that drove 18 booked meetings in 10 days. Put together a 2-minute breakdown — would you be open to checking it out?",
  },
  {
    id: 'winback-growth-audit',
    label: 'Angle 2: Free 3-Point Teardown',
    content: "Hi {name}, hope things are going great at {company}! I put together a quick 3-point outreach audit for your team — zero pitch, just actionable ideas you can test internally. Mind if I drop the link here?",
  },
  {
    id: 'winback-crm-cleanup',
    label: 'Angle 3: Casual CRM Check-in',
    content: "Hey {name}, cleaning up my CRM and saw we connected a while back. Are you still actively heading growth and new client hunting at {company}?",
  },
];
