import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState } from "react-native";
import { AdEventType, InterstitialAd } from "react-native-google-mobile-ads";
import { interstitialAdUnitId } from "./config";

const LAST_SHOWN_KEY = "appora.admob.interstitial.last-shown";
const INITIAL_WAIT_MS = 60_000;
const MINIMUM_INTERVAL_MS = 90_000;
const MAX_AD_AGE_MS = 55 * 60_000;
const SHOW_TIMEOUT_MS = 30_000;

let initialized = false;
let adsEnabled = false;
let appIsActive = AppState.currentState === "active";
let becameActiveAt = appIsActive ? Date.now() : 0;
let lastShownAt = 0;
let loadedAt = 0;
let ad = null;
let loaded = false;
let loading = false;
let showing = false;
let transitionPending = false;
let pendingNavigation = null;
let timeoutId = null;
let recentClickCount = 0;
let adSubscriptions = [];
let startPromise = null;
AppState.addEventListener("change", handleAppStateChange);

function clearAdSubscriptions() {
  adSubscriptions.forEach((unsubscribe) => unsubscribe());
  adSubscriptions = [];
}

function createAd() {
  const previousAd = ad;
  clearAdSubscriptions();
  previousAd?.destroy();
  ad = InterstitialAd.createForAdRequest(interstitialAdUnitId, {
    requestNonPersonalizedAdsOnly: true,
  });
  const currentAd = ad;

  adSubscriptions = [
    currentAd.addAdEventListener(AdEventType.LOADED, () => {
      if (ad !== currentAd) return;
      loading = false;
      loaded = true;
      loadedAt = Date.now();
    }),
    currentAd.addAdEventListener(AdEventType.OPENED, () => {
      if (ad !== currentAd) return;
      showing = true;
      loaded = false;
      lastShownAt = Date.now();
      AsyncStorage.setItem(LAST_SHOWN_KEY, String(lastShownAt)).catch(() => {});
    }),
    currentAd.addAdEventListener(AdEventType.CLOSED, () => {
      if (ad !== currentAd) return;
      showing = false;
      finishPendingNavigation();
      replaceAndLoadAd();
    }),
    currentAd.addAdEventListener(AdEventType.ERROR, (error) => {
      if (ad !== currentAd) return;
      handleAdFailure(error);
    }),
  ];

  loaded = false;
  loading = false;
  loadedAt = 0;
}

function loadInterstitial() {
  if (!initialized || !adsEnabled || !appIsActive || !ad || loaded || loading || showing) return;

  loading = true;
  try {
    ad.load();
  } catch (error) {
    loading = false;
    console.warn("AdMob interstitial could not start loading:", error);
  }
}

function replaceAndLoadAd() {
  createAd();
  loadInterstitial();
}

function finishPendingNavigation() {
  if (timeoutId) clearTimeout(timeoutId);
  timeoutId = null;
  const navigate = pendingNavigation;
  pendingNavigation = null;
  transitionPending = false;
  if (navigate) {
    try {
      navigate();
    } catch (error) {
      console.warn("Navigation after interstitial failed:", error);
    }
  }
}

function handleAdFailure(error) {
  loaded = false;
  loading = false;
  showing = false;
  console.warn("AdMob interstitial failed:", error);
  finishPendingNavigation();
  replaceAndLoadAd();
}

function canShowInterstitial() {
  if (!initialized || !adsEnabled || !appIsActive || !loaded || showing || transitionPending) {
    return false;
  }

  const now = Date.now();
  if (now - loadedAt >= MAX_AD_AGE_MS) {
    replaceAndLoadAd();
    return false;
  }

  return (
    now - becameActiveAt >= INITIAL_WAIT_MS &&
    now - lastShownAt >= MINIMUM_INTERVAL_MS
  );
}

function navigateOrShow(navigate, shouldAttemptAd = true) {
  if (transitionPending) return;

  if (!shouldAttemptAd || !canShowInterstitial()) {
    if (appIsActive) loadInterstitial();
    transitionPending = true;
    try {
      navigate();
    } finally {
      timeoutId = setTimeout(() => {
        timeoutId = null;
        transitionPending = false;
      }, 800);
    }
    return;
  }

  transitionPending = true;
  pendingNavigation = navigate;
  loaded = false;
  timeoutId = setTimeout(() => {
    // Fail open if the native SDK does not send a close or error callback.
    showing = false;
    finishPendingNavigation();
    replaceAndLoadAd();
  }, SHOW_TIMEOUT_MS);

  try {
    const shownAd = ad;
    const showResult = shownAd.show();
    if (showResult && typeof showResult.catch === "function") {
      showResult.catch((error) => {
        if (ad === shownAd) handleAdFailure(error);
      });
    }
  } catch (error) {
    handleAdFailure(error);
  }
}

function handleAppStateChange(nextState) {
  const nextIsActive = nextState === "active";
  if (nextIsActive && !appIsActive) {
    becameActiveAt = Date.now();
  }
  appIsActive = nextIsActive;
  if (appIsActive) loadInterstitial();
}

export function setInterstitialAdsEnabled(enabled) {
  adsEnabled = Boolean(enabled);
  if (adsEnabled) loadInterstitial();
}

export async function startInterstitialAds() {
  if (initialized) {
    loadInterstitial();
    return;
  }
  if (startPromise) return startPromise;

  startPromise = (async () => {
    try {
      const storedLastShownAt = Number(await AsyncStorage.getItem(LAST_SHOWN_KEY));
      if (Number.isFinite(storedLastShownAt) && storedLastShownAt > 0) {
        lastShownAt = storedLastShownAt;
      }
    } catch {
      // The frequency cap still applies in memory if persisted state is unavailable.
    }

    initialized = true;
    createAd();
    loadInterstitial();
  })();
  return startPromise;
}

export function navigateFromSearch(navigate) {
  navigateOrShow(navigate);
}

export function navigateFromRecentApp(navigate) {
  if (transitionPending) return;
  recentClickCount += 1;
  const shouldAttemptAd = recentClickCount >= 2;
  if (shouldAttemptAd) recentClickCount = 0;
  navigateOrShow(navigate, shouldAttemptAd);
}
