import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
import path from 'path';

let dbInstance: PGlite | null = null;
let isMigrated = false;

export interface SessionContext {
  userId?: string;
  role?: string;
  institutionId?: string;
}

/**
 * Returns the singleton database instance.
 * Defaults to in-memory PGlite for tests, or persistent directory for local dev.
 */
export async function getDb(): Promise<PGlite> {
  if (!dbInstance) {
    const dataDir = process.env.NODE_ENV === 'test' 
      ? undefined 
      : path.resolve(process.cwd(), '.data/pglite');
      
    if (dataDir && !fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    dbInstance = new PGlite(dataDir);
    await runMigrations(dbInstance);
  }
  return dbInstance;
}

/**
 * Creates a fresh, isolated in-memory PGlite instance for testing.
 */
export async function createTestDb(): Promise<PGlite> {
  const testDb = new PGlite();
  await runMigrations(testDb);
  return testDb;
}

/**
 * Runs all SQL migrations in db/migrations in alphabetical/numerical order.
 */
export async function runMigrations(db: PGlite): Promise<void> {
  // Check if initial schema already executed in persistent database
  try {
    const checkRes = await db.query<{ tbl: string | null }>(`SELECT to_regclass('public.institutions') as tbl;`);
    if (checkRes.rows[0]?.tbl) {
      isMigrated = true;
      return;
    }
  } catch {
    // If check fails on empty database, proceed with migrations
  }

  const migrationsDir = path.resolve(process.cwd(), 'db/migrations');
  if (!fs.existsSync(migrationsDir)) {
    throw new Error(`Migrations directory not found at ${migrationsDir}`);
  }

  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const filePath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(filePath, 'utf-8');
    try {
      await db.exec(sql);
    } catch (err: any) {
      console.error(`Failed to execute migration ${file}:`, err);
      throw err;
    }
  }
  isMigrated = true;
}

/**
 * Execute a query with parameters on the database.
 */
export async function query<T = any>(
  sql: string, 
  params: any[] = []
): Promise<{ rows: T[]; affectedRows?: number }> {
  const db = await getDb();
  const res = await db.query<T>(sql, params);
  return {
    rows: res.rows,
    affectedRows: res.affectedRows,
  };
}

/**
 * Execute operations within a session context (setting RLS variables).
 */
export async function withSession<T>(
  session: SessionContext,
  fn: (db: PGlite) => Promise<T>,
  providedDb?: PGlite
): Promise<T> {
  const db = providedDb || await getDb();
  
  // Set session configuration variables
  if (session.userId) {
    await db.exec(`SELECT set_config('app.current_user_id', '${session.userId}', false);`);
  } else {
    await db.exec(`SELECT set_config('app.current_user_id', '', false);`);
  }

  if (session.role) {
    await db.exec(`SELECT set_config('app.current_user_role', '${session.role}', false);`);
  } else {
    await db.exec(`SELECT set_config('app.current_user_role', '', false);`);
  }

  if (session.institutionId) {
    await db.exec(`SELECT set_config('app.current_institution_id', '${session.institutionId}', false);`);
  } else {
    await db.exec(`SELECT set_config('app.current_institution_id', '', false);`);
  }

  // Switch to unprivileged role so PostgreSQL enforces RLS
  await db.exec('SET ROLE app_user;');

  try {
    return await fn(db);
  } finally {
    await db.exec('RESET ROLE;');
    // Reset session configuration variables
    await db.exec(`SELECT set_config('app.current_user_id', '', false);`);
    await db.exec(`SELECT set_config('app.current_user_role', '', false);`);
    await db.exec(`SELECT set_config('app.current_institution_id', '', false);`);
  }
}
