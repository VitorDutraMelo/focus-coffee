// Renders docs/assets/readme/<locale>/banner.webp from scripts/readme/banner.html (needs `npm run build` first).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const find = (re) => fs.readdirSync(path.join(root, 'dist', 'assets')).find((f) => re.test(f));
const T = {
  'en-GB': { slogan: 'Your time. Your coffee. Your focus.', sub: 'A cosy focus timer that turns every minute of concentration into coins for your very own coffee shop.', pills: ['Focus timer', 'Tasks', 'Cosy café', 'Achievements', 'Web + Android'], tag: 'Free to use · Works offline · Your data stays on your device' },
  'pt-BR': { slogan: 'Seu tempo. Seu café. Seu foco.', sub: 'Um timer de foco aconchegante que transforma cada minuto de concentração em moedas para a sua própria cafeteria.', pills: ['Timer de foco', 'Tarefas', 'Cafeteria fofa', 'Conquistas', 'Web + Android'], tag: 'Grátis para usar · Funciona offline · Seus dados ficam no seu aparelho' },
};
(async () => {
  const tpl = fs.readFileSync(path.join(__dirname, 'banner.html'), 'utf8')
    .replace('FREDOKA700', find(/^fredoka-latin-700-normal.*\.woff2$/))
    .replace('FREDOKA600', find(/^fredoka-latin-600-normal.*\.woff2$/))
    .replace('NUNITO700', find(/^nunito-latin-700-normal.*\.woff2$/));
  const b = await chromium.launch();
  for (const [locale, t] of Object.entries(T)) {
    const html = tpl.replace('SLOGAN', t.slogan).replace('SUB', t.sub).replace('TAG', t.tag).replace(/LOCALE/g, locale)
      .replace('PILLS', t.pills.map((p) => `<span class="pill">${p}</span>`).join(''));
    const file = path.join(__dirname, `.banner-${locale}.html`);
    fs.writeFileSync(file, html);
    const p = await b.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 1.5 });
    await p.goto('file://' + file);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(root, 'docs', 'assets', 'readme', locale, 'banner.png') });
    await p.close();
    fs.unlinkSync(file);
  }
  await b.close();
})();
