/**
 * Pure, testable reminder & alert state-machine rules shared conceptually
 * with automated tests and Edge Functions.
 */
export const DEFAULT_REMINDER_INTERVAL_HOURS = 48;

export interface ReminderDecisionInput {
  alertStatus: 'ACTIVE' | 'ACKNOWLEDGED' | 'REGISTERED' | 'CLOSED';
  acknowledged: boolean;
  registered: boolean;
  registrationStatus: 'OPEN' | 'CLOSED' | 'NOT_YET_OPEN' | 'UNKNOWN';
  missionStatus: 'upcoming' | 'completed' | 'postponed' | 'cancelled';
  pushEnabled: boolean;
  repeatRemindersEnabled: boolean;
  nextReminderAtIso: string | null;
  nowIso: string;
}

export interface ReminderDecision {
  shouldSend: boolean;
  reason: string;
}

export function shouldSendReminder(input: ReminderDecisionInput): ReminderDecision {
  if (input.registered) {
    return { shouldSend: false, reason: 'User already marked mission as registered.' };
  }
  if (input.acknowledged) {
    return { shouldSend: false, reason: 'User already acknowledged the alert.' };
  }
  if (input.alertStatus !== 'ACTIVE') {
    return { shouldSend: false, reason: `Alert status is ${input.alertStatus}.` };
  }
  if (input.registrationStatus !== 'OPEN') {
    return { shouldSend: false, reason: `Registration is ${input.registrationStatus}.` };
  }
  if (input.missionStatus === 'cancelled' || input.missionStatus === 'completed') {
    return { shouldSend: false, reason: `Mission is ${input.missionStatus}.` };
  }
  if (!input.pushEnabled) {
    return { shouldSend: false, reason: 'Push notifications disabled by user.' };
  }
  if (!input.repeatRemindersEnabled) {
    return { shouldSend: false, reason: 'Repeat reminders disabled by user.' };
  }
  if (!input.nextReminderAtIso) {
    return { shouldSend: false, reason: 'No next reminder timestamp scheduled.' };
  }

  const dueMs = new Date(input.nextReminderAtIso).getTime();
  const nowMs = new Date(input.nowIso).getTime();
  if (Number.isNaN(dueMs) || dueMs > nowMs) {
    return { shouldSend: false, reason: 'Reminder is not due yet.' };
  }

  return { shouldSend: true, reason: 'Reminder is due and all guardrails passed.' };
}

export function buildUniqueEventId(
  userId: string,
  missionId: string,
  notificationType: 'REGISTRATION_OPEN' | 'REMINDER',
  sequenceNumber: number
): string {
  return `${notificationType}:${missionId}:${userId}:${sequenceNumber}`;
}

export function computeNextReminderIso(
  fromIso: string,
  intervalHours: number = DEFAULT_REMINDER_INTERVAL_HOURS
): string {
  const safeHours = intervalHours >= 1 ? intervalHours : DEFAULT_REMINDER_INTERVAL_HOURS;
  const nextMs = new Date(fromIso).getTime() + safeHours * 3600 * 1000;
  return new Date(nextMs).toISOString();
}

export function buildRegistrationOpenMessage(missionName: string): {
  title: string;
  body: string;
} {
  return {
    title: '🚀 ISRO REGISTRATION IS OPEN!',
    body: `Registration for ${missionName} at Sriharikota is now OPEN! Register immediately to witness the launch.`,
  };
}
