import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { C } from './src/theme';
import type { KararOzet } from './src/api';
import { SearchScreen } from './src/screens/SearchScreen';
import { DetailScreen } from './src/screens/DetailScreen';
import { SavedScreen } from './src/screens/SavedScreen';
import { AboutScreen } from './src/screens/AboutScreen';
import { SavedSummary, getSavedIndex } from './src/storage';
import type { IconName } from './src/components/ui';
import { AdsProvider, BottomBanner, useAds } from './src/ads';
import { AdConsentSheet } from './src/components/AdConsentSheet';
import { ProProvider, usePro } from './src/pro';
import { ProSheet } from './src/components/ProSheet';
import { addRewardViews, checkAndRecordView, remainingToday } from './src/quota';
import { MenuSheet } from './src/components/MenuSheet';
import { isSample } from './src/samples';
import { FREE } from './src/config';

type Tab = 'ara' | 'kayit';

const TABS: { key: Tab; label: string; icon: IconName; iconOn: IconName }[] = [
  { key: 'ara', label: 'Ara', icon: 'search-outline', iconOn: 'search' },
  { key: 'kayit', label: 'Kaydedilenler', icon: 'bookmark-outline', iconOn: 'bookmark' },
];

function Shell() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('ara');
  const [detail, setDetail] = useState<{ k: KararOzet; q: string } | null>(null);
  const [saved, setSaved] = useState<SavedSummary[]>([]);
  const ads = useAds();
  const pro = usePro();
  const [remaining, setRemaining] = useState<number>(FREE.dailyViews);
  const [menuOpen, setMenuOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  /** Hak dolduğu için açılamayan karar; ödüllü reklamdan sonra açılır */
  const [pending, setPending] = useState<{ k: KararOzet; q: string } | null>(null);

  useEffect(() => {
    remainingToday().then(setRemaining);
  }, [detail]);

  const closeDetail = useCallback(() => setDetail(null), []);

  /** Karar açma: ücretsiz sürümde günlük sınır; dolunca abonelik ya da ödüllü reklam seçeneği */
  const openDetail = useCallback(
    async (k: KararOzet, q: string) => {
      const free = !pro.isPro && !isSample(k.id) && !saved.some((s) => s.id === k.id);
      if (free) {
        const r = await checkAndRecordView(k.id);
        setRemaining(r.remaining);
        if (!r.allowed) {
          setPending({ k, q });
          pro.openPaywall('limit');
          return;
        }
      }
      setDetail({ k, q });
    },
    [pro.isPro, saved],
  );

  /** Kullanıcı "reklam izle"ye dokundu: ödül kazanılınca hak eklenir ve bekleyen karar açılır */
  const watchAdForViews = useCallback(() => {
    const started = ads.watchRewarded(async () => {
      setRemaining(await addRewardViews());
      const p = pending;
      setPending(null);
      if (p) {
        const r = await checkAndRecordView(p.k.id);
        setRemaining(r.remaining);
        if (r.allowed) setDetail(p);
      }
    });
    if (started) pro.closePaywall();
    return started;
  }, [ads.watchRewarded, pending]);

  const refreshSaved = useCallback(() => {
    getSavedIndex().then(setSaved);
  }, []);

  useEffect(refreshSaved, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (aboutOpen) {
        setAboutOpen(false);
        return true;
      }
      if (detail) {
        closeDetail();
        return true;
      }
      if (tab !== 'ara') {
        setTab('ara');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [detail, tab, closeDetail, aboutOpen]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <View style={[styles.page, tab !== 'ara' && styles.hidden]}>
          <SearchScreen
            onOpen={openDetail}
            remaining={pro.isPro ? null : remaining}
            onGoPro={() => pro.openPaywall('about')}
            onMenu={() => setMenuOpen(true)}
          />
        </View>
        {tab === 'kayit' ? (
          <View style={styles.page}>
            <SavedScreen items={saved} onOpen={(k) => openDetail(k, '')} onChanged={refreshSaved} />
          </View>
        ) : null}
      </View>

      {!detail && !aboutOpen ? <BottomBanner /> : null}

      <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        {TABS.map((t) => {
          const on = tab === t.key;
          return (
            <Pressable
              key={t.key}
              style={styles.tab}
              onPress={() => setTab(t.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              android_ripple={{ color: '#0001', borderless: true }}
            >
              <View style={[styles.tabPill, on && styles.tabPillOn]}>
                <Ionicons name={on ? t.iconOn : t.icon} size={22} color={on ? C.ink : C.muted} />
                {t.key === 'kayit' && saved.length ? <Text style={styles.dot}>{saved.length}</Text> : null}
              </View>
              <Text style={[styles.tabLabel, on && { color: C.ink, fontWeight: '700' }]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {detail ? (
        <DetailScreen
          key={detail.k.id}
          base={detail.k}
          query={detail.q}
          onBack={closeDetail}
          onSavedChange={refreshSaved}
        />
      ) : null}

      {aboutOpen ? <AboutScreen onBack={() => setAboutOpen(false)} /> : null}

      <MenuSheet visible={menuOpen} onClose={() => setMenuOpen(false)} onAbout={() => setAboutOpen(true)} />
      <AdConsentSheet visible={ads.needsKvkkPrompt} />
      <ProSheet onWatchAd={watchAdForViews} rewardState={ads.enabled ? ads.rewardState : null} />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ProProvider>
        <AdsProvider>
          <Shell />
        </AdsProvider>
      </ProProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.paper },
  page: { flex: 1 },
  hidden: { display: 'none' },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: C.line,
    backgroundColor: C.card,
    paddingTop: 8,
  },
  tab: { flex: 1, alignItems: 'center' },
  tabPill: { paddingHorizontal: 18, paddingVertical: 4, borderRadius: 999, flexDirection: 'row' },
  tabPillOn: { backgroundColor: C.inkFaint },
  tabLabel: { fontSize: 12, color: C.muted, marginTop: 3 },
  dot: {
    position: 'absolute',
    top: -2,
    right: 6,
    backgroundColor: C.copper,
    color: C.white,
    fontSize: 10,
    fontWeight: '700',
    minWidth: 16,
    textAlign: 'center',
    borderRadius: 8,
    paddingHorizontal: 4,
    overflow: 'hidden',
  },
});
