import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const DB_FILE = path.join(process.cwd(), 'crm_database.json');

// GET: Read current crm_database.json from disk
export async function GET() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      return NextResponse.json({ success: false, error: 'Database file not found' }, { status: 404 });
    }
    const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST: Save state directly from browser to disk
export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    if (!payload || !payload.data) {
      return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
    }

    payload.exportedAt = new Date().toISOString();
    fs.writeFileSync(DB_FILE, JSON.stringify(payload, null, 2), 'utf-8');

    return NextResponse.json({ success: true, message: 'Database saved to disk successfully' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
