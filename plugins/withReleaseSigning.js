/**
 * Yayın (release) derlemesini kendi yükleme anahtarınızla imzalar.
 * Anahtar bilgileri ortam değişkenlerinden okunur (GitHub Actions bunları "Secrets"tan verir):
 *   EMSAL_UPLOAD_STORE_FILE, EMSAL_UPLOAD_STORE_PASSWORD, EMSAL_UPLOAD_KEY_ALIAS, EMSAL_UPLOAD_KEY_PASSWORD
 * Değişkenler yoksa derleme, eskisi gibi hata ayıklama anahtarıyla imzalanır (yalnızca deneme amaçlı).
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const RELEASE_CONFIG = `
        release {
            if (System.getenv("EMSAL_UPLOAD_STORE_FILE")) {
                storeFile file(System.getenv("EMSAL_UPLOAD_STORE_FILE"))
                storePassword System.getenv("EMSAL_UPLOAD_STORE_PASSWORD")
                keyAlias System.getenv("EMSAL_UPLOAD_KEY_ALIAS")
                keyPassword System.getenv("EMSAL_UPLOAD_KEY_PASSWORD")
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (src.includes('EMSAL_UPLOAD_STORE_FILE')) return cfg;

    // 1) signingConfigs bloğuna "release" ekle
    src = src.replace(/signingConfigs\s*\{/, (m) => `${m}${RELEASE_CONFIG}`);

    // 2) release buildType içinde debug imzası yerine koşullu imza kullan
    const releaseIdx = src.search(/buildTypes\s*\{[\s\S]*?release\s*\{/);
    if (releaseIdx === -1) throw new Error('withReleaseSigning: buildTypes.release bulunamadı');
    const head = src.slice(0, releaseIdx);
    let tail = src.slice(releaseIdx);
    const relStart = tail.search(/release\s*\{/);
    const before = tail.slice(0, relStart);
    let rel = tail.slice(relStart);
    const re = /signingConfig\s*=?\s*signingConfigs\.debug/;
    if (!re.test(rel)) throw new Error('withReleaseSigning: release imza satırı bulunamadı');
    rel = rel.replace(
      re,
      'signingConfig = (System.getenv("EMSAL_UPLOAD_STORE_FILE") ? signingConfigs.release : signingConfigs.debug)',
    );
    cfg.modResults.contents = head + before + rel;
    return cfg;
  });
};
