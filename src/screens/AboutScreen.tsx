import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, radius, serif } from '../theme';
import { APP_NAME, APP_VERSION, DISCLAIMER, SOURCE_SITE } from '../config';
import { IconButton, PillButton, SectionTitle } from '../components/ui';
import { useAds } from '../ads';
import { usePro } from '../pro';
import { FREE } from '../config';
import { AdConsentSheet } from '../components/AdConsentSheet';

/** Menü → Hakkında: tam ekran açılan sayfa */
export function AboutScreen({ onBack }: { onBack: () => void }) {
  const ads = useAds();
  const pro = usePro();
  const insets = useSafeAreaInsets();
  const [consentOpen, setConsentOpen] = useState(false);
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
    <View style={styles.topBar}>
      <IconButton name="chevron-back" label="Geri" onPress={onBack} />
      <Text style={styles.topTitle}>Hakkında</Text>
    </View>
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 + insets.bottom }}>

      <View style={[styles.card, { backgroundColor: C.ink, borderColor: C.ink, marginBottom: 14 }]}>
        <Text style={[styles.cardTitle, { color: C.white }]}>{pro.isPro ? 'Emsal Pro etkin' : 'Emsal Pro'}</Text>
        <Text style={[styles.body, { color: '#CFDDD7' }]}>
          {pro.isPro
            ? 'Reklamsız ve sınırsız kullanım, klasörler, notlar ve PDF çıktısı açık. Teşekkürler!'
            : `Ücretsiz sürümde günde ${FREE.dailyViews} karar okunabilir ve ${FREE.saveLimit} karar kaydedilebilir. Pro ile sınırlar ve reklamlar kalkar; klasör, not ve PDF özellikleri açılır.`}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
          {pro.isPro ? (
            <PillButton label="Aboneliği yönet" variant="soft" onPress={pro.manage} style={{ marginRight: 8, marginBottom: 8 }} />
          ) : (
            <PillButton label="Pro'ya geç" variant="soft" icon="star-outline" onPress={() => pro.openPaywall('about')} style={{ marginRight: 8, marginBottom: 8 }} />
          )}
          <PillButton label="Satın alımları geri yükle" variant="soft" onPress={pro.restore} style={{ marginBottom: 8 }} />
        </View>
        {pro.message && !pro.paywall ? <Text style={[styles.body, { color: C.mark, marginTop: 4 }]}>{pro.message}</Text> : null}
      </View>

      <SectionTitle>Gizlilik</SectionTitle>
      <View style={styles.card}>
        <Text style={styles.body}>
          {APP_NAME} hesap açtırmaz ve geliştiricisine kişisel veri göndermez. Yazdığınız arama ifadeleri yalnızca
          sonuçları getirmek için doğrudan Yargıtay Başkanlığının arama servisine gönderilir. Son aramalarınız,
          kaydettiğiniz kararlar ve tercihleriniz yalnızca telefonunuzda saklanır.
        </Text>
        <Text style={[styles.body, { marginTop: 10 }]}>
          Emsal Pro aboneliği Google Play üzerinden satın alınır; ödeme bilgileriniz uygulamaya ve geliştiriciye
          iletilmez. Uygulamanın ücretsiz sürümü Google AdMob reklamlarıyla desteklenir. Google, reklamları göstermek, ölçmek ve
          sahteciliği önlemek için cihazınızın reklam kimliği gibi verileri işler. Ayrıntılar için Google'ın gizlilik
          politikasına bakabilirsiniz.
        </Text>
        <Pressable style={styles.link} onPress={() => Linking.openURL('https://policies.google.com/technologies/partner-sites?hl=tr')}>
          <Ionicons name="open-outline" size={16} color={C.copper} />
          <Text style={styles.linkText}>Google, iş ortaklarının uygulamalarından gelen verileri nasıl kullanır?</Text>
        </Pressable>
      </View>

      {ads.enabled ? (
        <>
          <SectionTitle>Reklam tercihleri</SectionTitle>
          <View style={styles.card}>
            <Text style={styles.body}>
              {ads.gdprApplies
                ? 'Bulunduğunuz bölgede reklam izinleri Google’ın rıza formuyla yönetiliyor.'
                : ads.kvkkChoice === 'granted'
                  ? 'Şu an: kişiselleştirilmiş reklamlara açık rıza verdiniz.'
                  : 'Şu an: yalnızca kişiselleştirilmemiş reklamlar gösteriliyor.'}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
              {!ads.gdprApplies ? (
                <PillButton label="Tercihimi değiştir" variant="outline" icon="options-outline" onPress={() => setConsentOpen(true)} style={{ marginRight: 8, marginBottom: 8 }} />
              ) : null}
              {ads.privacyOptionsRequired ? (
                <PillButton label="Gizlilik seçenekleri" variant="outline" icon="shield-checkmark-outline" onPress={ads.openPrivacyOptions} style={{ marginBottom: 8 }} />
              ) : null}
            </View>
          </View>
          <AdConsentSheet visible={consentOpen} onClose={() => setConsentOpen(false)} />
        </>
      ) : null}

      <SectionTitle>Kullanım ipuçları</SectionTitle>
      <View style={styles.card}>
        <Text style={styles.body}>
          • Karar kartına dokunarak tam metni açın; aradığınız kelimeler metinde vurgulanır.{'\n'}
          • Karar ekranındaki künye satırına dokunduğunuzda "Yargıtay 6. HD, E. …, K. …, T. …" biçimindeki atıf panoya
          kopyalanır.{'\n'}
          • Yer imi simgesiyle kaydettiğiniz kararlar internetsiz okunabilir.{'\n'}
          • Servis bir aramada en fazla ilk 1.000 sonucu listeler; daha fazlası için filtre ekleyin.
        </Text>
      </View>

      <View style={[styles.card, { borderLeftColor: C.copper, borderLeftWidth: 4, marginTop: 22 }]}>
        <Text style={styles.cardTitle}>Resmi uygulama değildir</Text>
        <Text style={styles.body}>{DISCLAIMER}</Text>
        <Pressable style={styles.link} onPress={() => Linking.openURL(SOURCE_SITE)}>
          <Ionicons name="open-outline" size={16} color={C.copper} />
          <Text style={styles.linkText}>Resmi kaynak: karararama.yargitay.gov.tr</Text>
        </Pressable>
      </View>

      <Text style={styles.version}>
        {APP_NAME} · sürüm {APP_VERSION}
      </Text>
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.paper },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  topTitle: { fontFamily: serif, fontSize: 20, color: C.ink, fontWeight: '700', marginLeft: 4 },
  card: { backgroundColor: C.card, borderRadius: radius.m, padding: 16, borderWidth: 1, borderColor: C.line },
  cardTitle: { fontFamily: serif, fontSize: 17, color: C.ink, fontWeight: '700', marginBottom: 6 },
  body: { fontSize: 14.5, color: C.text, lineHeight: 22 },
  link: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  linkText: { color: C.copper, fontWeight: '700', marginLeft: 6, fontSize: 14 },
  version: { textAlign: 'center', color: C.muted, fontSize: 12, marginTop: 28 },
});
