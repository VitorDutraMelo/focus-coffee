#!/usr/bin/env bash
# Emulator job (.github/workflows/android.yml): smoke test, then the layout check inside the app.
set -u
APK="$1"; OUT="$2"
python3 -m venv /tmp/fc-venv >/dev/null 2>&1 && /tmp/fc-venv/bin/pip install --quiet pillow >/dev/null 2>&1 && PY=/tmp/fc-venv/bin/python || PY=python3
bash scripts/ci/emulator-smoke.sh "$APK" "$OUT"; SMOKE=$?
"$PY" scripts/ci/emulator-layout.py "$OUT"; LAYOUT=$?
echo "smoke exit $SMOKE, layout exit $LAYOUT"
[ $SMOKE = 0 ] && [ $LAYOUT = 0 ]
