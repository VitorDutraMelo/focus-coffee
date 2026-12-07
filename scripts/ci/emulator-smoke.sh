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
  # The emulator sometimes shows "<app> isn't responding" (another app) over everything: wait it out.
  if grep -q "isn.t responding" "$OUT/1-launch.xml"; then
    W=$(grep -oE 'text="Wait"[^>]*bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' "$OUT/1-launch.xml" | grep -oE '[0-9]+' | tail -4 | tr '\n' ' ')
    set -- $W; [ $# = 4 ] && adb shell input tap $(( ($1 + $3) / 2 )) $(( ($2 + $4) / 2 ))
    echo "closed a system 'isn't responding' dialog" | tee -a "$OUT/result.txt"; sleep 3; continue
  fi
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
IDB_BEFORE=$(adb shell "run-as $PKG du -sk app_webview/Default/IndexedDB" 2>/dev/null | awk '{print $1}')
echo "WebView data before: ${DATA_BEFORE:-0} KB (IndexedDB ${IDB_BEFORE:-0} KB)" | tee -a "$OUT/result.txt"
adb shell "run-as $PKG ls app_webview/Default" 2>/dev/null | tee -a "$OUT/result.txt"
adb shell am force-stop "$PKG"; launch
adb shell pidof "$PKG" >/dev/null && pass "restarts after force stop" || fail "does not restart after force stop"
adb install -r "$APK" && pass "update installed over the existing app (same key)" || fail "update over the existing app"
launch
# A slow emulator (software GPU) sometimes needs a second start.
if ! adb shell pidof "$PKG" >/dev/null; then echo "not running yet: starting again" | tee -a "$OUT/result.txt"; launch; fi
DATA_AFTER=$(adb shell "run-as $PKG du -s app_webview" 2>/dev/null | awk '{print $1}')
IDB_AFTER=$(adb shell "run-as $PKG du -sk app_webview/Default/IndexedDB" 2>/dev/null | awk '{print $1}')
echo "WebView data after update: ${DATA_AFTER:-0} KB (IndexedDB ${IDB_AFTER:-0} KB; caches are rebuilt when the app runs)" | tee -a "$OUT/result.txt"
# The saved game lives in IndexedDB: it must still be there (LevelDB compaction may shrink it a little).
if [ "${IDB_BEFORE:-0}" -gt 0 ] && [ "${IDB_AFTER:-0}" -gt 0 ] && [ $(( IDB_AFTER * 2 )) -ge "${IDB_BEFORE:-0}" ]; then pass "app data kept after update (IndexedDB ${IDB_BEFORE} -> ${IDB_AFTER} KB)"; else fail "app data lost or missing (IndexedDB ${IDB_BEFORE:-0} -> ${IDB_AFTER:-0} KB)"; fi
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
