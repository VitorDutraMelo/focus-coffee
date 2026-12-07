#!/usr/bin/env python3
"""Turns the screenshots printed by emulator-layout.py into JPEG files.

Usage: python3 scripts/ci/decode-shots.py <saved job log> <output folder>
(the log of the "emulator" job, e.g. from: gh api repos/OWNER/REPO/actions/jobs/ID/logs)
"""
import base64
import os
import re
import sys

log, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
parts: dict[str, list[str]] = {}
for line in open(log, encoding='utf-8', errors='replace'):
    m = re.search(r'SHOT (\S+) ([A-Za-z0-9+/=]+)\s*$', line)
    if m:
        parts.setdefault(m.group(1), []).append(m.group(2))
for name, chunks in parts.items():
    with open(os.path.join(out, f'{name}.jpg'), 'wb') as f:
        f.write(base64.b64decode(''.join(chunks)))
    print(name)
