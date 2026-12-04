import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, radius, serif } from '../theme';
import { Chip, PillButton } from './ui';

/** Kayıtlı karar için klasör seçimi ve not (Emsal Pro) */
export function NoteSheet({
  visible,
  folders,
  initialFolder,
  initialNote,
  onCancel,
  onSave,
}: {
  visible: boolean;
  folders: string[];
  initialFolder?: string;
  initialNote?: string;
  onCancel: () => void;
  onSave: (folder: string, note: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [folder, setFolder] = useState('');
  const [newFolder, setNewFolder] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (visible) {
      setFolder(initialFolder ?? '');
      setNewFolder('');
      setNote(initialNote ?? '');
    }
  }, [visible]);

  const chosen = newFolder.trim() || folder;

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onCancel}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>Klasör ve not</Text>

            <Text style={styles.label}>Klasör</Text>
            <View style={styles.chips}>
              <Chip label="Klasörsüz" tone={!chosen ? 'ink' : 'neutral'} onPress={() => { setFolder(''); setNewFolder(''); }} />
              {folders.map((f) => (
                <Chip key={f} label={f} tone={chosen === f ? 'ink' : 'neutral'} onPress={() => { setFolder(f); setNewFolder(''); }} />
              ))}
            </View>
            <TextInput
              style={styles.input}
              placeholder="Yeni klasör adı (ör. 2024/222 Esas, Kira davaları)"
              placeholderTextColor={C.muted}
              value={newFolder}
              onChangeText={setNewFolder}
              maxLength={60}
            />

            <Text style={styles.label}>Not</Text>
            <TextInput
              style={[styles.input, styles.note]}
              placeholder="Bu kararı neden kaydettiniz? Dilekçede kullanılacak kısım, karşı görüş…"
              placeholderTextColor={C.muted}
              value={note}
              onChangeText={setNote}
              multiline
              maxLength={2000}
              textAlignVertical="top"
            />
          </ScrollView>
          <View style={styles.row}>
            <PillButton label="Vazgeç" variant="outline" onPress={onCancel} style={styles.btn} />
            <PillButton label="Kaydet" variant="solid" icon="checkmark" onPress={() => onSave(chosen, note)} style={styles.btn} />
          </View>
        </View>
      </KeyboardAvoidingView>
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
    paddingTop: 20,
    maxHeight: '88%',
  },
  title: { fontFamily: serif, fontSize: 22, color: C.ink, fontWeight: '700', marginBottom: 6 },
  label: { fontSize: 12, letterSpacing: 1, color: C.muted, textTransform: 'uppercase', marginTop: 14, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  input: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: radius.s,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: C.text,
    marginTop: 4,
  },
  note: { minHeight: 110 },
  row: { flexDirection: 'row', marginTop: 14 },
  btn: { flex: 1, height: 48, marginHorizontal: 4 },
});
