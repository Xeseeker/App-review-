import adIds from "./identifiers.json";

const productionAdsEnabled =
  !__DEV__ &&
  process.env.EXPO_PUBLIC_APP_BUILD_PROFILE === "production" &&
  process.env.EXPO_PUBLIC_ADMOB_BUILD_PROFILE === "production" &&
  process.env.EXPO_PUBLIC_ADMOB_LIVE_ADS_ENABLED === "true";

// Development and release builds use Google's test units unless live ads are
// explicitly enabled through EXPO_PUBLIC_ADMOB_LIVE_ADS_ENABLED.
export const bannerAdUnitId = productionAdsEnabled
  ? adIds.production.banner
  : adIds.test.banner;

export const interstitialAdUnitId = productionAdsEnabled
  ? adIds.production.interstitial
  : adIds.test.interstitial;

export const isUsingTestAds = !productionAdsEnabled;
