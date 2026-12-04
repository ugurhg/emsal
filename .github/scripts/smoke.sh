#!/usr/bin/env bash
# Emülatörde uygulamayı açar, çökme kaydı ve ekran görüntüsü toplar.
set -x
OUT=teshis-out
PKG=com.ugurhakangafar.emsal
mkdir -p "$OUT"
APK=$(ls android/app/build/outputs/apk/release/*.apk | head -1)
adb install -r "$APK" > "$OUT/install.txt" 2>&1
adb logcat -c
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1
sleep 30
adb exec-out screencap -p > "$OUT/ekran1.png"
adb shell pidof "$PKG" > "$OUT/pid.txt" 2>&1 || echo "SÜREÇ YOK (çökmüş olabilir)" > "$OUT/pid.txt"
# KVKK ekranındaki "Kişiselleştirme" düğmesine bas ve bir arama dene (koordinatlar 1080x2400 ekrana göre yaklaşık)
adb shell input keyevent KEYCODE_BACK
sleep 3
adb exec-out screencap -p > "$OUT/ekran2.png"
adb logcat -d > "$OUT/logcat-full.txt"
adb logcat -d -b crash > "$OUT/crash.txt"
grep -E "FATAL|AndroidRuntime|ReactNativeJS|ReactNative|Exception|Error" "$OUT/logcat-full.txt" | grep -v "^.*W/" | head -400 > "$OUT/hatalar.txt"
adb shell getprop ro.build.version.release > "$OUT/android-surumu.txt"
exit 0
