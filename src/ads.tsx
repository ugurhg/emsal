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
  useRewardedAd,
} from 'react-native-google-mobile-ads';
import type { RequestOptions } from 'react-native-google-mobile-ads';
import { ADS } from './config';
import { C } from './theme';
import { usePro } from './pro';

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
  /** Ödüllü reklamın durumu: hazır, yükleniyor ya da şu an yok */
  rewardState: 'ready' | 'loading' | 'unavailable';
  /**
   * Kullanıcının açıkça istediği ödüllü reklamı gösterir.
   * onEarned: kullanıcı ödülü kazandığında (reklam kapanınca) bir kez çağrılır.
   */
  watchRewarded: (onEarned: () => void) => boolean;
};

const Ctx = createContext<AdsState | null>(null);

const unit = (real: string, test: string) => (__DEV__ || !real ? test : real);

export function AdsProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [kvkkChoice, setChoice] = useState<KvkkChoice | null>(null);
  const [choiceLoaded, setChoiceLoaded] = useState(false);
  const [gdprApplies, setGdpr] = useState(false);
  const [privacyOptionsRequired, setPrivacyReq] = useState(false);
  const { isPro } = usePro();
  const onEarnedRef = useRef<(() => void) | null>(null);
  const earnedRef = useRef(false);
  const adsOn = ADS.enabled && !isPro;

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

  const rewarded = useRewardedAd({
    adUnitId: adsOn ? unit(ADS.androidRewarded, TestIds.REWARDED) : null,
    requestOptions,
    autoLoad: ready && adsOn,
  });

  // Ödül kazanıldığını işaretle
  useEffect(() => {
    if (rewarded.earnedReward) earnedRef.current = true;
  }, [rewarded.earnedReward]);

  // Reklam kapanınca: ödül kazanıldıysa bildir, sonra bir sonrakini hazırla
  useEffect(() => {
    if (rewarded.status === 'closed') {
      const cb = onEarnedRef.current;
      const earned = earnedRef.current;
      onEarnedRef.current = null;
      earnedRef.current = false;
      if (earned && cb) cb();
      rewarded.load();
    }
  }, [rewarded.status]);

  const rewardState: AdsState['rewardState'] =
    rewarded.status === 'loaded'
      ? 'ready'
      : rewarded.status === 'loading' || rewarded.status === 'idle' || rewarded.status === 'showing'
        ? 'loading'
        : 'unavailable';

  const watchRewarded = useCallback(
    (onEarned: () => void) => {
      if (!ready || !adsOn) return false;
      if (rewarded.status !== 'loaded') {
        if (rewarded.status === 'error' || rewarded.status === 'no-fill' || rewarded.status === 'closed') rewarded.load();
        return false;
      }
      onEarnedRef.current = onEarned;
      earnedRef.current = false;
      rewarded.show();
      return true;
    },
    [ready, adsOn, rewarded.status],
  );

  const value: AdsState = {
    enabled: adsOn,
    ready,
    needsKvkkPrompt: adsOn && choiceLoaded && kvkkChoice === null && !gdprApplies,
    kvkkChoice,
    gdprApplies,
    privacyOptionsRequired,
    requestOptions,
    setKvkkChoice,
    openPrivacyOptions,
    rewardState,
    watchRewarded,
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
