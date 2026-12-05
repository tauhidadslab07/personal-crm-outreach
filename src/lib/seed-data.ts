import { Lead, CadenceStage, Meeting, Project, Task, CadenceTemplate, Niche, SenderProfile, SocialPost, JobPost } from '@/types/crm';
import { DEFAULT_CADENCE_TEMPLATES } from './whatsapp';
import { DEFAULT_BD_LEADS, DEFAULT_BD_STAGES } from './bd-leads-data';
import { DEFAULT_DUBAI_DETAILING_LEADS, DEFAULT_DUBAI_STAGES } from './dubai-leads-data';
import { getTodayISO, addDays } from './date-utils';
import { DEFAULT_JOB_POSTS } from './seed-jobs';

export { DEFAULT_JOB_POSTS };

export const DEFAULT_SOCIAL_POSTS: SocialPost[] = [
  {
    id: 'post-1',
    platform: 'linkedin',
    title: 'Server-Side Tracking (Meta CAPI) vs Client-Side Pixel - কেন এজেন্সিদের এখন সতর্ক হতে হবে',
    content: 'iOS 17 এবং Safari ITP আপডেটের কারণে ব্রাউজার পিক্সেল এখন ৩০-৪০% কনভার্সন ডেটা ড্রপ করছে। ওয়েব এজেন্সিদের জন্য হোয়াইট-লেবেল ট্র্যাকিং পার্টনারশিপের সুযোগ...',
    postUrl: 'https://linkedin.com',
    mediaType: 'carousel',
    status: 'published',
    scheduledDate: getTodayISO(),
    scheduledTime: '10:30',
    publishedAt: new Date().toISOString(),
    metrics: { views: 340, likes: 28, comments: 6 },
    notes: 'B2B এজেন্সিদের কাছ থেকে ৩টি ইনবক্স ইনকোয়ারি এসেছে',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'post-2',
    platform: 'facebook',
    title: 'ই-কমার্স ওয়েবসাইটের অ্যাড অপ্টিমাইজেশনে First-Party Server Data এর ভূমিকা',
    content: 'Meta CAPI & GA4 Server Container সেটআপ কীভাবে ই-কমার্সের রিটার্ন অন অ্যাড স্পেন্ড (ROAS) বাড়ায় তার একটি কেস-স্টাডি...',
    postUrl: 'https://facebook.com',
    mediaType: 'image',
    status: 'published',
    scheduledDate: getTodayISO(),
    scheduledTime: '15:00',
    publishedAt: new Date().toISOString(),
    metrics: { views: 512, likes: 45, comments: 12 },
    notes: 'ই-কমার্স ক্লায়েন্ট গ্রুপে শেয়ার করা হয়েছে',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'post-3',
    platform: 'linkedin',
    title: 'ওয়েব ডেভেলপারদের জন্য ১০% ফ্ল্যাট রেভিনিউ শেয়ার মডেল: হোয়াইট-লেবেল পার্টনারশিপ',
    content: 'ওয়েবসাইট ডেলিভারির পর ক্লায়েন্টকে সার্ভার ট্র্যাকিং অফার করে ডেভেলপাররা কোনো কোডিং প্যারা ছাড়াই বাড়তি প্রফিট করতে পারেন...',
    postUrl: 'https://linkedin.com',
    mediaType: 'text',
    status: 'scheduled',
    scheduledDate: addDays(getTodayISO(), 1),
    scheduledTime: '11:00',
    notes: 'কাল সকাল ১১টায় পোস্ট শিডিউল করা',
    createdAt: new Date().toISOString(),
  },
];

export const DEFAULT_SENDER_PROFILES: SenderProfile[] = [
  {
    id: 'sender-primary',
    name: 'Primary Line (Main Agency)',
    phone: '+1 (415) 555-0199',
    isDefault: true,
  },
  {
    id: 'sender-hunter-2',
    name: 'Secondary SIM (Hunter 2)',
    phone: '+44 7911 123456',
    isDefault: false,
  },
  {
    id: 'sender-backup',
    name: 'Backup Warm Line',
    phone: '+971 50 987 6543',
    isDefault: false,
  },
];

export const DEFAULT_NICHES: Niche[] = [
  {
    id: 'niche-website-developer',
    name: 'Website Developer',
    description: 'Freelance & professional web developers, frontend engineers, fullstack programmers',
    color: 'emerald',
    icon: 'Code',
    targetAudience: 'Freelance Developers, Frontend Engineers, Fullstack Web Devs',
  },
  {
    id: 'niche-web-dev-agency',
    name: 'Website Development Agency',
    description: 'Web development studios, digital agency owners, boutique web design & build firms',
    color: 'cyan',
    icon: 'Building2',
    targetAudience: 'Agency Owners, Technical Directors, Managing Partners',
  },
  {
    id: 'niche-auto-detailing-dubai',
    name: 'Auto Detailing & Car Coating Studios',
    description: 'High-ticket PPF, ceramic coating, and luxury auto detailing studios in Dubai / UAE',
    color: 'amber',
    icon: 'Car',
    targetAudience: 'Detailing Studio Owners, General Managers, Marketing Heads',
  },
];

export function getInitialSeedData(): {
  leads: Lead[];
  stages: CadenceStage[];
  meetings: Meeting[];
  projects: Project[];
  tasks: Task[];
  templates: CadenceTemplate[];
  niches: Niche[];
  senderProfiles: SenderProfile[];
  socialPosts: SocialPost[];
  jobs: JobPost[];
} {
  return {
    leads: [...DEFAULT_DUBAI_DETAILING_LEADS, ...DEFAULT_BD_LEADS],
    stages: [...DEFAULT_DUBAI_STAGES, ...DEFAULT_BD_STAGES],
    meetings: [],
    projects: [],
    tasks: [],
    templates: DEFAULT_CADENCE_TEMPLATES,
    niches: DEFAULT_NICHES,
    senderProfiles: DEFAULT_SENDER_PROFILES,
    socialPosts: DEFAULT_SOCIAL_POSTS,
    jobs: DEFAULT_JOB_POSTS,
  };
}
