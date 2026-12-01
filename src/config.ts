export const APP_NAME = 'Emsal';
export const APP_TAGLINE = 'Yargıtay kararlarında hızlı içtihat araması';
export const APP_VERSION = '1.0.0';

export const API_BASE = 'https://karararama-services.yargitay.gov.tr';
export const SOURCE_SITE = 'https://karararama.yargitay.gov.tr';
export const sourceUrlFor = (id: string) => `${SOURCE_SITE}/kararlar/${encodeURIComponent(id)}`;

export const PAGE_SIZE = 20;
/** Servis en fazla ilk 1.000 sonucu sayfalıyor. */
export const MAX_RESULTS = 1000;
export const MIN_QUERY = 3;
export const MAX_QUERY = 250;
export const MAX_WORDS = 30;

export const DISCLAIMER =
  'Emsal bağımsız bir uygulamadır; Yargıtay Başkanlığı veya herhangi bir kamu kurumuyla bağlantısı yoktur. ' +
  'Karar metinleri, Yargıtay Başkanlığının herkese açık Karar Arama hizmetinden (karararama.yargitay.gov.tr) ' +
  'anlık olarak alınır. Uygulamada gösterilen metinler resmi nitelik taşımaz; hukuki işlemlerde kararın ' +
  'resmi kaynaktaki metni esas alınmalıdır.';
