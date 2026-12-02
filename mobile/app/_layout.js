import { router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { BackHandler } from "react-native";
import { useEffect, useState } from "react";
import { setInterstitialAdsEnabled, startInterstitialAds } from "../src/ads/interstitial";
import { ConsentProvider, useAdConsent } from "../src/ads/ConsentProvider";
import ExitConfirmationModal from "../src/components/ExitConfirmationModal";

export default function Layout() {
  return <ConsentProvider><AppNavigation /></ConsentProvider>;
}

function AppNavigation() {
  const { adsReady } = useAdConsent();
  const [exitPromptVisible, setExitPromptVisible] = useState(false);

  useEffect(() => {
    setInterstitialAdsEnabled(adsReady);
    if (adsReady) startInterstitialAds().catch((error) => console.warn("AdMob interstitial setup failed:", error));
  }, [adsReady]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (router.canGoBack()) return false;
      setExitPromptVisible(true);
      return true;
    });
    return () => subscription.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <ExitConfirmationModal
        visible={exitPromptVisible}
        onCancel={() => setExitPromptVisible(false)}
        onExit={() => BackHandler.exitApp()}
      />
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
