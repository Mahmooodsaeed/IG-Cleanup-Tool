// Regenerates the README screenshots. Every account in them is made up, and Instagram is a stand-in page.
//
//   npm install
//   npm run screenshots                    every screenshot
//   npm run screenshots -- hero-dark       only the ones named
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'docs', 'screenshots');
const toolUrl = 'file://' + path.join(root, 'index.html');
const NOW = new Date('2026-12-23T10:12:00');

/* ---------- Made-up accounts ---------- */
const A = 'sunny pixel quiet urban marble velvet copper lunar misty retro golden tiny brave hidden slow bright paper silver wild cosmic'.split(' ');
const B = 'parrot kitchen harbor sketches lantern gardens cyclist frames bakery comet pottery trails cassette orchard atlas teapot lighthouse doodles meadow notebook'.split(' ');
const JOIN = ['.', '_', '.the.', ''];
const names = Array.from({ length: 1600 }, (_, i) => A[(i * 7) % 20] + JOIN[Math.floor(i / 400)] + B[(i * 3 + Math.floor(i / 20)) % 20]);
const file = (name, users, from) => ({ name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(users.map((u, i) => ({ string_list_data: [{ value: u, timestamp: from + i * 260000 }] })))) });
const FILES = [
  file('following.json', names.slice(0, 940), 1420000000),
  file('followers_1.json', names.slice(520, 1290), 1430000000),
  file('pending_follow_requests.json', names.slice(1290, 1600), 1460000000)
];

/* ---------- Taking a picture ---------- */
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
const only = process.argv.slice(2);
await mkdir(outDir, { recursive: true });
async function save(page, name){
  await page.mouse.move(0, 0); // no hover styles
  await page.waitForTimeout(500); // let animations finish
  const cdp = await page.context().newCDPSession(page);
  const { width, height } = page.viewportSize();
  const at = await page.evaluate(() => ({ x: scrollX, y: scrollY, dpr: devicePixelRatio }));
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'webp', quality: 86, clip: { x: at.x, y: at.y, width, height, scale: at.dpr } });
  await writeFile(path.join(outDir, name + '.webp'), Buffer.from(data, 'base64'));
  console.log('saved docs/screenshots/' + name + '.webp');
}
const DESK = { viewport: { width: 1200, height: 750 }, deviceScaleFactor: 2 };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

// The tool page. act gets the page once the made-up lists are open (or right away with empty: true).
async function scene(name, { device = DESK, dark = false, empty = false, act = async () => {}, to = null }){
  if (only.length && !only.includes(name)) return;
  const context = await browser.newContext({ ...device, colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce', locale: 'en-US' });
  const page = await context.newPage();
  await page.clock.setFixedTime(NOW);
  await page.goto(toolUrl);
  if (!empty){
    await page.setInputFiles('#fileIn', FILES);
    await page.waitForSelector('#rows .row');
    await page.close(); // open it again, like someone coming back
    return finish(await context.newPage());
  }
  return finish(page);
  async function finish(p){
    await p.clock.setFixedTime(NOW);
    await p.goto(toolUrl);
    await act(p);
    if (to) await p.evaluate(id => document.getElementById(id).scrollIntoView({ block: 'start', behavior: 'instant' }), to);
    if (to && !/^step/.test(to)) await p.evaluate(() => scrollBy(0, -76)); // clear the sticky header
    await p.waitForTimeout(400);
    await save(p, name);
    await context.close();
  }
}

/* ---------- The box on Instagram ---------- */
const PENDING = names.slice(1290, 1600), GONE = [names[3], PENDING[2]]; // GONE: already unfollowed
const profile = u => `<!doctype html><main><header><h2>${u}</h2><button id="b">${GONE.includes(u) ? 'Follow' : PENDING.includes(u) ? 'Requested' : 'Following'}</button></header></main><script>
  b.onclick = () => { const d = document.createElement('div'); d.setAttribute('role', 'dialog'); d.innerHTML = '<button>Unfollow</button>'; document.body.append(d); d.firstChild.onclick = () => { d.remove(); b.textContent = 'Follow'; }; };</script>`;
// A neutral stand-in for the page behind the box, and for the small window attached to it
const backdrop = dark => `<!doctype html><html><head><style>
  :root{--bg:${dark ? '#0c0f14' : '#fafafb'};--a:${dark ? '#171b22' : '#eeeef2'};--b:${dark ? '#20252e' : '#e2e2e9'};--ink:${dark ? '#f2f3f5' : '#16171b'};--mute:${dark ? '#9aa0ac' : '#6b6f7a'}}
  body{margin:0;height:100vh;overflow:hidden;background:var(--bg);color:var(--ink);font:15px/1.45 system-ui,sans-serif} .s{position:absolute;border-radius:12px;background:var(--a)}
  #win{position:fixed;display:none;box-sizing:border-box;width:480px;border:1px solid var(--b);border-radius:12px;overflow:hidden;background:var(--bg);box-shadow:0 16px 60px rgba(0,0,0,.35)}
  #bar{display:flex;align-items:center;gap:7px;height:44px;padding:0 14px;background:var(--a);color:var(--mute);font-size:13px} #bar i{width:11px;height:11px;border-radius:50%;background:var(--b)} #bar span{margin-left:8px}
  #who{display:flex;gap:20px;align-items:center;padding:34px 28px 20px} #av{width:84px;height:84px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:32px;font-weight:700;background:linear-gradient(135deg,#8b7dff,#5443e8)}
  .l{height:12px;border-radius:6px;background:var(--a);margin-top:9px} #btn{margin:0 28px;padding:10px;border-radius:9px;text-align:center;font-weight:600;background:#4b5bff;color:#fff} #grid{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:26px 28px} #grid b{aspect-ratio:1;background:var(--a);border-radius:4px}
  </style></head><body>
  ${[0, 1, 2, 3, 4, 5].map(i => `<div class="s" style="left:28px;top:${40 + i * 58}px;width:${[120, 84, 104, 92, 110, 78][i]}px;height:18px"></div>`).join('')}
  ${[0, 1, 2].map(i => `<div class="s" style="left:${190 + i * 340}px;top:40px;width:320px;height:380px"></div><div class="s" style="left:${190 + i * 340}px;top:440px;width:320px;height:380px"></div>`).join('')}
  <div id="win"><div id="bar"><i></i><i></i><i></i><span></span></div><div id="who"><div id="av"></div><div><b id="nm" style="font-size:19px"></b><div class="l" style="width:190px"></div><div class="l" style="width:130px"></div></div></div><div id="btn">Follow</div><div id="grid">${'<b></b>'.repeat(9)}</div></div>
  </body></html>`;
async function box(name, { dark, accounts, until, attach }){
  if (only.length && !only.includes(name)) return;
  const context = await browser.newContext({ ...DESK, colorScheme: dark ? 'dark' : 'light', locale: 'en-US' });
  await context.clock.install({ time: NOW });
  await context.route('https://www.instagram.com/**', r => {
    const u = new URL(r.request().url()).pathname.split('/')[1];
    r.fulfill({ contentType: 'text/html', body: u ? profile(u) : backdrop(dark) });
  });
  const tool = await context.newPage();
  await tool.goto(toolUrl);
  await tool.setInputFiles('#fileIn', FILES);
  await tool.click('#pickNext');
  const script = await tool.inputValue('#scriptView'); // the real script, with fewer accounts
  await tool.close();
  const page = await context.newPage();
  await page.goto('https://www.instagram.com/');
  page.evaluate(`Math.random = () => .4; ${script.slice(0, script.lastIndexOf('(['))}(${JSON.stringify(accounts)}, 20, 40, 50);`).catch(() => {});
  await page.click('#igc-start');
  // Play the run at high speed until it gets to the moment we want
  for (let i = 0; i < 4000 && !(await until(page)); i++) await context.clock.runFor(500);
  if (!attach) await page.evaluate(() => dispatchEvent(new Event('resize'))); // the small window has closed: centre the box
  else await page.evaluate(() => {
    const root = document.getElementById('igc-panel').shadowRoot, at = root.querySelector('.box').getBoundingClientRect(), u = root.querySelector('#igc-log a').textContent.slice(1), w = document.getElementById('win');
    Object.assign(w.style, { display: 'block', left: at.right + 4 + 'px', top: at.top + 'px', height: at.height + 'px' });
    w.querySelector('#bar span').textContent = 'instagram.com/' + u; w.querySelector('#nm').textContent = u; w.querySelector('#av').textContent = u[0].toUpperCase();
  });
  await context.clock.runFor(400);
  await save(page, name);
  await context.close();
}
const rows = page => page.locator('#igc-log li').count();

const pick = page => page.click('#pickNext');
const hideToast = page => page.evaluate(() => document.getElementById('toast').classList.remove('show'));
const batch = names.slice(0, 50);
await Promise.all([
  scene('hero-dark', { dark: true, act: async p => { await pick(p); await hideToast(p); }, to: 'step3' }),
  scene('start-light', { empty: true }),
  scene('returning-dark', { dark: true }),
  scene('pending-light', { act: p => p.click('[data-t=pending]'), to: 'step3' }),
  scene('undo-dark', { dark: true, act: p => p.locator('.keep-btn').nth(1).click(), to: 'tabs' }),
  scene('script-light', { act: async p => { await pick(p); await hideToast(p); }, to: 'step4' }),
  box('box-running-dark', { dark: true, attach: true, accounts: batch, until: async p => await rows(p) >= 7 && /in 2\ds/.test(await p.innerText('#igc-status')) }),
  box('box-finished-light', { dark: false, accounts: PENDING.slice(0, 8), until: p => p.isVisible('#igc-copy') })
]);
await Promise.all([
  scene('mobile-start', { device: PHONE, empty: true }),
  scene('mobile-lists', { device: PHONE, dark: true }),
  scene('mobile-selected', { device: PHONE, act: async p => { await pick(p); await hideToast(p); await p.evaluate(() => { document.querySelector('.list').scrollIntoView({ behavior: 'instant' }); scrollBy(0, -140); }); } }),
  scene('mobile-pending', { device: PHONE, dark: true, act: p => p.click('[data-t=pending]'), to: 'tabs' })
]);
await browser.close();
