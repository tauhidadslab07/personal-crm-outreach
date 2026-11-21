import { NextRequest, NextResponse } from 'next/server';
import { SocialPost } from '@/types/crm';

export async function GET() {
  try {
    // 1. Fetch published state from GitHub
    const publishedRes = await fetch(
      'https://raw.githubusercontent.com/tauhidadslab07/Social-Media-Automation/master/published_state.json',
      { cache: 'no-store' }
    );

    if (!publishedRes.ok) {
      return NextResponse.json(
        { success: false, error: `Failed to fetch from GitHub: ${publishedRes.statusText}` },
        { status: 502 }
      );
    }

    const publishedData = await publishedRes.json();

    // 2. Fetch topics list for titles, headlines & concepts
    let topicsMap = new Map<number, any>();
    try {
      const topicsRes = await fetch(
        'https://raw.githubusercontent.com/tauhidadslab07/Social-Media-Automation/master/topics_timeless_60days.json',
        { cache: 'no-store' }
      );
      if (topicsRes.ok) {
        const topicsList = await topicsRes.json();
        for (const t of topicsList) {
          topicsMap.set(t.day, t);
        }
      }
    } catch (e) {
      console.warn('Could not fetch topics JSON:', e);
    }

    const posts: SocialPost[] = [];
    const history = Array.isArray(publishedData.history) ? publishedData.history : [];

    for (const item of history) {
      const topic = topicsMap.get(item.day);
      const headline = topic ? topic.headline : item.item;
      const title = `Day ${item.day}: ${item.item}`;
      const isPublished = item.status === 'PUBLISHED';
      const isFailed = item.status === 'FAILED';
      const date = item.date;

      // Facebook Post
      if (item.facebook_post_id || isFailed || isPublished) {
        const fbUrl = item.facebook_post_id
          ? `https://www.facebook.com/1325501797313655/posts/${item.facebook_post_id.replace('1325501797313655_', '')}`
          : undefined;

        posts.push({
          id: `sp-fb-day-${item.day}`,
          platform: 'facebook',
          title: `${title} (Facebook)`,
          content: headline,
          postUrl: fbUrl,
          mediaType: 'image',
          status: isPublished ? 'published' : 'draft',
          scheduledDate: date,
          scheduledTime: '20:30',
          publishedAt: isPublished ? `${date}T14:30:00Z` : undefined,
          notes: isFailed
            ? `❌ Failed: ${item.error || 'Publishing error'}`
            : 'Auto-published via Social Media Automation',
          createdAt: date,
        });
      }

      // LinkedIn Post
      if (item.linkedin_post_id || isFailed || isPublished) {
        const liUrl = item.linkedin_post_id
          ? `https://www.linkedin.com/feed/update/${item.linkedin_post_id}`
          : undefined;

        posts.push({
          id: `sp-li-day-${item.day}`,
          platform: 'linkedin',
          title: `${title} (LinkedIn)`,
          content: headline,
          postUrl: liUrl,
          mediaType: 'image',
          status: isPublished ? 'published' : 'draft',
          scheduledDate: date,
          scheduledTime: '20:30',
          publishedAt: isPublished ? `${date}T14:30:00Z` : undefined,
          notes: isFailed
            ? `❌ Failed: ${item.error || 'Publishing error'}`
            : 'Auto-published via Social Media Automation',
          createdAt: date,
        });
      }
    }

    // Add upcoming scheduled post for the next day
    const currentDay = publishedData.current_day || 15;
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
        notes: 'Upcoming scheduled post for Timeless 60-Day Campaign',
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
        notes: 'Upcoming scheduled post for Timeless 60-Day Campaign',
        createdAt: today,
      });
    }

    return NextResponse.json({
      success: true,
      currentDay,
      count: posts.length,
      posts,
      syncedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Internal server error during sync' },
      { status: 500 }
    );
  }
}
