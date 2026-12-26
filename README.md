# LaunchAlert – ISRO Sriharikota Rocket Launch Tracker

> Track upcoming ISRO rocket launches from **Satish Dhawan Space Centre (SDSC SHAR), Sriharikota**, discover genuine launch announcements, and receive immediate push notifications and 48-hour repeat reminders when **Launch View Gallery (LVG)** registration opens.

**Disclaimer:** LaunchAlert is an independent community project and is **not affiliated with, endorsed by, or operated by ISRO** or SDSC SHAR.

---

## 1. Project Overview

LaunchAlert monitors official ISRO/SDSC SHAR sources and trusted space-news publications to provide:
- Next upcoming Sriharikota launch with T-minus countdown (shown only when a usable date exists).
- Explicit date confidence labels (`OFFICIAL_CONFIRMED`, `OFFICIAL_TARGET`, `REPORTED`, `ESTIMATED`, `UNKNOWN`).
- Strict **Launch View Gallery** registration tracking — only reliable evidence from `lvg.shar.gov.in` can trigger an `OPEN` state.
- Instant Web Push alerts + automatic **48-hour repeat reminders** that stop only on explicit user action (**Mark as Registered** / **Acknowledge Alert**), registration closure, mission cancellation, or mission completion.
- Full installable Android Chrome & desktop **Progressive Web App (PWA)** with offline fallback.

---

## 2. Architecture

```text
┌────────────────────────────────────────────────────────┐
│   Frontend (React + TypeScript + Vite + Tailwind)      │
│   Hosted ONLY on Vercel (HTTPS, Installable PWA)       │
│   Service Workers: sw.js & firebase-messaging-sw.js    │
└───────────────────────────┬────────────────────────────┘
                            │ Public Anon Key + User JWT
                            ▼
┌────────────────────────────────────────────────────────┐
│   Supabase Backend (No Express / No VPS / No EC2)      │
│   • PostgreSQL + Row Level Security + Realtime         │
│   • Supabase Auth (Email/Password + Password Reset)    │
│   • Supabase Cron (pg_cron + pg_net)                   │
│   • Edge Functions:                                    │
│       - monitor-launches        (every 15 min)         │
│       - monitor-registration    (every 10 min)         │
│       - discover-news           (every 30 min)         │
│       - verify-launch-sources   (every 30 min)         │
│       - update-mission-status   (every 15 min)         │
│       - process-reminders       (every 5 min)          │
│       - send-registration-open  (on OPEN transition)   │
│       - notification-action     (JWT-protected user)   │
└───────────────────────────┬────────────────────────────┘
                            │ Server-side Service Account
                            ▼
┌────────────────────────────────────────────────────────┐
│   Firebase Cloud Messaging (FCM HTTP v1 Web Push)      │
│   Delivers alerts even when the Vercel site is closed  │
└────────────────────────────────────────────────────────┘
```

---

## 3. Technology Stack

- **Frontend:** React 18, TypeScript 5, Vite 6, Tailwind CSS 3, React Router 6, Lucide React
- **PWA:** Web App Manifest, custom app-shell Service Worker (`public/sw.js`), offline fallback (`public/offline.html`), FCM Service Worker (`public/firebase-messaging-sw.js`)
- **Backend:** Supabase PostgreSQL, Supabase Auth, Supabase Realtime, Supabase Edge Functions (Deno), Supabase Cron (`pg_cron` + `pg_net`)
- **Notifications:** Firebase Web Push & FCM HTTP v1 API (RS256 OAuth signing via Web Crypto in Edge Functions)
- **Discovery:** Google Programmable Search Engine (CSE) restricted to trusted domains
- **Hosting:** Vercel (frontend only)

---

## 4. Local Development Setup

```bash
# 1. Install dependencies
npm install

# 2. Create local env file
cp .env.example .env.local

# 3. Start Vite dev server (runs in mock mode by default)
npm run dev

# 4. Run automated reminder & alert tests (simulated time, no real pushes)
npm test

# 5. Type-check & build for production
npm run typecheck
npm run build

# 6. Preview production build locally
npm run preview
```

> **Windows PowerShell note:** If script execution policy blocks `npm`, use `npm.cmd` (e.g., `npm.cmd run build`).

---

## 5. Supabase Configuration

1. Create a new project at [supabase.com](https://supabase.com).
2. Install the Supabase CLI and link your project:
   ```bash
   supabase login
   supabase link --project-ref <YOUR_PROJECT_REF>
   ```
3. In **Authentication → URL Configuration**:
   - Set **Site URL** to your production Vercel URL (e.g. `https://your-app.vercel.app`).
   - Add Redirect URLs: `https://your-app.vercel.app/**` and `http://localhost:5173/**`.
4. Copy your **Project URL** and **public `anon` key** for Vercel `VITE_*` variables.

---

## 6. Firebase Configuration

1. Create a project in [Firebase Console](https://console.firebase.google.com).
2. Register a **Web App** (`</>`). Copy the public web config values into `VITE_FIREBASE_*` and into [public/firebase-messaging-sw.js](public/firebase-messaging-sw.js) (uncommenting the Firebase block).
3. Go to **Project Settings → Cloud Messaging → Web Push certificates** and generate a **VAPID key pair**. Set the public key as `VITE_FIREBASE_VAPID_KEY`.
4. Go to **Project Settings → Service accounts → Generate new private key** to download the Firebase Admin service account JSON.
5. **NEVER commit or expose this JSON in frontend code.** Store it strictly in Supabase secrets (see Section 9).

---

## 7. Google Search API Configuration

1. Create a Programmable Search Engine at [programmablesearchengine.google.com](https://programmablesearchengine.google.com/) covering trusted sources (`isro.gov.in`, `shar.gov.in`, `pib.gov.in`, `reuters.com`, `bloomberg.com`, `thehindu.com`, `indianexpress.com`, `newindianexpress.com`, `hindustantimes.com`, `economictimes.indiatimes.com`, `spacenews.com`, etc.).
2. Enable the **Custom Search JSON API** in Google Cloud Console and create an API key.
3. Store `GOOGLE_CSE_API_KEY` and `GOOGLE_CSE_CX` strictly in Supabase Edge Function secrets.

---

## 8. Database Migrations

Apply all four migrations in order:

```bash
supabase db push
```

Migrations included:
- `20261226000001_initial_schema.sql` — 9 core tables + `mission_date_history` + `registration_status_history` + signup trigger + Realtime.
- `20261226000002_rls_policies.sql` — Strict Row Level Security policies on all tables.
- `20261226000003_cron_schedules.sql` — `pg_cron` + `pg_net` schedules using Supabase Vault secrets.
- `20261226000004_notifications_and_reminders.sql` — `claim_due_reminders()` (`FOR UPDATE SKIP LOCKED`), token health columns, stop-condition triggers, and 5-minute `process-reminders` cron job.

Optional test seed (mock records flagged `is_mock_data = true`):
```bash
psql "$DATABASE_URL" -f supabase/seed.sql
```

---

## 9. Edge Function Deployment

Set all server-side secrets first:
```bash
supabase secrets set CRON_SECRET="<STRONG_RANDOM_SECRET>"
supabase secrets set FIREBASE_SERVICE_ACCOUNT_JSON='<CONTENTS_OF_SERVICE_ACCOUNT_JSON>'
supabase secrets set GOOGLE_CSE_API_KEY="<YOUR_GOOGLE_CSE_API_KEY>"
supabase secrets set GOOGLE_CSE_CX="<YOUR_GOOGLE_CSE_ID>"
```

Deploy all 8 Edge Functions independently of the frontend:
```bash
supabase functions deploy monitor-launches
supabase functions deploy discover-news
supabase functions deploy verify-launch-sources
supabase functions deploy monitor-registration
supabase functions deploy update-mission-status
supabase functions deploy send-registration-open
supabase functions deploy process-reminders
supabase functions deploy notification-action
```

---

## 10. Cron Configuration

Store Vault secrets in the Supabase SQL Editor so `pg_cron` can call protected Edge Functions without hardcoding secrets:
```sql
select vault.create_secret('https://<YOUR_PROJECT_REF>.supabase.co', 'project_url');
select vault.create_secret('<SAME_STRONG_RANDOM_SECRET>', 'cron_secret');
```

Scheduled jobs run completely server-side — even when the Vercel website is closed:
| Job | Schedule | Function |
| --- | --- | --- |
| Official mission monitoring | `*/15 * * * *` | `monitor-launches` |
| Registration portal monitoring | `*/10 * * * *` | `monitor-registration` |
| News discovery | `*/30 * * * *` | `discover-news` |
| Source verification | `5,35 * * * *` | `verify-launch-sources` |
| Mission status archive | `2,17,32,47 * * * *` | `update-mission-status` |
| Due reminder processor | `*/5 * * * *` | `process-reminders` |

Verify active schedules in SQL:
```sql
select jobname, schedule, active from cron.job order by jobname;
```

---

## 11. Vercel Deployment (GitHub → Vercel)

1. Push this repository to GitHub (confirm `.env.local` and any service-account JSON are excluded by `.gitignore`).
2. In [Vercel Dashboard](https://vercel.com), click **Add New → Project** and import the repository.
3. Verify build settings (auto-detected):
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add **public** environment variables under **Project Settings → Environment Variables** (Production & Preview):
   - `VITE_DATA_MODE=supabase`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_VAPID_KEY`
5. Click **Deploy**. `vercel.json` automatically configures SPA routing rewrites, manifest MIME type, and `no-cache` headers for `/sw.js` and `/firebase-messaging-sw.js`.

---

## 12. Mobile PWA Installation

1. Open your HTTPS Vercel URL on **Android Chrome**.
2. Tap **⋮ → Install app** (or use the in-app **Install App** button in the top bar / Settings).
3. Verify full-screen standalone launch, splash icon, bottom navigation bar, and offline fallback (`offline.html`) by toggling airplane mode.

---

## 13. Push Notification Testing

1. Run local unit tests (simulated time, no real sends):
   ```bash
   npm test
   ```
2. Sign in to your deployed app (`/auth`), open **Settings** (`/settings`), and explicitly toggle **Enable Push Notifications**.
3. Click **Test Notification** to verify local browser notification display.
4. Test Edge Functions safely in dry-run mode:
   ```bash
   curl -X POST https://<YOUR_PROJECT_REF>.supabase.co/functions/v1/monitor-registration \
     -H "Content-Type: application/json" \
     -H "x-cron-secret: <CRON_SECRET>" \
     -d '{"dryRun": true}'
   ```
5. Close the browser tab completely and invoke `send-registration-open` for a test mission marked `OPEN` to verify real background FCM delivery to your Android device.

---

## 14. Environment Variables

| Variable | Scope | Where to Set |
| --- | --- | --- |
| `VITE_DATA_MODE` | Public | Vercel (`supabase` or `mock`) |
| `VITE_SUPABASE_URL` | Public | Vercel |
| `VITE_SUPABASE_ANON_KEY` | Public | Vercel |
| `VITE_FIREBASE_API_KEY` | Public | Vercel |
| `VITE_FIREBASE_AUTH_DOMAIN` | Public | Vercel |
| `VITE_FIREBASE_PROJECT_ID` | Public | Vercel |
| `VITE_FIREBASE_STORAGE_BUCKET` | Public | Vercel |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Public | Vercel |
| `VITE_FIREBASE_APP_ID` | Public | Vercel |
| `VITE_FIREBASE_VAPID_KEY` | Public | Vercel |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** | Supabase (auto-provided to Edge Functions) |
| `CRON_SECRET` | **Secret** | Supabase Secrets + Vault |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | **Secret** | Supabase Secrets |
| `GOOGLE_CSE_API_KEY` | **Secret** | Supabase Secrets |
| `GOOGLE_CSE_CX` | **Secret** | Supabase Secrets |

---

## 15. Security Practices

- **Row Level Security (RLS)** enabled on all tables; users can only read/write their own alerts, preferences, and push subscriptions.
- **No privileged secrets in frontend:** Only `VITE_*` public client keys are bundled by Vite.
- **Cron protection:** All scheduled Edge Functions require a constant-time verified `x-cron-secret` header.
- **User action protection:** `notification-action` verifies the caller's Supabase JWT (`verify_jwt = true`) and scopes updates to `user.id`.
- **No anti-bot bypassing:** Monitoring functions skip CAPTCHA/403/429 responses cleanly and record `WARNING` entries in `monitoring_logs`.
- **Duplicate prevention:** Unique `unique_event_id` constraints + `FOR UPDATE SKIP LOCKED` reminder claiming prevent double-sends under overlapping cron executions.

---

## 16. Troubleshooting

- **Notifications not showing on Android Chrome:** Ensure the site is served over HTTPS, permission is **Granted** in Chrome site settings, and `firebase-messaging-sw.js` is uncommented with your public Firebase config and returning `200 OK`.
- **Cron jobs show `SKIPPED` in `monitoring_logs`:** Verify both `project_url` and `cron_secret` exist in Supabase Vault (`vault.decrypted_secrets`).
- **404 on page refresh in Vercel:** Confirm `vercel.json` is committed at the repository root with the `/(.*) -> /index.html` rewrite.
- **Portal shows `UNKNOWN` registration status:** This is intentional fail-safe behavior when `lvg.shar.gov.in` is unreachable, rate-limited, CAPTCHA-gated, or ambiguous. Check `monitoring_logs` for the exact reason.
- **PowerShell blocks `npm`:** Run `npm.cmd` instead of `npm`.
