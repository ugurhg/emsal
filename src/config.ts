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
  /** Kaç karar kapatıldıktan sonra bir geçiş reklamı (0 = hiç gösterme) */
  interstitialEvery: 4,
  /** İki geçiş reklamı arasında en az kaç saniye */
  interstitialMinGapSec: 180,
  /** Uygulama açıldıktan sonra ilk geçiş reklamı için en az kaç saniye */
  interstitialWarmupSec: 90,
  /** Reklamların konuyla ilgili olması için anahtar kelimeler */
  keywords: ['hukuk', 'avukat', 'dava', 'mahkeme', 'yargıtay kararları'],
};
