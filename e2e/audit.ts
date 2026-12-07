// In-page layout audit. Runs inside the browser (page.evaluate), so it must be self-contained.
export interface Issue {
  kind: 'h-overflow' | 'offscreen' | 'low-contrast' | 'clipped-text' | 'covered' | 'tiny-target' | 'under-nav' | 'modal-overflow' | 'modal-unreachable' | 'ios-input-zoom';
  what: string;
  detail: string;
}

export function auditLayout(opts: { minTarget: number }): Issue[] {
  const issues: Issue[] = [];
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const describe = (el: Element) => {
    const h = el as HTMLElement;
    const label = (h.getAttribute('aria-label') || h.innerText || h.getAttribute('alt') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    const cls = (h.className && typeof h.className === 'string' ? h.className : '').split(' ').slice(0, 4).join('.');
    return `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}${label ? ` "${label}"` : ''}`;
  };
  const visible = (el: Element) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
    return (el as HTMLElement).checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) ?? true;
  };
  const clipsX = (el: Element) => ['auto', 'scroll', 'hidden', 'clip'].includes(getComputedStyle(el).overflowX);
  const isAria = (el: Element) => el.closest('[aria-hidden="true"]') !== null;
  const dialogs = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter(visible);
  const scope: ParentNode = dialogs.length ? dialogs[dialogs.length - 1] : document;

  // 1. Horizontal scrolling of the page.
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  if (sw > vw + 1) issues.push({ kind: 'h-overflow', what: 'page', detail: `scrollWidth ${sw} > ${vw}` });

  // 2. Elements outside the viewport horizontally (ignoring intended horizontal scrollers).
  const reported = new Set<Element>();
  for (const el of document.body.querySelectorAll('*')) {
    if (!visible(el) || isAria(el) || el.closest('svg') && el.tagName !== 'svg') continue;
    const r = el.getBoundingClientRect();
    let clipper: Element | null = el.parentElement;
    while (clipper && clipper !== document.body && !clipsX(clipper)) clipper = clipper.parentElement;
    const bound = clipper && clipper !== document.body ? clipper.getBoundingClientRect() : { left: 0, right: vw };
    if (clipper && clipper !== document.body && (getComputedStyle(clipper).overflowX === 'auto' || getComputedStyle(clipper).overflowX === 'scroll')) continue;
    const left = Math.max(0, bound.left), right = Math.min(vw, bound.right);
    const out = r.right > right + 1.5 || r.left < left - 1.5;
    if (!out) continue;
    // Clipped by an ancestor on purpose (decorations): only count text and controls.
    const meaningful = el.matches('button, a, input, select, textarea, [role="button"], h1, h2, h3, p, li, label') || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
    if (!meaningful) continue;
    if ([...reported].some((p) => p.contains(el))) continue;
    reported.add(el);
    issues.push({ kind: 'offscreen', what: describe(el), detail: `x ${Math.round(r.left)}..${Math.round(r.right)} outside ${Math.round(left)}..${Math.round(right)}` });
  }

  // 3. Text cut off by a container that hides overflow without an ellipsis or line clamp.
  for (const el of scope.querySelectorAll('*')) {
    if (!visible(el) || isAria(el)) continue;
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim().length > 1);
    if (!hasText) continue;
    const cs = getComputedStyle(el);
    const h = el as HTMLElement;
    if (h.clientWidth <= 1 || h.clientHeight <= 1) continue; // visually hidden (sr-only) text
    const ellipsis = cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none' && cs.webkitLineClamp !== '';
    if (ellipsis) continue;
    const hidX = ['hidden', 'clip'].includes(cs.overflowX), hidY = ['hidden', 'clip'].includes(cs.overflowY);
    if ((hidX && h.scrollWidth > h.clientWidth + 1) || (hidY && h.scrollHeight > h.clientHeight + 2)) issues.push({ kind: 'clipped-text', what: describe(el), detail: `scroll ${h.scrollWidth}x${h.scrollHeight} > client ${h.clientWidth}x${h.clientHeight}` });
  }

  // 3b. Text contrast against its real background (solid colour or the first stop of a gradient).
  const parse = (c: string): number[] | null => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (m) {
      const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
    }
    const s = c.match(/color\(srgb ([^)]+)\)/);
    if (s) {
      const p = s[1].split(/[ /]+/).filter(Boolean).map(Number);
      return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1];
    }
    const o = c.match(/oklab\(([^)]+)\)/);
    if (o) {
      const [L, A, B, al] = o[1].split(/[ /]+/).filter(Boolean).map(Number);
      const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, k = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
      const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * k, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * k, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * k];
      const enc = (v: number) => 255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
      return [...lin.map(enc), al ?? 1];
    }
    return null;
  };
  const lum = ([r, g, b]: number[]) => {
    const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const bgOf = (el: Element): number[] | null => {
    const tr = el.getBoundingClientRect();
    for (let e: Element | null = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.backgroundImage.includes('gradient')) {
        // Colour of the gradient where the text sits (stops evenly spaced, direction from the CSS).
        const stops = (cs.backgroundImage.match(/(rgba?|color|oklab)\([^)]*\)/g) ?? []).map(parse).filter((c): c is number[] => !!c && c[3] > 0.5);
        if (stops.length) {
          const br = e.getBoundingClientRect();
          const fy = Math.min(1, Math.max(0, (tr.top + tr.height / 2 - br.top) / (br.height || 1)));
          const fx = Math.min(1, Math.max(0, (tr.left + tr.width / 2 - br.left) / (br.width || 1)));
          const g = cs.backgroundImage;
          const f = /to right/.test(g) && !/bottom|top/.test(g) ? fx : /to bottom right|135deg/.test(g) ? (fx + fy) / 2 : /to top/.test(g) ? 1 - fy : fy;
          const pos = f * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(pos)), k = pos - i;
          if (stops.length === 1) return stops[0];
          return [0, 1, 2].map((c) => stops[i][c] * (1 - k) + stops[i + 1][c] * k).concat(1);
        }
      }
      const c = parse(cs.backgroundColor);
      if (c && c[3] > 0.5) return c;
      if (e.tagName === 'IMG' || e.tagName === 'svg') return null;
    }
    return parse(getComputedStyle(document.body).backgroundColor);
  };
  for (const el of scope.querySelectorAll('*')) {
    if (!visible(el) || isAria(el) || el.closest('svg, [data-audit-skip-contrast]')) continue;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent!.trim()).join('');
    if (own.length < 2) continue;
    const cs = getComputedStyle(el);
    if ((el as HTMLButtonElement).disabled || el.closest('[aria-disabled="true"], :disabled')) continue;
    let op = 1;
    for (let e: Element | null = el; e; e = e.parentElement) op *= Number(getComputedStyle(e).opacity);
    if (op < 0.6) continue; // intentionally faded (done tasks, locked items)
    const fg = parse(cs.color);
    const bg = bgOf(el);
    if (!fg || !bg || fg[3] < 0.5) continue;
    const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    const ratio = (a + 0.05) / (b + 0.05);
    const large = parseFloat(cs.fontSize) >= 18.6 || (parseFloat(cs.fontSize) >= 14 && Number(cs.fontWeight) >= 600);
    if (ratio < (large ? 2.5 : 3)) issues.push({ kind: 'low-contrast', what: describe(el), detail: `${ratio.toFixed(2)}:1 (${cs.color} on rgb(${bg.slice(0, 3).join(',')}))` });
  }

  // 4. Controls: big enough, and not covered by something else at their centre.
  const nav = [...document.querySelectorAll('nav')].find((n) => getComputedStyle(n).position === 'fixed' && n.getBoundingClientRect().bottom >= vh - 2 && visible(n));
  for (const el of scope.querySelectorAll('button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [role="switch"], [role="tab"]')) {
    if (!visible(el) || isAria(el)) continue;
    if (['file', 'range'].includes((el as HTMLInputElement).type)) continue; // range: the thumb is the target
    const r = el.getBoundingClientRect();
    const tiny = r.width < opts.minTarget || r.height < opts.minTarget;
    if (tiny && !el.closest('[data-audit-allow-small]')) issues.push({ kind: 'tiny-target', what: describe(el), detail: `${Math.round(r.width)}x${Math.round(r.height)}` });
    const cx = Math.min(Math.max(r.left + r.width / 2, 0), vw - 1), cy = r.top + r.height / 2;
    if (cy < 0 || cy > vh - 1 || r.right < 0 || r.left > vw) continue;
    const hit = document.elementFromPoint(cx, cy);
    if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) {
      const insideNav = nav && nav.contains(el);
      if (nav && !insideNav && nav.contains(hit)) continue; // checked separately at the end of the page
      issues.push({ kind: 'covered', what: describe(el), detail: `covered by ${describe(hit)}` });
    }
  }

  // 4b. iOS Safari zooms the whole page in when a field with text under 16px gets focus, and it
  // stays zoomed (cut-off header, sideways scrolling). Phones and tablets only.
  if (vw < 1024) {
    for (const el of scope.querySelectorAll('input, textarea, select')) {
      const type = (el as HTMLInputElement).type;
      if (!visible(el) || ['checkbox', 'radio', 'range', 'file', 'hidden', 'button', 'submit', 'color'].includes(type)) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs < 16) issues.push({ kind: 'ios-input-zoom', what: describe(el), detail: `font-size ${fs}px < 16px` });
    }
  }

  // 5. Modals fit the screen, or scroll so every control can be reached.
  for (const d of dialogs) {
    const r = d.getBoundingClientRect();
    if (r.left < -1 || r.right > vw + 1 || r.top < -1 || r.bottom > vh + 1) {
      // Allowed only if the dialog itself (or an ancestor) scrolls vertically.
      let sc: Element | null = d;
      let scrolls = false;
      while (sc && sc !== document.documentElement) {
        const cs = getComputedStyle(sc);
        if (['auto', 'scroll'].includes(cs.overflowY) && (sc as HTMLElement).scrollHeight > (sc as HTMLElement).clientHeight) {
          scrolls = true;
          break;
        }
        sc = sc.parentElement;
      }
      if (!scrolls || r.left < -1 || r.right > vw + 1) issues.push({ kind: 'modal-overflow', what: describe(d), detail: `rect ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} in ${vw}x${vh}` });
    }
  }
  return issues;
}

/** Scrolls the page (and every vertical scroller) to the end and checks nothing interactive stays under the bottom navigation. */
export function auditBottom(): Issue[] {
  const issues: Issue[] = [];
  const vh = window.innerHeight;
  window.scrollTo(0, document.documentElement.scrollHeight);
  const nav = [...document.querySelectorAll('nav')].find((n) => getComputedStyle(n).position === 'fixed' && n.getBoundingClientRect().bottom >= vh - 2);
  if (!nav) return issues;
  const navTop = nav.getBoundingClientRect().top;
  for (const el of document.querySelectorAll('main button, main a[href], main input, main [role="button"]')) {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || nav.contains(el)) continue;
    if (r.bottom > navTop + 1 && r.top < vh) issues.push({ kind: 'under-nav', what: (el as HTMLElement).innerText?.trim().slice(0, 40) || el.tagName, detail: `bottom ${Math.round(r.bottom)} > nav top ${Math.round(navTop)}` });
  }
  return issues;
}
