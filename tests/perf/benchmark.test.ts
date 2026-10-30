import { describe, it, expect, beforeAll } from 'vitest';
import { createTestDb } from '@/lib/db';
import { PGlite } from '@electric-sql/pglite';
import { seedBulkDeposits } from '@/lib/seed';
import { 
  getRoleDashboard, 
  searchDeposits, 
  getDepositTimeline, 
  exportDepositsToCSV 
} from '@/lib/dashboard-service';

describe('Performance Benchmark: 5,000 Synthetic Deposits (Milestone M7 Gate)', () => {
  let db: PGlite;
  let totalInserted: number;
  let officerUserId: string;

  beforeAll(async () => {
    db = await createTestDb();

    // Create a demo officer user
    const userRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role)
      VALUES ('perf.officer@aicte.gov.in', 'hash', 'Performance Scrutiny Officer', 'REGIONAL_OFFICER')
      RETURNING id;
    `);
    officerUserId = userRes.rows[0].id;

    // Seed 5,000 synthetic deposits
    const startTime = performance.now();
    totalInserted = await seedBulkDeposits(5000, db);
    const duration = performance.now() - startTime;
    console.log(`Successfully seeded ${totalInserted} deposits in ${(duration / 1000).toFixed(2)}s`);
  }, 90000); // Allow up to 90s for bulk seeding in Wasm Postgres

  it('1. Bulk count: exactly 5,000 synthetic deposits exist in registry', async () => {
    const res = await db.query<{ count: string }>(`SELECT COUNT(*)::text as count FROM deposits WHERE is_synthetic = true;`);
    const count = parseInt(res.rows[0].count, 10);
    expect(count).toBeGreaterThanOrEqual(5000);
  });

  it('2. Dashboard aggregations query response time on 5,000 records', async () => {
    const start = performance.now();
    const dashboard = await getRoleDashboard(officerUserId, 'REGIONAL_OFFICER', undefined, db);
    const duration = performance.now() - start;

    console.log(`[PERF] getRoleDashboard on 5,000 deposits: ${duration.toFixed(2)}ms`);
    expect(dashboard.counts.total).toBeGreaterThanOrEqual(5000);
    expect(duration).toBeLessThan(1000); // Must be under 1 second
  });

  it('3. Multi-criteria filtered search with pagination on 5,000 records', async () => {
    const start = performance.now();
    const searchResult = await searchDeposits({
      state: 'Active',
      minAmount: 1500000,
      maxAmount: 5000000,
      limit: 25,
      page: 1,
    }, { role: 'REGIONAL_OFFICER' }, db);
    const duration = performance.now() - start;

    console.log(`[PERF] searchDeposits (state+amount filter) on 5,000 deposits: ${duration.toFixed(2)}ms`);
    expect(searchResult.deposits.length).toBeLessThanOrEqual(25);
    expect(searchResult.total).toBeGreaterThan(0);
    expect(duration).toBeLessThan(500); // Must be under 500ms
  });

  it('4. Timeline query performance for single deposit', async () => {
    // Pick first deposit
    const firstDep = await db.query<{ id: string }>(`SELECT id FROM deposits LIMIT 1;`);
    const depId = firstDep.rows[0].id;

    const start = performance.now();
    const history = await getDepositTimeline(depId, { role: 'REGIONAL_OFFICER' }, db);
    const duration = performance.now() - start;

    console.log(`[PERF] getDepositTimeline: ${duration.toFixed(2)}ms`);
    expect(Array.isArray(history.timeline)).toBe(true);
    expect(duration).toBeLessThan(200); // Under 200ms
  });

  it('5. Filtered CSV export performance on 5,000 records', async () => {
    const start = performance.now();
    const csv = await exportDepositsToCSV({
      state: 'Expiring',
      limit: 500,
    }, { role: 'REGIONAL_OFFICER' }, db);
    const duration = performance.now() - start;

    console.log(`[PERF] exportDepositsToCSV (500 rows): ${duration.toFixed(2)}ms`);
    expect(csv).toContain('Reference Number');
    expect(duration).toBeLessThan(1500); // Under 1.5s
  });
});
