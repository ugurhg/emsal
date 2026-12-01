import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle, TextStyle, StyleProp } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, radius, serif } from '../theme';
import type { Seg } from '../text';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function Chip({
  label,
  tone = 'neutral',
  onPress,
  onRemove,
  style,
}: {
  label: string;
  tone?: 'neutral' | 'copper' | 'ok' | 'ink';
  onPress?: () => void;
  onRemove?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const tones = {
    neutral: { bg: C.inkFaint, fg: C.inkSoft },
    copper: { bg: C.copperSoft, fg: C.copper },
    ok: { bg: C.okSoft, fg: C.ok },
    ink: { bg: C.ink, fg: C.white },
  }[tone];
  const content = (
    <View style={[styles.chip, { backgroundColor: tones.bg }, style]}>
      <Text style={[styles.chipText, { color: tones.fg }]} numberOfLines={1}>
        {label}
      </Text>
      {onRemove ? (
        <Pressable onPress={onRemove} hitSlop={10} accessibilityLabel={`${label} filtresini kaldır`}>
          <Ionicons name="close" size={14} color={tones.fg} style={{ marginLeft: 4 }} />
        </Pressable>
      ) : null}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} android_ripple={{ color: '#0001' }}>
      {content}
    </Pressable>
  ) : (
    content
  );
}

export function sonucTone(title?: string): 'copper' | 'ok' | 'neutral' {
  const t = (title || '').toLocaleUpperCase('tr');
  if (t.includes('BOZMA')) return 'copper';
  if (t.includes('ONAMA')) return 'ok';
  return 'neutral';
}

export function Highlighted({
  segs,
  style,
  numberOfLines,
  selectable,
}: {
  segs: Seg[];
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  selectable?: boolean;
}) {
  return (
    <Text style={style} numberOfLines={numberOfLines} selectable={selectable}>
      {segs.map((s, i) =>
        s.hit ? (
          <Text key={i} style={styles.mark}>
            {s.t}
          </Text>
        ) : (
          <Text key={i}>{s.t}</Text>
        ),
      )}
    </Text>
  );
}

export function IconButton({
  name,
  onPress,
  label,
  color = C.ink,
  size = 22,
  style,
}: {
  name: IconName;
  onPress: () => void;
  label: string;
  color?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      android_ripple={{ color: '#0002', borderless: true, radius: 22 }}
      style={[styles.iconBtn, style]}
    >
      <Ionicons name={name} size={size} color={color} />
    </Pressable>
  );
}

export function PillButton({
  icon,
  label,
  onPress,
  variant = 'soft',
  disabled,
  style,
}: {
  icon?: IconName;
  label: string;
  onPress: () => void;
  variant?: 'soft' | 'solid' | 'outline';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const v = {
    soft: { bg: C.inkFaint, fg: C.ink, border: 'transparent' },
    solid: { bg: C.ink, fg: C.white, border: C.ink },
    outline: { bg: 'transparent', fg: C.ink, border: C.line },
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      android_ripple={{ color: '#0002' }}
      style={[
        styles.pill,
        { backgroundColor: v.bg, borderColor: v.border, opacity: disabled ? 0.5 : 1 },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={17} color={v.fg} style={{ marginRight: 6 }} /> : null}
      <Text style={[styles.pillText, { color: v.fg }]}>{label}</Text>
    </Pressable>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.section}>{children}</Text>;
}

export function Empty({ icon, title, body }: { icon: IconName; title: string; body?: string }) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={40} color={C.line} />
      <Text style={styles.emptyTitle}>{title}</Text>
      {body ? <Text style={styles.emptyBody}>{body}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    maxWidth: 260,
    marginRight: 6,
    marginBottom: 6,
  },
  chipText: { fontSize: 12, fontWeight: '600', flexShrink: 1 },
  mark: { backgroundColor: C.mark, color: C.text, fontWeight: '700' },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
  },
  pillText: { fontSize: 14, fontWeight: '600' },
  section: {
    fontFamily: serif,
    fontSize: 13,
    letterSpacing: 1.2,
    color: C.muted,
    textTransform: 'uppercase',
    marginTop: 22,
    marginBottom: 10,
  },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 32 },
  emptyTitle: { fontFamily: serif, fontSize: 18, color: C.ink, marginTop: 12, textAlign: 'center' },
  emptyBody: { fontSize: 14, color: C.muted, marginTop: 6, textAlign: 'center', lineHeight: 20 },
});
