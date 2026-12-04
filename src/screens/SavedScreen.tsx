import React, { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, radius, serif } from '../theme';
import type { KararOzet } from '../api';
import { kunye, trLower } from '../text';
import { SavedSummary, foldersOf, removeKarar } from '../storage';
import { KararCard } from '../components/KararCard';
import { Chip, Empty } from '../components/ui';

export function SavedScreen({
  items,
  onOpen,
  onChanged,
}: {
  items: SavedSummary[];
  onOpen: (k: KararOzet) => void;
  onChanged: () => void;
}) {
  const [q, setQ] = useState('');
  const [folder, setFolder] = useState<string | null>(null);
  const folders = useMemo(() => foldersOf(items), [items]);
  const data = useMemo(() => {
    const t = trLower(q.trim());
    const inFolder = folder ? items.filter((k) => k.folder === folder) : items;
    if (!t) return inFolder;
    return inFolder.filter((k) =>
      trLower([kunye(k), k.davaTuruTitle, k.ustKararTuruTitle, k.mahkemeAdi, k.folder, k.note].filter(Boolean).join(' ')).includes(t),
    );
  }, [q, items, folder]);

  const confirmRemove = (k: SavedSummary) =>
    Alert.alert('Kaydı kaldır', `${kunye(k)}\n\nBu karar kaydedilenlerden çıkarılsın mı?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Kaldır',
        style: 'destructive',
        onPress: async () => {
          await removeKarar(k.id);
          onChanged();
        },
      },
    ]);

  return (
    <FlatList
      data={data}
      keyExtractor={(x) => x.id}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View>
          <Text style={styles.title}>Kaydedilenler</Text>
          <Text style={styles.sub}>
            Kaydettiğiniz kararlar telefonunuzda saklanır ve internet olmadan da okunabilir.
          </Text>
          {items.length > 3 ? (
            <View style={styles.searchBox}>
              <Ionicons name="search" size={18} color={C.muted} />
              <TextInput
                style={styles.input}
                value={q}
                onChangeText={setQ}
                placeholder="Daire, esas no, dava türü, not…"
                placeholderTextColor={C.muted}
              />
            </View>
          ) : null}
          {folders.length ? (
            <View style={styles.folders}>
              <Chip label="Tümü" tone={!folder ? 'ink' : 'neutral'} onPress={() => setFolder(null)} />
              {folders.map((f) => (
                <Chip key={f} label={f} tone={folder === f ? 'ink' : 'neutral'} onPress={() => setFolder(folder === f ? null : f)} />
              ))}
            </View>
          ) : null}
        </View>
      }
      renderItem={({ item }) => (
        <KararCard
          k={item}
          onPress={() => onOpen(item)}
          onLongPress={() => confirmRemove(item)}
          extra={
            item.folder || item.note ? (
              <View style={styles.meta}>
                {item.folder ? (
                  <Text style={styles.metaFolder} numberOfLines={1}>
                    <Ionicons name="folder-outline" size={12} color={C.copper} /> {item.folder}
                  </Text>
                ) : null}
                {item.note ? (
                  <Text style={styles.metaNote} numberOfLines={2}>
                    {item.note}
                  </Text>
                ) : null}
              </View>
            ) : null
          }
          right={
            <Pressable onPress={() => confirmRemove(item)} hitSlop={10} style={{ marginTop: 8 }} accessibilityLabel="Kaydı kaldır">
              <Ionicons name="trash-outline" size={18} color={C.muted} />
            </Pressable>
          }
        />
      )}
      ListEmptyComponent={
        <Empty
          icon="bookmark-outline"
          title={items.length ? 'Eşleşen kayıt yok' : 'Henüz kayıt yok'}
          body={items.length ? undefined : 'Bir kararı açıp sağ üstteki yer imi simgesine dokunarak buraya ekleyebilirsiniz.'}
        />
      }
      contentContainerStyle={{ paddingBottom: 24 }}
    />
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: serif, fontSize: 28, color: C.ink, fontWeight: '700', paddingHorizontal: 16, paddingTop: 16 },
  sub: { color: C.muted, fontSize: 14, paddingHorizontal: 16, marginTop: 4, marginBottom: 14, lineHeight: 20 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 14,
    paddingHorizontal: 12,
    height: 46,
    borderRadius: radius.s,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
  },
  input: { flex: 1, marginLeft: 8, fontSize: 16, color: C.text },
  folders: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, marginBottom: 8 },
  meta: { marginTop: 10, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  metaFolder: { color: C.copper, fontWeight: '700', fontSize: 12.5 },
  metaNote: { color: C.inkSoft, fontSize: 13, fontStyle: 'italic', marginTop: 2 },
});
