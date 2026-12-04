import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Pressable,
  Share,
  StyleSheet,
  Text,
  ToastAndroid,
  Platform,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, radius, serif } from '../theme';
import { KararDetay, KararOzet, getKarar } from '../api';
import { esasNo, highlight, htmlToParagraphs, kararNo, kunye, plainText, termsFrom, trDate, countHits } from '../text';
import {
  foldersOf,
  getFontSize,
  getSavedIndex,
  getSavedKarar,
  isSaved,
  removeKarar,
  saveKarar,
  setFontSize,
  updateSavedMeta,
} from '../storage';
import { usePro } from '../pro';
import { FREE } from '../config';
import { NoteSheet } from '../components/NoteSheet';
import { shareKararPdf } from '../pdf';
import { sourceUrlFor } from '../config';
import { Chip, Highlighted, IconButton, PillButton, sonucTone } from '../components/ui';
import { BottomBanner } from '../ads';

const notify = (msg: string) => {
  if (Platform.OS === 'android') ToastAndroid.show(msg, ToastAndroid.SHORT);
  else Alert.alert(msg);
};

export function DetailScreen({
  base,
  query,
  onBack,
  onSavedChange,
}: {
  base: KararOzet;
  query: string;
  onBack: () => void;
  onSavedChange: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [karar, setKarar] = useState<KararDetay | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [offline, setOffline] = useState(false);
  const [font, setFont] = useState(16);
  const [marks, setMarks] = useState(true);
  const [folder, setFolder] = useState<string | undefined>();
  const [note, setNote] = useState<string | undefined>();
  const [folders, setFolders] = useState<string[]>([]);
  const [noteOpen, setNoteOpen] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const pro = usePro();

  const loadMeta = async () => {
    const idx = await getSavedIndex();
    const me = idx.find((x) => x.id === base.id);
    setFolder(me?.folder);
    setNote(me?.note);
    setFolders(foldersOf(idx));
    return idx;
  };

  const load = async () => {
    setLoading(true);
    setError(null);
    // Gömülü örnek kararlar beklemeden gösterilir; sunucuya ulaşılırsa güncel metinle değiştirilir.
    if ((base as KararDetay).kvtcontent) {
      setKarar(base as KararDetay);
      setOffline(true);
    }
    const local = await getSavedKarar(base.id);
    setSaved(!!local || (await isSaved(base.id)));
    try {
      const k = await getKarar(base.id, query);
      setKarar({ ...base, ...k });
      setOffline(false);
      if (local) saveKarar({ ...base, ...k }); // kayıtlı kopyayı tazele
    } catch (e: any) {
      if (local) {
        setKarar(local);
        setOffline(true);
      } else if (base && (base as KararDetay).kvtcontent) {
        setKarar(base as KararDetay); // gömülü örnek karar
        setOffline(true);
      } else setError(e?.message || 'Karar yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getFontSize().then(setFont);
    load();
    loadMeta();
  }, [base.id]);

  const paragraphs = useMemo(() => htmlToParagraphs(karar?.kvtcontent), [karar?.kvtcontent]);
  const terms = useMemo(() => termsFrom(query), [query]);
  const hits = useMemo(() => (terms.length ? countHits(plainText(paragraphs), terms) : 0), [paragraphs, terms]);
  const meta: KararOzet = karar ?? base;

  const changeFont = (d: number) => {
    const n = Math.max(13, Math.min(26, font + d));
    setFont(n);
    setFontSize(n);
  };

  const toggleSave = async () => {
    if (!karar) return;
    if (saved) {
      await removeKarar(karar.id);
      setSaved(false);
      setFolder(undefined);
      setNote(undefined);
      notify('Kaydedilenlerden çıkarıldı');
    } else {
      if (!pro.isPro && (await getSavedIndex()).length >= FREE.saveLimit) {
        pro.openPaywall('save');
        return;
      }
      await saveKarar(karar);
      setSaved(true);
      notify('Kaydedildi · internetsiz de okunabilir');
    }
    onSavedChange();
  };

  const openNote = async () => {
    if (!pro.isPro) return pro.openPaywall('organize');
    if (!karar) return;
    if (!saved) {
      await saveKarar(karar);
      setSaved(true);
      onSavedChange();
    }
    await loadMeta();
    setNoteOpen(true);
  };

  const saveNote = async (f: string, n: string) => {
    await updateSavedMeta(base.id, { folder: f, note: n });
    setNoteOpen(false);
    await loadMeta();
    onSavedChange();
    notify('Not ve klasör kaydedildi');
  };

  const exportPdf = async () => {
    if (!pro.isPro) return pro.openPaywall('pdf');
    if (!karar || pdfBusy) return;
    setPdfBusy(true);
    try {
      await shareKararPdf(meta, paragraphs, note);
    } catch {
      notify('PDF oluşturulamadı');
    } finally {
      setPdfBusy(false);
    }
  };

  const copyKunye = async () => {
    await Clipboard.setStringAsync(kunye(meta));
    notify('Künye kopyalandı');
  };

  const copyText = async () => {
    await Clipboard.setStringAsync(`${kunye(meta)}\n\n${plainText(paragraphs)}`);
    notify('Karar metni kopyalandı');
  };

  const share = async () => {
    const body = plainText(paragraphs);
    const LIMIT = 90000;
    const text = body.length > LIMIT ? body.slice(0, LIMIT) + '\n\n[Metnin devamı kaynakta]' : body;
    try {
      await Share.share({
        title: kunye(meta),
        message: `${kunye(meta)}\n\n${text}\n\nKaynak: ${sourceUrlFor(meta.id)}`,
      });
    } catch {}
  };

  const Head = (
    <View>
      <View style={styles.metaCard}>
        <Text style={styles.daire}>{meta.daireAdi || 'Yargıtay'}</Text>
        <View style={styles.numsRow}>
          {esasNo(meta) ? <Num label="Esas" value={esasNo(meta)} /> : null}
          {kararNo(meta) ? <Num label="Karar" value={kararNo(meta)} /> : null}
          {meta.kararTarihi ? <Num label="Tarih" value={trDate(meta.kararTarihi)} /> : null}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
          {meta.ustKararTuruTitle ? <Chip label={meta.ustKararTuruTitle} tone={sonucTone(meta.ustKararTuruTitle)} /> : null}
          {meta.davaTuruTitle ? <Chip label={meta.davaTuruTitle} /> : null}
        </View>
        {meta.mahkemeAdi ? (
          <Text style={styles.metaLine}>
            İlk derece: {meta.mahkemeAdi}
            {meta.ilTitle ? ` (${meta.ilTitle})` : ''}
          </Text>
        ) : null}

        <Pressable style={styles.kunye} onPress={copyKunye} android_ripple={{ color: '#0001' }}>
          <Text style={styles.kunyeText} selectable>
            {kunye(meta)}
          </Text>
          <Ionicons name="copy-outline" size={18} color={C.copper} />
        </Pressable>
      </View>

      {note || folder ? (
        <Pressable style={styles.noteBox} onPress={openNote}>
          {folder ? (
            <Text style={styles.noteFolder}>
              <Ionicons name="folder-outline" size={13} color={C.copper} /> {folder}
            </Text>
          ) : null}
          {note ? <Text style={styles.noteText}>{note}</Text> : null}
        </Pressable>
      ) : null}

      <View style={styles.actions}>
        <PillButton icon="copy-outline" label="Metni kopyala" variant="outline" onPress={copyText} disabled={!karar} style={styles.action} />
        <PillButton icon="open-outline" label="Kaynakta aç" variant="outline" onPress={() => Linking.openURL(sourceUrlFor(meta.id))} style={styles.action} />
      </View>
      <View style={[styles.actions, { marginTop: 8 }]}>
        <PillButton
          icon="folder-open-outline"
          label={pro.isPro ? 'Klasör / not' : 'Klasör / not · Pro'}
          variant="outline"
          onPress={openNote}
          disabled={!karar}
          style={styles.action}
        />
        <PillButton
          icon="document-attach-outline"
          label={pdfBusy ? 'Hazırlanıyor…' : pro.isPro ? 'PDF' : 'PDF · Pro'}
          variant="outline"
          onPress={exportPdf}
          disabled={!karar || pdfBusy}
          style={styles.action}
        />
      </View>

      <View style={styles.readBar}>
        <Text style={styles.readLabel}>
          {terms.length ? `${hits} eşleşme` : 'Karar metni'}
          {offline ? ' · çevrimdışı kopya' : ''}
        </Text>
        {terms.length ? (
          <Pressable onPress={() => setMarks(!marks)} hitSlop={8} style={{ marginRight: 12 }}>
            <Text style={styles.readToggle}>{marks ? 'Vurguyu kapat' : 'Vurgula'}</Text>
          </Pressable>
        ) : null}
        <IconButton name="remove" label="Yazıyı küçült" onPress={() => changeFont(-1)} size={18} style={styles.fontBtn} />
        <Text style={styles.fontVal}>{font}</Text>
        <IconButton name="add" label="Yazıyı büyüt" onPress={() => changeFont(1)} size={18} style={styles.fontBtn} />
      </View>
    </View>
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <IconButton name="chevron-back" label="Geri" onPress={onBack} />
        <Text style={styles.topTitle} numberOfLines={1}>
          {meta.daireAdi ? `${meta.daireAdi} · ${esasNo(meta)}` : 'Karar'}
        </Text>
        <IconButton name={saved ? 'bookmark' : 'bookmark-outline'} label={saved ? 'Kaydı kaldır' : 'Kaydet'} onPress={toggleSave} color={saved ? C.copper : C.ink} />
        <IconButton name="share-social-outline" label="Paylaş" onPress={share} />
      </View>

      {loading && !karar ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={C.ink} />
          <Text style={styles.muted}>Karar metni getiriliyor…</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={40} color={C.line} />
          <Text style={[styles.muted, { textAlign: 'center' }]}>{error}</Text>
          <PillButton label="Tekrar dene" icon="refresh" variant="solid" onPress={load} style={{ marginTop: 16 }} />
        </View>
      ) : (
        <FlatList
          data={paragraphs}
          keyExtractor={(_, i) => String(i)}
          ListHeaderComponent={Head}
          initialNumToRender={12}
          windowSize={11}
          contentContainerStyle={{ paddingBottom: 32 }}
          renderItem={({ item }) => (
            <Highlighted
              segs={marks ? highlight(item, terms) : [{ t: item, hit: false }]}
              style={[styles.para, { fontSize: font, lineHeight: Math.round(font * 1.6) }]}
              selectable
            />
          )}
          ListFooterComponent={
            <Text style={styles.footNote}>
              Metin, Yargıtay Karar Arama hizmetinden alınmıştır ve resmi nitelik taşımaz. Atıf ve hukuki işlemlerde
              resmi kaynaktaki metni esas alın.
            </Text>
          }
        />
      )}
      <NoteSheet
        visible={noteOpen}
        folders={folders}
        initialFolder={folder}
        initialNote={note}
        onCancel={() => setNoteOpen(false)}
        onSave={saveNote}
      />
      <View style={{ paddingBottom: insets.bottom, backgroundColor: C.paper }}>
        <BottomBanner />
      </View>
    </View>
  );
}

function Num({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.num}>
      <Text style={styles.numLabel}>{label}</Text>
      <Text style={styles.numValue}>{value}</Text>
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
    backgroundColor: C.paper,
  },
  topTitle: { flex: 1, fontSize: 15, fontWeight: '600', color: C.inkSoft, marginLeft: 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  muted: { color: C.muted, marginTop: 12, fontSize: 14, lineHeight: 20 },
  metaCard: {
    margin: 16,
    marginBottom: 12,
    padding: 18,
    backgroundColor: C.ink,
    borderRadius: radius.l,
  },
  daire: { fontFamily: serif, fontSize: 24, color: C.white, fontWeight: '700' },
  numsRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 14 },
  num: { marginRight: 22, marginBottom: 6 },
  numLabel: { fontSize: 11, letterSpacing: 1, color: '#A9C2B9', textTransform: 'uppercase' },
  numValue: { fontSize: 17, color: C.white, fontWeight: '700', fontVariant: ['tabular-nums'], marginTop: 2 },
  metaLine: { color: '#CFDDD7', fontSize: 13, marginTop: 6 },
  kunye: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.s,
    backgroundColor: '#FFFFFF14',
    overflow: 'hidden',
  },
  kunyeText: { flex: 1, color: C.mark, fontSize: 13.5, fontWeight: '600', marginRight: 8 },
  actions: { flexDirection: 'row', paddingHorizontal: 16 },
  noteBox: {
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 12,
    borderRadius: radius.s,
    backgroundColor: C.copperSoft,
    borderLeftWidth: 3,
    borderLeftColor: C.copper,
  },
  noteFolder: { color: C.copper, fontWeight: '700', fontSize: 13, marginBottom: 4 },
  noteText: { color: C.text, fontSize: 14, lineHeight: 20 },
  action: { flex: 1, marginRight: 8, height: 40 },
  readBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    marginHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  readLabel: { flex: 1, fontSize: 12, letterSpacing: 1, color: C.muted, textTransform: 'uppercase' },
  readToggle: { color: C.copper, fontWeight: '700', fontSize: 13 },
  fontBtn: { width: 32, height: 32, backgroundColor: C.inkFaint },
  fontVal: { width: 28, textAlign: 'center', color: C.inkSoft, fontVariant: ['tabular-nums'] },
  para: { color: C.text, paddingHorizontal: 20, marginBottom: 14, fontFamily: serif, textAlign: 'left' },
  footNote: { marginHorizontal: 20, marginTop: 12, fontSize: 12, lineHeight: 18, color: C.muted, fontStyle: 'italic' },
});
