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

/**
 * REKLAM AYARLARI
 * AdMob hesabınızdaki kimlikleri buraya yazın (ca-app-pub-… ile başlar).
 * Boş bıraktığınız sürece Google'ın TEST reklamları gösterilir; para kazanılmaz ama hesabınız da riske girmez.
 * Uygulama kimliği (…~…) ise app.json içindeki "androidAppId" alanına yazılır.
 */
export const ADS = {
  /** false yaparsanız uygulama tamamen reklamsız derlenir */
  enabled: true,
  /** Banner reklam birimi kimliği (ca-app-pub-XXXXXXXX/YYYYYYYY) */
  androidBanner: '',
  /** Geçiş (interstitial) reklam birimi kimliği */
  androidInterstitial: '',
  /** İki geçiş reklamı arasında en az kaç saniye */
  interstitialMinGapSec: 120,
  /** Reklamların konuyla ilgili olması için anahtar kelimeler */
  keywords: ['hukuk', 'avukat', 'dava', 'mahkeme', 'yargıtay kararları'],
};

/**
 * EMSAL PRO (Google Play aboneliği)
 * Play Console'da oluşturulacak abonelik kimliği ve temel planlar bunlarla birebir aynı olmalı.
 */
export const PRO = {
  sku: 'emsal_pro',
  monthlyPlan: 'aylik',
  yearlyPlan: 'yillik',
};

/** Ücretsiz sürüm sınırları */
export const FREE = {
  /** Günde açılabilecek farklı karar sayısı (kaydedilenler ve örnekler sayılmaz) */
  dailyViews: 3,
  /** Günün kaçıncı yeni kararında geçiş reklamı gösterilsin */
  interstitialOnView: 2,
  /** Ücretsiz kaydedilebilecek karar sayısı */
  saveLimit: 10,
};

export const PLAY_SUBSCRIPTIONS_URL = (pkg: string) =>
  `https://play.google.com/store/account/subscriptions?sku=${PRO.sku}&package=${pkg}`;
export const PACKAGE_NAME = 'com.ugurhakangafar.emsal';
