import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import mobileAds, {
  AdsConsent,
  AdsConsentPrivacyOptionsRequirementStatus,
  BannerAd,
  BannerAdSize,
  MaxAdContentRating,
  TestIds,
  useInterstitialAd,
} from 'react-native-google-mobile-ads';
import type { RequestOptions } from 'react-native-google-mobile-ads';
import { ADS } from './config';
import { C } from './theme';

/** 'granted' = kişiselleştirilmiş reklama açık rıza verildi; 'denied' = yalnızca kişiselleştirilmemiş reklam */
export type KvkkChoice = 'granted' | 'denied';
const K_CHOICE = 'emsal:adConsent:v1';

type AdsState = {
  enabled: boolean;
  /** SDK hazır ve reklam istenebilir */
  ready: boolean;
  /** KVKK tercihi henüz sorulmadı → izin ekranı gösterilmeli */
  needsKvkkPrompt: boolean;
  kvkkChoice: KvkkChoice | null;
  /** AB/İngiltere gibi bölgelerde Google'ın rıza formu yönetiyor */
  gdprApplies: boolean;
  privacyOptionsRequired: boolean;
  requestOptions: RequestOptions;
  setKvkkChoice: (c: KvkkChoice) => Promise<void>;
  openPrivacyOptions: () => Promise<void>;
  /** Bir karar kapatıldığında çağrılır; uygun anda geçiş reklamı gösterir. */
  onDecisionClosed: () => void;
};

const Ctx = createContext<AdsState | null>(null);

const unit = (real: string, test: string) => (__DEV__ || !real ? test : real);

export function AdsProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [kvkkChoice, setChoice] = useState<KvkkChoice | null>(null);
  const [choiceLoaded, setChoiceLoaded] = useState(false);
  const [gdprApplies, setGdpr] = useState(false);
  const [privacyOptionsRequired, setPrivacyReq] = useState(false);
  const startedAt = useRef(Date.now());
  const lastInterstitial = useRef(0);
  const closedCount = useRef(0);

  useEffect(() => {
    if (!ADS.enabled) return;
    let alive = true;
    (async () => {
      try {
        const stored = (await AsyncStorage.getItem(K_CHOICE)) as KvkkChoice | null;
        if (alive) setChoice(stored === 'granted' || stored === 'denied' ? stored : null);
      } catch {}
      if (alive) setChoiceLoaded(true);

      // Google UMP: yalnızca mevzuatın gerektirdiği bölgelerde (AB/EEA, İngiltere, İsviçre, bazı ABD eyaletleri) form gösterir.
      let canRequest = true;
      try {
        const info = await AdsConsent.gatherConsent();
        canRequest = info.canRequestAds;
        if (alive) setPrivacyReq(info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED);
        const gdpr = await AdsConsent.getGdprApplies().catch(() => false);
        if (alive) setGdpr(!!gdpr);
      } catch {
        try {
          canRequest = (await AdsConsent.getConsentInfo()).canRequestAds;
        } catch {
          canRequest = true;
        }
      }
      if (!canRequest) return;
      try {
        await mobileAds().setRequestConfiguration({
          maxAdContentRating: MaxAdContentRating.PG,
          tagForChildDirectedTreatment: false,
          tagForUnderAgeOfConsent: false,
        });
        await mobileAds().initialize();
        if (alive) setReady(true);
      } catch {
        // reklam altyapısı açılamazsa uygulama reklamsız çalışmaya devam eder
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const setKvkkChoice = useCallback(async (c: KvkkChoice) => {
    setChoice(c);
    try {
      await AsyncStorage.setItem(K_CHOICE, c);
    } catch {}
  }, []);

  const openPrivacyOptions = useCallback(async () => {
    try {
      await AdsConsent.showPrivacyOptionsForm();
    } catch {}
  }, []);

  // AB'de Google formu, diğer yerlerde KVKK açık rızası kişiselleştirmeyi belirler.
  const personalized = gdprApplies ? true : kvkkChoice === 'granted';
  const requestOptions = useMemo<RequestOptions>(
    () => ({
      requestNonPersonalizedAdsOnly: !personalized,
      keywords: ADS.keywords,
    }),
    [personalized],
  );

  const interstitial = useInterstitialAd({
    adUnitId: ADS.enabled ? unit(ADS.androidInterstitial, TestIds.INTERSTITIAL) : null,
    requestOptions,
    autoLoad: ready && ADS.interstitialEvery > 0,
  });

  // Gösterilen reklam kapanınca bir sonrakini hazırla
  useEffect(() => {
    if (interstitial.status === 'closed') interstitial.load();
  }, [interstitial.status]);

  const onDecisionClosed = useCallback(() => {
    if (!ready || ADS.interstitialEvery <= 0) return;
    closedCount.current += 1;
    const now = Date.now();
    const okCount = closedCount.current >= ADS.interstitialEvery;
    const okGap = now - lastInterstitial.current >= ADS.interstitialMinGapSec * 1000;
    const okWarmup = now - startedAt.current >= ADS.interstitialWarmupSec * 1000;
    if (okCount && okGap && okWarmup && interstitial.status === 'loaded') {
      closedCount.current = 0;
      lastInterstitial.current = now;
      interstitial.show();
    }
  }, [ready, interstitial.status, interstitial.show]);

  const value: AdsState = {
    enabled: ADS.enabled,
    ready,
    needsKvkkPrompt: ADS.enabled && choiceLoaded && kvkkChoice === null && !gdprApplies,
    kvkkChoice,
    gdprApplies,
    privacyOptionsRequired,
    requestOptions,
    setKvkkChoice,
    openPrivacyOptions,
    onDecisionClosed,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAds(): AdsState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAds, AdsProvider içinde kullanılmalı');
  return v;
}

/** Ekranın altına sabitlenen uyarlanabilir banner. Reklam yüklenemezse yer kaplamaz. */
export function BottomBanner() {
  const { ready, requestOptions, enabled } = useAds();
  const [shown, setShown] = useState(false);
  if (!enabled || !ready) return null;
  return (
    <View style={shown ? styles.wrap : styles.pending}>
      {shown ? <Text style={styles.label}>Reklam</Text> : null}
      <BannerAd
        unitId={unit(ADS.androidBanner, TestIds.ADAPTIVE_BANNER)}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={requestOptions}
        onAdLoaded={() => setShown(true)}
        onAdFailedToLoad={() => setShown(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    backgroundColor: C.paper,
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingTop: 2,
    paddingBottom: 6,
  },
  pending: { alignItems: 'center' },
  label: { fontSize: 9, color: C.muted, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 2 },
});
