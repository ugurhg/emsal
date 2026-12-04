import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, radius, serif } from '../theme';
import { useAds } from '../ads';
import { PillButton } from './ui';

/**
 * Kişiselleştirilmiş reklam için KVKK açık rıza ekranı.
 * İki seçenek eşit ağırlıkta sunulur; reddetmek uygulamanın kullanımını kısıtlamaz.
 */
export function AdConsentSheet({ visible, onClose }: { visible: boolean; onClose?: () => void }) {
  const insets = useSafeAreaInsets();
  const { setKvkkChoice } = useAds();

  const choose = async (granted: boolean) => {
    await setKvkkChoice(granted ? 'granted' : 'denied');
    onClose?.();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => choose(false)}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ paddingBottom: 8 }}>
            <Text style={styles.title}>Reklam tercihiniz</Text>
            <Text style={styles.body}>
              Emsal ücretsizdir ve reklam gelirleriyle desteklenir. Reklamlar Google AdMob tarafından gösterilir.
            </Text>
            <Text style={styles.body}>
              <Text style={styles.bold}>Kişiselleştirilmiş reklam: </Text>
              Google'ın, cihazınızın reklam kimliği ve uygulama kullanımına ilişkin verileri, ilgi alanlarınıza uygun reklam
              seçmek amacıyla işlemesi ve bu verilerin yurt dışındaki sunuculara aktarılması anlamına gelir. Bunun için 6698
              sayılı KVKK kapsamında açık rızanızı istiyoruz.
            </Text>
            <Text style={styles.body}>
              <Text style={styles.bold}>Reddederseniz </Text>
              uygulamanın tüm özelliklerini aynen kullanmaya devam edersiniz; yalnızca ilgi alanınıza göre seçilmemiş
              (kişiselleştirilmemiş) reklamlar görürsünüz. Bu reklamlarda da Google, reklamın gösterimi, sıklık sınırı ve
              sahtecilik önleme için sınırlı teknik veri işler.
            </Text>
            <Text style={styles.small}>
              Tercihinizi istediğiniz zaman Hakkında → Reklam tercihleri bölümünden değiştirebilirsiniz.
            </Text>
          </ScrollView>
          <View style={styles.row}>
            <PillButton label="Kişiselleştirme" variant="outline" onPress={() => choose(false)} style={styles.btn} />
            <PillButton label="İzin veriyorum" variant="solid" onPress={() => choose(true)} style={styles.btn} />
          </View>
          <View style={styles.row}>
            <Text style={styles.btnHint}>Kişiselleştirilmemiş reklam</Text>
            <Text style={styles.btnHint}>Kişiselleştirilmiş reklam</Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#0008', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: C.paper,
    borderTopLeftRadius: radius.l,
    borderTopRightRadius: radius.l,
    paddingHorizontal: 20,
    paddingTop: 22,
  },
  title: { fontFamily: serif, fontSize: 22, color: C.ink, fontWeight: '700', marginBottom: 10 },
  body: { fontSize: 14.5, color: C.text, lineHeight: 21, marginBottom: 10 },
  bold: { fontWeight: '700', color: C.ink },
  small: { fontSize: 12.5, color: C.muted, lineHeight: 18 },
  row: { flexDirection: 'row', marginTop: 12 },
  btn: { flex: 1, height: 48, marginHorizontal: 4 },
  btnHint: { flex: 1, textAlign: 'center', fontSize: 11, color: C.muted, marginTop: -6 },
});
