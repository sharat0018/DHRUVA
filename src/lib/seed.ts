import { PGlite } from '@electric-sql/pglite';
import { getDb } from './db';
import { seedRuleTable } from './rules-engine';
import { recordAudit } from './audit';
import { storeDocument } from './storage';
import crypto from 'crypto';

export interface SeedOptions {
  allowDemoDefaults?: boolean;
  perfCount?: number;
}

export async function runDatabaseSeed(options: SeedOptions = {}, dbClient?: PGlite): Promise<{
  institutionsCount: number;
  usersCount: number;
  depositsCount: number;
}> {
  const db = dbClient || await getDb();

  // 1. Seed rules
  await seedRuleTable(db);

  // 2. Demo passwords from environment or demo defaults if allowed
  const allowDefaults = options.allowDemoDefaults || process.env.DEMO_MODE === 'true';
  const getPassword = (envKey: string, fallback: string) => {
    const val = process.env[envKey];
    if (val) return val;
    if (allowDefaults) return fallback;
    throw new Error(`MISSING_ENV_SECRET: ${envKey} must be set. Set DEMO_MODE=true or ALLOW_DEMO_DEFAULTS=true for local demo.`);
  };

  // Helper to hash password
  const hashPassword = (pwd: string) => crypto.createHash('sha256').update(pwd).digest('hex');

  // 3. Seed Synthetic Institutions
  const institutions = [
    { name: 'Apex Institute of Technology (SYNTHETIC)', code: 'AIET-SYN-101', type: 'Private-Self Financed', region: 'Northern' },
    { name: 'Bharati Institute of Engineering (SYNTHETIC)', code: 'BIE-SYN-202', type: 'Govt-Aided', region: 'Western' },
    { name: 'Coimbatore Technical Campus (SYNTHETIC)', code: 'CTC-SYN-303', type: 'Private-Self Financed', region: 'Southern' },
    { name: 'Durgapur Polytechnic Institute (SYNTHETIC)', code: 'DPI-SYN-404', type: 'Govt', region: 'Eastern' },
  ];

  const instIds: string[] = [];
  for (const inst of institutions) {
    const existing = await db.query<{ id: string }>(`SELECT id FROM institutions WHERE code = $1;`, [inst.code]);
    if (existing.rows.length === 0) {
      const res = await db.query<{ id: string }>(`
        INSERT INTO institutions (name, code, institution_type, region, is_synthetic)
        VALUES ($1, $2, $3, $4, true) RETURNING id;
      `, [inst.name, inst.code, inst.type, inst.region]);
      instIds.push(res.rows[0].id);
    } else {
      instIds.push(existing.rows[0].id);
    }
  }

  const primaryInstId = instIds[0];

  // 4. Seed Demo Users for each Role
  const demoUsers = [
    {
      email: 'admin@aicte.gov.in',
      name: 'Dr. R. K. Sharma (AICTE Admin)',
      role: 'AICTE_ADMINISTRATOR',
      pwd: getPassword('DEMO_ADMIN_PASSWORD', 'Admin@AICTE2025!'),
      instId: null,
    },
    {
      email: 'regional.officer@aicte.gov.in',
      name: 'Sh. P. K. Verma (Regional Officer North)',
      role: 'REGIONAL_OFFICER',
      pwd: getPassword('DEMO_REGIONAL_OFFICER_PASSWORD', 'Regional@AICTE2025!'),
      instId: null,
    },
    {
      email: 'verifier@aicte.gov.in',
      name: 'Smt. Anjali Roy (Verification Officer)',
      role: 'VERIFICATION_OFFICER',
      pwd: getPassword('DEMO_VERIFIER_PASSWORD', 'Verifier@AICTE2025!'),
      instId: null,
    },
    {
      email: 'approver1@aicte.gov.in',
      name: 'Prof. S. N. Bose (Release Approver 1)',
      role: 'RELEASE_APPROVER',
      pwd: getPassword('DEMO_APPROVER_PASSWORD', 'Approver@AICTE2025!'),
      instId: null,
    },
    {
      email: 'approver2@aicte.gov.in',
      name: 'Dr. M. S. Swaminathan (Member Secretary / Approver 2)',
      role: 'RELEASE_APPROVER',
      pwd: getPassword('DEMO_APPROVER2_PASSWORD', 'Approver2@AICTE2025!'),
      instId: null,
    },
    {
      email: 'institution@apex.edu',
      name: 'Registrar Apex Institute (Institution User)',
      role: 'INSTITUTION_USER',
      pwd: getPassword('DEMO_INSTITUTION_PASSWORD', 'Inst@AICTE2025!'),
      instId: primaryInstId,
    },
    {
      email: 'auditor@aicte.gov.in',
      name: 'Audit Directorate Officer (Auditor)',
      role: 'AUDITOR',
      pwd: getPassword('DEMO_AUDITOR_PASSWORD', 'Auditor@AICTE2025!'),
      instId: null,
    },
  ];

  const userIds = new Map<string, string>();
  for (const u of demoUsers) {
    const existing = await db.query<{ id: string }>(`SELECT id FROM users WHERE email = $1;`, [u.email]);
    if (existing.rows.length === 0) {
      const res = await db.query<{ id: string }>(`
        INSERT INTO users (email, password_hash, name, role, institution_id, is_synthetic)
        VALUES ($1, $2, $3, $4, $5, true) RETURNING id;
      `, [u.email, hashPassword(u.pwd), u.name, u.role, u.instId]);
      userIds.set(u.role, res.rows[0].id);
    } else {
      userIds.set(u.role, existing.rows[0].id);
    }
  }

  const instUserId = userIds.get('INSTITUTION_USER')!;
  const verifierId = userIds.get('VERIFICATION_OFFICER')!;

  // 5. Seed Core Demo Scenarios
  const demoDeposits = [
    // Case 1: PS-1 (New Submission & Verification)
    {
      ref: 'FDR-DEMO-PS1-NEW',
      amount: 2500000.00,
      bank: 'State Bank of India',
      branch: 'Parliament Street, New Delhi',
      issue: '2024-01-01',
      maturity: '2034-01-01',
      lockIn: '2034-01-01',
      state: 'Furnished',
      source: 'INSTITUTION_SUBMITTED',
      instId: primaryInstId,
    },
    // Case 2: PS-2 (Validity tracking - Expiring in 45 days)
    {
      ref: 'FDR-DEMO-PS2-EXPIRING-45D',
      amount: 1500000.00,
      bank: 'Canara Bank',
      branch: 'Connaught Place',
      issue: '2014-06-15',
      maturity: '2024-06-15',
      lockIn: '2024-06-15',
      state: 'Active',
      source: 'BANK_CONFIRMED',
      instId: primaryInstId,
    },
    // Case 3: PS-3 (Approaching maturity - 7 days left, alert escalation)
    {
      ref: 'FDR-DEMO-PS3-MATURING-7D',
      amount: 2000000.00,
      bank: 'Bank of Baroda',
      branch: 'Nehru Place',
      issue: '2014-05-08',
      maturity: '2024-05-08',
      lockIn: '2024-05-08',
      state: 'Expiring',
      source: 'BANK_CONFIRMED',
      instId: primaryInstId,
    },
    // Case 4: PS-4 (Renewal chain - Matured ready for replacement)
    {
      ref: 'FDR-DEMO-PS4-PARENT-MATURED',
      amount: 1000000.00,
      bank: 'Punjab National Bank',
      branch: 'Rajendra Place',
      issue: '2014-01-01',
      maturity: '2024-01-01',
      lockIn: '2024-01-01',
      state: 'Matured',
      source: 'BANK_CONFIRMED',
      instId: instIds[1],
    },
    // Case 5: PS-5 (Discrepancy: Submitted 25L vs Confirmed 20L)
    {
      ref: 'FDR-DEMO-PS5-DISCREPANCY-MISMATCH',
      amount: 2500000.00,
      bank: 'Union Bank of India',
      branch: 'Chandni Chowk',
      issue: '2024-01-01',
      maturity: '2034-01-01',
      lockIn: '2034-01-01',
      state: 'Discrepancy',
      source: 'INSTITUTION_SUBMITTED',
      instId: primaryInstId,
    },
    // Case 6: PS-6 (High Value Release: 60L requiring dual approval)
    {
      ref: 'FDR-DEMO-PS6-HIGHVALUE-DUAL-60L',
      amount: 6000000.00,
      bank: 'Indian Bank',
      branch: 'South Extension',
      issue: '2014-01-01',
      maturity: '2024-01-01',
      lockIn: '2024-01-01',
      state: 'Matured',
      source: 'BANK_CONFIRMED',
      instId: instIds[2],
    },
  ];

  let seededCount = 0;
  for (const dep of demoDeposits) {
    const existing = await db.query<{ id: string }>(`SELECT id FROM deposits WHERE reference_number = $1;`, [dep.ref]);
    let depId: string;
    if (existing.rows.length === 0) {
      const res = await db.query<{ id: string }>(`
        INSERT INTO deposits (
          institution_id, deposit_type, reference_number, bank_name, branch,
          amount, issue_date, maturity_date, lock_in_end_date, current_state,
          metadata, is_synthetic
        ) VALUES (
          $1, 'FDR', $2, $3, $4, $5, $6, $7, $8, $9, $10, true
        ) RETURNING id;
      `, [
        dep.instId,
        dep.ref,
        dep.bank,
        dep.branch,
        dep.amount,
        dep.issue,
        dep.maturity,
        dep.lockIn,
        dep.state,
        JSON.stringify({ verification_source: dep.source, is_demo_scenario: true }),
      ]);
      depId = res.rows[0].id;
      seededCount++;

      // Attach dummy PDF receipt
      await storeDocument({
        depositId: depId,
        documentType: 'FDR_RECEIPT',
        fileName: `${dep.ref}_Receipt.pdf`,
        fileBuffer: Buffer.from(`%PDF-1.4\nSynthetic Instrument Receipt for ${dep.ref}\n%%EOF`),
        uploaderId: instUserId,
      }, db);

      // If discrepancy case, insert discrepancy record
      if (dep.ref.includes('DISCREPANCY')) {
        await db.query(`
          INSERT INTO discrepancies (deposit_id, field_name, submitted_value, confirmed_value, status)
          VALUES ($1, 'amount', '2500000', '2000000', 'open');
        `, [depId]);
      }

      // If high value case, insert NOC
      if (dep.ref.includes('PS6')) {
        await storeDocument({
          depositId: depId,
          documentType: 'NOC',
          fileName: 'AICTE_Regional_NOC.pdf',
          fileBuffer: Buffer.from('%PDF-1.4\nAICTE Headquarters Release NOC\n%%EOF'),
          uploaderId: instUserId,
        }, db);
        await db.query(`
          INSERT INTO verification_records (deposit_id, method, result, evidence_reference, verified_by)
          VALUES ($1, 'manual_review', 'confirmed', 'evidence-demo-ps6', $2);
        `, [depId, verifierId]);
      }
    }
  }

  return {
    institutionsCount: instIds.length,
    usersCount: userIds.size,
    depositsCount: seededCount,
  };
}

/**
 * Bulk synthetic deposit generator for Milestone M7 performance testing (e.g. 5,000 deposits).
 */
export async function seedBulkDeposits(count: number = 5000, dbClient?: PGlite): Promise<number> {
  const db = dbClient || await getDb();

  // Get existing institutions
  const instRes = await db.query<{ id: string }>(`SELECT id FROM institutions LIMIT 10;`);
  if (instRes.rows.length === 0) {
    await runDatabaseSeed({ allowDemoDefaults: true }, db);
  }
  const instIds = (await db.query<{ id: string }>(`SELECT id FROM institutions;`)).rows.map(r => r.id);

  const states = ['Active', 'Expiring', 'Matured', 'Furnished', 'Verified', 'Released', 'Discrepancy'];
  const banks = ['State Bank of India', 'Punjab National Bank', 'Canara Bank', 'Bank of Baroda', 'Union Bank of India'];
  const branches = ['Connaught Place', 'Nehru Place', 'MG Road', 'Anna Salai', 'Bandra West', 'Park Street'];

  console.log(`Generating ${count} synthetic deposits for performance benchmark...`);

  const batchSize = 500;
  let inserted = 0;

  for (let batch = 0; batch < count; batch += batchSize) {
    const currentBatch = Math.min(batchSize, count - batch);
    const valueTuples: string[] = [];

    for (let i = 0; i < currentBatch; i++) {
      const idx = batch + i + 1;
      const instId = instIds[idx % instIds.length];
      const state = states[idx % states.length];
      const bank = banks[idx % banks.length];
      const branch = branches[idx % branches.length];
      const amount = (1000000 + (idx % 80) * 100000).toFixed(2);
      const ref = `FDR-PERF-SYN-${String(idx).padStart(6, '0')}`;
      const year = 2014 + (idx % 10);
      const issue = `${year}-01-01`;
      const maturity = `${year + 10}-01-01`;

      valueTuples.push(`(
        '${instId}', 'FDR', '${ref}', '${bank}', '${branch}',
        ${amount}, '${issue}', '${maturity}', '${maturity}', '${state}',
        '{"is_perf_synthetic": true, "verification_source": "SYSTEM_CALCULATED"}'::jsonb, true
      )`);
    }

    await db.query(`
      INSERT INTO deposits (
        institution_id, deposit_type, reference_number, bank_name, branch,
        amount, issue_date, maturity_date, lock_in_end_date, current_state,
        metadata, is_synthetic
      ) VALUES ${valueTuples.join(',\n')};
    `);

    inserted += currentBatch;
  }

  return inserted;
}

