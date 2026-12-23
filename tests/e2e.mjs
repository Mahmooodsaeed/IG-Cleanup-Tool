// End-to-end test: loads the sample export into the tool, copies the cleanup script,
// and runs it against a mock Instagram site (no real Instagram involved).
//
//   npm install
//   npm test
//
// To use the Chrome you already have instead of Playwright's own browser:
//   PLAYWRIGHT_CHANNEL=chrome npm test
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import { deflateRawSync, crc32 } from 'node:zlib';
import { writeFileSync, mkdtempSync } from 'node:fs';
import os from 'node:os';

// Minimal ZIP writer (deflate), so the test can build a realistic Instagram export. A third value of true damages that file.
function makeZip(files){
  const locals = [], centrals = []; let offset = 0;
  for (const [name, text, damaged] of files){
    const raw = Buffer.from(text), data = deflateRawSync(raw).map(b => damaged ? b ^ 0xff : b), nameBuf = Buffer.from(name), crc = crc32(raw);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(raw.length, 22); lh.writeUInt16LE(nameBuf.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(8, 10);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(raw.length, 24); ch.writeUInt16LE(nameBuf.length, 28); ch.writeUInt32LE(offset, 42);
    locals.push(lh, nameBuf, data); centrals.push(ch, nameBuf); offset += 30 + nameBuf.length + data.length;
  }
  const cd = Buffer.concat(centrals), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const toolUrl = 'file://' + path.join(root, 'index.html');
const sample = f => path.join(root, 'sample-data', f);

// How each mock profile behaves. Anything not listed starts as "Requested".
//   state: its button · suggested: a suggested account's button · bio · slow: ms until its button shows
//   gone: the profile doesn't exist · blocked: Instagram shows its warning instead of unfollowing
const PROFILES = {
  'private.chef': { state: 'Following' },
  'hidden.trails': { state: 'Follow' },
  'has.suggestion': { state: 'Following', suggested: 'Following' },
  'left.already': { state: 'Follow', suggested: 'Following' },
  'funny.bio': { state: 'Following', bio: 'Try Again Later! User not found' },
  'slow.page': { state: 'Following', slow: 6000 },
  'deleted.user': { gone: true },
  'gets.blocked': { state: 'Following', blocked: true },
  'other.language.1': { state: 'Siguiendo', suggested: 'Seguir' },
  'other.language.2': { state: 'Siguiendo', suggested: 'Seguir' },
  'other.language.3': { state: 'Siguiendo', suggested: 'Seguir' }
};

const profile = (u, { state = 'Requested', suggested = 'Follow', bio = '', slow = 500, gone, blocked } = {}) => gone
  ? `<!doctype html><html><body><main><h2>Sorry, this page isn't available.</h2></main></body></html>`
  : `<!doctype html><html><body><main>
<header><h2>${u}</h2><div id="b"></div></header>
<p>${bio}</p>
<section><div role="button" onclick="localStorage.wrongClick = '${u}'">${suggested}</div> (suggested account)</section>
</main><script>
  const b = document.getElementById('b');
  function dialog(html){
    const d = document.createElement('div'); d.setAttribute('role', 'dialog'); d.innerHTML = html;
    document.body.appendChild(d); return d;
  }
  function set(t){
    b.innerHTML = '<button><div><div>' + t + '</div></div></button>';
    b.firstChild.onclick = () => {
      if (t === 'Follow') return;
      const d = dialog(t === 'Requested'
        ? '<div>Unfollow @${u}?</div><button>Unfollow</button><button>Cancel</button>'
        : '<div role="button"><span>Mute</span></div><div role="button"><div><span>Unfollow</span></div></div>');
      d.querySelectorAll('button,[role=button]').forEach(x => x.onclick = () => {
        d.remove();
        if (x.innerText.trim() !== 'Unfollow') return;
        if (${!!blocked}) dialog('<h3>Try Again Later</h3><p>We restrict certain activity to protect our community.</p>');
        else setTimeout(() => set('Follow'), 300);
      });
    };
  }
  setTimeout(() => set(${JSON.stringify(state)}), ${slow});
</script></body></html>`;

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
// Instagram in dark mode, with styles that would make the box's text white if they could reach it
const HOME = '<!doctype html><html><head><style>:root{color-scheme:dark} body{background:#0c1014;color:#fff} textarea,button,a,p,div,span{color:#fff !important;background:#fff !important}</style></head><body>home</body></html>';
// A browser profile where instagram.com is the mock site
async function mockInstagram(){
  const c = await browser.newContext();
  await c.route('https://www.instagram.com/**', r => {
    const u = new URL(r.request().url()).pathname.split('/')[1];
    r.fulfill({ contentType: 'text/html', body: u ? profile(u, PROFILES[u]) : HOME });
  });
  return c;
}
const ctx = await mockInstagram();

// 1. Tool: load sample data, pick 3 pending requests, copy the script
const tool = await ctx.newPage();
tool.setDefaultTimeout(8000);
const toolErrors = [];
tool.on('pageerror', e => toolErrors.push(e.message));
tool.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) toolErrors.push('network request: ' + r.url()); });
await tool.goto(toolUrl);
const folded = () => tool.evaluate(() => ['step1', 'step2'].map(id => document.getElementById(id).classList.contains('folded')));
const marks = () => tool.evaluate(() => ['igc_keep', 'igc_done'].map(k => JSON.parse(localStorage.getItem(k) || '[]')));
assert.deepEqual(await folded(), [false, false], 'a first visit shows every step');
assert.ok(await tool.isHidden('#fold1') && await tool.isHidden('#fold2'));
await tool.setInputFiles('#fileIn', ['followers_1.json', 'following.json', 'pending_follow_requests.json'].map(sample));
await tool.waitForFunction(() => /Pending/.test(document.querySelector('#loadedBar')?.innerText || ''));
const loaded = await tool.innerText('#loadedBar');
assert.match(loaded, /14\s+Following/);
assert.match(loaded, /12\s+Followers/);
assert.match(loaded, /8\s+Pending/);
assert.deepEqual(await folded(), [true, true], 'finished steps shrink');
assert.match(await tool.innerText('#loadedNote'), /^14 Following · 12 Followers · 8 Pending Requests · Opened /);

// Coming back: the lists are near the top, and the finished steps can be opened again
await tool.reload();
assert.deepEqual(await folded(), [true, true]);
assert.ok((await tool.locator('#step3').boundingBox()).y < 420, 'the lists are on the first screen');
await tool.click('#fold2');
assert.deepEqual(await folded(), [true, false]);
assert.ok(await tool.isVisible('#clearData'));
await tool.click('#fold2');

// Undo, and taking back a single mark later
await tool.click('[data-k="sunny.days"]');
assert.match(await tool.innerText('#toastMsg'), /^@sunny\.days kept$/);
assert.deepEqual(await marks(), [['sunny.days'], []]);
await tool.click('#toastUndo');
assert.deepEqual(await marks(), [[], []]);
await tool.click('#pickNext');
const before = await tool.innerText('#selCount');
// The bar with the count and "Next" stays on screen while the list is longer than the window
await tool.setViewportSize({ width: 1280, height: 480 });
await tool.evaluate(() => document.getElementById('step3').scrollIntoView());
const bar = await tool.locator('#selbar').boundingBox();
assert.ok(bar.y > 0 && bar.y + bar.height <= 480, 'the selection bar is in view');
await tool.setViewportSize({ width: 1280, height: 720 });
await tool.click('#doneSel');
assert.equal((await marks())[1].length, parseInt(before, 10));
await tool.click('#toastUndo');
assert.deepEqual(await marks(), [[], []]);
assert.equal(await tool.innerText('#selCount'), before, 'the selection comes back too');
await tool.click('#doneSel');
await tool.uncheck('#hideDone');
await tool.click('[data-d="sunny.days"]');
assert.ok(!(await marks())[1].includes('sunny.days'), 'one Done mark removed');
tool.once('dialog', d => d.accept());
await tool.click('#resetMarks');
assert.deepEqual(await marks(), [[], []]);
await tool.check('#hideDone');

// The keyboard keeps its place when the list is redrawn
const focused = () => tool.evaluate(() => [...document.activeElement.attributes].filter(a => a.name.startsWith('data-')).map(a => a.name + '=' + a.value).join());
const order = await tool.locator('[data-k]').evaluateAll(l => l.map(b => b.dataset.k));
await tool.focus(`[data-u="${order[1]}"]`); await tool.keyboard.press('Space');
assert.equal(await focused(), 'data-u=' + order[1], 'ticking an account');
await tool.focus(`[data-k="${order[1]}"]`); await tool.keyboard.press('Enter');
assert.equal(await focused(), 'data-k=' + order[2], 'keeping one moves on to the next');
await tool.click('#toastUndo');
await tool.focus('[data-t=following]'); await tool.keyboard.press('Enter');
assert.equal(await focused(), 'data-t=following', 'changing list');

await tool.click('[data-t=pending]');
await tool.click('#pickNext');
assert.equal(await tool.innerText('#selCount'), '8 Selected');
await tool.fill('#lim', '3'); // step 4 unlocks once something is selected
await tool.click('#pickNext');
assert.equal(await tool.innerText('#selCount'), '3 Selected');
await tool.evaluate(() => { navigator.clipboard.writeText = async t => { window.__clip = t; }; });
assert.ok(await tool.isHidden('#scriptView'), 'the script preview starts closed');
await tool.click('#copyScript');
let script = await tool.evaluate(() => window.__clip);
assert.ok(script && script.includes('igRunner'), 'script was copied');
script = script.replace(/, \d+, \d+, 3\);\s*$/, ', 1, 1, 3);'); // no waiting in tests

// 2. "Instagram": paste the script, click Start
const ig = await ctx.newPage();
await ig.goto('https://www.instagram.com/');
ig.evaluate(script);
await ig.waitForSelector('#igc-start');
assert.match(await ig.innerText('#igc-status'), /^3 accounts ready to remove/);
assert.ok(await ig.isHidden('#igc-stop'), 'nothing to stop yet');
assert.ok((await ig.locator('#igc-panel svg.bot').boundingBox()).width > 20, 'the robot is in the box');
// The box opens in the middle, and can be moved and resized without leaving the page
const box = async () => { const b = await ig.locator('#igc-panel .box').boundingBox(); return { ...b, right: b.x + b.width, bottom: b.y + b.height }; };
const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 2, `${what}: ${a} should be about ${b}`);
const drag = async (from, dx, dy) => {
  const g = await ig.locator(from).boundingBox(), x = g.x + g.width / 2, y = g.y + g.height / 2;
  await ig.mouse.move(x, y); await ig.mouse.down(); await ig.mouse.move(x + dx, y + dy, { steps: 4 }); await ig.mouse.up();
};
const resizeWindow = async size => { await ig.setViewportSize(size); await ig.waitForTimeout(250); }; // the page hears about it a moment later
const centred = async size => { const b = await box(); near(b.x + b.width / 2, size.width / 2, 'centre x'); near(b.y + b.height / 2, size.height / 2, 'centre y'); };
await centred({ width: 1280, height: 720 });
await resizeWindow({ width: 1200, height: 700 });
await centred({ width: 1200, height: 700 });
await ig.click('#igc-start');
await ig.waitForSelector('#igc-stop');
near((await box()).x, (1200 - 480 - 4 - 480) / 2, 'the box and the small window next to it are centred together');
let was = await box(), now;
await drag('[data-dir=se]', 100, -80); now = await box();
near(now.width, was.width + 100, 'wider'); near(now.height, was.height - 80, 'shorter'); near(now.x, was.x, 'left edge stays'); near(now.y, was.y, 'top edge stays');
was = now; await drag('[data-dir=w]', -60, 0); now = await box();
near(now.width, was.width + 60, 'wider to the left'); near(now.right, was.right, 'right edge stays'); near(now.height, was.height, 'same height');
was = now; await drag('.top b', -40, 30); now = await box();
near(now.x, was.x - 40, 'moved left'); near(now.y, was.y + 30, 'moved down'); near(now.width, was.width, 'same width');
await drag('.top b', 5000, 5000); now = await box();
assert.ok(now.right <= 1200 && now.bottom <= 700, 'stays on the page when moved');
await drag('[data-dir=nw]', 5000, 5000); now = await box();
assert.ok(now.width >= 300 && now.height >= 200, 'never gets too small to use');
await drag('[data-dir=nw]', -5000, -5000); now = await box();
assert.ok(now.x >= 0 && now.y >= 0 && now.right <= 1200 && now.bottom <= 700, 'stays on the page when resized');
await resizeWindow({ width: 500, height: 420 }); now = await box();
assert.ok(now.x >= 0 && now.y >= 0 && now.right <= 500 && now.bottom <= 420, 'stays on the page when the window shrinks');
assert.ok(await ig.isHidden('#igc-start'), 'Start makes way for Stop');
await ig.waitForSelector('#igc-copy', { timeout: 60000 });
const finished = (await ig.inputValue('#igc-done')).split('\n').filter(Boolean);
assert.deepEqual(finished, ['old.friend.2016', 'private.chef', 'hidden.trails']);
assert.equal(await ig.innerText('#igc-state'), 'Finished');
assert.equal(await ig.innerText('#igc-counts'), '2 Removed · 1 Already Gone');
assert.equal(await ig.innerText('#igc-left'), '3 of 3');
// The activity list says what happened to each account, newest first
const activity = await ig.locator('#igc-log li').evaluateAll(l => l.map(li => li.querySelector('a').textContent + ' ' + li.querySelector('span').textContent));
assert.deepEqual(activity, ["@hidden.trails You already don't follow it", '@private.chef Unfollowed', '@old.friend.2016 Request cancelled']);
// Instagram's styles can't make the text unreadable
const contrast = await ig.locator('#igc-done, #igc-status, #igc-hint, #igc-copy, #igc-log a, #igc-log span').evaluateAll(els => els.map(el => {
  const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  let bgEl = el; while (/, 0\)$/.test(getComputedStyle(bgEl).backgroundColor)) bgEl = bgEl.parentElement;
  const [a, b] = [lum(getComputedStyle(el).color), lum(getComputedStyle(bgEl).backgroundColor)].sort((x, y) => y - x);
  return (a + .05) / (b + .05);
}));
assert.ok(Math.min(...contrast) >= 4.5, 'text is readable: ' + contrast.map(c => c.toFixed(1)));
// Copy list, both ways of copying
await ig.evaluate(() => { navigator.clipboard.writeText = async t => { window.__clip = t; }; });
await ig.click('#igc-copy');
await ig.waitForFunction(() => window.__clip);
assert.equal(await ig.evaluate(() => window.__clip), finished.join('\n'));
await ig.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error('not allowed'); }; document.addEventListener('copy', () => { window.__copied = document.getElementById('igc-panel').shadowRoot.activeElement?.id; }); });
await ig.click('#igc-copy');
await ig.waitForFunction(() => window.__copied === 'igc-done');
await ig.click('#igc-close');
assert.equal(await ig.locator('#igc-panel').count(), 0);

// 3. Tool: paste the finished list back. Repeats and stray words must not be saved as usernames.
await tool.fill('#doneIn', 'Finished: 3 removed. Copy the list below\n@Private.Chef\n' + finished.join('\n'));
await tool.click('#applyDone');
assert.match(await tool.innerText('#toast'), /^3 marked as done/);
assert.deepEqual(await tool.evaluate(() => JSON.parse(localStorage.getItem('igc_done')).sort()), [...finished].sort());
assert.match(await tool.innerText('#tabs'), /Pending Requests\s*5/);
await tool.click('#toastUndo');
assert.deepEqual((await marks())[1], []);
assert.match(await tool.inputValue('#doneIn'), /private\.chef/, 'the pasted text comes back');
await tool.click('#applyDone');
assert.equal((await marks())[1].length, 3);

// "Select all" leaves out accounts that are done, even when they're shown
await tool.uncheck('#hideDone');
await tool.check('#selAllBox');
assert.equal(await tool.innerText('#selCount'), '5 Selected');
await tool.uncheck('#selAllBox');
await tool.check('[data-u="private.chef"]');
assert.match(await tool.innerText('#runSummary'), /already marked as done/);
await tool.check('#hideDone');

// 4. Sample data must not touch the user's real Keep/Done marks, lists or settings
await tool.evaluate(() => localStorage.setItem('igc_keep', JSON.stringify(['real.friend'])));
await tool.reload();
await tool.click('#fold2'); // "Change file"
await tool.click('#demoBtn');
await tool.click('.keep-btn');
assert.equal(await tool.evaluate(() => localStorage.getItem('igc_keep')), '["real.friend"]', 'demo left real marks alone');
await tool.click('#fold2'); // "Close sample data"
await tool.evaluate(() => document.querySelector('#toastUndo').click()); // too late: it must not carry made-up marks over
assert.equal(await tool.evaluate(() => localStorage.getItem('igc_keep')), '["real.friend"]');
await tool.click('#fold2'); await tool.click('#demoBtn'); // and back in
await tool.click('#pickNext');
await tool.fill('#lim', '99');
await tool.check('input[value=fast]', { force: true });
assert.deepEqual(await tool.evaluate(() => [localStorage.getItem('igc_lim'), localStorage.getItem('igc_speed')]), ['3', null], 'demo left real settings alone');
await tool.click('#fold2'); // "Close sample data" brings the real lists and settings back
await tool.waitForFunction(() => /Restored/.test(document.querySelector('#loadReport')?.innerText || ''));
assert.equal(await tool.inputValue('#lim'), '3');
assert.ok(await tool.isChecked('input[value=balanced]'));
// Opening one real file while the sample data is showing adds to the real lists, not the made-up ones
await tool.click('#fold2'); await tool.click('#demoBtn');
await tool.setInputFiles('#fileIn', { name: 'following.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ relationships_following: [{ title: 'only.one', string_list_data: [{ timestamp: 1 }] }] })) });
await tool.waitForFunction(() => /^1 Following · 12 Followers · 8 Pending/.test(document.querySelector('#loadedBar').innerText));

// 5. A full ZIP export: split follower files in any order, other export files ignored
const dir = 'connections/followers_and_following/';
const item = u => ({ title: '', media_list_data: [], string_list_data: [{ href: 'https://www.instagram.com/' + u, value: u, timestamp: 1600000000 }] });
const range = (a, b) => Array.from({ length: b - a }, (_, i) => 'user' + (a + i));
const zipPath = path.join(mkdtempSync(path.join(os.tmpdir(), 'igc-')), 'export.zip');
writeFileSync(zipPath, makeZip([
  [dir + 'followers_2.json', JSON.stringify(range(100, 150).map(item))],
  [dir + 'followers_1.json', JSON.stringify(range(0, 100).map(item))],
  [dir + 'following.json', JSON.stringify({ relationships_following: range(0, 10).map(u => ({ title: u, string_list_data: [{ href: 'https://www.instagram.com/_u/' + u, timestamp: 1 }] })) })],
  [dir + 'following_hashtags.json', JSON.stringify({ relationships_following_hashtags: [item('sometag')] })],
  [dir + 'recently_unfollowed_profiles.json', JSON.stringify({ relationships_unfollowed_users: [item('gone.user')] })],
  [dir + "follow_requests_you've_received.json", JSON.stringify({ relationships_follow_requests_received: [item('fan')] })]
]));
await tool.setInputFiles('#fileIn', zipPath);
await tool.waitForFunction(() => /150/.test(document.querySelector('#loadedBar')?.innerText || ''));
const zipLoaded = await tool.innerText('#loadedBar');
assert.match(zipLoaded, /10\s+Following/, 'hashtags are not counted as accounts');
assert.match(zipLoaded, /150\s+Followers/, 'followers_1 and followers_2 are combined');
assert.match(zipLoaded, /0\s+Pending/, 'a full export replaces the old pending list');

// A file can be dropped anywhere, since the drop box is folded away
await tool.evaluate(() => {
  const dt = new DataTransfer(); dt.items.add(new File([JSON.stringify([{ string_list_data: [{ value: 'dropped.one', timestamp: 1 }] }])], 'pending_follow_requests.json'));
  document.querySelector('#step3').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
});
await tool.waitForFunction(() => /1 Pending/.test(document.querySelector('#loadedNote').innerText));
await tool.setInputFiles('#fileIn', zipPath);
await tool.waitForFunction(() => /0 Pending/.test(document.querySelector('#loadedNote').innerText));

// 6. A bad file must not wipe the lists that were already loaded
const savedCounts = () => tool.evaluate(() => { const d = JSON.parse(localStorage.getItem('igc_data')); return [d.following.length, d.followers.length, d.pending.length]; });
const loadZip = async files => {
  writeFileSync(zipPath, files ? makeZip(files) : 'not a zip');
  await tool.evaluate(() => { document.querySelector('#fileLines').innerHTML = ''; });
  await tool.setInputFiles('#fileIn', zipPath);
  await tool.waitForFunction(() => document.querySelector('#fileLines').innerText);
  assert.ok(await tool.isVisible('#fileLines'), 'step 2 opens again to show the problem');
  return tool.innerText('#fileLines');
};
assert.match(await loadZip([[dir + 'following.html', '<html></html>']]), /JSON format[^]*unchanged/);
assert.deepEqual(await savedCounts(), [10, 150, 0], 'an HTML export left the lists alone');
assert.match(await loadZip(null), /Not a valid ZIP[^]*unchanged/);
assert.deepEqual(await savedCounts(), [10, 150, 0], 'a broken ZIP left the lists alone');
// One damaged file: the others still load, and the older complete follower list is kept
const damaged = [
  [dir + 'followers_1.json', JSON.stringify(range(0, 5).map(item))],
  [dir + 'followers_2.json', JSON.stringify(range(5, 9).map(item)), true],
  [dir + 'following.json', JSON.stringify(range(0, 7).map(item))]
];
assert.match(await loadZip(damaged), /followers_2\.json: damaged[^]*Kept the followers list/);
assert.deepEqual(await savedCounts(), [7, 150, 0]);
tool.once('dialog', d => d.accept());
await tool.click('#clearData');
assert.match(await loadZip(damaged), /Some of your followers are missing/);
assert.deepEqual(await savedCounts(), [7, 5, 0]);

// 7. Steps 3 to 5 can't be reached with the keyboard while they're locked
tool.once('dialog', d => d.accept());
await tool.click('#clearData');
const reachable = await tool.evaluate(() => [...document.querySelectorAll('.step.locked')].map(step => [...step.querySelectorAll('button, input, select, textarea, a, summary')].filter(el => { el.focus(); return document.activeElement === el; }).length));
assert.deepEqual(reachable, [0, 0, 0]);

// 8. Say so when the browser can't save
await tool.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
assert.match(await loadZip(damaged), /couldn't save them/);
await tool.click('#pickNext');
await tool.click('#keepSel');
assert.match(await tool.innerText('#toast'), /Couldn't save your Keep\/Done marks/);

assert.deepEqual(toolErrors, [], 'tool had no errors and made no network requests');

// 9. The script against awkward profiles, each in its own browser profile, all at once
const GIVE_UP = '}, 20000);'; // how long the script looks for a button; shortened so the test doesn't wait a minute
assert.ok(script.includes(GIVE_UP));
const runner = script.slice(0, script.lastIndexOf('(['));
const impatient = runner.replace(GIVE_UP, '}, 1500);');
async function run(users, during, code = runner){
  const c = await mockInstagram(), p = await c.newPage();
  await p.goto('https://www.instagram.com/');
  p.evaluate(`${code}(${JSON.stringify(users)}, 1, 1, 50);`).catch(() => {});
  await p.click('#igc-start');
  if (during) await during(p, c);
  await p.waitForFunction(() => window.igDone, null, { timeout: 60000 });
  const result = await p.evaluate(() => {
    const t = id => document.getElementById('igc-panel').shadowRoot.getElementById('igc-' + id).textContent;
    return { status: `${t('state')} | ${t('status')} | ${t('counts')}`, done: window.igDone, wrongClick: localStorage.wrongClick };
  });
  await c.close();
  return result;
}
const patient = runner.replace('const wait = clicked ?', 'const wait = clicked ? 5 : clicked ?'); // time to click Skip
assert.notEqual(patient, runner);
// Refreshing Instagram during a run asks first, and nothing that was finished is lost
async function recovery(){
  const c = await mockInstagram(), p = await c.newPage(), names = ['a.one', 'a.two', 'a.three'];
  const paste = users => p.evaluate(`${patient}(${JSON.stringify(users)}, 1, 1, 50);`).catch(() => {});
  const list = () => p.inputValue('#igc-done');
  await p.goto('https://www.instagram.com/');
  paste(names); await p.click('#igc-start'); await afterFirst(p);
  let asked = 0; p.on('dialog', d => { asked += d.type() === 'beforeunload'; d.accept(); });
  await p.reload();
  assert.equal(asked, 1, 'asks before a refresh ends the run');
  paste(names); // the same script again: only the rest is left
  assert.match(await p.innerText('#igc-status'), /^2 accounts left to remove/);
  assert.match(await p.innerText('#igc-earlier'), /last run finished 1 account,/);
  await p.click('#igc-start'); await p.waitForSelector('#igc-copy', { timeout: 40000 });
  assert.equal(await list(), names.join('\n'), 'the list has both runs');
  await p.reload(); // finished but not copied
  assert.equal(asked, 1, 'no question once the run is over');
  paste(names);
  assert.match(await p.innerText('#igc-status'), /^Everyone in this script is already done/);
  assert.equal(await list(), names.join('\n'));
  paste(['b.one']); // a different script still offers the old list
  await p.waitForSelector('#igc-earlier');
  assert.match(await p.innerText('#igc-status'), /^1 account ready to remove/);
  await p.evaluate(() => { navigator.clipboard.writeText = async t => { window.__clip = t; }; });
  await p.click('#igc-earlier button');
  await p.waitForSelector('#igc-earlier:has-text("Copied")');
  assert.equal(await p.evaluate(() => window.__clip), names.join('\n'));
  assert.equal(await p.evaluate(() => localStorage.getItem('igc_finished')), null, 'forgotten once copied');
  await c.close();
}
const afterFirst = p => p.waitForSelector('#igc-status:has-text("Next in")', { timeout: 30000 });
const check = async (name, users, during, status, done, code) => {
  const r = await run(users, during, code);
  assert.match(r.status, status, name);
  assert.deepEqual(r.done, done, name);
  assert.equal(r.wrongClick, undefined, name + ': clicked a suggested account');
};
await Promise.all([
  check('suggested accounts', ['has.suggestion', 'left.already'], null, /^Finished \| All done\. \| 1 Removed · 1 Already Gone$/, ['has.suggestion', 'left.already']),
  check('bio with warning words', ['funny.bio'], null, /^Finished .* 1 Removed$/, ['funny.bio']),
  check('slow page', ['slow.page'], null, /^Finished .* 1 Removed$/, ['slow.page']),
  check('deleted account', ['deleted.user'], null, /^Finished .* 0 Removed · 1 Already Gone$/, ['deleted.user']),
  check('blocked', ['private.chef', 'gets.blocked', 'old.friend.2016'], null, /^Stopped \| Instagram showed "Try Again Later", so I stopped\. \| 1 Removed$/, ['private.chef']),
  check('stop button', ['a.one', 'a.two'], async p => { await afterFirst(p); await p.click('#igc-stop'); }, /^Stopped \| Stopped\. \| 1 Removed$/, ['a.one']),
  check('window closed', ['a.one', 'a.two'], async (p, c) => { await afterFirst(p); await c.pages()[1].close(); }, /^Stopped \| The small window was closed.* 1 Removed$/, ['a.one']),
  check('Instagram not in English', ['other.language.1', 'other.language.2', 'other.language.3', 'a.one'], null, /^Stopped \| 3 profiles in a row.* 0 Removed · 3 Skipped$/, [], impatient),
  check('pop-up blocked at first', ['private.chef'], async p => {
    await p.waitForSelector('#igc-status:has-text("blocked the small window")');
    await p.evaluate(() => { window.open = window.realOpen; });
    await p.click('#igc-start');
  }, /^Finished .* 1 Removed$/, ['private.chef'], 'window.realOpen = window.open; window.open = () => null;' + runner),
  check('skip the next account', ['a.one', 'a.two', 'a.three'], async p => {
    await p.waitForSelector('#igc-status:has-text("@a.two")'); // "Working on" or "Next": wait for the button
    await p.click('#igc-skip');
  }, /^Finished .* 2 Removed · 1 Skipped$/, ['a.one', 'a.three'], patient),
  check('pause and resume', ['a.one', 'a.two'], async p => {
    await p.click('#igc-pause'); // during the first account: finishes it, then waits
    await p.waitForSelector('#igc-state:has-text("Paused")', { timeout: 30000 });
    await p.waitForTimeout(3000);
    assert.equal(await p.innerText('#igc-left'), '1 of 2', 'nothing happens while paused');
    assert.match(await p.innerText('#igc-status'), /^Next: @a\.two$/);
    await p.click('#igc-pause');
  }, /^Finished .* 2 Removed$/, ['a.one', 'a.two']),
  recovery()
]);

await browser.close();
console.log('✓ All checks passed');
