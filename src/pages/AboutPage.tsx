import {
  AlertTriangle,
  ExternalLink,
  MapPin,
  Rocket,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { GlassCard } from '../components/common/GlassCard';
import { PageHeader } from '../components/common/PageHeader';
import { appConfig } from '../services/config';

const OFFICIAL_RESOURCES = [
  {
    label: 'ISRO Official Website',
    url: appConfig.officialLinks.isroHome,
    description: 'Primary portal for Indian Space Research Organisation announcements and press releases.',
  },
  {
    label: 'SDSC SHAR Sriharikota',
    url: appConfig.officialLinks.sdscShar,
    description: 'Official site for Satish Dhawan Space Centre, India’s primary spaceport.',
  },
  {
    label: 'Launch View Gallery Registration',
    url: appConfig.officialLinks.launchViewGallery,
    description: 'Official SDSC SHAR portal to register as a visitor to witness launches in person.',
  },
  {
    label: 'ISRO Missions Index',
    url: appConfig.officialLinks.isroMissions,
    description: 'Historical and published mission archive maintained by ISRO.',
  },
];

export function AboutPage() {
  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        eyebrow="Information"
        title="About ISRO Launch"
        subtitle="How this independent tracker monitors Sriharikota rocket launches and Launch View Gallery announcements."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="p-5 sm:p-6">
          <div className="flex items-center gap-2 text-base font-semibold text-white">
            <Rocket className="h-5 w-5 -rotate-45 text-orbit-electric" />
            What ISRO Launch Does
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            ISRO Launch helps space enthusiasts track upcoming ISRO rocket launches from
            Satish Dhawan Space Centre (SDSC SHAR), Sriharikota. It is designed to surface
            genuine launch announcements with clear date-confidence labels and alert users
            quickly when Launch View Gallery (LVG) registration opens.
          </p>
        </GlassCard>

        <GlassCard className="p-5 sm:p-6">
          <div className="flex items-center gap-2 text-base font-semibold text-white">
            <MapPin className="h-5 w-5 text-emerald-300" />
            Sriharikota Launch View Gallery
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            The Launch View Gallery (LVG) at SDSC SHAR, Sriharikota lets members of the
            public witness live rocket launches from a stadium-style viewing area. Slots
            are limited and often fill rapidly once announced ahead of a mission.
          </p>
        </GlassCard>

        <GlassCard className="p-5 sm:p-6">
          <div className="flex items-center gap-2 text-base font-semibold text-white">
            <Ticket className="h-5 w-5 text-orbit-cyan" />
            How Registration Works
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Registration takes place exclusively on the official SDSC SHAR LVG portal.
            Visitors typically need to register ahead of the launch date with valid
            identification details. ISRO Launch never collects your registration data or
            books passes on your behalf—it links you directly to the official portal.
          </p>
        </GlassCard>

        <GlassCard className="p-5 sm:p-6">
          <div className="flex items-center gap-2 text-base font-semibold text-white">
            <ShieldCheck className="h-5 w-5 text-sky-300" />
            How Launch Information Is Verified
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            In production, automated Supabase Edge Functions will monitor official ISRO
            and SDSC SHAR sources, record source URLs, and classify each date as
            Confirmed, Tentative, Launch Window, or TBD. During Phase 1 frontend
            development, only clearly labelled mock records are displayed.
          </p>
        </GlassCard>
      </div>

      {/* Official Links */}
      <GlassCard className="p-5 sm:p-6">
        <h2 className="text-base font-semibold text-white">Official ISRO Links</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {OFFICIAL_RESOURCES.map((item) => (
            <a
              key={item.url}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-start justify-between gap-3 rounded-xl border border-slate-700/60 bg-space-950/60 p-4 transition hover:border-orbit-cyan/40 hover:bg-space-900/80"
            >
              <div>
                <h3 className="text-sm font-semibold text-white group-hover:text-orbit-electric">
                  {item.label}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {item.description}
                </p>
              </div>
              <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 group-hover:text-orbit-cyan" />
            </a>
          ))}
        </div>
      </GlassCard>

      {/* Independence Disclaimer */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-5 text-sm text-amber-100">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
        <div>
          <h3 className="font-semibold text-amber-200">Independence Disclaimer</h3>
          <p className="mt-1 text-xs leading-relaxed text-amber-100/90">
            ISRO Launch is an independent community project and is <strong>not affiliated
            with, endorsed by, or operated by ISRO</strong> (Indian Space Research
            Organisation) or SDSC SHAR. Always confirm official launch schedules, gate
            timings, and registration rules directly on official government websites.
          </p>
        </div>
      </div>
    </div>
  );
}
