---
name: postgres-rls-audit
description: Use for schema, migrations, row-level security, the append-only audit trigger, the PGlite test setup and the SQL test suite. Load before any change under db/.
---

# Postgres schema, RLS and audit

## Use when
Any change under db/, any new table, policy, trigger or function, and the gate:db suite.

## Migrations
- Location: db/migrations/NNNN_description.sql, applied in filename order.
- Once a migration has been applied in any environment, never edit it. Add a new one.
- A fresh database must apply all migrations with no errors.
- Use standard PostgreSQL SQL. Do not use PGlite-only features.

## Core tables (minimum)
institutions, user_profiles (role, institution_id), deposits, deposit_documents (sha256), verification_records, discrepancies, rules, release_requests (quote_snapshot jsonb), clearance_records, alerts, audit_entries.

## Append-only audit
- audit_entries has a BEFORE UPDATE OR DELETE trigger that raises an exception.
- Test: an UPDATE and a DELETE both fail, and the row count does not change.
- Production migrations also revoke UPDATE and DELETE on that table from the application role.

## Row-level security
- Enable RLS on every business table. Deny by default.
- Institution users: read and write only rows whose institution matches their profile.
- Other roles: policies per role, following the role matrix in ASSUMPTIONS.md.
- Auditors have read-only access, with no write policy.
- Test each role against each table: allowed rows visible, others invisible, writes refused where not permitted.

## PGlite test shim
PGlite is PostgreSQL compiled to WebAssembly. It has no Supabase auth.uid() or auth schema.
- Create a function app_current_user() that reads a session variable set by the test harness with set_config('app.user_id', ..., true).
- Policies call app_current_user(), not auth.uid(), so the same migration runs in both environments. In Supabase, define app_current_user() to return auth.uid().
- Pin the @electric-sql/pglite version in package.json and record it in ARCHITECTURE.md.

## Separation of duties in SQL
A release approval row must not have the same user id as the verification row for that deposit. Enforce this with a constraint or trigger, and test that it refuses the insert.

## Done when
gate:db covers append-only audit, RLS per role, separation of duties and the illegal-transition constraint, and all pass.
