#!/usr/bin/env bash
# Emulator smoke test of the test APK (run by .github/workflows/android.yml, job "emulator").
# Checks: installs, starts without crashing, shows the app's UI, keeps its data (IndexedDB)
# across a force stop and across an update installed over it. It does NOT replace the
# real-device checklist in docs/ANDROID.md (notifications on a locked phone, OEM battery rules).
set -u
APK="$1"; OUT="$2"; PKG=com.focuscoffee.app.debug
mkdir -p "$OUT"; FAIL=0
pass() { echo "PASS: $*" | tee -a "$OUT/result.txt"; }
fail() { echo "FAIL: $*" | tee -a "$OUT/result.txt"; FAIL=1; }
dump_ui() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb exec-out cat /sdcard/ui.xml > "$OUT/$1.xml" 2>/dev/null; }
launch() { adb shell am start -W -n "$PKG/com.focuscoffee.app.MainActivity" >/dev/null; sleep 12; }

adb wait-for-device; adb shell getprop ro.build.version.release | sed 's/^/Android /' | tee -a "$OUT/result.txt"
adb logcat -c
adb install -r "$APK" && pass "install" || { fail "install"; exit 1; }
adb shell pm grant "$PKG" android.permission.POST_NOTIFICATIONS 2>/dev/null || true
launch
adb shell pidof "$PKG" >/dev/null && pass "app is running after launch" || fail "app is not running"
# The WebView exposes its content to the accessibility tree once rendered (software GPU is slow).
UI_OK=0
for i in $(seq 1 8); do
  dump_ui 1-launch
  if grep -qiE 'Focus Coffee|Bem-vind|Welcome|Começar|Let.s brew|Vamos|Start' "$OUT/1-launch.xml"; then UI_OK=1; break; fi
  sleep 8
done
adb exec-out screencap -p > "$OUT/1-launch.png"
if [ $UI_OK = 1 ]; then pass "UI text visible (WebView rendered)"; else
  fail "no app text in the UI tree"
  echo "UI tree (start):"; head -c 2000 "$OUT/1-launch.xml"; echo
  grep -oE 'text="[^"]+"|content-desc="[^"]+"|class="[^"]+"' "$OUT/1-launch.xml" | sort | uniq -c | head -30
  adb logcat -d | grep -E "Capacitor|chromium|WebView" | tail -30
fi

# Data written by the app (IndexedDB / localStorage) survives a force stop and an update.
DATA_BEFORE=$(adb shell "run-as $PKG du -s app_webview" 2>/dev/null | awk '{print $1}')
echo "WebView data before: ${DATA_BEFORE:-0} KB" | tee -a "$OUT/result.txt"
adb shell "run-as $PKG ls app_webview/Default" 2>/dev/null | tee -a "$OUT/result.txt"
adb shell am force-stop "$PKG"; launch
adb shell pidof "$PKG" >/dev/null && pass "restarts after force stop" || fail "does not restart after force stop"
adb install -r "$APK" && pass "update installed over the existing app (same key)" || fail "update over the existing app"
launch
DATA_AFTER=$(adb shell "run-as $PKG du -s app_webview" 2>/dev/null | awk '{print $1}')
echo "WebView data after update: ${DATA_AFTER:-0} KB" | tee -a "$OUT/result.txt"
if [ "${DATA_BEFORE:-0}" -gt 0 ] && [ "${DATA_AFTER:-0}" -gt 0 ] && adb shell "run-as $PKG ls app_webview/Default" 2>/dev/null | grep -q IndexedDB; then pass "app data kept after update"; else fail "app data lost or missing"; fi
adb shell pidof "$PKG" >/dev/null && pass "running after update" || fail "not running after update"
adb exec-out screencap -p > "$OUT/2-after-update.png"

# Notification channels created by the app; alarms currently scheduled (informational).
adb shell dumpsys notification 2>/dev/null | grep -A1 -E "pkg=$PKG|mId='(timer|timer-silent|reminders)'" | grep -oE "mId='[^']+'" | sort -u | tee -a "$OUT/result.txt"
adb shell dumpsys alarm 2>/dev/null | grep -c "$PKG" | sed 's/^/alarm entries: /' | tee -a "$OUT/result.txt"

adb logcat -d > "$OUT/logcat.txt"
if grep -E "FATAL EXCEPTION|AndroidRuntime: .*$PKG" "$OUT/logcat.txt" >/dev/null; then fail "crash in logcat"; grep -A15 "FATAL EXCEPTION" "$OUT/logcat.txt" | head -40; else pass "no crash in logcat"; fi
grep -E "Capacitor/Console.*(E|ERROR)|Uncaught" "$OUT/logcat.txt" | head -20 | sed 's/^/console: /' | tee -a "$OUT/result.txt"
echo "== Summary"; cat "$OUT/result.txt"
exit $FAIL
