import AsyncStorage from '@react-native-async-storage/async-storage';
import { FREE } from './config';

/**
 * Ücretsiz sürümde günlük karar görüntüleme sınırı.
 * Aynı gün aynı kararı yeniden açmak, kaydedilen kararlar ve gömülü örnekler hakkı azaltmaz.
 */
const K_DAY = 'emsal:views:v1';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

type DayLog = { day: string; ids: string[] };

async function read(): Promise<DayLog> {
  try {
    const raw = await AsyncStorage.getItem(K_DAY);
    const v = raw ? (JSON.parse(raw) as DayLog) : null;
    if (v && v.day === today() && Array.isArray(v.ids)) return v;
  } catch {}
  return { day: today(), ids: [] };
}

export async function viewedToday(): Promise<number> {
  return (await read()).ids.length;
}

export type ViewCheck =
  | { allowed: true; isNew: boolean; count: number }
  | { allowed: false; count: number };

/** Kararı açmadan önce çağrılır; izin verilirse kaydı da tutar. */
export async function checkAndRecordView(id: string): Promise<ViewCheck> {
  const log = await read();
  if (log.ids.includes(id)) return { allowed: true, isNew: false, count: log.ids.length };
  if (log.ids.length >= FREE.dailyViews) return { allowed: false, count: log.ids.length };
  const next = { day: log.day, ids: [...log.ids, id] };
  try {
    await AsyncStorage.setItem(K_DAY, JSON.stringify(next));
  } catch {}
  return { allowed: true, isNew: true, count: next.ids.length };
}
