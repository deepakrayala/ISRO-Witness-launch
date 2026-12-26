import type {
  LaunchAnnouncement,
  LaunchMission,
  MonitoringMetadata,
  RegistrationAlertItem,
} from '../types';

/**
 * IMPORTANT:
 * All records in this file are CLEARLY LABELLED MOCK / SAMPLE DATA
 * used solely for frontend development and UI verification prior to
 * connecting Supabase Edge Functions.
 *
 * No dates, mission names, or registration statuses below represent
 * verified live ISRO schedules.
 */

const BASE_NOW = Date.now();
const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

const OFFICIAL_LVG_URL = 'https://lvg.shar.gov.in/VSCREGISTRATION/index.jsp';
const OFFICIAL_ISRO_URL = 'https://www.isro.gov.in/';
const OFFICIAL_SHAR_URL = 'https://www.shar.gov.in/';

export const MOCK_MONITORING_METADATA: MonitoringMetadata = {
  lastCheckedIso: new Date(BASE_NOW - 14 * 60 * 1000).toISOString(),
  sourceCount: 3,
  dataMode: 'mock',
  status: 'operational',
  nextScheduledCheckIso: new Date(BASE_NOW + 46 * 60 * 1000).toISOString(),
};

export const MOCK_MISSIONS: LaunchMission[] = [
  {
    id: 'mock-mission-001',
    slug: 'sample-pslv-c-demo-1',
    name: '[SAMPLE] PSLV Earth Observation Demo',
    description:
      'Placeholder mission record for frontend development. Demonstrates how LaunchAlert renders an upcoming SDSC SHAR mission with an active countdown timer and open Launch View Gallery registration alert.',
    vehicle: 'PSLV-XL (Sample)',
    payload: 'Sample Earth Observation Satellite + Ride-share Cubesats',
    orbit: 'Sun-Synchronous Polar Orbit (SSO)',
    launchSite: 'SDSC SHAR, Sriharikota',
    launchPad: 'First Launch Pad (FLP)',
    status: 'upcoming',
    launchDateIso: new Date(BASE_NOW + 11 * DAY + 5 * HOUR + 30 * 60 * 1000).toISOString(),
    launchWindowLabel: 'Sample Target Date (Mock)',
    dateConfidence: 'tentative',
    registrationStatus: 'open',
    registrationOpenIso: new Date(BASE_NOW - 1 * DAY).toISOString(),
    registrationCloseIso: new Date(BASE_NOW + 5 * DAY).toISOString(),
    registrationPortalUrl: OFFICIAL_LVG_URL,
    verificationStatus: 'pending_verification',
    sources: [
      {
        id: 'src-1',
        label: 'ISRO Official Portal (Reference)',
        url: OFFICIAL_ISRO_URL,
        type: 'isro_official',
        checkedAt: new Date(BASE_NOW - 14 * 60 * 1000).toISOString(),
        isPrimary: true,
      },
      {
        id: 'src-2',
        label: 'SDSC SHAR Launch View Gallery Portal',
        url: OFFICIAL_LVG_URL,
        type: 'lvg_portal',
        checkedAt: new Date(BASE_NOW - 14 * 60 * 1000).toISOString(),
      },
    ],
    registrationHistory: [
      {
        id: 'rh-1',
        timestamp: new Date(BASE_NOW - 6 * DAY).toISOString(),
        status: 'not_yet_open',
        note: '[SAMPLE] Mission added to monitoring queue; registration portal not yet open.',
      },
      {
        id: 'rh-2',
        timestamp: new Date(BASE_NOW - 1 * DAY).toISOString(),
        status: 'open',
        note: '[SAMPLE] Registration state transitioned to Open in mock dataset.',
      },
    ],
    lastUpdatedIso: new Date(BASE_NOW - 14 * 60 * 1000).toISOString(),
    isMockData: true,
  },
  {
    id: 'mock-mission-002',
    slug: 'sample-lvm3-comms-demo-2',
    name: '[SAMPLE] LVM3 Heavy-Lift Demo',
    description:
      'Placeholder mission demonstrating a launch with a general expected window and no exact countdown date yet. LaunchAlert hides the live countdown when only a window is known.',
    vehicle: 'LVM3 (Sample)',
    payload: 'Sample Geostationary Communications Payload',
    orbit: 'Geosynchronous Transfer Orbit (GTO)',
    launchSite: 'SDSC SHAR, Sriharikota',
    launchPad: 'Second Launch Pad (SLP)',
    status: 'upcoming',
    launchDateIso: null,
    launchWindowLabel: 'Window TBD (Sample Data)',
    dateConfidence: 'window',
    registrationStatus: 'not_yet_open',
    registrationOpenIso: null,
    registrationCloseIso: null,
    registrationPortalUrl: OFFICIAL_LVG_URL,
    verificationStatus: 'pending_verification',
    sources: [
      {
        id: 'src-3',
        label: 'SDSC SHAR Official Website (Reference)',
        url: OFFICIAL_SHAR_URL,
        type: 'sdsc_shar',
        checkedAt: new Date(BASE_NOW - 2 * HOUR).toISOString(),
        isPrimary: true,
      },
    ],
    registrationHistory: [
      {
        id: 'rh-3',
        timestamp: new Date(BASE_NOW - 10 * DAY).toISOString(),
        status: 'not_yet_open',
        note: '[SAMPLE] Placeholder tracking entry created; awaiting portal opening.',
      },
    ],
    lastUpdatedIso: new Date(BASE_NOW - 2 * HOUR).toISOString(),
    isMockData: true,
  },
  {
    id: 'mock-mission-003',
    slug: 'sample-gslv-nav-demo-3',
    name: '[SAMPLE] GSLV Navigation Demo',
    description:
      'Placeholder record illustrating how a postponed Sriharikota launch appears across the Launches list and Mission Details view.',
    vehicle: 'GSLV Mk II (Sample)',
    payload: 'Sample Regional Navigation Satellite',
    orbit: 'Geosynchronous Orbit (GSO)',
    launchSite: 'SDSC SHAR, Sriharikota',
    launchPad: 'Second Launch Pad (SLP)',
    status: 'postponed',
    launchDateIso: null,
    launchWindowLabel: 'Postponed – Revised Date TBD (Sample)',
    dateConfidence: 'tbd',
    registrationStatus: 'closed',
    registrationOpenIso: new Date(BASE_NOW - 20 * DAY).toISOString(),
    registrationCloseIso: new Date(BASE_NOW - 12 * DAY).toISOString(),
    registrationPortalUrl: OFFICIAL_LVG_URL,
    verificationStatus: 'corroborated',
    sources: [
      {
        id: 'src-4',
        label: 'ISRO Missions Index (Reference)',
        url: 'https://www.isro.gov.in/Missions.html',
        type: 'isro_official',
        checkedAt: new Date(BASE_NOW - 5 * HOUR).toISOString(),
        isPrimary: true,
      },
    ],
    registrationHistory: [
      {
        id: 'rh-4',
        timestamp: new Date(BASE_NOW - 20 * DAY).toISOString(),
        status: 'open',
        note: '[SAMPLE] Mock registration window opened.',
      },
      {
        id: 'rh-5',
        timestamp: new Date(BASE_NOW - 12 * DAY).toISOString(),
        status: 'closed',
        note: '[SAMPLE] Registration closed following simulated schedule hold.',
      },
    ],
    lastUpdatedIso: new Date(BASE_NOW - 5 * HOUR).toISOString(),
    isMockData: true,
  },
  {
    id: 'mock-mission-004',
    slug: 'sample-sslv-tech-demo-4',
    name: '[SAMPLE] SSLV Technology Demonstrator',
    description:
      'Placeholder record showing a completed mission archived for reference in the Upcoming Launches filter tabs.',
    vehicle: 'SSLV (Sample)',
    payload: 'Sample Micro-Satellite Payload',
    orbit: 'Low Earth Orbit (LEO)',
    launchSite: 'SDSC SHAR, Sriharikota',
    launchPad: 'First Launch Pad (FLP)',
    status: 'completed',
    launchDateIso: new Date(BASE_NOW - 28 * DAY).toISOString(),
    launchWindowLabel: 'Completed (Sample Record)',
    dateConfidence: 'confirmed',
    registrationStatus: 'closed',
    registrationOpenIso: new Date(BASE_NOW - 38 * DAY).toISOString(),
    registrationCloseIso: new Date(BASE_NOW - 30 * DAY).toISOString(),
    registrationPortalUrl: OFFICIAL_LVG_URL,
    verificationStatus: 'verified_official',
    sources: [
      {
        id: 'src-5',
        label: 'ISRO Official Portal (Reference)',
        url: OFFICIAL_ISRO_URL,
        type: 'isro_official',
        checkedAt: new Date(BASE_NOW - 27 * DAY).toISOString(),
        isPrimary: true,
      },
    ],
    registrationHistory: [
      {
        id: 'rh-6',
        timestamp: new Date(BASE_NOW - 38 * DAY).toISOString(),
        status: 'open',
        note: '[SAMPLE] Demo registration window opened.',
      },
      {
        id: 'rh-7',
        timestamp: new Date(BASE_NOW - 30 * DAY).toISOString(),
        status: 'closed',
        note: '[SAMPLE] Demo registration window closed ahead of launch.',
      },
    ],
    lastUpdatedIso: new Date(BASE_NOW - 27 * DAY).toISOString(),
    isMockData: true,
  },
  {
    id: 'mock-mission-005',
    slug: 'sample-cancelled-test-5',
    name: '[SAMPLE] Cancelled Demo Mission',
    description:
      'Placeholder record verifying the Cancelled status filter and visual styling across the application.',
    vehicle: 'PSLV-DL (Sample)',
    payload: 'Sample Cancelled Payload Entry',
    orbit: 'Low Earth Orbit (LEO)',
    launchSite: 'SDSC SHAR, Sriharikota',
    launchPad: 'First Launch Pad (FLP)',
    status: 'cancelled',
    launchDateIso: null,
    launchWindowLabel: 'Cancelled (Sample Record)',
    dateConfidence: 'tbd',
    registrationStatus: 'unknown',
    registrationOpenIso: null,
    registrationCloseIso: null,
    registrationPortalUrl: OFFICIAL_LVG_URL,
    verificationStatus: 'pending_verification',
    sources: [
      {
        id: 'src-6',
        label: 'SDSC SHAR Official Website (Reference)',
        url: OFFICIAL_SHAR_URL,
        type: 'sdsc_shar',
        checkedAt: new Date(BASE_NOW - 40 * DAY).toISOString(),
        isPrimary: true,
      },
    ],
    registrationHistory: [
      {
        id: 'rh-8',
        timestamp: new Date(BASE_NOW - 40 * DAY).toISOString(),
        status: 'unknown',
        note: '[SAMPLE] Mock mission marked cancelled before registration opened.',
      },
    ],
    lastUpdatedIso: new Date(BASE_NOW - 40 * DAY).toISOString(),
    isMockData: true,
  },
];

export const MOCK_ANNOUNCEMENTS: LaunchAnnouncement[] = [
  {
    id: 'ann-001',
    missionId: 'mock-mission-001',
    missionSlug: 'sample-pslv-c-demo-1',
    title: '[SAMPLE] Launch View Gallery registration alert active',
    summary:
      'Placeholder announcement demonstrating how an open registration notification appears on the dashboard feed.',
    publishedAtIso: new Date(BASE_NOW - 6 * HOUR).toISOString(),
    category: 'registration',
    sourceLabel: 'Official LVG Portal (Mock)',
    sourceUrl: OFFICIAL_LVG_URL,
    isMockData: true,
  },
  {
    id: 'ann-002',
    missionId: 'mock-mission-002',
    missionSlug: 'sample-lvm3-comms-demo-2',
    title: '[SAMPLE] Tentative window noted for heavy-lift demo',
    summary:
      'Example update illustrating how unconfirmed launch windows are communicated with clear confidence labels.',
    publishedAtIso: new Date(BASE_NOW - 2 * DAY).toISOString(),
    category: 'schedule',
    sourceLabel: 'ISRO Website (Mock)',
    sourceUrl: OFFICIAL_ISRO_URL,
    isMockData: true,
  },
  {
    id: 'ann-003',
    missionId: 'mock-mission-003',
    missionSlug: 'sample-gslv-nav-demo-3',
    title: '[SAMPLE] Demo mission moved to postponed state',
    summary:
      'Example announcement showing how schedule holds and registration closures are surfaced to users.',
    publishedAtIso: new Date(BASE_NOW - 12 * DAY).toISOString(),
    category: 'mission_update',
    sourceLabel: 'SDSC SHAR (Mock)',
    sourceUrl: OFFICIAL_SHAR_URL,
    isMockData: true,
  },
];

export const MOCK_ALERTS: RegistrationAlertItem[] = [
  {
    id: 'alert-001',
    missionId: 'mock-mission-001',
    missionSlug: 'sample-pslv-c-demo-1',
    missionName: '[SAMPLE] PSLV Earth Observation Demo',
    vehicle: 'PSLV-XL (Sample)',
    launchSite: 'SDSC SHAR, Sriharikota',
    launchWindowLabel: 'Sample Target Date (Mock)',
    registrationStatus: 'open',
    registrationOpenIso: new Date(BASE_NOW - 1 * DAY).toISOString(),
    registrationCloseIso: new Date(BASE_NOW + 5 * DAY).toISOString(),
    registrationPortalUrl: OFFICIAL_LVG_URL,
    userStatus: 'active',
    reminderCount: 1,
    nextReminderIso: new Date(BASE_NOW + 48 * HOUR).toISOString(),
    lastAcknowledgedIso: null,
    registeredAtIso: null,
    isMockData: true,
  },
];
