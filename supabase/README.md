# LaunchAlert — Supabase Backend Setup & Testing Guide

This directory contains the complete Supabase backend infrastructure for **LaunchAlert**:
- PostgreSQL schema + date/registration history audit tables + Realtime publications
- Strict Row Level Security (RLS) policies
- Supabase Cron (`pg_cron` + `pg_net`) schedules
- Five protected Supabase Edge Functions
- Clearly labelled mock seed data for pre-live testing

---

## 1. Prerequisites

1. Install the [Supabase CLI](https://supabase.com/docs/guides/cli).
2. Create a Supabase project (or run locally with Docker).
3. Link your project:
   ```bash
   supabase login
   supabase link --project-ref <YOUR_PROJECT_REF>
   ```

## 2. Run Migrations & Seed Mock Data

```bash
# Apply schema, RLS policies, and cron schedules
supabase db push

# Load clearly labelled mock test records (optional, recommended for Phase 2 testing)
psql "$DATABASE_URL" -f supabase/seed.sql
```

## 3. Configure Secrets (Server-Side Only)

NEVER add `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, or `GOOGLE_CSE_API_KEY` to Vercel's frontend `VITE_*` variables.

Set Edge Function secrets:
```bash
supabase secrets set CRON_SECRET=<STRONG_RANDOM_SECRET>
supabase secrets set GOOGLE_CSE_API_KEY=<OPTIONAL_GOOGLE_CSE_KEY>
supabase secrets set GOOGLE_CSE_CX=<OPTIONAL_GOOGLE_CSE_ID>
```

Configure Supabase Vault secrets so `pg_cron` can call Edge Functions safely:
```sql
select vault.create_secret('https://<YOUR_PROJECT_REF>.supabase.co', 'project_url');
select vault.create_secret('<SAME_STRONG_RANDOM_SECRET>', 'cron_secret');
```

## 4. Deploy Edge Functions

```bash
supabase functions deploy monitor-launches
supabase functions deploy discover-news
supabase functions deploy verify-launch-sources
supabase functions deploy monitor-registration
supabase functions deploy update-mission-status
```

## 5. Test Edge Functions Safely Using Dry-Run Mode

Before hitting live external sites, test every function with `{"dryRun": true}`:

```bash
curl -X POST https://<YOUR_PROJECT_REF>.supabase.co/functions/v1/monitor-launches \
  -H "Content-Type: application/json" \
  -H "x-cron-secret: <CRON_SECRET>" \
  -d '{"dryRun": true}'

curl -X POST https://<YOUR_PROJECT_REF>.supabase.co/functions/v1/monitor-registration \
  -H "Content-Type: application/json" \
  -H "x-cron-secret: <CRON_SECRET>" \
  -d '{"dryRun": true}'

curl -X POST https://<YOUR_PROJECT_REF>.supabase.co/functions/v1/discover-news \
  -H "Content-Type: application/json" \
  -H "x-cron-secret: <CRON_SECRET>" \
  -d '{"dryRun": true}'

curl -X POST https://<YOUR_PROJECT_REF>.supabase.co/functions/v1/verify-launch-sources \
  -H "Content-Type: application/json" \
  -H "x-cron-secret: <CRON_SECRET>" \
  -d '{}'

curl -X POST https://<YOUR_PROJECT_REF>.supabase.co/functions/v1/update-mission-status \
  -H "Content-Type: application/json" \
  -H "x-cron-secret: <CRON_SECRET>" \
  -d '{}'
```

Verify results in `public.monitoring_logs`:
```sql
select source_name, check_status, error_message, checked_at
from public.monitoring_logs
order by checked_at desc
limit 20;
```

## 6. Connect Frontend (Vercel)

Set these **public** variables in `.env.local` (or Vercel Project Settings):
```env
VITE_DATA_MODE=supabase
VITE_SUPABASE_URL=https://<YOUR_PROJECT_REF>.supabase.co
VITE_SUPABASE_ANON_KEY=<YOUR_PUBLIC_ANON_KEY>
```

## Safety & Registration Rules

- **Strict LVG rule:** Only reliable evidence parsed directly from `https://lvg.shar.gov.in/VSCREGISTRATION/index.jsp` can transition `registration_status.status` to `OPEN`.
- **Fail-safe:** If the portal is unreachable, gated by CAPTCHA/403, or ambiguous, the function sets `UNKNOWN`, logs the warning/error, and never emits a false alert.
- **No bypassing:** Edge Functions detect and immediately skip CAPTCHA/anti-bot/login gates.
