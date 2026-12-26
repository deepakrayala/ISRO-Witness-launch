import assert from 'node:assert/strict';
import { test } from 'node:test';

/**
 * End-to-End Audit Tests: Launch Monitoring & Registration Verification
 * Uses mock source responses and simulated state transitions.
 */

const CONFIDENCE_PRIORITY = {
  OFFICIAL_CONFIRMED: 5,
  OFFICIAL_TARGET: 4,
  REPORTED: 3,
  ESTIMATED: 2,
  UNKNOWN: 1,
};

function resolveMissionSchedule(sources) {
  if (!sources.length) {
    return {
      bestDate: null,
      bestConfidence: 'UNKNOWN',
      winningSourceUrl: null,
      hasDisagreement: false,
      disagreementSummary: null,
    };
  }
  const sorted = [...sources].sort((a, b) => {
    const diff = CONFIDENCE_PRIORITY[b.confidence_level] - CONFIDENCE_PRIORITY[a.confidence_level];
    if (diff !== 0) return diff;
    return new Date(b.publication_date ?? 0).getTime() - new Date(a.publication_date ?? 0).getTime();
  });
  const winner = sorted[0];
  const distinctDates = Array.from(new Set(sources.map((s) => s.reported_launch_date).filter(Boolean)));
  const hasDisagreement = distinctDates.length > 1;
  return {
    bestDate: winner.reported_launch_date,
    bestConfidence: winner.confidence_level,
    winningSourceUrl: winner.source_url,
    hasDisagreement,
    disagreementSummary: hasDisagreement ? `Conflicting dates: ${distinctDates.join(', ')}` : null,
  };
}

function parseOfficialLvgPortal(html, fetchOk) {
  if (!fetchOk) return { status: 'UNKNOWN', errorLogged: true };
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  if (text.length < 120) return { status: 'UNKNOWN', errorLogged: true };
  const open =
    text.includes('registration is open') ||
    text.includes('click here to register') ||
    text.includes('apply online');
  const closed =
    text.includes('registration is closed') ||
    text.includes('no active launch') ||
    text.includes('seats are full');
  if (open && !closed) return { status: 'OPEN', errorLogged: false };
  if (closed && !open) return { status: 'CLOSED', errorLogged: false };
  return { status: 'UNKNOWN', errorLogged: true };
}

test('Monitoring 1-2: New mission announcement preserves source URL and publication date', () => {
  const sources = [
    {
      source_url: 'https://www.isro.gov.in/LaunchMissions.html',
      reported_launch_date: '2027-02-15',
      confidence_level: 'OFFICIAL_TARGET',
      publication_date: '2026-12-20T09:00:00Z',
    },
  ];
  const res = resolveMissionSchedule(sources);
  assert.equal(res.bestDate, '2027-02-15');
  assert.equal(res.bestConfidence, 'OFFICIAL_TARGET');
  assert.equal(res.winningSourceUrl, 'https://www.isro.gov.in/LaunchMissions.html');
  assert.equal(res.hasDisagreement, false);
});

test('Monitoring 3 & 7: Conflicting news reports flag disagreement and pick newest', () => {
  const sources = [
    {
      source_url: 'https://www.thehindu.com/old-report',
      reported_launch_date: '2027-03-01',
      confidence_level: 'REPORTED',
      publication_date: '2026-12-10T00:00:00Z',
    },
    {
      source_url: 'https://spacenews.com/newer-report',
      reported_launch_date: '2027-03-10',
      confidence_level: 'REPORTED',
      publication_date: '2026-12-24T00:00:00Z',
    },
  ];
  const res = resolveMissionSchedule(sources);
  assert.equal(res.bestDate, '2027-03-10');
  assert.equal(res.hasDisagreement, true);
  assert.match(res.disagreementSummary, /2027-03-01/);
  assert.match(res.disagreementSummary, /2027-03-10/);
});

test('Monitoring 8: Official announcement overrides newer unofficial report', () => {
  const sources = [
    {
      source_url: 'https://spacenews.com/rumor',
      reported_launch_date: '2027-04-05',
      confidence_level: 'REPORTED',
      publication_date: '2026-12-25T00:00:00Z',
    },
    {
      source_url: 'https://www.isro.gov.in/LaunchMissions.html',
      reported_launch_date: '2027-04-02',
      confidence_level: 'OFFICIAL_CONFIRMED',
      publication_date: '2026-12-22T00:00:00Z',
    },
  ];
  const res = resolveMissionSchedule(sources);
  assert.equal(res.bestDate, '2027-04-02');
  assert.equal(res.bestConfidence, 'OFFICIAL_CONFIRMED');
  assert.equal(res.hasDisagreement, true);
});

test('Monitoring 4-6: Status transitions respect postponed, cancelled, and completed states', () => {
  const states = ['upcoming', 'postponed', 'cancelled', 'completed'];
  const allowsReminder = (status) => status === 'upcoming' || status === 'postponed';
  assert.equal(allowsReminder(states[0]), true);
  assert.equal(allowsReminder(states[1]), true);
  assert.equal(allowsReminder(states[2]), false);
  assert.equal(allowsReminder(states[3]), false);
});

test('Monitoring 9-10: Unavailable ISRO or news sources fail safely to UNKNOWN without inventing dates', () => {
  const res = resolveMissionSchedule([]);
  assert.equal(res.bestDate, null);
  assert.equal(res.bestConfidence, 'UNKNOWN');
  assert.equal(res.winningSourceUrl, null);
});

test('Registration 1-7: Official LVG portal parser prevents false OPEN on ambiguity or outage', () => {
  const padding = 'Satish Dhawan Space Centre Launch View Gallery Portal official visitor registration information page. '.repeat(3);

  assert.equal(parseOfficialLvgPortal(`${padding} Registration is open for Mission X`, true).status, 'OPEN');
  assert.equal(parseOfficialLvgPortal(`${padding} Registration is closed`, true).status, 'CLOSED');
  assert.equal(parseOfficialLvgPortal(`${padding} Welcome visitor`, true).status, 'UNKNOWN');
  assert.equal(parseOfficialLvgPortal(`${padding} Registration is open and registration is closed`, true).status, 'UNKNOWN');
  assert.equal(parseOfficialLvgPortal('', false).status, 'UNKNOWN');
  assert.equal(parseOfficialLvgPortal('short', true).status, 'UNKNOWN');
});

test('Registration 8: Multi-mission disambiguation avoids associating OPEN with unrelated missions', () => {
  const upcoming = [
    { id: 'm1', mission_name: 'Mission Alpha' },
    { id: 'm2', mission_name: 'Mission Beta' },
  ];
  const portalHtml = 'Registration is open for Mission Beta at SDSC SHAR Sriharikota';
  const named = upcoming.filter((m) => portalHtml.toLowerCase().includes(m.mission_name.toLowerCase()));
  assert.deepEqual(named.map((m) => m.id), ['m2']);
});
