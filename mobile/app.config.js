const appConfig = require("./app.json").expo;
const adIds = require("./src/ads/identifiers.json");
const { resolveApiBaseUrl } = require("./src/config/apiConfig");

module.exports = ({ config = appConfig }) => {
  const profile = process.env.APP_BUILD_PROFILE || process.env.EXPO_PUBLIC_APP_BUILD_PROFILE || "development";
  const isPreviewBuild = profile === "preview";
  const isProductionBuild = profile === "production";
  // Some EAS initialization paths resolve Expo config before injecting remote
  // variables. Defer only that absent-value case; validate when present, and
  // the API module always requires and validates the URL when the app loads.
  const apiUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (apiUrl || !process.env.EXPO_NO_DOTENV) {
    resolveApiBaseUrl(apiUrl, profile);
  }
  const privacyPolicyUrl = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL;
  const supportEmail = process.env.EXPO_PUBLIC_SUPPORT_EMAIL;
  if (isProductionBuild && (!privacyPolicyUrl || !/^https:\/\//i.test(privacyPolicyUrl))) {
    throw new Error("Production builds require EXPO_PUBLIC_PRIVACY_POLICY_URL to be a published HTTPS policy URL.");
  }
  if (isProductionBuild && (!supportEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail))) {
    throw new Error("Production builds require EXPO_PUBLIC_SUPPORT_EMAIL to be a valid support email.");
  }
  const plugins = [...(config.plugins || [])];
  const adsPluginIndex = plugins.findIndex((plugin) => Array.isArray(plugin) && plugin[0] === "react-native-google-mobile-ads");
  const adsPlugin = ["react-native-google-mobile-ads", {
    androidAppId: isProductionBuild ? adIds.production.appId : adIds.test.appId,
  }];
  if (adsPluginIndex >= 0) plugins[adsPluginIndex] = adsPlugin;
  else plugins.push(adsPlugin);

  plugins.push([
    "expo-build-properties",
    { android: { compileSdkVersion: 36, targetSdkVersion: 36, usesCleartextTraffic: isPreviewBuild } },
  ]);

  return { ...config, plugins };
};
