import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, radius, serif } from '../theme';
import { APP_NAME, APP_VERSION, DISCLAIMER, SOURCE_SITE } from '../config';
import { SectionTitle } from '../components/ui';

export function AboutScreen() {
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={styles.title}>Hakkında</Text>

      <View style={[styles.card, { borderLeftColor: C.copper, borderLeftWidth: 4 }]}>
        <Text style={styles.cardTitle}>Resmi uygulama değildir</Text>
        <Text style={styles.body}>{DISCLAIMER}</Text>
        <Pressable style={styles.link} onPress={() => Linking.openURL(SOURCE_SITE)}>
          <Ionicons name="open-outline" size={16} color={C.copper} />
          <Text style={styles.linkText}>Resmi kaynak: karararama.yargitay.gov.tr</Text>
        </Pressable>
      </View>

      <SectionTitle>Gizlilik</SectionTitle>
      <View style={styles.card}>
        <Text style={styles.body}>
          {APP_NAME} hesap açtırmaz, reklam göstermez ve kişisel veri toplamaz. Yazdığınız arama ifadeleri yalnızca
          sonuçları getirmek için doğrudan Yargıtay Başkanlığının arama servisine gönderilir; uygulama geliştiricisinin
          herhangi bir sunucusundan geçmez. Son aramalarınız, kaydettiğiniz kararlar ve yazı boyutu tercihiniz yalnızca
          telefonunuzda saklanır; uygulamayı kaldırdığınızda silinir.
        </Text>
      </View>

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

      <Text style={styles.version}>
        {APP_NAME} · sürüm {APP_VERSION}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: serif, fontSize: 28, color: C.ink, fontWeight: '700', marginBottom: 14 },
  card: { backgroundColor: C.card, borderRadius: radius.m, padding: 16, borderWidth: 1, borderColor: C.line },
  cardTitle: { fontFamily: serif, fontSize: 17, color: C.ink, fontWeight: '700', marginBottom: 6 },
  body: { fontSize: 14.5, color: C.text, lineHeight: 22 },
  link: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  linkText: { color: C.copper, fontWeight: '700', marginLeft: 6, fontSize: 14 },
  version: { textAlign: 'center', color: C.muted, fontSize: 12, marginTop: 28 },
});
