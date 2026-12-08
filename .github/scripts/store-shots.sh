#!/usr/bin/env bash
# Mağaza ekran görüntüleri (pixel_2: 1080x1920). Reklamlar derlemede kapatılır.
set -x
OUT=teshis-out
PKG=com.ugurhakangafar.emsal
mkdir -p "$OUT"
shot() { sleep 1; adb exec-out screencap -p > "$OUT/$1.png"; }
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
tap() { local xy; xy=$(tap_where "$1"); if [ -n "$xy" ]; then adb shell input tap $xy; echo "dokunuldu: $1 @ $xy"; else echo "BULUNAMADI: $1"; fi; }

# Temiz durum çubuğu (demo modu)
adb shell settings put global sysui_demo_allowed 1
adb shell am broadcast -a com.android.systemui.demo -e command enter
adb shell am broadcast -a com.android.systemui.demo -e command clock -e hhmm 0941
adb shell am broadcast -a com.android.systemui.demo -e command battery -e level 100 -e plugged false
adb shell am broadcast -a com.android.systemui.demo -e command network -e wifi show -e level 4
adb shell am broadcast -a com.android.systemui.demo -e command notifications -e visible false

APK=$(ls android/app/build/outputs/apk/release/*.apk | head -1)
adb install -r "$APK" > "$OUT/install.txt" 2>&1
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1
sleep 25
tap 'text="Kişiselleştirme"'
sleep 2
shot 01-ana-ekran

tap 'class="android.widget.EditText"'
sleep 1
adb shell input text "kira%stespit"
adb shell input keyevent 66
sleep 45
tap 'Çevrimdışı örnek kararları göster'
sleep 4
shot 02-sonuclar
tap 'Filtreler'
sleep 3
shot 03-filtreler
adb shell input keyevent KEYCODE_BACK
sleep 2
tap 'Dairesi'
sleep 5
shot 04-karar
tap 'content-desc="Kaydet"'
sleep 2
adb shell input swipe 540 1500 540 700 400
sleep 2
shot 05-karar-metni
adb shell input keyevent KEYCODE_BACK
sleep 2
tap 'Kaydedilenler'
sleep 3
shot 06-kaydedilenler
tap 'text="Ara"'
sleep 2
for i in 1 2 3 4; do adb shell input swipe 540 500 540 1700 200; sleep 1; done
tap 'content-desc="Menü"'
sleep 2
tap 'text="Emsal Pro"'
sleep 4
shot 07-pro
ls -la "$OUT"
exit 0
