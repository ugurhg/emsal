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

/** ids: bugün açılan farklı kararlar; bonus: ödüllü reklamla kazanılan ek hak */
type DayLog = { day: string; ids: string[]; bonus?: number };

const limitOf = (log: DayLog) => FREE.dailyViews + (log.bonus ?? 0);

async function write(log: DayLog) {
  try {
    await AsyncStorage.setItem(K_DAY, JSON.stringify(log));
  } catch {}
}

async function read(): Promise<DayLog> {
  try {
    const raw = await AsyncStorage.getItem(K_DAY);
    const v = raw ? (JSON.parse(raw) as DayLog) : null;
    if (v && v.day === today() && Array.isArray(v.ids)) return v;
  } catch {}
  return { day: today(), ids: [] };
}

/** Bugün kalan ücretsiz karar hakkı */
export async function remainingToday(): Promise<number> {
  const log = await read();
  return Math.max(0, limitOf(log) - log.ids.length);
}

/** Ödüllü reklam izlendiğinde bugünkü hakkı artırır; yeni kalan hakkı döner */
export async function addRewardViews(): Promise<number> {
  const log = await read();
  const next = { ...log, bonus: (log.bonus ?? 0) + FREE.rewardViews };
  await write(next);
  return Math.max(0, limitOf(next) - next.ids.length);
}

export type ViewCheck = { allowed: boolean; remaining: number };

/** Kararı açmadan önce çağrılır; izin verilirse kaydı da tutar. */
export async function checkAndRecordView(id: string): Promise<ViewCheck> {
  const log = await read();
  const remaining = (l: DayLog) => Math.max(0, limitOf(l) - l.ids.length);
  if (log.ids.includes(id)) return { allowed: true, remaining: remaining(log) };
  if (log.ids.length >= limitOf(log)) return { allowed: false, remaining: 0 };
  const next = { ...log, ids: [...log.ids, id] };
  await write(next);
  return { allowed: true, remaining: remaining(next) };
}
