# Appora deployment checklist

## Missing inputs before production

- Public HTTPS backend API URL and deployed backend/Supabase configuration.
- Public HTTPS privacy-policy URL and public support email (required in production app config).
- Public developer website/domain in Play Console (needed for app-ads.txt discovery).
- Final launcher/adaptive icon assets; no icon is configured in the current project.
- Confirm the AdMob IDs in `mobile/src/ads/identifiers.json` are the intended Appora production IDs and confirm the publisher ID in AdMob. The values match identifiers already present in this repository; no account status has been checked.
- Decide intended age/target audience and complete Google Play content rating/Data safety based on the final release.

## Backend deployment

Recommended straightforward setup: Render for the API and admin static site, plus Supabase for data/storage.

1. In Render, create a **Web Service** from the repository. Set Root Directory to `backend`, Build Command to `npm ci`, Start Command to `npm start`, and Health Check Path to `/api/health`. Select Node 22 or newer.
2. In the service's environment settings, add `NODE_ENV=production`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `ADMIN_ORIGIN` (set the admin origin after step 5). Keep the service-role key in Render's secret environment configuration only. Render supplies `PORT`.
3. On a new Supabase project, review and apply `001_initial_schema.sql`, then apply `002_content_management.sql`. On an existing project that already has migration 001, review and apply only migration 002 once. Do not rerun migrations blindly. Provision the first administrator through Supabase Auth and the documented SQL insert in README.
4. Confirm `GET https://YOUR_API_HOST/api/health`, public app listing/search, admin authentication, status protection, and poster upload with an authorized admin.
5. In Render, create a **Static Site** from the same repository. Set Root Directory to `admin`, Build Command to `npm ci && npm run build`, and Publish Directory to `dist`. Add build variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_API_BASE_URL=https://YOUR_API_HOST/api`. Use its HTTPS origin as backend `ADMIN_ORIGIN` and configure Supabase Auth redirect URLs to that origin.

## AdMob and consent

1. In AdMob > Apps > Appora > App settings, verify the App ID. In each ad unit, verify the banner/interstitial IDs. In AdMob > Settings, verify the publisher ID and payment/account status.
2. Keep `EXPO_PUBLIC_ADMOB_LIVE_ADS_ENABLED=false` in all EAS environments until explicitly authorized. Development and preview use Google's test app and unit IDs.
3. Review UMP consent messages, applicable regions, and privacy options in AdMob. Test consent on a development build with Google's UMP debug geography only on a test device; never ship debug geography.
4. After public Google Play release, add the Play listing to the existing Appora entry in AdMob and wait for Google's app review/readiness decision. Google Play approval and AdMob readiness are separate decisions.
5. Set the Play listing's developer website to the exact HTTPS domain hosting `app-ads.txt` at its root. The prepared file is `../app-ads.txt`; its seller line uses the publisher number present in the project's configured AdMob IDs. Confirm that number against AdMob before publication. Verify `https://YOUR_DOMAIN/app-ads.txt` returns the plain text file, then wait at least 24 hours and check app-ads.txt status in AdMob.

## Google Play release sequence

1. Create the Appora listing with the exact package `com.xeseeker.appora`, store text from `GOOGLE_PLAY_LISTING.md`, original icon/feature artwork, real screenshots, privacy URL, support email, Data safety, content rating, target audience, and ads declaration.
2. Produce an AAB only after the production HTTPS API, privacy URL, support email, and production EAS variables are present. The current production profile is configured for AAB output but deliberately fails configuration without those inputs. Do not enable live ads or start production EAS builds until the owner approves.
3. Upload the AAB to Internal testing, add trusted testers, and verify installs, API behavior, app links, consent, test ads, navigation, and crash-free use.
4. Create a Closed testing track and recruit at least 12 testers if the developer account is a personal account created after 2023-11-13. Keep at least 12 opted in continuously for 14 days; gather and act on feedback. Check the account-specific Play Console requirements because organization/older accounts can differ.
5. Apply for production access in Play Console when the track requirement is met. After access, submit a production release for Google Play review and publish when approved.
6. Separately link the public Play listing in AdMob, verify app-ads.txt after its crawl, finish payment/account checks, and wait for AdMob app readiness review. Do not treat Play approval as AdMob approval.

## Commands

```powershell
npm install --prefix backend
npm test --prefix backend
npm install --prefix admin
npm run build --prefix admin
npm install --prefix mobile
npx expo config --type public --prefix mobile
npx expo-doctor --directory mobile
```

The last two commands may require current Expo CLI syntax/network access. Use `npx expo config --type public` from `mobile/` if the installed CLI rejects `--prefix`. No production build is started by this checklist.
