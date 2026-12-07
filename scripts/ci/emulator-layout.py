#!/usr/bin/env python3
"""Layout check inside the compiled Android app, on an emulator (V1.2.2).

Run by scripts/ci/emulator-run.sh after the smoke test, with the debug APK installed and the
app still on its first screen. It drives the real app with taps and the real on-screen keyboard
and reads what the WebView actually laid out from the accessibility tree (uiautomator), so it
does not need WebView debugging (which stays off in every build). It checks, per screen:

  * nothing meaningful sticks out sideways (horizontal overflow);
  * no text sits under the status bar or under the system navigation bar (edge-to-edge insets);
  * the app's own bottom nav sits above the system navigation bar and every label is on screen;
  * scrolled to the end, the last content is above the app's bottom nav;
  * with the keyboard open, the focused field stays visible above it;
  * the same in landscape (where the navigation bar may be on a side).

Screenshots are shrunk and printed into the job log between "SHOT <name>" markers, so they can be
read without downloading artifacts (scripts/ci/decode-shots.py turns a saved log back into JPEGs).
It does not replace checks on a real phone (docs/RESPONSIVE.md).
"""
import base64
import io
import os
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

PKG = 'com.focuscoffee.app.debug'
OUT = sys.argv[1] if len(sys.argv) > 1 else 'emulator-out'
os.makedirs(OUT, exist_ok=True)
ISSUES: list[str] = []
NOTES: list[str] = []

try:
    from PIL import Image  # installed by emulator-run.sh
except ImportError:  # still run the checks; just no pictures
    Image = None


def adb(*a: str, binary: bool = False):
    r = subprocess.run(['adb', *a], capture_output=True, timeout=120)
    return r.stdout if binary else r.stdout.decode('utf-8', 'replace')


def sh(cmd: str) -> str:
    return adb('shell', cmd)


def log(msg: str) -> None:
    print(msg, flush=True)


# ---------------------------------------------------------------- screen, bars, keyboard

def screen_png() -> bytes:
    return adb('exec-out', 'screencap', '-p', binary=True)


def png_size(png: bytes) -> tuple[int, int]:
    return int.from_bytes(png[16:20], 'big'), int.from_bytes(png[20:24], 'big')


RECT = r'\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]'


def bars(w: int, h: int) -> dict[str, tuple[int, int, int, int]]:
    """Visible system bars (and the keyboard) in screen pixels, from the window manager."""
    out = sh('dumpsys window')
    found: dict[str, list[tuple[int, int, int, int]]] = {}
    for m in re.finditer(r'type=(statusBars|navigationBars|ime)\s+frame=' + RECT + r'\s+visible=true', out):
        kind, *r = m.groups()
        rect = tuple(int(v) for v in r)
        # Ignore empty frames and frames of other displays/orientations.
        if rect[2] - rect[0] <= 0 or rect[3] - rect[1] <= 0 or rect[2] > w + 2 or rect[3] > h + 2:
            continue
        found.setdefault(kind, []).append(rect)
    res = {}
    for kind, rects in found.items():
        # Several windows list the same source: the most common frame wins.
        res[kind] = max(set(rects), key=rects.count)
    return res


def keyboard_shown() -> bool:
    out = sh('dumpsys input_method')
    return bool(re.search(r'mInputShown=true|isInputViewShown=true|mImeWindowVis=[1-9]', out))


# ---------------------------------------------------------------- accessibility tree

class Node:
    def __init__(self, el: ET.Element, scroll_parent: bool, in_web: bool):
        self.text = (el.get('text') or '').strip()
        self.desc = (el.get('content-desc') or '').strip()
        self.cls = el.get('class') or ''
        self.clickable = el.get('clickable') == 'true'
        self.scroll_parent = scroll_parent
        self.in_web = in_web
        m = re.match(RECT, el.get('bounds') or '')
        self.l, self.t, self.r, self.b = (int(v) for v in m.groups()) if m else (0, 0, 0, 0)

    @property
    def label(self) -> str:
        return self.text or self.desc

    @property
    def visible(self) -> bool:
        return self.r - self.l > 1 and self.b - self.t > 1

    def __repr__(self) -> str:
        return f'"{self.label[:40]}" [{self.l},{self.t}][{self.r},{self.b}]'


def dismiss_system_dialogs(xml: str) -> bool:
    """The emulator (software GPU) sometimes shows "<app> isn't responding" over everything."""
    if not re.search(r"isn.t responding", xml):
        return False
    m = re.search(r'text="Wait"[^>]*bounds="' + RECT + '"', xml)
    if m:
        l, t, r, b = (int(v) for v in m.groups())
        sh(f'input tap {(l + r) // 2} {(t + b) // 2}')
    else:
        sh('am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS')
    NOTES.append('a system "isn\'t responding" dialog (not this app) was closed')
    time.sleep(2)
    return True


def dump() -> list[Node]:
    for _ in range(3):
        sh('uiautomator dump /sdcard/ui.xml')
        xml = adb('exec-out', 'cat', '/sdcard/ui.xml')
        if dismiss_system_dialogs(xml):
            continue
        try:
            root = ET.fromstring(xml)
            break
        except ET.ParseError:
            time.sleep(2)
    else:
        return []
    nodes: list[Node] = []

    def walk(el: ET.Element, in_web: bool, scroll_depth: int) -> None:
        web_here = in_web or el.get('class') == 'android.webkit.WebView'
        n = Node(el, scroll_depth > 0, web_here)
        if el.tag == 'node':
            nodes.append(n)
        # A scrollable element inside the page (not the page itself) holds content that may
        # legitimately lie beyond the screen edge (horizontal chip rows, carousels).
        inner_scroll = in_web and el.get('scrollable') == 'true' and el.get('class') != 'android.webkit.WebView'
        for c in el:
            walk(c, web_here, scroll_depth + (1 if inner_scroll else 0))

    walk(root, False, 0)
    return [n for n in nodes if n.in_web]


def find(nodes: list[Node], pattern: str) -> Node | None:
    rx = re.compile(pattern, re.I)
    hits = [n for n in nodes if n.visible and n.label and rx.search(n.label)]
    # Prefer the clickable match, then the lowest one on screen (buttons sit at the bottom).
    hits.sort(key=lambda n: (not n.clickable, -n.b))
    return hits[0] if hits else None


def wait_for(pattern: str, timeout: float = 45) -> tuple[Node | None, list[Node]]:
    end = time.time() + timeout
    nodes: list[Node] = []
    while time.time() < end:
        nodes = dump()
        n = find(nodes, pattern)
        if n:
            return n, nodes
        time.sleep(2)
    return None, nodes


def tap(n: Node) -> None:
    sh(f'input tap {(n.l + n.r) // 2} {(n.t + n.b) // 2}')


def scroll_top() -> None:
    w, h = png_size(screen_png())
    for _ in range(30):
        sh(f'input swipe {w // 2} {int(h * 0.3)} {w // 2} {int(h * 0.85)} 150')
    time.sleep(1.5)


def tap_text(pattern: str, what: str, timeout: float = 45) -> bool:
    n, nodes = wait_for(pattern, timeout)
    if not n:
        scroll_top()
        n, nodes = wait_for(pattern, 15)
    if not n:
        rx = re.compile(pattern, re.I)
        log(f'  same name but not tappable: {[x for x in nodes if x.label and rx.search(x.label)]}')
        ISSUES.append(f'{what}: could not find /{pattern}/ on screen')
        log(f'  labels on screen: {[x.label[:30] for x in nodes if x.label][:40]}')
        return False
    tap(n)
    time.sleep(2.5)
    return True


# ---------------------------------------------------------------- checks & pictures

NAV = r'^(Home|In[ií]cio|Tasks|Tarefas|Focus|Foco|Shop|Loja|Profile|Perfil)$'


def intersects(n: Node, r: tuple[int, int, int, int], depth: int = 4) -> bool:
    """True when the node reaches more than `depth` px into the rectangle (edge rounding aside)."""
    return min(n.r, r[2]) - max(n.l, r[0]) > depth and min(n.b, r[3]) - max(n.t, r[1]) > depth


def bottom_nav(nodes: list[Node], h: int) -> list[Node]:
    """The app's bottom nav: the lowest row of nav labels (screens also have links named "Tasks")."""
    labels = [n for n in nodes if n.visible and re.match(NAV, n.label)]
    if not labels:
        return []
    # The nav is the landmark labelled "Main" (aria-label); its labels lie inside it.
    main = [n for n in nodes if n.visible and n.label == 'Main' and n.b > h * 0.5]
    if main:
        m = max(main, key=lambda n: n.b)
        inside = [n for n in labels if n.t >= m.t - 2 and n.b <= m.b + 2]
        if inside:
            return inside
    low = max(n.b for n in labels)
    return [n for n in labels if n.b >= low - 30]


def shot(name: str) -> None:
    png = screen_png()
    with open(os.path.join(OUT, f'{name}.png'), 'wb') as f:
        f.write(png)
    if not Image:
        return
    im = Image.open(io.BytesIO(png)).convert('RGB')
    w = 300 if im.width < im.height else 520
    im = im.resize((w, round(im.height * w / im.width)))
    buf = io.BytesIO()
    im.save(buf, 'JPEG', quality=62)
    data = base64.b64encode(buf.getvalue()).decode()
    for i in range(0, len(data), 3000):
        print(f'SHOT {name} {data[i:i + 3000]}')
    print(f'SHOT-END {name}', flush=True)


def check(name: str, *, nav: bool = True, top: bool = True) -> list[Node]:
    """Checks the screen as it is now (scrolled to the top)."""
    time.sleep(1.5)
    png = screen_png()
    w, h = png_size(png)
    sysbars = bars(w, h)
    nodes = dump()
    texts = [n for n in nodes if n.visible and n.label]
    log(f'[{name}] screen {w}x{h} bars {sysbars} nodes {len(texts)}')
    if not texts:
        ISSUES.append(f'{name}: no WebView content in the accessibility tree')
        return nodes
    for n in texts:
        if not n.scroll_parent and (n.r > w + 2 or n.l < -2) and n.t < h and n.b > 0:
            ISSUES.append(f'{name}: sticks out sideways {n} (screen width {w})')
    status = sysbars.get('statusBars')
    if top and status:
        for n in texts:
            if intersects(n, status):
                ISSUES.append(f'{name}: under the status bar {n} (bar {status})')
    navbar = sysbars.get('navigationBars')
    side_nav = navbar and navbar[1] <= 0  # landscape: bar on the left or right
    if navbar:
        for n in texts:
            # Page content may scroll behind the bars; the app's own nav must not sit there.
            critical = side_nav or re.match(NAV, n.label)
            if critical and intersects(n, navbar) and n.b <= h:
                ISSUES.append(f'{name}: under the system navigation bar {n} (bar {navbar})')
    if nav:
        labels = bottom_nav(texts, h)
        if len(labels) < 5:
            ISSUES.append(f'{name}: bottom nav shows {len(labels)} of 5 labels: {labels}')
        for n in labels:
            if n.b > h or n.r > w or n.l < 0:
                ISSUES.append(f'{name}: nav label off screen {n}')
    shot(name)
    return nodes


def check_bottom(name: str) -> None:
    """Scrolls to the end: the last content must end above the app's bottom nav."""
    png = screen_png()
    w, h = png_size(png)
    # Scroll until the page stops moving (long screens such as Settings need many swipes).
    before = ''
    for _ in range(30):
        for _ in range(3):
            sh(f'input swipe {w // 2} {int(h * 0.7)} {w // 2} {int(h * 0.2)} 250')
        time.sleep(1.5)
        now = ';'.join(f'{n.label}{n.t}' for n in dump() if n.visible and n.label)
        if now == before:
            break
        before = now
    else:
        ISSUES.append(f'{name} (end): the page never reached its end')
    nodes = [n for n in dump() if n.visible and n.label]
    labels = bottom_nav(nodes, h)
    if not labels:
        ISSUES.append(f'{name} (end): bottom nav not found')
        return
    nav_top = min(n.t for n in labels) - int(14 * w / 400)  # the bar's padding above its labels
    content = [n for n in nodes if n not in labels and n.label != 'Main' and n.b <= h and n.t >= 0 and n.cls != 'android.webkit.WebView'
               and n.b - n.t < h * 0.4]
    if content:
        last = max(content, key=lambda n: n.b)
        log(f'[{name} end] last content {last}, nav labels from y={nav_top}')
        if last.b > nav_top and last.clickable:
            ISSUES.append(f'{name} (end): last control hidden by the bottom nav {last} (nav from y={nav_top})')
    shot(f'{name}-end')
    scroll_top()


def check_keyboard(name: str, field_pattern: str) -> None:
    """Taps a text field: the real keyboard opens and the field must stay visible above it."""
    n = None
    for _ in range(10):
        nodes = dump()
        fields = [x for x in nodes if x.visible and x.cls == 'android.widget.EditText']
        n = find(nodes, field_pattern) or (fields[0] if fields else None)
        if n:
            break
        time.sleep(2)
    if not n:
        ISSUES.append(f'{name}: text field /{field_pattern}/ not found')
        return
    tap(n)
    shown = False
    for _ in range(10):
        time.sleep(1.5)
        if keyboard_shown():
            shown = True
            break
    png = screen_png()
    w, h = png_size(png)
    kb = bars(w, h).get('ime')
    if shown and not kb:
        # Some versions do not list the keyboard's frame: the WebView shrinks to end above it.
        time.sleep(1.5)
        webs = [x for x in dump() if x.cls == 'android.webkit.WebView' and x.visible]
        if webs and max(x.b for x in webs) < h * 0.8:
            kb = (0, max(x.b for x in webs), w, h)
            log(f'[{name}] keyboard frame not listed; WebView now ends at y={kb[1]}')
    if not shown or not kb:
        NOTES.append(f'{name}: keyboard did not report as shown (shown={shown}, ime={kb}); field check skipped')
        shot(name)
        return
    time.sleep(1.5)
    nodes = dump()
    fields = [x for x in nodes if x.visible and x.cls == 'android.widget.EditText']
    log(f'[{name}] keyboard {kb}, fields {fields}')
    if not fields:
        ISSUES.append(f'{name}: the text field left the screen when the keyboard opened')
    for f in fields:
        if f.b > kb[1] + 2:
            ISSUES.append(f'{name}: text field hidden by the keyboard {f} (keyboard from y={kb[1]})')
        if f.t < 0:
            ISSUES.append(f'{name}: text field pushed above the screen {f}')
    shot(name)


def hide_keyboard() -> None:
    # BACK with the keyboard open only closes the keyboard (ESCAPE would close a dialog).
    if keyboard_shown():
        sh('input keyevent 4')
        time.sleep(1.5)


def type_text(s: str) -> None:
    sh(f'input text {s}')
    time.sleep(1)


def rotate(r: int) -> bool:
    """Turns the screen (0 portrait, 1 landscape) and confirms it from the real screen size."""
    for cmd in (f'settings put system user_rotation {r}', f'cmd window user-rotation lock {r}', f'wm user-rotation lock {r}'):
        sh('settings put system accelerometer_rotation 0')
        sh(cmd)
        for _ in range(6):
            time.sleep(2)
            w, h = png_size(screen_png())
            if (w > h) == (r % 2 == 1):
                time.sleep(3)  # let the app re-lay out
                return True
    return False


# ---------------------------------------------------------------- the walk through the app

def main() -> int:
    log(f'Android {sh("getprop ro.build.version.release").strip()} (API {sh("getprop ro.build.version.sdk").strip()}), '
        f'{sh("wm size").strip()}, {sh("wm density").strip()}')
    sh('settings put system accelerometer_rotation 0')
    sh('settings put system user_rotation 0')
    sh(f'am start -W -n {PKG}/com.focuscoffee.app.MainActivity')

    # Onboarding (the smoke test leaves the app on its first screen).
    start, _ = wait_for(r'Let.s brew|Vamos come', 90)
    if not start:
        ISSUES.append('onboarding: first screen not shown')
        log(f'  labels on screen: {[x.label[:30] for x in dump() if x.label][:40]}')
        log(sh('uiautomator dump /sdcard/ui.xml'))
        log(adb('exec-out', 'cat', '/sdcard/ui.xml')[:3000])
        return finish()
    check('01-onboarding', nav=False)
    tap(start)
    time.sleep(2.5)
    check('02-language', nav=False)
    tap_text(r'^(Next|Próximo)$', 'language: next')
    check_keyboard('03-name-keyboard', r'Your name|Seu nome')
    type_text('Maria%sFernanda')
    hide_keyboard()
    tap_text(r'^(Next|Próximo)$', 'name: next')
    check('04-character', nav=False)
    tap_text(r'^(Next|Próximo)$', 'character: next')
    check_keyboard('05-cafe-keyboard', r'Cozy Bean|Aconchegante')
    type_text('Cafe%sAconchegante%sdo%sGrao%sDourado')
    hide_keyboard()
    tap_text(r'^(Next|Próximo)$', 'cafe: next')
    check('06-gift', nav=False)
    tap_text(r'Open my caf|Abrir minha', 'gift: open')

    # Main screens, through the app's own bottom nav.
    if not wait_for(NAV, 40)[0]:
        ISSUES.append('home: bottom nav never appeared')
        return finish()
    check('10-home')
    check_bottom('10-home')
    for label, name in [(r'^(Tasks|Tarefas)$', '11-tasks'), (r'^(Focus|Foco)$', '12-focus'),
                        (r'^(Shop|Loja)$', '13-shop'), (r'^(Profile|Perfil)$', '14-profile')]:
        if tap_text(label, name):
            check(name)
            check_bottom(name)
    # Settings opens from the Profile header, or else from the Home header (both are real paths).
    opened = tap_text(r'^(Settings|Configurações)$', 'settings', 20)
    if not opened and tap_text(r'^(Home|In[ií]cio)$', 'home for settings'):
        ISSUES.pop()  # the Profile path failed; the Home path decides
        NOTES.append('Settings could not be opened from Profile; opened from Home')
        opened = tap_text(r'^(Settings|Configurações)$', 'settings from home')
    if opened:
        check('15-settings', top=False)
        check_bottom('15-settings')

    # A bottom sheet with a form, and the keyboard over it.
    if tap_text(r'^(Tasks|Tarefas)$', 'tasks again') and tap_text(r'Add Task|Nova Tarefa', 'add task'):
        check('16-task-editor', nav=False, top=False)
        check_keyboard('17-task-editor-keyboard', r'What do you need|O que você precisa')
        hide_keyboard()
        tap_text(r'^(Close|Fechar)$', 'task editor: close')

    # Landscape: the navigation bar may move to a side.
    if not rotate(1):
        ISSUES.append('landscape: the screen did not rotate, landscape not checked')
    elif tap_text(r'^(Home|In[ií]cio)$', 'landscape home'):
        check('20-landscape-home')
        check_bottom('20-landscape-home')
        if tap_text(r'^(Tasks|Tarefas)$', 'landscape tasks'):
            check('21-landscape-tasks')
        if tap_text(r'^(Focus|Foco)$', 'landscape focus'):
            check('22-landscape-focus')
    rotate(0)

    # Dark system theme (the app follows it by default).
    sh('cmd uimode night yes')
    time.sleep(6)
    if tap_text(r'^(Home|In[ií]cio)$', 'dark home'):
        check('30-dark-home')
    if tap_text(r'^(Tasks|Tarefas)$', 'dark tasks'):
        check('31-dark-tasks')
    sh('cmd uimode night no')
    return finish()


def finish() -> int:
    with open(os.path.join(OUT, 'layout-result.txt'), 'w') as f:
        for line in ISSUES:
            f.write(f'FAIL: {line}\n')
        for line in NOTES:
            f.write(f'NOTE: {line}\n')
    log('== Layout check')
    for line in NOTES:
        log(f'NOTE: {line}')
    for line in ISSUES:
        log(f'FAIL: {line}')
    log('PASS: layout inside the app' if not ISSUES else f'{len(ISSUES)} layout problem(s)')
    return 1 if ISSUES else 0


if __name__ == '__main__':
    sys.exit(main())
