import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { startInterstitialAds } from "../src/ads/interstitial";
import { ConsentProvider, useAdConsent } from "../src/ads/ConsentProvider";
import { useEffect } from "react";

export default function Layout() {
  return <ConsentProvider><AppNavigation /></ConsentProvider>;
}

function AppNavigation() {
  const { adsReady } = useAdConsent();
  useEffect(() => {
    if (adsReady) startInterstitialAds().catch((error) => console.warn("AdMob interstitial setup failed:", error));
  }, [adsReady]);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#f8fafc" },
          headerTintColor: "#172033",
          headerTitleStyle: { fontWeight: "700" },
        }}
      >
        <Stack.Screen name="index" options={{ title: "Appora" }} />
        <Stack.Screen name="search" options={{ title: "Search by code" }} />
        <Stack.Screen name="categories" options={{ title: "Categories" }} />
        <Stack.Screen name="favorites" options={{ title: "Favorites" }} />
        <Stack.Screen name="settings" options={{ title: "Settings" }} />
        <Stack.Screen name="content/index" options={{ title: "Appora Content" }} />
        <Stack.Screen name="content/[id]" options={{ title: "Article" }} />
        <Stack.Screen
          name="app-details/[id]"
          options={{ title: "App details" }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}
