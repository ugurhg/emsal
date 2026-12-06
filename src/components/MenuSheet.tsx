import React, { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, radius, serif } from '../theme';
import { usePro } from '../pro';
import { useAds } from '../ads';
import { AdConsentSheet } from './AdConsentSheet';
import type { IconName } from './ui';

/** Ana ekrandaki ⋮ menüsü: Pro, satın alımları geri yükleme, reklam tercihleri ve Hakkında */
export function MenuSheet({ visible, onClose, onAbout }: { visible: boolean; onClose: () => void; onAbout: () => void }) {
  const insets = useSafeAreaInsets();
  const pro = usePro();
  const ads = useAds();
  const [consentOpen, setConsentOpen] = useState(false);

  const toast = (m: string) => Platform.OS === 'android' && ToastAndroid.show(m, ToastAndroid.SHORT);

  const items: { icon: IconName; label: string; sub?: string; onPress: () => void; show?: boolean }[] = [
    {
      icon: 'star-outline',
      label: 'Emsal Pro',
      sub: pro.isPro ? 'Etkin · aboneliği yönet' : 'Reklamsız ve sınırsız kullanım',
      onPress: () => {
        onClose();
        if (pro.isPro) pro.manage();
        else pro.openPaywall('about');
      },
    },
    {
      icon: 'refresh-outline',
      label: 'Satın alımları geri yükle',
      onPress: async () => {
        onClose();
        toast('Satın alımlar kontrol ediliyor…');
        await pro.restore();
      },
    },
    {
      icon: 'options-outline',
      label: 'Reklam tercihleri',
      show: ads.enabled && (!ads.gdprApplies || ads.privacyOptionsRequired),
      onPress: () => {
        if (ads.gdprApplies) {
          onClose();
          ads.openPrivacyOptions();
        } else setConsentOpen(true);
      },
    },
    {
      icon: 'information-circle-outline',
      label: 'Hakkında',
      sub: 'Gizlilik, kullanım ve sürüm bilgisi',
      onPress: () => {
        onClose();
        onAbout();
      },
    },
  ];

  return (
    <>
      <Modal visible={visible && !consentOpen} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
        <Pressable style={styles.backdrop} onPress={onClose}>
          <Pressable style={[styles.sheet, { paddingBottom: 12 + insets.bottom }]} onPress={() => {}}>
            <View style={styles.handle} />
            <Text style={styles.title}>Menü</Text>
            {items
              .filter((i) => i.show !== false)
              .map((i) => (
                <Pressable key={i.label} style={styles.item} onPress={i.onPress} android_ripple={{ color: '#0001' }} accessibilityRole="button">
                  <Ionicons name={i.icon} size={22} color={C.inkSoft} />
                  <View style={{ flex: 1, marginLeft: 14 }}>
                    <Text style={styles.label}>{i.label}</Text>
                    {i.sub ? <Text style={styles.sub}>{i.sub}</Text> : null}
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={C.line} />
                </Pressable>
              ))}
          </Pressable>
        </Pressable>
      </Modal>
      <AdConsentSheet
        visible={consentOpen}
        onClose={() => {
          setConsentOpen(false);
          onClose();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#0006', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: C.paper,
    borderTopLeftRadius: radius.l,
    borderTopRightRadius: radius.l,
    paddingHorizontal: 8,
    paddingTop: 10,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.line, marginBottom: 8 },
  title: { fontFamily: serif, fontSize: 18, color: C.ink, fontWeight: '700', marginLeft: 12, marginBottom: 4 },
  item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 14, borderRadius: radius.s },
  label: { fontSize: 16, color: C.ink, fontWeight: '600' },
  sub: { fontSize: 12.5, color: C.muted, marginTop: 1 },
});
