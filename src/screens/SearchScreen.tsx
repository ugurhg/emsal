import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Linking,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, radius, serif } from '../theme';
import {
  Filters,
  KararOzet,
  Lookups,
  Sort,
  countFilters,
  emptyFilters,
  fetchLookups,
  getIndexStats,
  searchKararlar,
} from '../api';
import { MAX_QUERY, MAX_RESULTS, MAX_WORDS, MIN_QUERY, PAGE_SIZE, SOURCE_SITE, APP_NAME, APP_TAGLINE } from '../config';
import { fmtInt, trDate } from '../text';
import { clearHistory, getCachedLookups, getHistory, pushHistory, setCachedLookups } from '../storage';
import { KararCard } from '../components/KararCard';
import { SAMPLES } from '../samples';
import { FilterSheet } from '../components/FilterSheet';
import { Chip, Empty, PillButton, SectionTitle } from '../components/ui';

const EXAMPLES = ['kira tespit', 'işe iade', 'manevi tazminat', 'ortaklığın giderilmesi', 'vergi ziyaı', 'kamulaştırmasız el atma'];

export function SearchScreen({
  onOpen,
  remaining,
  onGoPro,
  onMenu,
}: {
  onOpen: (k: KararOzet, query: string) => void;
  /** Ücretsiz sürümde bugün kalan karar hakkı; Pro'da null */
  remaining: number | null;
  onGoPro: () => void;
  onMenu: () => void;
}) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<{ query: string; filters: Filters; sort: Sort } | null>(null);
  const [filters, setFilters] = useState<Filters>(emptyFilters());
  const [sort, setSort] = useState<Sort>('relevance');
  const [items, setItems] = useState<KararOzet[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [showSamples, setShowSamples] = useState(false);
  const [elapsed, setElapsed] = useState<number | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [stats, setStats] = useState<number | null>(null);
  const [lookups, setLookups] = useState<Lookups | null>(null);
  const [lookupsLoading, setLookupsLoading] = useState(false);
  const [sheet, setSheet] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const listRef = useRef<FlatList<KararOzet>>(null);

  const loadLookups = useCallback(async () => {
    setLookupsLoading(true);
    const cached = await getCachedLookups();
    if (cached) {
      setLookups(cached);
      setLookupsLoading(false);
      return;
    }
    const fresh = await fetchLookups().catch(() => null);
    const ok = fresh && fresh.daireler.length > 0;
    if (ok) {
      setLookups(fresh);
      setCachedLookups(fresh);
    } else {
      setLookups(fresh && Object.values(fresh).some((l) => l.length) ? fresh : null);
    }
    setLookupsLoading(false);
  }, []);

  useEffect(() => {
    getHistory().then(setHistory);
    getIndexStats().then(setStats);
    loadLookups();
  }, []);

  const validate = (q: string, f: Filters) => {
    const t = q.trim();
    if (!t && countFilters(f) === 0) return `Aramak için en az ${MIN_QUERY} karakter yazın ya da bir filtre seçin.`;
    if (t && t.length < MIN_QUERY) return `Arama metni en az ${MIN_QUERY} karakter olmalı.`;
    if (t.length > MAX_QUERY) return `Arama metni en fazla ${MAX_QUERY} karakter olabilir.`;
    if (t.split(/\s+/).length > MAX_WORDS) return `Arama metninde en fazla ${MAX_WORDS} kelime kullanılabilir.`;
    return null;
  };

  const run = useCallback(async (q: string, f: Filters, s: Sort) => {
    const v = validate(q, f);
    if (v) {
      setError(v);
      setActive(null);
      setItems([]);
      return;
    }
    Keyboard.dismiss();
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);
    setOffline(false);
    setShowSamples(false);
    setActive({ query: q.trim(), filters: f, sort: s });
    const t0 = Date.now();
    try {
      const res = await searchKararlar({ query: q, filters: f, sort: s, page: 0 }, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setItems(res.items);
      setTotal(res.total);
      setPage(0);
      setElapsed(Date.now() - t0);
      listRef.current?.scrollToOffset({ offset: 0, animated: false });
      if (q.trim()) setHistory(await pushHistory(q));
    } catch (e: any) {
      if (ctrl.signal.aborted) return;
      setItems([]);
      setTotal(0);
      setError(e?.message || 'Arama yapılamadı.');
      setOffline(e?.status === undefined);
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, []);

  const loadMore = async () => {
    if (!active || loading || loadingMore) return;
    const shownMax = Math.min(total, MAX_RESULTS);
    if (items.length >= shownMax) return;
    const next = page + 1;
    if (next * PAGE_SIZE >= MAX_RESULTS) return;
    setLoadingMore(true);
    try {
      const res = await searchKararlar({ ...active, page: next });
      setItems((prev) => {
        const seen = new Set(prev.map((x) => x.id));
        return [...prev, ...res.items.filter((x) => !seen.has(x.id))];
      });
      setPage(next);
    } catch (e: any) {
      setError(e?.message || 'Devamı yüklenemedi.');
    } finally {
      setLoadingMore(false);
    }
  };

  const submit = () => run(query, filters, sort);

  const changeSort = (s: Sort) => {
    setSort(s);
    if (active) run(active.query, active.filters, s);
  };

  const applyFilters = (f: Filters) => {
    setFilters(f);
    setSheet(false);
    if (query.trim() || countFilters(f) > 0) run(query, f, sort);
  };

  const reset = () => {
    abortRef.current?.abort();
    setQuery('');
    setFilters(emptyFilters());
    setActive(null);
    setItems([]);
    setError(null);
    setLoading(false);
  };

  const titleOf = (lk: keyof Lookups, id: string) => lookups?.[lk]?.find((x) => x.id === id)?.title ?? '…';

  const removeFilter = (key: keyof Filters, id?: string) => {
    const f = { ...filters } as any;
    if (id) f[key] = (f[key] as string[]).filter((x: string) => x !== id);
    else if (key === 'esasYil') Object.assign(f, { esasYil: '', esasSira: '' });
    else if (key === 'kararYil') Object.assign(f, { kararYil: '', kararSira: '' });
    else if (key === 'tarihMin') Object.assign(f, { tarihMin: '', tarihMax: '' });
    setFilters(f);
    if (query.trim() || countFilters(f) > 0) run(query, f, sort);
    else reset();
  };

  const filterChips = () => {
    const chips: React.ReactNode[] = [];
    const add = (key: keyof Filters, lk: keyof Lookups) =>
      (filters[key] as string[]).forEach((id) =>
        chips.push(<Chip key={`${key}-${id}`} label={titleOf(lk, id)} tone="ink" onRemove={() => removeFilter(key, id)} />),
      );
    add('daireIds', 'daireler');
    add('ustKararTuruIds', 'ustKararTurleri');
    add('davaTuruIds', 'davaTurleri');
    add('mahkemeTuruIds', 'mahkemeTurleri');
    add('ilIds', 'iller');
    if (filters.esasYil || filters.esasSira)
      chips.push(<Chip key="esas" tone="ink" label={`E. ${filters.esasYil || '—'}/${filters.esasSira || '—'}`} onRemove={() => removeFilter('esasYil')} />);
    if (filters.kararYil || filters.kararSira)
      chips.push(<Chip key="karar" tone="ink" label={`K. ${filters.kararYil || '—'}/${filters.kararSira || '—'}`} onRemove={() => removeFilter('kararYil')} />);
    if (filters.tarihMin || filters.tarihMax)
      chips.push(
        <Chip key="tarih" tone="ink" label={`${trDate(filters.tarihMin) || '…'} – ${trDate(filters.tarihMax) || '…'}`} onRemove={() => removeFilter('tarihMin')} />,
      );
    return chips;
  };

  const nFilters = countFilters(filters);
  const chips = filterChips();
  const capped = total > MAX_RESULTS;
  const reachedEnd = items.length > 0 && items.length >= Math.min(total, MAX_RESULTS);

  const Header = (
    <View>
      <View style={styles.brand}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>§</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.brandName}>{APP_NAME}</Text>
          <Text style={styles.brandTag}>{APP_TAGLINE}</Text>
        </View>
        {remaining !== null ? (
          <Pressable onPress={onGoPro} style={styles.quota} hitSlop={6} accessibilityLabel="Emsal Pro">
            <Text style={styles.quotaNum}>{remaining}</Text>
            <Text style={styles.quotaLbl}>karar{'\n'}hakkı</Text>
          </Pressable>
        ) : (
          <View style={styles.proBadge}>
            <Text style={styles.proBadgeText}>PRO</Text>
          </View>
        )}
        <Pressable onPress={onMenu} hitSlop={10} style={styles.menuBtn} accessibilityLabel="Menü" accessibilityRole="button">
          <Ionicons name="ellipsis-vertical" size={20} color={C.inkSoft} />
        </Pressable>
      </View>

      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={20} color={C.inkSoft} />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Kavram, kanun maddesi, ifade…"
            placeholderTextColor={C.muted}
            returnKeyType="search"
            onSubmitEditing={submit}
            autoCorrect={false}
            maxLength={MAX_QUERY}
            accessibilityLabel="Karar metninde ara"
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Aramayı temizle">
              <Ionicons name="close-circle" size={20} color={C.muted} />
            </Pressable>
          ) : null}
        </View>
        <Pressable style={styles.goBtn} onPress={submit} android_ripple={{ color: '#fff3' }} accessibilityLabel="Ara">
          <Ionicons name="arrow-forward" size={22} color={C.white} />
        </Pressable>
      </View>

      <View style={styles.toolRow}>
        <PillButton
          icon="options-outline"
          label={nFilters ? `Filtreler · ${nFilters}` : 'Filtreler'}
          variant={nFilters ? 'solid' : 'outline'}
          onPress={() => setSheet(true)}
          style={{ marginRight: 8, height: 36 }}
        />
        <View style={styles.segment}>
          {(
            [
              ['relevance', 'En alakalı'],
              ['tarih_desc', 'En yeni'],
            ] as [Sort, string][]
          ).map(([v, l]) => (
            <Pressable key={v} onPress={() => changeSort(v)} style={[styles.segItem, sort === v && styles.segOn]}>
              <Text style={[styles.segText, sort === v && styles.segTextOn]}>{l}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {chips.length ? <View style={styles.chipWrap}>{chips}</View> : null}

      {error ? (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle-outline" size={20} color={C.danger} />
          <View style={{ flex: 1 }}>
            <Text style={styles.errorText}>{error}</Text>
            {offline ? (
              <Pressable
                onPress={() => {
                  const next = !showSamples;
                  setShowSamples(next);
                  if (next)
                    setTimeout(() => {
                      try {
                        listRef.current?.scrollToIndex({ index: 0, viewPosition: 0, animated: true });
                      } catch {}
                    }, 250);
                }}
                hitSlop={8}
                style={{ marginTop: 8, marginLeft: 8 }}
              >
                <Text style={styles.sampleLink}>
                  {showSamples ? 'Örnekleri gizle' : 'Çevrimdışı örnek kararları göster'}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      {showSamples ? (
        <Text style={styles.count}>
          Sunucuya ulaşılamadığı için uygulamaya gömülü 3 örnek karar gösteriliyor. Arama, Yargıtay servisine erişim
          sağlandığında çalışır.
        </Text>
      ) : null}

      {active && !loading && !error ? (
        <Text style={styles.count}>
          <Text style={{ fontWeight: '700', color: C.ink }}>{fmtInt(total)}</Text> karar bulundu
          {elapsed !== null ? ` · ${(elapsed / 1000).toFixed(1)} sn` : ''}
          {capped ? `\nİlk ${fmtInt(MAX_RESULTS)} sonuç listelenebilir; daraltmak için filtre ekleyin.` : ''}
        </Text>
      ) : null}
    </View>
  );

  const Home = (
    <View style={{ paddingHorizontal: 16 }}>
      {history.length ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <SectionTitle>Son aramalar</SectionTitle>
            <Pressable onPress={async () => setHistory(await clearHistory())} hitSlop={10}>
              <Text style={{ color: C.copper, fontWeight: '600', marginTop: 12 }}>Temizle</Text>
            </Pressable>
          </View>
          {history.map((h) => (
            <Pressable
              key={h}
              style={styles.histRow}
              android_ripple={{ color: '#0001' }}
              onPress={() => {
                setQuery(h);
                run(h, filters, sort);
              }}
            >
              <Ionicons name="time-outline" size={18} color={C.muted} />
              <Text style={styles.histText} numberOfLines={1}>
                {h}
              </Text>
              <Ionicons name="arrow-forward" size={16} color={C.line} />
            </Pressable>
          ))}
        </>
      ) : null}

      <SectionTitle>Örnek aramalar</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {EXAMPLES.map((e) => (
          <Chip
            key={e}
            label={e}
            onPress={() => {
              setQuery(e);
              run(e, filters, sort);
            }}
          />
        ))}
      </View>

      <View style={styles.tipCard}>
        <Text style={styles.tipTitle}>Nasıl daha iyi sonuç alırım?</Text>
        <Text style={styles.tipBody}>
          • Belirli bir kararı arıyorsanız Filtreler'den daire ile esas/karar numarasını girin; metin yazmanız gerekmez.{'\n'}
          • Konuya özgü birkaç kelime yazın: "kira tespit hak ve nesafet" gibi.{'\n'}
          • "En yeni" sıralaması güncel içtihadı görmek için idealdir.
        </Text>
      </View>

      <Pressable onPress={() => Linking.openURL(SOURCE_SITE)} style={styles.sourceLine}>
        <Ionicons name="information-circle-outline" size={16} color={C.muted} />
        <Text style={styles.sourceText}>
          Bağımsız uygulama · Kaynak: karararama.yargitay.gov.tr
          {stats ? ` · ${fmtInt(stats)} karar` : ''}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        ref={listRef}
        data={showSamples ? SAMPLES : active && !error ? items : []}
        keyExtractor={(x) => x.id}
        ListHeaderComponent={Header}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item, index }) => (
          <KararCard k={item} index={index} onPress={() => onOpen(item, showSamples ? '' : active?.query ?? '')} />
        )}
        onScrollToIndexFailed={(info) =>
          listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index + 300, animated: true })
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        initialNumToRender={8}
        windowSize={9}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => {
              if (active) run(active.query, active.filters, active.sort);
            }}
            colors={[C.ink]}
          />
        }
        ListEmptyComponent={
          loading ? (
            <View style={{ paddingVertical: 48 }}>
              <ActivityIndicator size="large" color={C.ink} />
              <Text style={[styles.count, { textAlign: 'center', marginTop: 12 }]}>Yargıtay kararları taranıyor…</Text>
            </View>
          ) : active && !error ? (
            <Empty icon="document-text-outline" title="Sonuç bulunamadı" body="Daha genel kelimeler deneyin ya da filtreleri azaltın." />
          ) : (
            Home
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator style={{ margin: 24 }} color={C.ink} />
          ) : showSamples ? (
            <View style={{ height: 24 }} />
          ) : reachedEnd ? (
            <Text style={styles.end}>
              {capped ? `Gösterilebilen ilk ${fmtInt(MAX_RESULTS)} sonucun sonuna geldiniz.` : 'Listenin sonu.'}
            </Text>
          ) : (
            <View style={{ height: 24 }} />
          )
        }
      />

      <FilterSheet
        visible={sheet}
        value={filters}
        lookups={lookups}
        lookupsLoading={lookupsLoading}
        onRetryLookups={loadLookups}
        onClose={() => setSheet(false)}
        onApply={applyFilters}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12 },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: C.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  logoText: { color: C.mark, fontFamily: serif, fontSize: 28, fontWeight: '700', marginTop: -2 },
  brandName: { fontFamily: serif, fontSize: 28, color: C.ink, fontWeight: '700', letterSpacing: 0.3 },
  brandTag: { fontSize: 13, color: C.muted, marginTop: -2 },
  quota: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.card,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  quotaNum: { fontFamily: serif, fontSize: 22, fontWeight: '700', color: C.copper, marginRight: 5 },
  quotaLbl: { fontSize: 10, color: C.muted, lineHeight: 12 },
  menuBtn: { marginLeft: 6, padding: 6 },
  proBadge: { backgroundColor: C.ink, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  proBadgeText: { color: C.mark, fontWeight: '700', fontSize: 12, letterSpacing: 1 },
  searchRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: radius.m,
    borderWidth: 1.5,
    borderColor: C.ink,
    paddingHorizontal: 12,
    height: 52,
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 16.5, color: C.text },
  goBtn: {
    width: 52,
    height: 52,
    borderRadius: radius.m,
    backgroundColor: C.copper,
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  toolRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginTop: 12 },
  segment: {
    flexDirection: 'row',
    backgroundColor: C.inkFaint,
    borderRadius: 999,
    padding: 3,
  },
  segItem: { paddingHorizontal: 12, height: 30, justifyContent: 'center', borderRadius: 999 },
  segOn: { backgroundColor: C.card },
  segText: { fontSize: 13, color: C.inkSoft, fontWeight: '600' },
  segTextOn: { color: C.ink },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, marginTop: 12 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    margin: 16,
    marginBottom: 0,
    padding: 12,
    borderRadius: radius.s,
    backgroundColor: '#F8E4DF',
  },
  errorText: { color: C.danger, marginLeft: 8, flex: 1, fontSize: 14, lineHeight: 20 },
  count: { paddingHorizontal: 16, marginTop: 14, marginBottom: 10, color: C.muted, fontSize: 13, lineHeight: 19 },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.line,
  },
  histText: { flex: 1, marginLeft: 10, fontSize: 15, color: C.text },
  tipCard: {
    marginTop: 22,
    backgroundColor: C.card,
    borderRadius: radius.m,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: C.copper,
  },
  tipTitle: { fontFamily: serif, fontSize: 16, color: C.ink, fontWeight: '700', marginBottom: 6 },
  tipBody: { fontSize: 14, color: C.text, lineHeight: 21 },
  sourceLine: { flexDirection: 'row', alignItems: 'center', marginTop: 24, marginBottom: 12 },
  sourceText: { fontSize: 12, color: C.muted, marginLeft: 6, flex: 1 },
  sampleLink: { color: C.copper, fontWeight: '700', fontSize: 14 },
  end: { textAlign: 'center', color: C.muted, fontSize: 13, margin: 24 },
});
