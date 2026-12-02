import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  AdEventType,
  InterstitialAd,
} from "react-native-google-mobile-ads";
import { interstitialAdUnitId } from "./config";

const LAST_SHOWN_KEY = "appora.admob.interstitial.last-shown";
const FREQUENCY_CAP_MS = 5 * 60 * 1000;
const LAUNCH_COOLDOWN_MS = 5 * 60 * 1000;
const appStartedAt = Date.now();

const interstitial = InterstitialAd.createForAdRequest(interstitialAdUnitId, {
  requestNonPersonalizedAdsOnly: true,
});

let initialized = false;
let loaded = false;
let loading = false;
let showing = false;
let transitionPending = false;
let lastShownAt = appStartedAt;
let pendingNavigation = null;
let startPromise = null;

function loadInterstitial() {
  if (!initialized || loaded || loading || showing) return;

  loading = true;
  try {
    interstitial.load();
  } catch (error) {
    loading = false;
    console.warn("AdMob interstitial could not start loading:", error);
  }
}

function continuePendingNavigation() {
  const navigate = pendingNavigation;
  pendingNavigation = null;
  showing = false;
  transitionPending = false;

  if (navigate) navigate();
}

function handleInterstitialError(error) {
  loaded = false;
  loading = false;

  if (pendingNavigation) {
    continuePendingNavigation();
    loadInterstitial();
  }

  console.warn("AdMob interstitial failed:", error);
}

export function startInterstitialAds() {
  if (startPromise) return startPromise;

  startPromise = (async () => {
    interstitial.addAdEventListener(AdEventType.LOADED, () => {
      loading = false;
      loaded = true;
    });
    interstitial.addAdEventListener(AdEventType.OPENED, () => {
      showing = true;
      loaded = false;
      lastShownAt = Date.now();
      AsyncStorage.setItem(LAST_SHOWN_KEY, String(lastShownAt)).catch(() => {});
    });
    interstitial.addAdEventListener(AdEventType.CLOSED, () => {
      continuePendingNavigation();
      loadInterstitial();
    });
    interstitial.addAdEventListener(AdEventType.ERROR, handleInterstitialError);

    try {
      const storedLastShownAt = Number(await AsyncStorage.getItem(LAST_SHOWN_KEY));
      if (Number.isFinite(storedLastShownAt) && storedLastShownAt > 0) {
        lastShownAt = Math.max(lastShownAt, storedLastShownAt);
      }
    } catch {
      // Storage is only used to preserve the cap across app restarts.
    }

    initialized = true;
    loadInterstitial();
  })();

  return startPromise;
}

export function navigateWithInterstitial(navigate) {
  if (transitionPending) return;

  if (!initialized || !loaded || showing) {
    loadInterstitial();
    navigate();
    return;
  }

  const now = Date.now();
  if (
    now - appStartedAt < LAUNCH_COOLDOWN_MS ||
    now - lastShownAt < FREQUENCY_CAP_MS
  ) {
    navigate();
    return;
  }

  transitionPending = true;
  pendingNavigation = navigate;
  showing = true;
  loaded = false;

  try {
    interstitial.show().catch(handleInterstitialError);
  } catch (error) {
    handleInterstitialError(error);
  }
}
