import type { AlertUserStatus, RegistrationAlertItem, ServiceResult } from '../types';
import { getSupabaseClient, isSupabaseActive } from './supabaseClient';
import { mapRegStatusToUi } from './supabase/missionsService';
import type {
  DbMission,
  DbRegistrationAlert,
  DbRegistrationStatus,
} from '../types/database';

function mapDbAlertStatusToUi(status: DbRegistrationAlert['alert_status']): AlertUserStatus {
  if (status === 'REGISTERED') return 'registered';
  if (status === 'ACKNOWLEDGED') return 'acknowledged';
  return 'active';
}

export async function getRegistrationAlerts(): Promise<
  ServiceResult<RegistrationAlertItem[]>
> {
  if (!isSupabaseActive()) {
    throw new Error(
      'Supabase database connection is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to load registration alerts.'
    );
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase client is not configured.');

  const { data: userRes } = await supabase.auth.getUser();
  const userId = userRes.user?.id;

  // Read only verified OPEN registrations from the official portal table
  const { data: regRows, error: regErr } = await supabase
    .from('registration_status')
    .select('*')
    .eq('status', 'OPEN');

  if (regErr) throw new Error(regErr.message);

  const openRegs = (regRows ?? []) as DbRegistrationStatus[];
  const missionIds = openRegs.map((r) => r.mission_id);

  let missions: DbMission[] = [];
  let userAlerts: DbRegistrationAlert[] = [];

  if (missionIds.length > 0) {
    const { data: mData } = await supabase
      .from('missions')
      .select('*')
      .in('id', missionIds);
    missions = (mData ?? []) as DbMission[];
  }

  if (userId) {
    const { data: aData } = await supabase
      .from('registration_alerts')
      .select('*')
      .eq('user_id', userId);
    userAlerts = (aData ?? []) as DbRegistrationAlert[];
  }

  const items: RegistrationAlertItem[] = openRegs.map((reg) => {
    const m = missions.find((x) => x.id === reg.mission_id);
    const a = userAlerts.find((x) => x.mission_id === reg.mission_id);
    return {
      id: a?.id ?? `open-${reg.mission_id}`,
      missionId: reg.mission_id,
      missionSlug: m?.slug ?? reg.mission_id,
      missionName: m?.mission_name ?? 'Sriharikota Mission',
      vehicle: m?.launch_vehicle ?? 'Unknown Vehicle',
      launchSite: m?.launch_site ?? 'SDSC SHAR, Sriharikota',
      launchWindowLabel:
        m?.expected_launch_window ?? m?.expected_launch_date ?? 'Date TBD',
      registrationStatus: mapRegStatusToUi(reg.status),
      registrationOpenIso: reg.opening_date,
      registrationCloseIso: reg.closing_date,
      registrationPortalUrl: reg.registration_url,
      userStatus: a ? mapDbAlertStatusToUi(a.alert_status) : 'active',
      reminderCount: a?.reminder_count ?? 0,
      nextReminderIso: a?.next_reminder_at ?? null,
      lastAcknowledgedIso: a?.acknowledged ? a.first_notification_at : null,
      registeredAtIso: a?.registered ? a.first_notification_at : null,
      isMockData: false,
    };
  });

  return {
    data: items,
    isMockData: false,
    fetchedAtIso: new Date().toISOString(),
  };
}

async function applySupabaseAlertAction(
  alertId: string,
  action: 'mark_registered' | 'acknowledge'
): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;

  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    throw new Error('Please sign in to update your registration alert status.');
  }

  const missionId = alertId.startsWith('open-') ? alertId.replace('open-', '') : undefined;

  const { error } = await supabase.functions.invoke('notification-action', {
    body: missionId ? { missionId, action } : { alertId, action },
  });

  if (error) {
    throw new Error(error.message);
  }
  return true;
}

export async function markAlertAsRegistered(
  alertId: string
): Promise<RegistrationAlertItem | null> {
  await applySupabaseAlertAction(alertId, 'mark_registered');
  const refreshed = await getRegistrationAlerts();
  return refreshed.data.find((a) => a.id === alertId) ?? null;
}

export async function acknowledgeAlert(
  alertId: string
): Promise<RegistrationAlertItem | null> {
  await applySupabaseAlertAction(alertId, 'acknowledge');
  const refreshed = await getRegistrationAlerts();
  return refreshed.data.find((a) => a.id === alertId) ?? null;
}

export async function resetAlertStatus(
  alertId: string
): Promise<RegistrationAlertItem | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return null;

  await supabase
    .from('registration_alerts')
    .update({
      alert_status: 'ACTIVE',
      acknowledged: false,
      registered: false,
    })
    .eq('id', alertId)
    .eq('user_id', userRes.user.id);

  const refreshed = await getRegistrationAlerts();
  return refreshed.data.find((a) => a.id === alertId) ?? null;
}
