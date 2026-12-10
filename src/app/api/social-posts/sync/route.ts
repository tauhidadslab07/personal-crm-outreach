import { NextRequest, NextResponse } from 'next/server';
import { SocialPost } from '@/types/crm';

const GITHUB_API_STATE_URL =
  'https://api.github.com/repos/tauhidadslab07/Social-Media-Automation/contents/published_state.json';
const GITHUB_RAW_STATE_URL =
  'https://raw.githubusercontent.com/tauhidadslab07/Social-Media-Automation/master/published_state.json';
const GITHUB_RAW_TOPICS_URL =
  'https://raw.githubusercontent.com/tauhidadslab07/Social-Media-Automation/master/topics_timeless_60days.json';

function formatSlotLabel(slot?: string): string {
  switch ((slot || '').toLowerCase()) {
    case 'google_ads':
      return 'Google Ads';
    case 'facebook_ads':
      return 'Facebook Ads';
    case 'server_side':
      return 'Server-Side';
    default:
      return slot ? slot.replace(/_/g, ' ') : '';
  }
}

interface PublishedHistoryItem {
  day: number;
  slot?: string;
  date?: string;
  item?: string;
  reddit_source?: string;
  facebook_post_id?: string;
  linkedin_post_id?: string;
  status?: string;
  error?: string;
}

interface PublishedStateData {
  paused?: boolean;
  current_day?: number;
  history?: PublishedHistoryItem[];
}

interface TopicItem {
  day: number;
  item?: string;
  headline?: string;
  date?: string;
}

async function fetchPublishedState(): Promise<{ data: PublishedStateData; source: string }> {
  // 1. Try zero-cache GitHub Contents API first
  try {
    const apiRes = await fetch(GITHUB_API_STATE_URL, {
      headers: {
        Accept: 'application/vnd.github.raw+json',
        'User-Agent': 'Nexus-CRM-Sync',
      },
      cache: 'no-store',
    });
    if (apiRes.ok) {
      return { data: await apiRes.json(), source: 'github_api_realtime' };
    }
  } catch (err) {
    console.warn('GitHub API fetch failed, falling back to raw URL:', err);
  }

  // 2. Fallback to raw.githubusercontent.com
  const rawRes = await fetch(GITHUB_RAW_STATE_URL, { cache: 'no-store' });
  if (!rawRes.ok) {
    throw new Error(`Failed to fetch from GitHub: ${rawRes.statusText}`);
  }
  return { data: await rawRes.json(), source: 'github_raw' };
}

export async function GET(req: NextRequest) {
  try {
    void req.nextUrl.searchParams;
    const { data: publishedData, source: fetchSource } = await fetchPublishedState();

    // Fetch legacy topics list as optional fallback for older entries without reddit_source
    const topicsMap = new Map<number, TopicItem>();
    try {
      const topicsRes = await fetch(GITHUB_RAW_TOPICS_URL, { cache: 'no-store' });
      if (topicsRes.ok) {
        const topicsList = await topicsRes.json();
        if (Array.isArray(topicsList)) {
          for (const t of topicsList) {
            topicsMap.set(t.day, t);
          }
        }
      }
    } catch (e) {
      console.warn('Could not fetch topics JSON:', e);
    }

    const posts: SocialPost[] = [];
    const history = Array.isArray(publishedData.history) ? publishedData.history : [];

    history.forEach((item: PublishedHistoryItem, idx: number) => {
      const topic = topicsMap.get(item.day);
      const slotLabel = formatSlotLabel(item.slot);
      const slotKey = item.slot || `idx-${idx}`;
      const baseTitle = slotLabel
        ? `[${slotLabel}] Day ${item.day}: ${item.item}`
        : `Day ${item.day}: ${item.item}`;

      const contentText = item.reddit_source
        ? `Reddit Source: ${item.reddit_source}`
        : topic?.headline || item.item;

      const isPublished = item.status === 'PUBLISHED';
      const isFailed = item.status === 'FAILED';
      const date = item.date || new Date().toISOString().slice(0, 10);

      // Facebook Post
      if (item.facebook_post_id || isFailed || isPublished) {
        const fbUrl = item.facebook_post_id
          ? `https://www.facebook.com/1325501797313655/posts/${String(item.facebook_post_id).replace('1325501797313655_', '')}`
          : undefined;

        posts.push({
          id: `sp-fb-day-${item.day}-${slotKey}`,
          platform: 'facebook',
          title: `${baseTitle} (Facebook)`,
          content: contentText,
          postUrl: fbUrl,
          mediaType: 'image',
          status: isPublished ? 'published' : 'draft',
          scheduledDate: date,
          scheduledTime: '20:30',
          publishedAt: isPublished ? `${date}T14:30:00Z` : undefined,
          notes: isFailed
            ? `❌ Failed: ${item.error || 'Publishing error'}`
            : `Auto-published (${slotLabel || 'Automation'})`,
          createdAt: date,
        });
      }

      // LinkedIn Post
      if (item.linkedin_post_id || isFailed || isPublished) {
        const liUrl = item.linkedin_post_id
          ? `https://www.linkedin.com/feed/update/${item.linkedin_post_id}`
          : undefined;

        posts.push({
          id: `sp-li-day-${item.day}-${slotKey}`,
          platform: 'linkedin',
          title: `${baseTitle} (LinkedIn)`,
          content: contentText,
          postUrl: liUrl,
          mediaType: 'image',
          status: isPublished ? 'published' : 'draft',
          scheduledDate: date,
          scheduledTime: '20:30',
          publishedAt: isPublished ? `${date}T14:30:00Z` : undefined,
          notes: isFailed
            ? `❌ Failed: ${item.error || 'Publishing error'}`
            : `Auto-published (${slotLabel || 'Automation'})`,
          createdAt: date,
        });
      }
    });

    // Add upcoming scheduled post for the next day if topic exists
    const currentDay = publishedData.current_day || 23;
    const nextDayNum = currentDay + 1;
    const nextTopic = topicsMap.get(nextDayNum);
    if (nextTopic) {
      const today = new Date().toISOString().slice(0, 10);
      posts.push({
        id: `sp-fb-day-${nextDayNum}-scheduled`,
        platform: 'facebook',
        title: `Day ${nextDayNum}: ${nextTopic.item} (Facebook)`,
        content: nextTopic.headline,
        mediaType: 'image',
        status: 'scheduled',
        scheduledDate: nextTopic.date || today,
        scheduledTime: '20:30',
        notes: 'Upcoming scheduled post',
        createdAt: today,
      });

      posts.push({
        id: `sp-li-day-${nextDayNum}-scheduled`,
        platform: 'linkedin',
        title: `Day ${nextDayNum}: ${nextTopic.item} (LinkedIn)`,
        content: nextTopic.headline,
        mediaType: 'image',
        status: 'scheduled',
        scheduledDate: nextTopic.date || today,
        scheduledTime: '20:30',
        notes: 'Upcoming scheduled post',
        createdAt: today,
      });
    }

    return NextResponse.json(
      {
        success: true,
        source: fetchSource,
        paused: Boolean(publishedData.paused),
        currentDay,
        count: posts.length,
        posts,
        syncedAt: new Date().toISOString(),
      },
      {
        headers: { 'Access-Control-Allow-Origin': '*' },
      }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal server error during sync';
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
