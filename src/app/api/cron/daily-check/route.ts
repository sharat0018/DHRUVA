import { NextRequest, NextResponse } from 'next/server';
import { runDailyCheck, processPendingAlerts, ConsoleAlertTransport } from '@/lib/alerts-service';

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    const secret = process.env.CRON_SECRET;
    
    // Check cron secret if configured
    if (secret && authHeader !== `Bearer ${secret}`) {
      return NextResponse.json({ error: 'Unauthorized: Invalid cron secret' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const today = body.today ? new Date(body.today) : new Date();

    const checkResult = await runDailyCheck({ today });
    const dispatchResult = await processPendingAlerts(new ConsoleAlertTransport());

    return NextResponse.json({
      success: true,
      checkResult,
      dispatchResult,
    });
  } catch (err: any) {
    console.error('Cron job error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  return POST(req);
}

