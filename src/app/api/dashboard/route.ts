import { NextRequest, NextResponse } from 'next/server';
import { getRoleDashboard } from '@/lib/dashboard-service';
import { UserRole } from '@/lib/types';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const role = (searchParams.get('role') as UserRole) || 'AUDITOR';
    const institutionId = searchParams.get('institutionId') || undefined;
    const userId = searchParams.get('userId') || 'system-user';

    const data = await getRoleDashboard(userId, role, institutionId);
    return NextResponse.json(data);
  } catch (err: any) {
    console.error('Dashboard stats API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
