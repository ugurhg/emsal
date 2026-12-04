import AsyncStorage from '@react-native-async-storage/async-storage';
import type { KararDetay, KararOzet, Lookups } from './api';

const K_HISTORY = 'emsal:history';
const K_FAV_INDEX = 'emsal:favIndex';
const K_FAV = (id: string) => `emsal:fav:${id}`;
const K_FONT = 'emsal:fontSize';
const K_LOOKUPS = 'emsal:lookups:v1';

export type SavedSummary = KararOzet & { savedAt: number; folder?: string; note?: string };

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function writeJson(key: string, value: unknown) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // depolama dolu ya da erişilemez; sessizce geç
  }
}

// --- Son aramalar
export const getHistory = () => readJson<string[]>(K_HISTORY, []);
export async function pushHistory(q: string) {
  const query = q.trim();
  if (!query) return getHistory();
  const list = (await getHistory()).filter((x) => x.toLocaleLowerCase('tr') !== query.toLocaleLowerCase('tr'));
  const next = [query, ...list].slice(0, 12);
  await writeJson(K_HISTORY, next);
  return next;
}
export async function clearHistory() {
  await writeJson(K_HISTORY, []);
  return [] as string[];
}

// --- Kaydedilen kararlar (her karar ayrı anahtarda; liste için küçük bir dizin)
export const getSavedIndex = () => readJson<SavedSummary[]>(K_FAV_INDEX, []);

export async function isSaved(id: string) {
  return (await getSavedIndex()).some((x) => x.id === id);
}

export async function saveKarar(k: KararDetay) {
  const { kvtcontent, snippet, ...summary } = k;
  await writeJson(K_FAV(k.id), { ...k, snippet: undefined });
  const all = await getSavedIndex();
  const prev = all.find((x) => x.id === k.id);
  const index = all.filter((x) => x.id !== k.id);
  // Var olan kaydı güncellerken klasör, not ve kayıt tarihini koru
  const next = [
    prev ? { ...prev, ...summary, folder: prev.folder, note: prev.note } : { ...summary, savedAt: Date.now() },
    ...index,
  ];
  await writeJson(K_FAV_INDEX, next);
  return next;
}

export async function removeKarar(id: string) {
  try {
    await AsyncStorage.removeItem(K_FAV(id));
  } catch {}
  const next = (await getSavedIndex()).filter((x) => x.id !== id);
  await writeJson(K_FAV_INDEX, next);
  return next;
}

/** Kayıtlı karara klasör ve not bilgisi yazar */
export async function updateSavedMeta(id: string, patch: { folder?: string; note?: string }) {
  const index = await getSavedIndex();
  const next = index.map((x) =>
    x.id === id
      ? {
          ...x,
          folder: patch.folder !== undefined ? patch.folder.trim() || undefined : x.folder,
          note: patch.note !== undefined ? patch.note.trim() || undefined : x.note,
        }
      : x,
  );
  await writeJson(K_FAV_INDEX, next);
  return next;
}

export const foldersOf = (items: SavedSummary[]) =>
  Array.from(new Set(items.map((x) => x.folder).filter(Boolean) as string[])).sort((a, b) => a.localeCompare(b, 'tr'));

export const getSavedKarar = (id: string) => readJson<KararDetay | null>(K_FAV(id), null);

// --- Okuma ayarı
export const getFontSize = () => readJson<number>(K_FONT, 16);
export const setFontSize = (n: number) => writeJson(K_FONT, n);

// --- Filtre listeleri önbelleği (7 gün)
export async function getCachedLookups(): Promise<Lookups | null> {
  const c = await readJson<{ at: number; data: Lookups } | null>(K_LOOKUPS, null);
  if (!c || Date.now() - c.at > 7 * 24 * 3600 * 1000) return null;
  return c.data;
}
export const setCachedLookups = (data: Lookups) => writeJson(K_LOOKUPS, { at: Date.now(), data });
