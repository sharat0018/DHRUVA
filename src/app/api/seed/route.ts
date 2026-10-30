import { NextRequest, NextResponse } from 'next/server';
import { runDatabaseSeed, seedBulkDeposits } from '@/lib/seed';
import { getDb } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { bulkCount = 0 } = body;

    const db = await getDb();
    const demoResult = await runDatabaseSeed({ allowDemoDefaults: true }, db);

    let bulkSeeded = 0;
    if (bulkCount > 0) {
      bulkSeeded = await seedBulkDeposits(bulkCount, db);
    }

    return NextResponse.json({
      message: 'Database seeded successfully',
      demo: demoResult,
      bulkSeeded,
    });
  } catch (err: any) {
    console.error('Seed API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

