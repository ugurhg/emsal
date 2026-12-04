import { API_BASE, PAGE_SIZE } from './config';

export type Lookup = { id: string; title: string; sirano?: number };

export type KararOzet = {
  id: string;
  dosyaYil?: number;
  dosyaSira?: number;
  kararYil?: number;
  kararSira?: number;
  kararTarihi?: string;
  mahkemeAdi?: string;
  mahkemeTuru?: string;
  ilTitle?: string;
  ustKararTuruTitle?: string;
  davaTuruTitle?: string;
  daireAdi?: string;
  snippet?: string;
  matchType?: string;
};

export type KararDetay = KararOzet & { kvtcontent?: string };

export type Filters = {
  daireIds: string[];
  ustKararTuruIds: string[];
  davaTuruIds: string[];
  ilIds: string[];
  mahkemeTuruIds: string[];
  esasYil: string;
  esasSira: string;
  kararYil: string;
  kararSira: string;
  /** yyyy-mm-dd */
  tarihMin: string;
  /** yyyy-mm-dd */
  tarihMax: string;
};

export const emptyFilters = (): Filters => ({
  daireIds: [],
  ustKararTuruIds: [],
  davaTuruIds: [],
  ilIds: [],
  mahkemeTuruIds: [],
  esasYil: '',
  esasSira: '',
  kararYil: '',
  kararSira: '',
  tarihMin: '',
  tarihMax: '',
});

export const countFilters = (f: Filters) =>
  f.daireIds.length +
  f.ustKararTuruIds.length +
  f.davaTuruIds.length +
  f.ilIds.length +
  f.mahkemeTuruIds.length +
  (f.esasYil || f.esasSira ? 1 : 0) +
  (f.kararYil || f.kararSira ? 1 : 0) +
  (f.tarihMin || f.tarihMax ? 1 : 0);

export type Sort = 'relevance' | 'tarih_desc';

export type SearchPage = {
  items: KararOzet[];
  total: number;
  page: number;
};

export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

function messageFor(status: number, serverMsg?: string) {
  if (status === 400) return serverMsg || 'Geçersiz arama. Lütfen girdiğiniz bilgileri kontrol edin.';
  if (status === 403) return serverMsg || 'İstek Yargıtay sunucusu tarafından reddedildi.';
  if (status === 404) return serverMsg || 'Aranan karar bulunamadı.';
  if (status === 429) return 'Kısa sürede çok fazla arama yapıldı. Lütfen biraz bekleyip tekrar deneyin.';
  if (status === 503) return 'Yargıtay arama servisi şu an hizmet vermiyor. Lütfen daha sonra tekrar deneyin.';
  if (status >= 500) return 'Yargıtay sunucusunda bir hata oluştu. Lütfen daha sonra tekrar deneyin.';
  return serverMsg || 'Beklenmeyen bir hata oluştu.';
}

async function getJson<T>(path: string, signal?: AbortSignal, timeoutMs = 25000): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const onAbort = () => ctrl.abort();
  signal?.addEventListener?.('abort', onAbort);
  let res: Response;
  try {
    res = await fetch(API_BASE + path, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: ctrl.signal,
    });
  } catch (e: any) {
    if (signal?.aborted) throw e;
    if (ctrl.signal.aborted) throw new ApiError(
        'Yargıtay sunucusu yanıt vermedi. İnternet bağlantınızı kontrol edin. Yargıtay Karar Arama servisi Türkiye dışından ve bazı ağlardan (ör. VPN) erişimi engelleyebiliyor.',
      );
    throw new ApiError('Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener?.('abort', onAbort);
  }
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) throw new ApiError(messageFor(res.status, data?.message), res.status);
  if (data === null) throw new ApiError('Sunucudan anlaşılamayan bir yanıt geldi.');
  return data as T;
}

const enc = encodeURIComponent;

function buildQuery(params: Record<string, string | number | string[] | undefined>) {
  const parts: string[] = [];
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '') return;
    if (Array.isArray(v)) v.forEach((x) => parts.push(`${enc(k)}=${enc(x)}`));
    else parts.push(`${enc(k)}=${enc(String(v))}`);
  });
  return parts.join('&');
}

export function searchKararlar(
  args: { query: string; filters: Filters; sort: Sort; page: number },
  signal?: AbortSignal,
): Promise<SearchPage> {
  const { query, filters: f, sort, page } = args;
  const p: Record<string, string | number | string[] | undefined> = {
    page,
    size: PAGE_SIZE,
    searchText: query.trim() || undefined,
    sortOrder: sort === 'relevance' ? undefined : sort,
  };
  if (f.esasYil) {
    p.esasYilMin = f.esasYil;
    p.esasYilMax = f.esasYil;
  }
  if (f.esasSira) {
    p.esasSiraMin = f.esasSira;
    p.esasSiraMax = f.esasSira;
  }
  if (f.kararYil) {
    p.kararYilMin = f.kararYil;
    p.kararYilMax = f.kararYil;
  }
  if (f.kararSira) {
    p.kararSiraMin = f.kararSira;
    p.kararSiraMax = f.kararSira;
  }
  if (f.tarihMin) p.kararTarihiMin = f.tarihMin;
  if (f.tarihMax) p.kararTarihiMax = f.tarihMax;
  if (f.ilIds.length) p.ilIds = f.ilIds;
  if (f.mahkemeTuruIds.length) p.mahkemeTuruIds = f.mahkemeTuruIds;
  if (f.ustKararTuruIds.length) p.ustKararTuruIds = f.ustKararTuruIds;
  if (f.davaTuruIds.length) p.davaTuruIds = f.davaTuruIds;
  if (f.daireIds.length) p.daireIds = f.daireIds;

  return getJson<any>(`/api/kararlar?${buildQuery(p)}`, signal).then((d) => ({
    items: Array.isArray(d?.content) ? d.content : [],
    total: typeof d?.totalElements === 'number' ? d.totalElements : 0,
    page: typeof d?.number === 'number' ? d.number : page,
  }));
}

export function getKarar(id: string, query?: string, signal?: AbortSignal): Promise<KararDetay> {
  const q = query && query.trim() ? `?searchText=${enc(query.trim())}` : '';
  return getJson<KararDetay>(`/api/kararlar/karar/${enc(id)}${q}`, signal);
}

export function getIndexStats(): Promise<number | null> {
  return getJson<any>('/api/kararlar/index-stats')
    .then((d) => (typeof d?.totalCount === 'number' ? d.totalCount : null))
    .catch(() => null);
}

export type Lookups = {
  daireler: Lookup[];
  ustKararTurleri: Lookup[];
  davaTurleri: Lookup[];
  iller: Lookup[];
  mahkemeTurleri: Lookup[];
};

export const LOOKUP_PATHS: Record<keyof Lookups, string> = {
  daireler: '/api/daireler/all',
  ustKararTurleri: '/api/ust-karar-turleri/all',
  davaTurleri: '/api/dava-turleri/all',
  iller: '/api/iller/all',
  mahkemeTurleri: '/api/mahkeme-turleri/all',
};

export async function fetchLookups(): Promise<Lookups> {
  const keys = Object.keys(LOOKUP_PATHS) as (keyof Lookups)[];
  const results = await Promise.allSettled(keys.map((k) => getJson<Lookup[]>(LOOKUP_PATHS[k])));
  const out = {} as Lookups;
  keys.forEach((k, i) => {
    const r = results[i];
    const list = r.status === 'fulfilled' && Array.isArray(r.value) ? r.value : [];
    out[k] = k === 'daireler' ? [...list].sort((a, b) => (a.sirano ?? 0) - (b.sirano ?? 0)) : list;
  });
  return out;
}
