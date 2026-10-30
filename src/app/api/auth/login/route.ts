import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { runDatabaseSeed } from '@/lib/seed';
import crypto from 'crypto';
import { UserRole } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password, quickRole } = body;

    const db = await getDb();

    // Ensure database is seeded with baseline demo accounts
    await runDatabaseSeed({ allowDemoDefaults: true }, db);

    let user: any = null;

    if (quickRole) {
      // Quick role login for evaluation
      const res = await db.query<any>(`
        SELECT u.id, u.email, u.name, u.role, u.institution_id, i.name as institution_name, i.code as institution_code
        FROM users u
        LEFT JOIN institutions i ON i.id = u.institution_id
        WHERE u.role = $1
        ORDER BY u.created_at ASC
        LIMIT 1;
      `, [quickRole]);

      if (res.rows.length > 0) {
        user = res.rows[0];
      }
    } else if (email && password) {
      const hash = crypto.createHash('sha256').update(password).digest('hex');
      const res = await db.query<any>(`
        SELECT u.id, u.email, u.name, u.role, u.institution_id, i.name as institution_name, i.code as institution_code, u.password_hash
        FROM users u
        LEFT JOIN institutions i ON i.id = u.institution_id
        WHERE u.email = $1;
      `, [email.toLowerCase().trim()]);

      if (res.rows.length === 0 || res.rows[0].password_hash !== hash) {
        return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
      }

      user = res.rows[0];
      delete user.password_hash;
    } else {
      return NextResponse.json({ error: 'Please provide credentials or select a quick role.' }, { status: 400 });
    }

    if (!user) {
      return NextResponse.json({ error: 'User account not found.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role as UserRole,
        institutionId: user.institution_id,
        institutionName: user.institution_name,
        institutionCode: user.institution_code,
      },
    });
  } catch (err: any) {
    console.error('Auth login error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

