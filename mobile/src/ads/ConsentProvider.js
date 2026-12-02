import { createContext, useContext, useEffect, useMemo, useState } from "react";
import mobileAds, { AdsConsent } from "react-native-google-mobile-ads";

const ConsentContext = createContext({ adsReady: false, privacyOptionsRequired: false, showPrivacyOptions: async () => {} });

export function ConsentProvider({ children }) {
  const [adsReady, setAdsReady] = useState(false);
  const [privacyOptionsRequired, setPrivacyOptionsRequired] = useState(false);

  useEffect(() => {
    let active = true;
    async function prepareAds() {
      let consentInfo;
      try {
        consentInfo = await AdsConsent.gatherConsent();
      } catch (error) {
        console.warn("AdMob consent information could not be refreshed:", error);
        try {
          consentInfo = await AdsConsent.getConsentInfo();
        } catch (readError) {
          console.warn("Previously stored AdMob consent could not be read:", readError);
        }
      }

      if (!active) return;
      setPrivacyOptionsRequired(consentInfo?.privacyOptionsRequirementStatus === "REQUIRED");
      if (!consentInfo?.canRequestAds) return;

      try {
        await mobileAds().initialize();
        if (active) setAdsReady(true);
      } catch (error) {
        console.warn("AdMob initialization failed:", error);
      }
    }

    prepareAds();
    return () => { active = false; };
  }, []);

  const value = useMemo(() => ({
    adsReady,
    privacyOptionsRequired,
    async showPrivacyOptions() {
      const info = await AdsConsent.showPrivacyOptionsForm();
      setPrivacyOptionsRequired(info.privacyOptionsRequirementStatus === "REQUIRED");
    },
  }), [adsReady, privacyOptionsRequired]);

  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>;
}

export const useAdConsent = () => useContext(ConsentContext);
