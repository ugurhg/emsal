import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, radius, serif } from '../theme';
import type { KararOzet } from '../api';
import { esasNo, kararNo, snippetSegments, trDate } from '../text';
import { Chip, Highlighted, sonucTone } from './ui';

function KararCardBase({
  k,
  index,
  onPress,
  onLongPress,
  right,
  extra,
}: {
  k: KararOzet;
  index?: number;
  onPress: () => void;
  onLongPress?: () => void;
  right?: React.ReactNode;
  extra?: React.ReactNode;
}) {
  const segs = snippetSegments(k.snippet);
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      android_ripple={{ color: '#0001' }}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel={`${k.daireAdi ?? 'Karar'}, esas ${esasNo(k)}, karar ${kararNo(k)}`}
    >
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text style={styles.daire} numberOfLines={1}>
            {index !== undefined ? <Text style={styles.idx}>{index + 1}  </Text> : null}
            {k.daireAdi || 'Yargıtay'}
          </Text>
          <Text style={styles.nums}>
            {esasNo(k) ? `E. ${esasNo(k)}` : ''}
            {kararNo(k) ? `   K. ${kararNo(k)}` : ''}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.date}>{trDate(k.kararTarihi)}</Text>
          {right}
        </View>
      </View>

      <View style={styles.chips}>
        {k.ustKararTuruTitle ? <Chip label={k.ustKararTuruTitle} tone={sonucTone(k.ustKararTuruTitle)} /> : null}
        {k.davaTuruTitle ? <Chip label={k.davaTuruTitle} /> : null}
      </View>

      {segs.length ? <Highlighted segs={segs} style={styles.snippet} numberOfLines={5} /> : null}

      {k.mahkemeAdi ? (
        <Text style={styles.footer} numberOfLines={1}>
          İlk derece: {k.mahkemeAdi}
        </Text>
      ) : null}
      {extra}
    </Pressable>
  );
}

export const KararCard = memo(KararCardBase);

const styles = StyleSheet.create({
  card: {
    backgroundColor: C.card,
    borderRadius: radius.m,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.line,
    overflow: 'hidden',
  },
  top: { flexDirection: 'row', alignItems: 'flex-start' },
  idx: { color: C.copper, fontSize: 13, fontFamily: undefined, fontWeight: '700' },
  daire: { fontFamily: serif, fontSize: 18, color: C.ink, fontWeight: '700' },
  nums: { marginTop: 2, fontSize: 14, color: C.inkSoft, fontVariant: ['tabular-nums'], fontWeight: '600' },
  date: { fontSize: 13, color: C.muted, fontVariant: ['tabular-nums'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  snippet: { fontSize: 14.5, lineHeight: 21, color: C.text, marginTop: 4 },
  footer: { marginTop: 10, fontSize: 12, color: C.muted },
});
