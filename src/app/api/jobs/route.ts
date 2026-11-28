import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_JOB_POSTS } from '@/lib/seed-jobs';

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

// GET /api/jobs - returns 9 AM hunter job feed with optional country or category filtering
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const country = searchParams.get('country');
  const category = searchParams.get('category');
  const localOnly = searchParams.get('localOnly');

  let results = [...DEFAULT_JOB_POSTS];

  if (country && country !== 'all') {
    results = results.filter((j) => j.country.toLowerCase() === country.toLowerCase());
  }

  if (category && category !== 'all') {
    results = results.filter((j) => j.category.toLowerCase() === category.toLowerCase());
  }

  if (localOnly === 'true') {
    results = results.filter((j) => j.isLocalBusiness);
  }

  return NextResponse.json(
    {
      success: true,
      scanTime: '09:00 AM',
      rule: 'Tracking: Any Industry | Paid Media: Local Business Only',
      count: results.length,
      jobs: results,
    },
    {
      headers: {
        'Access-Control-Allow-Origin': '*',
      },
    }
  );
}
