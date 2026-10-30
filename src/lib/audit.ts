import { PGlite } from '@electric-sql/pglite';
import { getDb } from './db';
import { AuditEntry } from './types';

export interface CreateAuditParams {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  beforeState?: Record<string, any> | null;
  afterState?: Record<string, any> | null;
  reason?: string | null;
}

/**
 * Records an immutable audit log entry.
 * Can be run within an existing database transaction/connection or against the default db.
 */
export async function recordAudit(
  params: CreateAuditParams,
  dbClient?: PGlite
): Promise<AuditEntry> {
  const db = dbClient || await getDb();

  const res = await db.query<AuditEntry>(`
    INSERT INTO audit_entries (
      actor_id, action, entity_type, entity_id, before_state, after_state, reason
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7
    ) RETURNING 
      id, actor_id, action, entity_type, entity_id, 
      before_state, after_state, reason, created_at;
  `, [
    params.actorId || null,
    params.action,
    params.entityType,
    params.entityId,
    params.beforeState ? JSON.stringify(params.beforeState) : null,
    params.afterState ? JSON.stringify(params.afterState) : null,
    params.reason || null,
  ]);

  return res.rows[0];
}

