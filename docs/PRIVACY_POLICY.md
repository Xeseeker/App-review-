# Appora Privacy Policy (publication draft)

**Effective date:** [ADD PUBLICATION DATE]  
**Operator:** [ADD LEGAL/PUBLISHER NAME]  
**Contact:** [ADD PUBLIC SUPPORT EMAIL]

Appora helps people in Ethiopia discover third-party Android applications listed on Google Play using short search codes. Appora does not host or install APK files. This policy describes the current mobile app and service. Replace the bracketed publisher/contact fields and publish this document at a public HTTPS URL before release.

## Information Appora processes

- When you search successfully, Appora's API receives the search code. The app sends an event containing the listed app ID and event type (`search`). Viewing a listing sends a `detail_view` event; choosing its Google Play button sends a `play_store_click` event. These records include a server timestamp and are used for service analytics. Appora does not currently attach an account or direct identity to these public app events.
- Favorites are stored on your device using local app storage. They are not synchronized to Appora's servers. Clearing favorites in Settings removes them from that device.
- Public app listing information and poster images are stored and served through Supabase. Listing content is entered by Appora administrators.
- The administrative dashboard uses Supabase Authentication. Administrator account identifiers, email addresses, and profile information are processed to authenticate approved administrators. This is not a user account feature in the mobile app.
- The app uses Google Mobile Ads (AdMob). When ads are eligible to load, Google and its advertising partners may process device and advertising identifiers, IP address, device/app information, approximate location derived from IP, ad request and interaction information, and consent choices to provide, measure, prevent fraud in, and personalize or limit ads as permitted by your settings and applicable law. Ad requests are withheld until Google's User Messaging Platform (UMP) consent flow has run and its current status allows requests. Appora currently uses banner and navigation-transition interstitial ads. It does not use rewarded ads.
- Appora's hosting providers may process standard connection and security data needed to deliver the API and dashboard. Appora does not currently operate a separate analytics SDK.

## How information is used

Appora uses search codes to return the matching published listing, event records to understand aggregate app discovery and listing engagement, administrator credentials to protect listing management, and technical information to operate and secure the service. Google processes ad information under Google's own terms and privacy disclosures.

## Services and sharing

Appora uses Supabase for database, authentication, and image storage, and Google Play for outbound app listing links. It uses Google AdMob and UMP for advertisements and consent. These providers process data to deliver their services under their applicable terms. Appora does not sell personal information. Listing event totals may be viewed by authorized Appora administrators.

## Retention and deletion

Favorites remain on the device until removed in Settings or the app is uninstalled. Administrator records are retained while the dashboard account is authorized and may be removed by an administrator. Public event records currently have no automatic expiration and remain in the database until the Appora operator deletes them. Contact the support address above to request deletion or ask a privacy question. Requests can be handled only to the extent Appora can identify the relevant record and is permitted to retain or remove it.

## Choices and children's privacy

Where Google requires a consent or privacy-options flow, Appora presents the UMP form and provides an in-app privacy-options control when UMP reports it is required. You can also manage advertising preferences through Android and Google settings. Appora is not designed specifically for children. The publisher must set the Play Console target-audience declaration to match its intended audience and review any child-directed requirements before publication.

## Security and international processing

Appora uses Supabase access controls and server-side authorization for administrative operations. Internet transmission and storage cannot be guaranteed completely secure. Supabase, Google, and hosting infrastructure may process information in countries other than your own under their terms and safeguards.

## Changes

The publisher may update this policy when the app or its providers change. The current version will be available at the public policy URL shown in the Google Play listing.

## Contact

For privacy questions or deletion requests, contact **[ADD PUBLIC SUPPORT EMAIL]**.
