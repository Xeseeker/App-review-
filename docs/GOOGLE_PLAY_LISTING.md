# Appora Google Play listing draft

## Store text

**Title:** Appora  
**Short description (under 80 characters):** Discover useful Android apps with simple search codes.  
**Category recommendation:** Tools. Reconsider if the actual published catalog is focused on a different category.  
**Ads declaration:** Yes. The release includes AdMob banner and interstitial advertising.  
**App access:** No sign-in is needed for normal app discovery. If Play review needs to inspect the administrator dashboard, provide separate temporary reviewer access only if requested; never share a production administrator credential.

**Full description:**

Discover Android apps with Appora. Enter a short Appora code to find an app, read its description, save it to your device favorites, and open its official Google Play listing.

Appora is an app discovery guide. It links to apps on Google Play and does not host, download, or install APK files. App listings and codes are curated by Appora administrators.

Features:
- Search published app listings by short code.
- Browse recently added apps and categories.
- Read app descriptions and developer details.
- Save favorites on your device.
- Open the official Google Play listing for an app.

Appora contains advertising. Ads are managed using Google's consent tools and advertising services where applicable. See the privacy policy for details.

## Assets and console fields

- App icon: project currently has no configured launcher or adaptive icon asset. Supply an original 512×512 PNG for the store icon and suitable foreground/background artwork for the Android adaptive icon; do not use third-party app icons as Appora branding.
- Feature graphic: prepare an original 1024×500 image.
- Screenshots: capture real screens from a release candidate on Android. Include home/recent, search input and a real result, app details, categories, and favorites. Do not fabricate listings or ad screens.
- Add the published HTTPS privacy-policy URL, support email, and (when available) developer website in Play Console.
- Complete Data safety from the shipped SDK behavior and the final AdMob configuration. Declare ads, the AdMob SDK, and the data categories/processes described in `PRIVACY_POLICY.md` and Google's current SDK disclosures.
- Set content rating using the questionnaire and the actual apps/content that Appora lists. Set target audience to the publisher's genuine intended audience; do not target children unless the product is designed and policy compliant for them.
- Current Android permission review: no app-specific sensitive permissions are declared in `app.json`; the ads SDK may add network/advertising permissions in the generated manifest. Inspect the release manifest after prebuild/build.
