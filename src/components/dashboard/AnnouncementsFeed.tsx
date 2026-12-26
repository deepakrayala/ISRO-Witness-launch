import { ExternalLink, Megaphone } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { LaunchAnnouncement } from '../../types';
import { formatRelativeTime } from '../../utils/formatters';
import { GlassCard } from '../common/GlassCard';
import { StatusBadge } from '../common/StatusBadge';

interface AnnouncementsFeedProps {
  announcements: LaunchAnnouncement[];
}

export function AnnouncementsFeed({ announcements }: AnnouncementsFeedProps) {
  const categoryTone = (category: LaunchAnnouncement['category']) => {
    switch (category) {
      case 'registration':
        return { label: 'Registration', tone: 'emerald' as const };
      case 'schedule':
        return { label: 'Schedule', tone: 'cyan' as const };
      case 'mission_update':
        return { label: 'Mission Update', tone: 'amber' as const };
      case 'system':
        return { label: 'System', tone: 'slate' as const };
    }
  };

  return (
    <GlassCard className="p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Megaphone className="h-5 w-5 text-orbit-electric" />
          <h3 className="text-base font-semibold text-white">Recent Launch Announcements</h3>
        </div>
        <span className="text-xs text-slate-400">{announcements.length} updates</span>
      </div>

      {announcements.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400">
          No recent launch announcements available.
        </p>
      ) : (
        <ul className="divide-y divide-slate-800/80">
          {announcements.map((item) => {
            const cat = categoryTone(item.category);
            return (
              <li key={item.id} className="py-4 first:pt-1 last:pb-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge label={cat.label} tone={cat.tone} />
                    <span className="text-xs text-slate-400">
                      {formatRelativeTime(item.publishedAtIso)}
                    </span>
                  </div>
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-orbit-electric hover:text-orbit-glow"
                  >
                    {item.sourceLabel}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <h4 className="mt-2 text-sm font-semibold text-white">
                  {item.missionSlug ? (
                    <Link
                      to={`/launches/${item.missionSlug}`}
                      className="transition hover:text-orbit-electric"
                    >
                      {item.title}
                    </Link>
                  ) : (
                    item.title
                  )}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-300/90">
                  {item.summary}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </GlassCard>
  );
}
