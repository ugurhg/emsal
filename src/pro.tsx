import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIAP, ErrorCode } from 'expo-iap';
import type { Purchase, ProductSubscription, SubscriptionOffer } from 'expo-iap';
import { PACKAGE_NAME, PLAY_SUBSCRIPTIONS_URL, PRO } from './config';

/**
 * Emsal Pro aboneliği — sunucusuz.
 * Abonelik durumu doğrudan Google Play'in cihazdaki kayıtlarından okunur; satın alma onaylanır (acknowledge).
 * Play'e ulaşılamadığında son bilinen durum en çok 3 gün geçerli sayılır.
 */

const K_CACHE = 'emsal:pro:v1';
const GRACE_MS = 3 * 24 * 3600 * 1000;

export type Plan = 'monthly' | 'yearly';
export type PlanInfo = { plan: Plan; price: string; period: string; trial?: string; offerToken: string };
export type ProReason = 'limit' | 'save' | 'organize' | 'pdf' | 'ads' | 'about';

type ProState = {
  isPro: boolean;
  /** Google Play bağlantısı kuruldu mu (abonelik satın alınabilir mi) */
  storeReady: boolean;
  plans: PlanInfo[];
  busy: boolean;
  message: string | null;
  buy: (plan: Plan) => Promise<void>;
  restore: () => Promise<void>;
  manage: () => void;
  clearMessage: () => void;
  /** Pro tanıtım ekranı */
  paywall: ProReason | null;
  openPaywall: (r: ProReason) => void;
  closePaywall: () => void;
};

const Ctx = createContext<ProState | null>(null);

function periodLabel(iso?: string) {
  if (!iso) return '';
  if (/P1M$/.test(iso)) return 'ay';
  if (/P1Y$/.test(iso) || /P12M$/.test(iso)) return 'yıl';
  if (/P1W$/.test(iso)) return 'hafta';
  const m = /P(\d+)([DWMY])/.exec(iso);
  if (!m) return iso;
  const unit = { D: 'gün', W: 'hafta', M: 'ay', Y: 'yıl' }[m[2] as 'D' | 'W' | 'M' | 'Y'];
  return `${m[1]} ${unit}`;
}

function planFromOffers(sub: ProductSubscription | undefined, basePlan: string, plan: Plan): PlanInfo | null {
  const offers = ((sub as any)?.subscriptionOffers ?? []) as SubscriptionOffer[];
  const forPlan = offers.filter((o) => o.basePlanIdAndroid === basePlan && o.offerTokenAndroid);
  if (!forPlan.length) return null;
  // Deneme/indirim teklifi varsa (daha çok fiyat aşaması) onu öne al
  const sorted = [...forPlan].sort(
    (a, b) => (b.pricingPhasesAndroid?.pricingPhaseList.length ?? 0) - (a.pricingPhasesAndroid?.pricingPhaseList.length ?? 0),
  );
  const best = sorted[0];
  const phases = best.pricingPhasesAndroid?.pricingPhaseList ?? [];
  const recurring = phases[phases.length - 1];
  const intro = phases.length > 1 ? phases[0] : undefined;
  let trial: string | undefined;
  if (intro) {
    const free = intro.priceAmountMicros === '0';
    trial = free
      ? `${periodLabel(intro.billingPeriod)} ücretsiz deneme`
      : `İlk ${periodLabel(intro.billingPeriod)} ${intro.formattedPrice}`;
  }
  return {
    plan,
    price: recurring?.formattedPrice ?? best.displayPrice,
    period: periodLabel(recurring?.billingPeriod) || (plan === 'monthly' ? 'ay' : 'yıl'),
    trial,
    offerToken: best.offerTokenAndroid!,
  };
}

export function ProProvider({ children }: { children: React.ReactNode }) {
  const [cachedPro, setCachedPro] = useState(false);
  const [livePro, setLivePro] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [paywall, setPaywall] = useState<ProReason | null>(null);
  const finishing = useRef(new Set<string>());

  const remember = useCallback(async (active: boolean) => {
    setLivePro(active);
    try {
      await AsyncStorage.setItem(K_CACHE, JSON.stringify({ active, at: Date.now() }));
    } catch {}
  }, []);

  const finish = useCallback(
    async (p: Purchase, finishTx: (a: { purchase: Purchase; isConsumable?: boolean }) => Promise<void>) => {
      const key = (p as any).purchaseToken || p.id;
      if (finishing.current.has(key)) return;
      finishing.current.add(key);
      try {
        await finishTx({ purchase: p, isConsumable: false });
      } catch {
        // onaylanamazsa bir sonraki açılışta yeniden denenir
      } finally {
        finishing.current.delete(key);
      }
    },
    [],
  );

  const iap = useIAP({
    onPurchaseSuccess: async (p) => {
      if (p.productId !== PRO.sku) return;
      if (p.purchaseState === 'purchased') {
        await finish(p, iap.finishTransaction);
        await remember(true);
        setPaywall(null);
        setMessage('Emsal Pro etkinleştirildi. Teşekkürler!');
      } else if (p.purchaseState === 'pending') {
        setMessage('Ödemeniz onay bekliyor. Onaylandığında Pro otomatik açılacak.');
      }
      setBusy(false);
    },
    onPurchaseError: (e) => {
      setBusy(false);
      if (e.code === ErrorCode.UserCancelled) return;
      setMessage(e.message || 'Satın alma tamamlanamadı.');
    },
    onError: () => {},
  });

  // Son bilinen durumu yükle
  useEffect(() => {
    AsyncStorage.getItem(K_CACHE)
      .then((raw) => {
        if (!raw) return;
        const c = JSON.parse(raw);
        if (c?.active && Date.now() - c.at < GRACE_MS) setCachedPro(true);
      })
      .catch(() => {});
  }, []);

  // Play'e bağlanınca: ürünleri getir, aktif aboneliği ve onaylanmamış satın alımları kontrol et
  const refresh = useCallback(async () => {
    if (!iap.connected) return;
    try {
      await iap.fetchProducts({ skus: [PRO.sku], type: 'subs' });
    } catch {}
    try {
      await iap.getAvailablePurchases();
    } catch {}
    try {
      await iap.getActiveSubscriptions([PRO.sku]);
    } catch {}
  }, [iap.connected]);

  useEffect(() => {
    refresh();
  }, [iap.connected]);

  useEffect(() => {
    if (!iap.connected) return;
    const mine = iap.availablePurchases.filter((p) => p.productId === PRO.sku && p.purchaseState === 'purchased');
    mine.forEach((p) => {
      if ((p as any).isAcknowledgedAndroid === false) finish(p, iap.finishTransaction);
    });
    const active = iap.activeSubscriptions.some((s) => s.productId === PRO.sku && s.isActive) || mine.length > 0;
    remember(active);
  }, [iap.availablePurchases, iap.activeSubscriptions, iap.connected]);

  const sub = iap.subscriptions.find((s) => s.id === PRO.sku);
  const plans = useMemo(
    () =>
      [planFromOffers(sub, PRO.monthlyPlan, 'monthly'), planFromOffers(sub, PRO.yearlyPlan, 'yearly')].filter(
        Boolean,
      ) as PlanInfo[],
    [sub],
  );

  const buy = useCallback(
    async (plan: Plan) => {
      setMessage(null);
      const info = plans.find((p) => p.plan === plan);
      if (!iap.connected || !info) {
        setMessage('Google Play aboneliği şu an kullanılamıyor. Uygulamayı Google Play’den yüklediğinizden emin olun.');
        return;
      }
      setBusy(true);
      try {
        await iap.requestPurchase({
          type: 'subs',
          request: { google: { skus: [PRO.sku], subscriptionOffers: [{ sku: PRO.sku, offerToken: info.offerToken }] } },
        });
      } catch (e: any) {
        setBusy(false);
        setMessage(e?.message || 'Satın alma başlatılamadı.');
      }
    },
    [plans, iap.connected],
  );

  const restore = useCallback(async () => {
    setMessage(null);
    if (!iap.connected) {
      setMessage('Google Play’e bağlanılamadı.');
      return;
    }
    setBusy(true);
    await refresh();
    setBusy(false);
    setMessage('Satın alımlar kontrol edildi.');
  }, [iap.connected, refresh]);

  const manage = useCallback(() => {
    Linking.openURL(PLAY_SUBSCRIPTIONS_URL(PACKAGE_NAME)).catch(() => {});
  }, []);

  const isPro = livePro === null ? cachedPro : livePro;

  const value: ProState = {
    isPro,
    storeReady: iap.connected && plans.length > 0,
    plans,
    busy,
    message,
    buy,
    restore,
    manage,
    clearMessage: () => setMessage(null),
    paywall,
    openPaywall: (r) => {
      setMessage(null);
      setPaywall(r);
    },
    closePaywall: () => setPaywall(null),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePro(): ProState {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePro, ProProvider içinde kullanılmalı');
  return v;
}
