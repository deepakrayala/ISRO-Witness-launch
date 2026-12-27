import assert from 'node:assert/strict';
import { test } from 'node:test';

/**
 * Postponement, Repeated Delay, Cancellation & Deduplication Tests
 */

function classifyMissionStatus(input) {
  if (input.isCompletedVerified) {
    return { status: 'completed', verificationLevel: 'OFFICIAL_CONFIRMED', displayLabel: 'Completed' };
  }
  if (input.isCancelledOfficial) {
    return { status: 'cancelled', verificationLevel: 'OFFICIAL_CONFIRMED', displayLabel: 'Officially Cancelled' };
  }
  if (input.isCancelledReported) {
    return { status: 'cancelled', verificationLevel: 'REPORTED', displayLabel: 'Cancelled (Reported)' };
  }
  if (input.isInProgress) {
    return { status: 'in_progress', verificationLevel: 'OFFICIAL_CONFIRMED', displayLabel: 'In Progress' };
  }
  if (input.postponementCount > 2) {
    return { status: 'delayed', verificationLevel: input.hasSufficientEvidence ? 'REPORTED' : 'UNKNOWN', displayLabel: 'Delayed' };
  }
  if (input.postponementCount >= 1) {
    return { status: 'postponed', verificationLevel: input.hasSufficientEvidence ? 'REPORTED' : 'UNKNOWN', displayLabel: 'Postponed' };
  }
  if (!input.hasSufficientEvidence) {
    return { status: 'unknown', verificationLevel: 'UNKNOWN', displayLabel: 'Unknown' };
  }
  return { status: 'upcoming', verificationLevel: 'OFFICIAL_CONFIRMED', displayLabel: 'Upcoming' };
}

function buildPostponementEventKey(missionId, prevVal, newVal) {
  const norm = (v) => (v ?? 'none').trim().toLowerCase().replace(/\s+/g, '-');
  return `postpone:${missionId}:${norm(prevVal)}->${norm(newVal)}`;
}

test('1 & 2 postponements classify as postponed (never auto-cancelled)', () => {
  const r1 = classifyMissionStatus({
    currentStatus: 'upcoming', postponementCount: 1,
    isCompletedVerified: false, isInProgress: false,
    isCancelledOfficial: false, isCancelledReported: false, hasSufficientEvidence: true,
  });
  const r2 = classifyMissionStatus({
    currentStatus: 'postponed', postponementCount: 2,
    isCompletedVerified: false, isInProgress: false,
    isCancelledOfficial: false, isCancelledReported: false, hasSufficientEvidence: true,
  });
  assert.equal(r1.status, 'postponed');
  assert.equal(r2.status, 'postponed');
});

test('3+ distinct postponements classify as delayed and stay delayed until launched/cancelled', () => {
  const r3 = classifyMissionStatus({
    currentStatus: 'postponed', postponementCount: 3,
    isCompletedVerified: false, isInProgress: false,
    isCancelledOfficial: false, isCancelledReported: false, hasSufficientEvidence: true,
  });
  assert.equal(r3.status, 'delayed');
  assert.equal(r3.displayLabel, 'Delayed');
});

test('Repeated discovery of the same schedule change does not increment postponement count', () => {
  const events = new Set();
  let count = 0;

  const record = (prevDate, nextDate) => {
    const key = buildPostponementEventKey('m1', prevDate, nextDate);
    if (!events.has(key)) {
      events.add(key);
      count++;
    }
  };

  record('2027-01-10', '2027-01-25'); // First report
  record('2027-01-10', '2027-01-25'); // Rediscovered same article / 2nd news outlet
  assert.equal(count, 1);

  record('2027-01-25', '2027-02-14'); // New distinct postponement
  assert.equal(count, 2);

  record('2027-02-14', '2027-03-01'); // 3rd distinct postponement -> Delayed
  assert.equal(count, 3);
});

test('Reported vs Official cancellation are distinguished clearly', () => {
  const rep = classifyMissionStatus({
    currentStatus: 'delayed', postponementCount: 3,
    isCompletedVerified: false, isInProgress: false,
    isCancelledOfficial: false, isCancelledReported: true, hasSufficientEvidence: true,
  });
  const off = classifyMissionStatus({
    currentStatus: 'delayed', postponementCount: 3,
    isCompletedVerified: false, isInProgress: false,
    isCancelledOfficial: true, isCancelledReported: false, hasSufficientEvidence: true,
  });
  assert.equal(rep.status, 'cancelled');
  assert.equal(rep.verificationLevel, 'REPORTED');
  assert.equal(off.status, 'cancelled');
  assert.equal(off.verificationLevel, 'OFFICIAL_CONFIRMED');
  assert.equal(off.displayLabel, 'Officially Cancelled');
});

test('Successful launch transitions delayed mission to completed', () => {
  const res = classifyMissionStatus({
    currentStatus: 'delayed', postponementCount: 4,
    isCompletedVerified: true, isInProgress: false,
    isCancelledOfficial: false, isCancelledReported: false, hasSufficientEvidence: true,
  });
  assert.equal(res.status, 'completed');
  assert.equal(res.verificationLevel, 'OFFICIAL_CONFIRMED');
});

test('Insufficient evidence classifies as unknown', () => {
  const res = classifyMissionStatus({
    currentStatus: 'unknown', postponementCount: 0,
    isCompletedVerified: false, isInProgress: false,
    isCancelledOfficial: false, isCancelledReported: false, hasSufficientEvidence: false,
  });
  assert.equal(res.status, 'unknown');
  assert.equal(res.verificationLevel, 'UNKNOWN');
});
