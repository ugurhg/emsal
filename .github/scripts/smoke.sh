#!/usr/bin/env bash
# Emülatörde uygulamayı açar, temel akışı dener; çökme kaydı ve ekran görüntüleri toplar.
set -x
OUT=teshis-out
PKG=com.ugurhakangafar.emsal
mkdir -p "$OUT"

shot() { adb exec-out screencap -p > "$OUT/$1.png"; }

# Ekrandaki ilk eşleşen öğenin ortasına dokunur (metin ya da sınıf adına göre)
tap_where() {
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
  adb pull /sdcard/ui.xml "$OUT/ui.xml" >/dev/null 2>&1
  python3 - "$1" "$OUT/ui.xml" <<'PY'
import re, sys
needle, path = sys.argv[1], sys.argv[2]
xml = open(path, encoding="utf-8", errors="ignore").read()
for m in re.finditer(r'<node [^>]*>', xml):
    n = m.group(0)
    if needle in n:
        b = re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n)
        if b:
            x1, y1, x2, y2 = map(int, b.groups())
            print((x1 + x2) // 2, (y1 + y2) // 2)
            break
PY
}

tap() {
  local xy
  xy=$(tap_where "$1")
  if [ -n "$xy" ]; then adb shell input tap $xy; echo "dokunuldu: $1 @ $xy"; else echo "BULUNAMADI: $1"; fi
}

APK=$(ls android/app/build/outputs/apk/release/*.apk | head -1)
adb install -r "$APK" > "$OUT/install.txt" 2>&1
adb logcat -c
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1
sleep 25
shot 1-acilis
adb shell pidof "$PKG" > "$OUT/pid.txt" 2>&1 || echo "SÜREÇ YOK (çökmüş olabilir)" > "$OUT/pid.txt"

tap 'text="Kişiselleştirme"'
sleep 3
shot 2-onay-sonrasi

tap 'class="android.widget.EditText"'
sleep 1
adb shell input text "kira%stespit"
adb shell input keyevent 66
sleep 15
shot 3-arama-sonucu
# Yurt dışındaki emülatörden Yargıtay'a ulaşılamaz; 25 sn sonra hata ve örnek bağlantısı beklenir
sleep 20
shot 3b-hata
tap 'Çevrimdışı örnek kararları göster'
sleep 3
shot 3c-ornekler
sleep 2
adb shell input swipe 160 500 160 200 300
sleep 2
shot 3d-kaydirma
tap 'Dairesi'
sleep 4
shot 4-karar

tap 'PDF · Pro'
sleep 3
shot 6-pro-pdf
adb shell input keyevent KEYCODE_BACK
sleep 2
adb shell input keyevent KEYCODE_BACK
sleep 2
for i in 1 2 3 4; do adb shell input swipe 160 150 160 560 200; sleep 1; done
tap 'content-desc="Menü"'
sleep 2
shot 7a-menu
tap 'text="Hakkında"'
sleep 3
shot 7-hakkinda
tap 'ya geç'
sleep 4
shot 8-pro-ekrani
adb shell input keyevent KEYCODE_BACK
sleep 2
adb shell pidof "$PKG" > "$OUT/pid-son.txt" 2>&1 || echo "SÜREÇ YOK" > "$OUT/pid-son.txt"
adb logcat -d > "$OUT/logcat-full.txt"
adb logcat -d -b crash > "$OUT/crash.txt"
grep -E "ReactNativeJS|AndroidRuntime|FATAL" "$OUT/logcat-full.txt" | head -400 > "$OUT/hatalar.txt"
exit 0
