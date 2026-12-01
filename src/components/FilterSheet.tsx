import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, radius, serif } from '../theme';
import { Filters, Lookup, Lookups, emptyFilters } from '../api';
import { maskTrDate, parseTrDate, trDate, trLower } from '../text';
import { IconButton, PillButton, SectionTitle } from './ui';

type ListKey = 'daireIds' | 'ustKararTuruIds' | 'davaTuruIds' | 'ilIds' | 'mahkemeTuruIds';

const LISTS: { key: ListKey; lookup: keyof Lookups; label: string; hint: string }[] = [
  { key: 'daireIds', lookup: 'daireler', label: 'Daire / Kurul', hint: 'Örn. 6. Hukuk Dairesi, HGK' },
  { key: 'ustKararTuruIds', lookup: 'ustKararTurleri', label: 'Karar sonucu', hint: 'Bozma, onama, düzeltilerek onama…' },
  { key: 'davaTuruIds', lookup: 'davaTurleri', label: 'Dava / suç türü', hint: 'Kira, tazminat, 5237 TCK…' },
  { key: 'mahkemeTuruIds', lookup: 'mahkemeTurleri', label: 'İlk derece mahkemesi', hint: 'Asliye hukuk, iş mahkemesi…' },
  { key: 'ilIds', lookup: 'iller', label: 'İl', hint: 'Kararı veren mahkemenin ili' },
];

export function FilterSheet({
  visible,
  value,
  lookups,
  lookupsLoading,
  onRetryLookups,
  onClose,
  onApply,
}: {
  visible: boolean;
  value: Filters;
  lookups: Lookups | null;
  lookupsLoading: boolean;
  onRetryLookups: () => void;
  onClose: () => void;
  onApply: (f: Filters) => void;
}) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<Filters>(value);
  const [picker, setPicker] = useState<ListKey | null>(null);
  const [tMin, setTMin] = useState('');
  const [tMax, setTMax] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setDraft(value);
      setTMin(value.tarihMin ? trDate(value.tarihMin) : '');
      setTMax(value.tarihMax ? trDate(value.tarihMax) : '');
      setPicker(null);
      setError(null);
    }
  }, [visible]);

  const titleOf = (lookup: keyof Lookups, id: string) =>
    lookups?.[lookup]?.find((x) => x.id === id)?.title ?? '…';

  const setQuickRange = (years: number) => {
    const now = new Date();
    const from = new Date(now);
    from.setFullYear(now.getFullYear() - years);
    const f = (d: Date) =>
      `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
    setTMin(f(from));
    setTMax(f(now));
  };

  const apply = () => {
    let min = '';
    let max = '';
    if (tMin.trim()) {
      const p = parseTrDate(tMin);
      if (!p) return setError('Başlangıç tarihi GG.AA.YYYY biçiminde ve geçerli bir tarih olmalı.');
      min = p;
    }
    if (tMax.trim()) {
      const p = parseTrDate(tMax);
      if (!p) return setError('Bitiş tarihi GG.AA.YYYY biçiminde ve geçerli bir tarih olmalı.');
      max = p;
    }
    if (min && max && min > max) return setError('Başlangıç tarihi bitiş tarihinden sonra olamaz.');
    const yr = (s: string) => !s || /^\d{4}$/.test(s);
    if (!yr(draft.esasYil) || !yr(draft.kararYil)) return setError('Yıl alanları dört haneli olmalı (örn. 2023).');
    onApply({ ...draft, tarihMin: min, tarihMax: max });
  };

  const clearAll = () => {
    setDraft(emptyFilters());
    setTMin('');
    setTMax('');
    setError(null);
  };

  const current = LISTS.find((l) => l.key === picker);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => (picker ? setPicker(null) : onClose())}>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: C.paper, paddingTop: insets.top }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {current ? (
          <PickerList
            title={current.label}
            items={lookups?.[current.lookup] ?? []}
            selected={draft[current.key]}
            onChange={(ids) => setDraft({ ...draft, [current.key]: ids })}
            onDone={() => setPicker(null)}
            bottomInset={insets.bottom}
          />
        ) : (
          <>
            <View style={styles.header}>
              <IconButton name="close" label="Kapat" onPress={onClose} />
              <Text style={styles.title}>Filtreler</Text>
              <Pressable onPress={clearAll} hitSlop={10}>
                <Text style={styles.clear}>Temizle</Text>
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
              {lookupsLoading ? (
                <View style={styles.notice}>
                  <ActivityIndicator color={C.ink} />
                  <Text style={styles.noticeText}>Filtre listeleri Yargıtay'dan alınıyor…</Text>
                </View>
              ) : !lookups ? (
                <Pressable style={styles.notice} onPress={onRetryLookups}>
                  <Ionicons name="refresh" size={18} color={C.danger} />
                  <Text style={[styles.noticeText, { color: C.danger }]}>
                    Filtre listeleri alınamadı. Tekrar denemek için dokunun.
                  </Text>
                </Pressable>
              ) : null}

              <SectionTitle>Kategoriler</SectionTitle>
              {LISTS.map((l) => {
                const ids = draft[l.key];
                return (
                  <Pressable
                    key={l.key}
                    style={styles.row}
                    android_ripple={{ color: '#0001' }}
                    onPress={() => lookups && setPicker(l.key)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowLabel}>{l.label}</Text>
                      <Text style={styles.rowValue} numberOfLines={2}>
                        {ids.length ? ids.map((id) => titleOf(l.lookup, id)).join(', ') : l.hint}
                      </Text>
                    </View>
                    {ids.length ? <Text style={styles.badge}>{ids.length}</Text> : null}
                    <Ionicons name="chevron-forward" size={18} color={C.muted} />
                  </Pressable>
                );
              })}

              <SectionTitle>Esas ve karar numarası</SectionTitle>
              <View style={styles.numRow}>
                <Text style={styles.numLabel}>Esas</Text>
                <NumInput placeholder="Yıl" max={4} value={draft.esasYil} onChange={(v) => setDraft({ ...draft, esasYil: v })} />
                <Text style={styles.slash}>/</Text>
                <NumInput placeholder="Sıra" max={7} value={draft.esasSira} onChange={(v) => setDraft({ ...draft, esasSira: v })} />
              </View>
              <View style={styles.numRow}>
                <Text style={styles.numLabel}>Karar</Text>
                <NumInput placeholder="Yıl" max={4} value={draft.kararYil} onChange={(v) => setDraft({ ...draft, kararYil: v })} />
                <Text style={styles.slash}>/</Text>
                <NumInput placeholder="Sıra" max={7} value={draft.kararSira} onChange={(v) => setDraft({ ...draft, kararSira: v })} />
              </View>

              <SectionTitle>Karar tarihi</SectionTitle>
              <View style={styles.numRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="GG.AA.YYYY"
                  placeholderTextColor={C.muted}
                  keyboardType="number-pad"
                  value={tMin}
                  onChangeText={(t) => setTMin(maskTrDate(t))}
                  accessibilityLabel="Başlangıç tarihi"
                />
                <Text style={styles.slash}>–</Text>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="GG.AA.YYYY"
                  placeholderTextColor={C.muted}
                  keyboardType="number-pad"
                  value={tMax}
                  onChangeText={(t) => setTMax(maskTrDate(t))}
                  accessibilityLabel="Bitiş tarihi"
                />
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
                {[1, 3, 5, 10].map((y) => (
                  <PillButton
                    key={y}
                    label={`Son ${y} yıl`}
                    variant="outline"
                    onPress={() => setQuickRange(y)}
                    style={{ marginRight: 8, marginTop: 8, height: 34 }}
                  />
                ))}
              </View>

              {error ? <Text style={styles.error}>{error}</Text> : null}
            </ScrollView>

            <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>
              <PillButton label="Vazgeç" variant="outline" onPress={onClose} style={{ flex: 1, marginRight: 10, height: 48 }} />
              <PillButton label="Uygula" variant="solid" icon="checkmark" onPress={apply} style={{ flex: 2, height: 48 }} />
            </View>
          </>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

function NumInput({
  value,
  onChange,
  placeholder,
  max,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  max: number;
}) {
  return (
    <TextInput
      style={[styles.input, { flex: 1 }]}
      placeholder={placeholder}
      placeholderTextColor={C.muted}
      keyboardType="number-pad"
      maxLength={max}
      value={value}
      onChangeText={(t) => onChange(t.replace(/\D/g, ''))}
      accessibilityLabel={placeholder}
    />
  );
}

function PickerList({
  title,
  items,
  selected,
  onChange,
  onDone,
  bottomInset,
}: {
  title: string;
  items: Lookup[];
  selected: string[];
  onChange: (ids: string[]) => void;
  onDone: () => void;
  bottomInset: number;
}) {
  const [q, setQ] = useState('');
  const sel = useMemo(() => new Set(selected), [selected]);
  const data = useMemo(() => {
    const t = trLower(q.trim());
    const list = t ? items.filter((x) => trLower(x.title).includes(t)) : items;
    // seçilenler üstte
    return [...list.filter((x) => sel.has(x.id)), ...list.filter((x) => !sel.has(x.id))];
  }, [q, items, sel]);

  const toggle = (id: string) => onChange(sel.has(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.header}>
        <IconButton name="chevron-back" label="Geri" onPress={onDone} />
        <Text style={styles.title}>{title}</Text>
        <Pressable onPress={() => onChange([])} hitSlop={10}>
          <Text style={styles.clear}>Sıfırla</Text>
        </Pressable>
      </View>
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color={C.muted} />
        <TextInput
          style={styles.searchInput}
          value={q}
          onChangeText={setQ}
          placeholder={`${title} içinde ara`}
          placeholderTextColor={C.muted}
          autoCorrect={false}
        />
        {q ? (
          <Pressable onPress={() => setQ('')} hitSlop={10}>
            <Ionicons name="close-circle" size={18} color={C.muted} />
          </Pressable>
        ) : null}
      </View>
      <FlatList
        data={data}
        keyExtractor={(x) => x.id}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={30}
        windowSize={11}
        renderItem={({ item }) => {
          const on = sel.has(item.id);
          return (
            <Pressable style={styles.option} onPress={() => toggle(item.id)} android_ripple={{ color: '#0001' }}>
              <Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? C.copper : C.muted} />
              <Text style={[styles.optionText, on && { color: C.ink, fontWeight: '700' }]}>{item.title}</Text>
            </Pressable>
          );
        }}
        ListEmptyComponent={<Text style={[styles.noticeText, { padding: 24 }]}>Eşleşen kayıt yok.</Text>}
      />
      <View style={[styles.footer, { paddingBottom: 12 + bottomInset }]}>
        <PillButton
          label={selected.length ? `Tamam (${selected.length} seçili)` : 'Tamam'}
          variant="solid"
          onPress={onDone}
          style={{ flex: 1, height: 48 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingRight: 16,
    height: 56,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  title: { flex: 1, fontFamily: serif, fontSize: 20, color: C.ink, marginLeft: 4 },
  clear: { color: C.copper, fontWeight: '700', fontSize: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: radius.s,
    borderWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
    overflow: 'hidden',
  },
  rowLabel: { fontSize: 15, fontWeight: '700', color: C.ink },
  rowValue: { fontSize: 13, color: C.muted, marginTop: 2 },
  badge: {
    backgroundColor: C.copper,
    color: C.white,
    fontWeight: '700',
    fontSize: 12,
    minWidth: 22,
    textAlign: 'center',
    borderRadius: 11,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginRight: 6,
    overflow: 'hidden',
  },
  numRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  numLabel: { width: 54, fontSize: 15, fontWeight: '700', color: C.ink },
  slash: { marginHorizontal: 8, fontSize: 18, color: C.muted },
  input: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: radius.s,
    height: 46,
    paddingHorizontal: 12,
    fontSize: 16,
    color: C.text,
  },
  error: { color: C.danger, marginTop: 16, fontSize: 14, lineHeight: 20 },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: C.line,
    backgroundColor: C.paper,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: radius.s,
    padding: 12,
    borderWidth: 1,
    borderColor: C.line,
  },
  noticeText: { marginLeft: 10, color: C.muted, fontSize: 13, flex: 1 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 12,
    paddingHorizontal: 12,
    height: 46,
    borderRadius: radius.s,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 16, color: C.text },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.line,
  },
  optionText: { marginLeft: 12, fontSize: 15, color: C.text, flex: 1 },
});
