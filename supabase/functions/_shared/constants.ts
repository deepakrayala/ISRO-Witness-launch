export const OFFICIAL_SOURCES = [
  {
    name: 'ISRO Official Home',
    url: 'https://www.isro.gov.in/',
    sourceType: 'isro_official' as const,
  },
  {
    name: 'ISRO Launch Missions',
    url: 'https://www.isro.gov.in/LaunchMissions.html',
    sourceType: 'isro_official' as const,
  },
  {
    name: 'ISRO Timeline',
    url: 'https://www.isro.gov.in/Timeline.html',
    sourceType: 'isro_official' as const,
  },
  {
    name: 'ISRO Visitors & Gallery Info',
    url: 'https://www.isro.gov.in/ISRO_EN/Visitors.html',
    sourceType: 'isro_official' as const,
  },
  {
    name: 'SDSC SHAR Launch View Gallery Portal',
    url: 'https://lvg.shar.gov.in/VSCREGISTRATION/index.jsp',
    sourceType: 'lvg_portal' as const,
  },
  {
    name: 'Department of Space',
    url: 'https://www.isro.gov.in/DepartmentofSpace.html',
    sourceType: 'dos_official' as const,
  },
  {
    name: 'Press Information Bureau (Space)',
    url: 'https://pib.gov.in/',
    sourceType: 'pib_official' as const,
  },
  {
    name: 'SDSC SHAR Official Portal',
    url: 'https://www.shar.gov.in/',
    sourceType: 'sdsc_shar' as const,
  },
] as const;

export const LVG_PORTAL_URL = 'https://lvg.shar.gov.in/VSCREGISTRATION/index.jsp';

export const TRUSTED_NEWS_DOMAINS: readonly string[] = [
  'reuters.com',
  'bloomberg.com',
  'thehindu.com',
  'indianexpress.com',
  'newindianexpress.com',
  'hindustantimes.com',
  'economictimes.indiatimes.com',
  'spacenews.com',
  'space.com',
  'nasaspaceflight.com',
  'isro.gov.in',
  'shar.gov.in',
  'pib.gov.in',
];

export const DISCOVERY_QUERIES: readonly string[] = [
  'upcoming ISRO launches Sriharikota',
  'next Sriharikota rocket launch',
  'Gaganyaan launch schedule ISRO',
  'upcoming PSLV GSLV LVM3 mission ISRO',
  'ISRO launch postponed delayed revised date',
  'ISRO mission cancelled announcement SDSC SHAR',
  'Sriharikota Launch View Gallery registration',
  'ISRO launch viewing registration opening announcement',
];
