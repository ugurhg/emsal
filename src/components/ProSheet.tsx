import React from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, radius, serif } from '../theme';
import { FREE } from '../config';
import { usePro } from '../pro';
import type { Plan, ProReason } from '../pro';
import type { IconName } from './ui';

const REASONS: Record<ProReason, string> = {
  limit: `Bugünkü ücretsiz karar görüntüleme hakkınız doldu. Kısa bir reklam izleyerek ${FREE.rewardViews} karar hakkı daha kazanabilir ya da Pro ile sınırsız okuyabilirsiniz. Ücretsiz hakkınız yarın yenilenir.`,
  save: `Ücretsiz sürümde en fazla ${FREE.saveLimit} karar kaydedilebilir.`,
  organize: 'Klasör ve not özellikleri Emsal Pro’ya dahildir.',
  pdf: 'Künyeli PDF çıktısı Emsal Pro’ya dahildir.',
  ads: 'Reklamsız kullanım için Emsal Pro’ya geçebilirsiniz.',
  about: '',
};

const FEATURES: { icon: IconName; title: string; body: string }[] = [
  { icon: 'infinite-outline', title: 'Sınırsız karar okuma', body: `Ücretsiz sürümde günde ${FREE.dailyViews} karar` },
  { icon: 'eye-off-outline', title: 'Reklamsız', body: 'Uygulamadaki tüm reklamlar kalkar' },
  { icon: 'bookmarks-outline', title: 'Sınırsız kayıt', body: `Ücretsiz sürümde ${FREE.saveLimit} karar` },
  { icon: 'folder-open-outline', title: 'Klasörler ve notlar', body: 'Kararları dosya ya da konuya göre ayırın, not ekleyin' },
  { icon: 'document-attach-outline', title: 'Künyeli PDF', body: 'Kararı künye ve notunuzla PDF olarak paylaşın' },
];

export function ProSheet({
  onWatchAd,
  rewardState,
}: {
  /** Ödüllü reklamı başlatır; başlatabildiyse true döner */
  onWatchAd: () => boolean;
  /** null: reklam yok (Pro ya da reklamlar kapalı) */
  rewardState: 'ready' | 'loading' | 'unavailable' | null;
}) {
  const insets = useSafeAreaInsets();
  const pro = usePro();
  const [adNote, setAdNote] = React.useState<string | null>(null);
  React.useEffect(() => setAdNote(null), [pro.paywall]);
  const showReward = pro.paywall === 'limit' && rewardState !== null;
  const visible = pro.paywall !== null;
  const reason = pro.paywall ? REASONS[pro.paywall] : '';

  const monthly = pro.plans.find((p) => p.plan === 'monthly');
  const yearly = pro.plans.find((p) => p.plan === 'yearly');

  const PlanButton = ({ plan, featured }: { plan: Plan; featured?: boolean }) => {
    const info = plan === 'monthly' ? monthly : yearly;
    if (!info) return null;
    return (
      <Pressable
        onPress={() => pro.buy(plan)}
        disabled={pro.busy}
        android_ripple={{ color: '#0002' }}
        style={[styles.plan, featured && styles.planFeatured, pro.busy && { opacity: 0.6 }]}
        accessibilityRole="button"
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.planName, featured && { color: C.white }]}>{plan === 'monthly' ? 'Aylık' : 'Yıllık'}</Text>
          {info.trial ? <Text style={[styles.planTrial, featured && { color: C.mark }]}>{info.trial}</Text> : null}
        </View>
        <Text style={[styles.planPrice, featured && { color: C.white }]}>
          {info.price}
          <Text style={styles.planPer}> / {info.period}</Text>
        </Text>
      </Pressable>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={pro.closePaywall}>
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <View style={styles.top}>
          <Pressable onPress={pro.closePaywall} hitSlop={12} accessibilityLabel="Kapat">
            <Ionicons name="close" size={26} color={C.inkSoft} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 24 }}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>§ PRO</Text>
          </View>
          <Text style={styles.title}>Emsal Pro</Text>
          {reason ? <Text style={styles.reason}>{reason}</Text> : null}

          {showReward ? (
            <Pressable
              onPress={() => {
                if (!onWatchAd()) setAdNote('Reklam henüz hazır değil. Birkaç saniye sonra yeniden deneyin.');
              }}
              disabled={rewardState === 'loading'}
              android_ripple={{ color: '#0002' }}
              style={[styles.reward, rewardState === 'loading' && { opacity: 0.6 }]}
              accessibilityRole="button"
            >
              <Ionicons name="play-circle-outline" size={26} color={C.copper} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.rewardTitle}>Reklam izle, {FREE.rewardViews} karar hakkı kazan</Text>
                <Text style={styles.rewardSub}>
                  {rewardState === 'loading' ? 'Reklam hazırlanıyor…' : 'Kısa bir video reklam; izledikten sonra karar açılır'}
                </Text>
              </View>
            </Pressable>
          ) : null}
          {adNote ? <Text style={styles.message}>{adNote}</Text> : null}
          {showReward ? <Text style={styles.or}>ya da</Text> : null}

          <View style={{ marginTop: 18 }}>
            {FEATURES.map((f) => (
              <View key={f.title} style={styles.feature}>
                <View style={styles.featureIcon}>
                  <Ionicons name={f.icon} size={20} color={C.copper} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.featureTitle}>{f.title}</Text>
                  <Text style={styles.featureBody}>{f.body}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={{ marginTop: 18 }}>
            {pro.plans.length ? (
              <>
                <PlanButton plan="yearly" featured />
                <PlanButton plan="monthly" />
              </>
            ) : (
              <View style={styles.unavailable}>
                <Ionicons name="information-circle-outline" size={18} color={C.muted} />
                <Text style={styles.unavailableText}>
                  Abonelik seçenekleri Google Play’den alınamadı. Uygulama Google Play üzerinden yüklendiğinde ve
                  internet bağlantısı olduğunda görünür.
                </Text>
              </View>
            )}
            {pro.busy ? <ActivityIndicator color={C.ink} style={{ marginTop: 12 }} /> : null}
            {pro.message ? <Text style={styles.message}>{pro.message}</Text> : null}
          </View>

          <Text style={styles.legal}>
            Ödeme Google Play hesabınızdan alınır. Abonelik, siz iptal edene kadar her dönem sonunda aynı ücretle otomatik
            olarak yenilenir. Google Play → Ödemeler ve abonelikler bölümünden istediğiniz zaman iptal edebilirsiniz; iptal
            ettiğinizde Pro, ödediğiniz dönemin sonuna kadar açık kalır.
          </Text>
          <View style={styles.links}>
            <Pressable onPress={pro.restore} hitSlop={8}>
              <Text style={styles.link}>Satın alımları geri yükle</Text>
            </Pressable>
            <Pressable onPress={pro.manage} hitSlop={8}>
              <Text style={styles.link}>Aboneliği yönet</Text>
            </Pressable>
            <Pressable onPress={() => Linking.openURL('https://ugurhg.github.io/emsal/')} hitSlop={8}>
              <Text style={styles.link}>Gizlilik politikası</Text>
            </Pressable>
          </View>
        </ScrollView>
        <View style={{ height: insets.bottom }} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.paper },
  top: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 18 },
  badge: { alignSelf: 'flex-start', backgroundColor: C.ink, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { color: C.mark, fontFamily: serif, fontWeight: '700', letterSpacing: 1 },
  title: { fontFamily: serif, fontSize: 32, color: C.ink, fontWeight: '700', marginTop: 10 },
  reason: { fontSize: 15, color: C.text, lineHeight: 22, marginTop: 8 },
  feature: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.copperSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  featureTitle: { fontSize: 15.5, fontWeight: '700', color: C.ink },
  featureBody: { fontSize: 13, color: C.muted, marginTop: 1 },
  reward: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    padding: 14,
    borderRadius: radius.m,
    borderWidth: 1.5,
    borderColor: C.copper,
    backgroundColor: C.copperSoft,
    overflow: 'hidden',
  },
  rewardTitle: { fontSize: 15.5, fontWeight: '700', color: C.ink },
  rewardSub: { fontSize: 12.5, color: C.inkSoft, marginTop: 2 },
  or: { textAlign: 'center', color: C.muted, marginTop: 14, marginBottom: -4, fontSize: 13 },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.m,
    borderWidth: 1.5,
    borderColor: C.ink,
    padding: 16,
    marginBottom: 10,
    backgroundColor: C.card,
    overflow: 'hidden',
  },
  planFeatured: { backgroundColor: C.ink },
  planName: { fontSize: 17, fontWeight: '700', color: C.ink },
  planTrial: { fontSize: 12.5, color: C.copper, marginTop: 2, fontWeight: '600' },
  planPrice: { fontSize: 18, fontWeight: '700', color: C.ink },
  planPer: { fontSize: 13, fontWeight: '400' },
  unavailable: {
    flexDirection: 'row',
    backgroundColor: C.card,
    borderRadius: radius.s,
    padding: 12,
    borderWidth: 1,
    borderColor: C.line,
  },
  unavailableText: { flex: 1, marginLeft: 8, fontSize: 13, color: C.muted, lineHeight: 19 },
  message: { marginTop: 10, color: C.ink, fontSize: 14, lineHeight: 20 },
  legal: { marginTop: 18, fontSize: 11.5, color: C.muted, lineHeight: 17 },
  links: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12, gap: 16 },
  link: { color: C.copper, fontWeight: '700', fontSize: 13 },
});
