#!/usr/bin/env bash
# Regenerates every README image from the real app (docs/assets/readme/).
# Needs Playwright's Chromium, ffmpeg and Python Pillow. Run from the repository root.
set -euo pipefail
npm run build
npx vite preview --port 4173 --strictPort >/dev/null 2>&1 & PREVIEW=$!
trap 'kill $PREVIEW 2>/dev/null || true' EXIT
until curl -s localhost:4173 >/dev/null; do sleep 1; done
node scripts/readme-media.cjs            # screens, themed cafés, GIF frames (sample data only)
for l in en-GB pt-BR; do                  # demo GIFs (first two frames are page transitions)
  rm -f .readme-frames/$l/0000.png .readme-frames/$l/0001.png
  ffmpeg -loglevel error -y -framerate 7 -pattern_type glob -i ".readme-frames/$l/*.png" \
    -vf "scale=300:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" \
    -loop 0 docs/assets/readme/$l/demo.gif
done
rm -rf .readme-frames
python3 - <<'PY'
from PIL import Image
import glob, os
for f in glob.glob('docs/assets/readme/*/*.png'):
    im = Image.open(f).convert('RGB')
    w = 1000 if '/cafes/' in f else 540
    im.resize((w, int(im.height * w / im.width)), Image.LANCZOS).save(f[:-4] + '.webp', 'WEBP', quality=86, method=6)
    os.remove(f)
PY
node scripts/readme/render-banner.cjs    # banners use the WebP screens above
python3 - <<'PY'
from PIL import Image
import glob, os
for f in glob.glob('docs/assets/readme/*/banner.png'):
    Image.open(f).convert('RGB').save(f[:-4] + '.webp', 'WEBP', quality=88, method=6); os.remove(f)
Image.open('public/icons/icon-512.png').resize((240, 240), Image.LANCZOS).save('docs/assets/readme/logo.png', optimize=True)
PY
echo "README assets ready in docs/assets/readme/"
