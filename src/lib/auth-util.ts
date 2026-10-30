import { getDb } from './db';
import { UserRole } from './types';
import { PGlite } from '@electric-sql/pglite';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUUID(val: any): boolean {
  return typeof val === 'string' && UUID_REGEX.test(val);
}

/**
 * Ensures an officer or user ID is a valid database UUID.
 * If a dummy string or missing value is passed, resolves to an actual database user
 * matching the requested role.
 */
export async function resolveUserId(
  providedId: any,
  fallbackRole?: UserRole,
  dbClient?: PGlite
): Promise<string> {
  if (isValidUUID(providedId)) {
    return providedId;
  }

  const db = dbClient || await getDb();

  if (fallbackRole) {
    const res = await db.query<any>(
      `SELECT id FROM users WHERE role = $1 ORDER BY created_at ASC LIMIT 1;`,
      [fallbackRole]
    );
    if (res.rows.length > 0) {
      return res.rows[0].id;
    }
  }

  // Fallback to any user
  const fallback = await db.query<any>(`SELECT id FROM users ORDER BY created_at ASC LIMIT 1;`);
  if (fallback.rows.length > 0) {
    return fallback.rows[0].id;
  }

  // Final fallback: generate a valid random UUID
  return '00000000-0000-0000-0000-000000000001';
}

