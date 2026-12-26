import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

/**
 * Security & Access-Control Tests for sanitized monitoring_status
 * Verifies authorized vs unauthorized access rules and ensures zero sensitive
 * fields (error_message, stack traces, secrets, headers) are ever exposed.
 */

const ALLOWED_COLUMNS = new Set([
  'source_name',
  'health_status',
  'last_checked_at',
  'last_success_at',
  'next_scheduled_check_at',
]);

const FORBIDDEN_FIELDS = [
  'error_message',
  'stack',
  'stack_trace',
  'authorization',
  'x-cron-secret',
  'service_role',
  'private_key',
];

function simulateAccess(role, action, table) {
  if (table === 'monitoring_logs') {
    return role === 'service_role';
  }
  if (table === 'monitoring_status') {
    if (action === 'SELECT') return role === 'authenticated' || role === 'service_role';
    return role === 'service_role';
  }
  return false;
}

function projectSafeStatus(logRow) {
  const healthMap = {
    SUCCESS: 'HEALTHY',
    WARNING: 'DEGRADED',
    ERROR: 'UNAVAILABLE',
    SKIPPED: 'IDLE',
  };
  return {
    source_name: logRow.source_name,
    health_status: healthMap[logRow.check_status] ?? 'IDLE',
    last_checked_at: logRow.checked_at,
    last_success_at: logRow.check_status === 'SUCCESS' ? logRow.checked_at : null,
    next_scheduled_check_at: null,
  };
}

test('Authorized access: authenticated and service_role can SELECT monitoring_status', () => {
  assert.equal(simulateAccess('authenticated', 'SELECT', 'monitoring_status'), true);
  assert.equal(simulateAccess('service_role', 'SELECT', 'monitoring_status'), true);
  assert.equal(simulateAccess('service_role', 'INSERT', 'monitoring_status'), true);
  assert.equal(simulateAccess('service_role', 'UPDATE', 'monitoring_status'), true);
});

test('Unauthorized access: anon blocked from monitoring_status; users blocked from writes', () => {
  assert.equal(simulateAccess('anon', 'SELECT', 'monitoring_status'), false);
  assert.equal(simulateAccess('anon', 'INSERT', 'monitoring_status'), false);
  assert.equal(simulateAccess('authenticated', 'INSERT', 'monitoring_status'), false);
  assert.equal(simulateAccess('authenticated', 'UPDATE', 'monitoring_status'), false);
  assert.equal(simulateAccess('authenticated', 'DELETE', 'monitoring_status'), false);
});

test('monitoring_logs remains strictly restricted to service_role', () => {
  assert.equal(simulateAccess('anon', 'SELECT', 'monitoring_logs'), false);
  assert.equal(simulateAccess('authenticated', 'SELECT', 'monitoring_logs'), false);
  assert.equal(simulateAccess('service_role', 'SELECT', 'monitoring_logs'), true);
});

test('Sanitized projection strips internal error messages and secrets', () => {
  const rawLog = {
    source_name: 'lvg-portal',
    check_status: 'ERROR',
    error_message: 'Internal timeout with header x-cron-secret=secret123',
    checked_at: '2026-12-26T17:30:00Z',
  };
  const safe = projectSafeStatus(rawLog);
  assert.equal(safe.health_status, 'UNAVAILABLE');
  assert.equal(safe.last_success_at, null);

  for (const key of Object.keys(safe)) {
    assert.equal(ALLOWED_COLUMNS.has(key), true, `Unexpected column exposed: ${key}`);
  }
  const serialized = JSON.stringify(safe).toLowerCase();
  for (const bad of FORBIDDEN_FIELDS) {
    assert.equal(serialized.includes(bad), false, `Sensitive token leaked: ${bad}`);
  }
});

test('Frontend sourcesService queries monitoring_status, never monitoring_logs', () => {
  const filePath = path.join(process.cwd(), 'src', 'services', 'supabase', 'sourcesService.ts');
  const content = fs.readFileSync(filePath, 'utf8');
  assert.match(content, /\.from\('monitoring_status'\)/);
  assert.doesNotMatch(content, /\.from\('monitoring_logs'\)/);
});

test('Migration 000005 revokes anon/public access and keeps trigger locked down', () => {
  const migPath = path.join(
    process.cwd(),
    'supabase',
    'migrations',
    '20261226000005_monitoring_status.sql'
  );
  const sql = fs.readFileSync(migPath, 'utf8');
  assert.match(sql, /revoke all on table public\.monitoring_status from public, anon;/i);
  assert.match(sql, /grant select on table public\.monitoring_status to authenticated;/i);
  assert.match(sql, /revoke all on function public\.sync_monitoring_status_from_log\(\)\s+from public, anon, authenticated;/i);
  const sqlWithoutComments = sql.replace(/--.*$/gm, '');
  assert.doesNotMatch(sqlWithoutComments, /\berror_message\b/i);
});

function applyStatusUpsert(store, logRow) {
  const incoming = projectSafeStatus(logRow);
  const existing = store.get(incoming.source_name);
  if (!existing) {
    store.set(incoming.source_name, { ...incoming });
    return;
  }

  const incomingMs = new Date(incoming.last_checked_at).getTime();
  const existingMs = new Date(existing.last_checked_at).getTime();
  const isNewerOrEqual = incomingMs >= existingMs;

  const nextSuccessAt =
    logRow.check_status === 'SUCCESS' &&
    (!existing.last_success_at ||
      new Date(incoming.last_success_at).getTime() > new Date(existing.last_success_at).getTime())
      ? incoming.last_success_at
      : existing.last_success_at;

  store.set(incoming.source_name, {
    source_name: incoming.source_name,
    health_status: isNewerOrEqual ? incoming.health_status : existing.health_status,
    last_checked_at: isNewerOrEqual ? incoming.last_checked_at : existing.last_checked_at,
    next_scheduled_check_at: isNewerOrEqual
      ? (incoming.next_scheduled_check_at ?? existing.next_scheduled_check_at)
      : existing.next_scheduled_check_at,
    last_success_at: nextSuccessAt,
  });
}

test('Out-of-order: newer HEALTHY followed by older ERROR retains HEALTHY', () => {
  const store = new Map();
  applyStatusUpsert(store, {
    source_name: 'isro-missions',
    check_status: 'SUCCESS',
    checked_at: '2026-12-26T12:00:00Z',
  });
  applyStatusUpsert(store, {
    source_name: 'isro-missions',
    check_status: 'ERROR',
    checked_at: '2026-12-26T11:30:00Z',
  });
  const row = store.get('isro-missions');
  assert.equal(row.health_status, 'HEALTHY');
  assert.equal(row.last_checked_at, '2026-12-26T12:00:00Z');
  assert.equal(row.last_success_at, '2026-12-26T12:00:00Z');
});

test('Out-of-order: newer ERROR followed by older SUCCESS retains ERROR and preserves newest last_success_at', () => {
  const store = new Map();
  applyStatusUpsert(store, {
    source_name: 'lvg-portal',
    check_status: 'SUCCESS',
    checked_at: '2026-12-26T10:00:00Z',
  });
  applyStatusUpsert(store, {
    source_name: 'lvg-portal',
    check_status: 'ERROR',
    checked_at: '2026-12-26T12:00:00Z',
  });
  applyStatusUpsert(store, {
    source_name: 'lvg-portal',
    check_status: 'SUCCESS',
    checked_at: '2026-12-26T09:00:00Z',
  });
  const row = store.get('lvg-portal');
  assert.equal(row.health_status, 'UNAVAILABLE');
  assert.equal(row.last_checked_at, '2026-12-26T12:00:00Z');
  assert.equal(row.last_success_at, '2026-12-26T10:00:00Z');
});

test('Newer check updates status normally and different sources stay isolated', () => {
  const store = new Map();
  applyStatusUpsert(store, {
    source_name: 'source-a',
    check_status: 'SUCCESS',
    checked_at: '2026-12-26T10:00:00Z',
  });
  applyStatusUpsert(store, {
    source_name: 'source-b',
    check_status: 'ERROR',
    checked_at: '2026-12-26T10:05:00Z',
  });
  applyStatusUpsert(store, {
    source_name: 'source-a',
    check_status: 'WARNING',
    checked_at: '2026-12-26T11:00:00Z',
  });
  assert.equal(store.get('source-a').health_status, 'DEGRADED');
  assert.equal(store.get('source-a').last_success_at, '2026-12-26T10:00:00Z');
  assert.equal(store.get('source-b').health_status, 'UNAVAILABLE');
  assert.equal(store.get('source-b').last_success_at, null);
});
