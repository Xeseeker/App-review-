# Appora MVP

Appora is a code-based app discovery service: administrators publish official Google Play listings, and mobile users search a short code such as `GAME25`. It never hosts APK files.

## Project layout

- `backend/` — Express API, Supabase authorization, validation, uploads, and analytics.
- `admin/` — React/Vite dashboard for approved Supabase administrators.
- `mobile/` — Expo/React Native Android app.
- `supabase/migrations/001_initial_schema.sql` — PostgreSQL schema, RLS, policies, seeds, and Storage configuration.
- `supabase/migrations/002_content_management.sql` — protected editorial content CMS schema and public read policy.

## Prerequisites

- Node.js 22+ and npm.
- A Supabase project with email/password Auth enabled.
- A Supabase account owner to run the migration and create the first Auth user.

## Local setup

1. Copy each `.env.example` to `.env` in `backend`, `admin`, and `mobile`.
2. In Supabase SQL Editor, run `supabase/migrations/001_initial_schema.sql` once on a new project. For ongoing changes, use the Supabase CLI migration workflow.
3. Fill backend Supabase URL, anonymous/publishable key, and **service-role key**. The service-role key stays in `backend/.env` only.
4. Fill the admin public Supabase URL/key and API URL. Fill the mobile API URL with the computer's LAN IP when using a real phone; do not use `localhost` on the phone.
5. Install dependencies:

```powershell
npm install --prefix backend
npm install --prefix admin
npm install --prefix mobile
```

6. Start services in separate terminals:

```powershell
npm run dev --prefix backend
npm run dev --prefix admin
npm start --prefix mobile
```

The backend health check is `GET http://localhost:5000/api/health`.

## First administrator

1. In Supabase Authentication, create the administrator's email/password account (or invite the user) and copy its UUID.
2. In Supabase SQL Editor, run the following as a project owner, replacing the values:

```sql
insert into public.admin_users (user_id, display_name, role)
values ('AUTH-USER-UUID', 'Your name', 'admin');
```

There is deliberately no public admin-registration endpoint. Editors can be provisioned the same way with role `editor`.

## Storage and RLS

The migration creates a public-read `app-posters` bucket with a 5 MB JPEG/PNG/WebP restriction. Upload, update, and delete Storage policies require an authenticated administrator role. All database tables enable RLS. The API still checks the signed Supabase user and `admin_users` role before using the service-role server client.

## API summary

Public endpoints:

- `GET /api/health`
- `GET /api/apps/search?code=GAME25`
- `GET /api/apps?page=1&limit=20&category=1&sort=newest&search=word`
- `GET /api/apps/:id`
- `GET /api/categories`
- `GET /api/content?type=job|review|tip` and `GET /api/content/:id` (published items only; active jobs by default; use `expired=true` for the clearly labeled expired-jobs archive)
- `POST /api/apps/:id/events` body: `{ "event_type": "search" | "detail_view" | "play_store_click" }`

Administrator endpoints require `Authorization: Bearer <Supabase access token>`:

- `GET, POST /api/admin/apps`, `GET, PUT, DELETE /api/admin/apps/:id`
- `PATCH /api/admin/apps/:id/status`
- `POST /api/admin/apps/:id/poster` multipart field `poster`
- `GET /api/admin/dashboard`, `GET /api/admin/analytics`
- `POST, PUT, DELETE /api/admin/categories`
- `GET /api/admin/content`, `GET /api/admin/content/:id` (protected preview), `POST /api/admin/content`, `PUT /api/admin/content/:id`, `PATCH /api/admin/content/:id/status`, `DELETE /api/admin/content/:id`, and `POST /api/admin/content/:id/cover`

## Testing

After dependencies are installed, build the dashboard with:

```powershell
npm run build --prefix admin
```

The hosted Supabase workflows require configured credentials and a test administrator. Verify health, code search, a published listing, an unpublished listing, admin authentication, poster upload, and mobile Play Store deep-linking. The API uses request validation, CORS, Helmet, rate limits, and safe JSON errors; test those against a local Supabase project before deployment.

## Deployment

Deploy `backend` to a Node-compatible HTTPS service and set all backend environment variables there. Deploy `admin` as the Vite build output with public-only `VITE_*` values. Update `ADMIN_ORIGIN`, the mobile API URL, and Supabase Auth redirect URLs to deployed origins. Create an Expo development build or production Android build after validating the API on a physical device.

## AdMob and release readiness

AdMob is integrated through `mobile/src/ads/identifiers.json`. Development and preview use Google's test app/unit IDs; production EAS is also pinned to test ads by default. Live ads require changing an explicit production-only EAS flag and the matching production build-profile gates. UMP consent is refreshed before ad initialization. Do not enable live ads until account identifiers, consent messages, policy disclosures, and Play readiness are confirmed.

The production Android profile produces an AAB and requires a public HTTPS API URL, published HTTPS privacy-policy URL, and public support email. It targets Android API 36 and disables cleartext traffic. The profile is not ready to build until those owner-provided values exist. No EAS production build has been run.

See `docs/PRIVACY_POLICY.md`, `docs/GOOGLE_PLAY_LISTING.md`, `docs/DEPLOYMENT_CHECKLIST.md`, and root `app-ads.txt` for release materials. The privacy policy, publisher line, website, contact, app icon, audience declaration, Play listing, and external account states must be reviewed/completed by the publisher before release.

## Jobs, app reviews, and tech tips CMS

The admin dashboard has protected Content Management pages for Online Jobs, App Reviews, and Tech Tips. It supports drafts, previews, publishing, archiving, unpublishing, cover uploads, and deletion. The public mobile API only returns published content; expired jobs are omitted. Apply `002_content_management.sql` once after the initial migration (or after reviewing the change for an existing database). No sample jobs or articles are seeded.
