import assert from 'node:assert/strict';
import { test } from 'node:test';

/**
 * Automated Reminder & Notification State-Machine Test Suite
 * Uses pure mock data and simulated time. NEVER sends real push notifications.
 */

const HOUR = 3600 * 1000;

function shouldSendReminder(input) {
  if (input.registered) return { shouldSend: false, reason: 'registered' };
  if (input.acknowledged) return { shouldSend: false, reason: 'acknowledged' };
  if (input.alertStatus !== 'ACTIVE') return { shouldSend: false, reason: 'inactive' };
  if (input.registrationStatus !== 'OPEN') return { shouldSend: false, reason: 'reg_not_open' };
  if (input.missionStatus === 'cancelled' || input.missionStatus === 'completed') {
    return { shouldSend: false, reason: 'mission_ended' };
  }
  if (!input.pushEnabled) return { shouldSend: false, reason: 'push_disabled' };
  if (!input.repeatRemindersEnabled) return { shouldSend: false, reason: 'repeat_disabled' };
  if (!input.nextReminderAtIso) return { shouldSend: false, reason: 'no_schedule' };
  if (new Date(input.nextReminderAtIso).getTime() > new Date(input.nowIso).getTime()) {
    return { shouldSend: false, reason: 'not_due' };
  }
  return { shouldSend: true, reason: 'due' };
}

function makeEventId(userId, missionId, type, seq) {
  return `${type}:${missionId}:${userId}:${seq}`;
}

function simulateSystem() {
  const alerts = new Map();
  const history = new Set();
  const sentLog = [];
  const devices = new Map(); // userId -> [{ token, active }]

  function addDevice(userId, token, valid = true) {
    const list = devices.get(userId) ?? [];
    list.push({ token, active: true, valid });
    devices.set(userId, list);
  }

  function deliver(userId, missionId, type, seq, nowIso) {
    const eventId = makeEventId(userId, missionId, type, seq);
    if (history.has(eventId)) return { delivered: 0, duplicate: true, cleaned: 0 };
    history.add(eventId);

    const userDevices = (devices.get(userId) ?? []).filter((d) => d.active);
    let delivered = 0;
    let cleaned = 0;

    for (const dev of userDevices) {
      if (!dev.valid) {
        dev.active = false; // Invalid FCM token cleanup
        cleaned++;
      } else {
        sentLog.push({ userId, missionId, type, seq, token: dev.token, nowIso });
        delivered++;
      }
    }
    return { delivered, duplicate: false, cleaned };
  }

  function onRegistrationOpen(userId, mission, nowIso, intervalHours = 48) {
    const key = `${userId}:${mission.id}`;
    if (alerts.has(key)) return { created: false };
    alerts.set(key, {
      userId,
      missionId: mission.id,
      alertStatus: 'ACTIVE',
      acknowledged: false,
      registered: false,
      reminderCount: 1,
      nextReminderAtIso: new Date(new Date(nowIso).getTime() + intervalHours * HOUR).toISOString(),
    });
    const res = deliver(userId, mission.id, 'REGISTRATION_OPEN', 1, nowIso);
    return { created: true, ...res };
  }

  function processReminders(mission, registrationStatus, nowIso, pushEnabled = true, repeat = true, intervalHours = 48) {
    const results = [];
    for (const alert of alerts.values()) {
      if (alert.missionId !== mission.id) continue;
      const decision = shouldSendReminder({
        alertStatus: alert.alertStatus,
        acknowledged: alert.acknowledged,
        registered: alert.registered,
        registrationStatus,
        missionStatus: mission.status,
        pushEnabled,
        repeatRemindersEnabled: repeat,
        nextReminderAtIso: alert.nextReminderAtIso,
        nowIso,
      });
      if (!decision.shouldSend) {
        results.push({ skipped: true, reason: decision.reason });
        continue;
      }
      const nextSeq = alert.reminderCount + 1;
      const res = deliver(alert.userId, mission.id, 'REMINDER', nextSeq, nowIso);
      if (!res.duplicate) {
        alert.reminderCount = nextSeq;
        alert.nextReminderAtIso = new Date(
          new Date(nowIso).getTime() + intervalHours * HOUR
        ).toISOString();
      }
      results.push({ skipped: false, ...res });
    }
    return results;
  }

  function acknowledge(userId, missionId) {
    const alert = alerts.get(`${userId}:${missionId}`);
    if (!alert) return;
    alert.acknowledged = true;
    alert.alertStatus = 'ACKNOWLEDGED';
    alert.nextReminderAtIso = null;
  }

  function markRegistered(userId, missionId) {
    const alert = alerts.get(`${userId}:${missionId}`);
    if (!alert) return;
    alert.registered = true;
    alert.acknowledged = true;
    alert.alertStatus = 'REGISTERED';
    alert.nextReminderAtIso = null;
  }

  return { alerts, history, sentLog, devices, addDevice, onRegistrationOpen, processReminders, acknowledge, markRegistered };
}

test('1 & 2. Registration opening triggers instant notification and schedules +48h reminder', () => {
  const sys = simulateSystem();
  sys.addDevice('u1', 'tok-android-1', true);
  const t0 = '2026-12-26T10:00:00.000Z';
  const res = sys.onRegistrationOpen('u1', { id: 'm1', status: 'upcoming' }, t0);

  assert.equal(res.created, true);
  assert.equal(res.delivered, 1);
  assert.equal(sys.sentLog.length, 1);
  assert.equal(
    sys.alerts.get('u1:m1').nextReminderAtIso,
    '2026-12-28T10:00:00.000Z'
  );
});

test('3 & 4. 48-hour reminder and repeated reminders fire only when due', () => {
  const sys = simulateSystem();
  sys.addDevice('u1', 'tok-1', true);
  const mission = { id: 'm1', status: 'upcoming' };
  sys.onRegistrationOpen('u1', mission, '2026-12-26T10:00:00.000Z');

  // At +24h: not due yet
  const early = sys.processReminders(mission, 'OPEN', '2026-12-27T10:00:00.000Z');
  assert.equal(early[0].skipped, true);
  assert.equal(early[0].reason, 'not_due');

  // At +48h: 2nd notification sent
  const due1 = sys.processReminders(mission, 'OPEN', '2026-12-28T10:00:00.000Z');
  assert.equal(due1[0].delivered, 1);

  // At +96h: 3rd notification sent
  const due2 = sys.processReminders(mission, 'OPEN', '2026-12-30T10:00:00.000Z');
  assert.equal(due2[0].delivered, 1);
  assert.equal(sys.sentLog.length, 3);
});

test('5. Acknowledgement stops all future reminders', () => {
  const sys = simulateSystem();
  sys.addDevice('u1', 'tok-1', true);
  const mission = { id: 'm1', status: 'upcoming' };
  sys.onRegistrationOpen('u1', mission, '2026-12-26T10:00:00.000Z');
  sys.acknowledge('u1', 'm1');

  const res = sys.processReminders(mission, 'OPEN', '2026-12-28T12:00:00.000Z');
  assert.equal(res[0].skipped, true);
  assert.equal(res[0].reason, 'acknowledged');
  assert.equal(sys.sentLog.length, 1);
});

test('6. Marking registered stops all future reminders', () => {
  const sys = simulateSystem();
  sys.addDevice('u1', 'tok-1', true);
  const mission = { id: 'm1', status: 'upcoming' };
  sys.onRegistrationOpen('u1', mission, '2026-12-26T10:00:00.000Z');
  sys.markRegistered('u1', 'm1');

  const res = sys.processReminders(mission, 'OPEN', '2026-12-28T12:00:00.000Z');
  assert.equal(res[0].skipped, true);
  assert.equal(res[0].reason, 'registered');
});

test('7. Official registration closure stops pending reminders', () => {
  const sys = simulateSystem();
  sys.addDevice('u1', 'tok-1', true);
  const mission = { id: 'm1', status: 'upcoming' };
  sys.onRegistrationOpen('u1', mission, '2026-12-26T10:00:00.000Z');

  const res = sys.processReminders(mission, 'CLOSED', '2026-12-28T12:00:00.000Z');
  assert.equal(res[0].skipped, true);
  assert.equal(res[0].reason, 'reg_not_open');
});

test('8. Mission cancellation stops pending reminders', () => {
  const sys = simulateSystem();
  sys.addDevice('u1', 'tok-1', true);
  sys.onRegistrationOpen('u1', { id: 'm1', status: 'upcoming' }, '2026-12-26T10:00:00.000Z');

  const res = sys.processReminders({ id: 'm1', status: 'cancelled' }, 'OPEN', '2026-12-28T12:00:00.000Z');
  assert.equal(res[0].skipped, true);
  assert.equal(res[0].reason, 'mission_ended');
});

test('9. Duplicate prevention blocks concurrent double-sends', () => {
  const sys = simulateSystem();
  sys.addDevice('u1', 'tok-1', true);
  const mission = { id: 'm1', status: 'upcoming' };
  const first = sys.onRegistrationOpen('u1', mission, '2026-12-26T10:00:00.000Z');
  const second = sys.onRegistrationOpen('u1', mission, '2026-12-26T10:00:05.000Z');

  assert.equal(first.delivered, 1);
  assert.equal(second.created, false);
  assert.equal(sys.sentLog.length, 1);
});

test('10 & 11. Multiple devices receive alerts while invalid FCM tokens are cleaned up', () => {
  const sys = simulateSystem();
  sys.addDevice('u1', 'tok-android-good', true);
  sys.addDevice('u1', 'tok-desktop-good', true);
  sys.addDevice('u1', 'tok-stale-invalid', false);

  const res = sys.onRegistrationOpen('u1', { id: 'm1', status: 'upcoming' }, '2026-12-26T10:00:00.000Z');
  assert.equal(res.delivered, 2);
  assert.equal(res.cleaned, 1);
  assert.equal(
    sys.devices.get('u1').filter((d) => d.active).length,
    2
  );
});
