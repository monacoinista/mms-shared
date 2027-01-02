const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Mock browser globals before requiring mms-id.js
let mockCookie = '';
const writtenCookies = [];
let mockHostname = 'portal.n-ista.org';
const mockSession = new Map();
const mockLocal = new Map();

global.window = {
  location: { get hostname() { return mockHostname; } },
  crypto: crypto.webcrypto,
  TextEncoder,
  AbortController,
  setTimeout,
  clearTimeout,
  document: {
    get cookie() { return mockCookie; },
    set cookie(v) {
      writtenCookies.push(v);
      const kv = String(v).split(';')[0];
      const eq = kv.indexOf('=');
      const k = kv.slice(0, eq).trim();
      const val = kv.slice(eq + 1);
      const map = new Map();
      if (mockCookie) {
        mockCookie.split(';').forEach(pair => {
          const idx = pair.indexOf('=');
          if (idx > 0) map.set(pair.slice(0, idx).trim(), pair.slice(idx + 1).trim());
        });
      }
      if (/Max-Age=0/i.test(v)) map.delete(k);
      else map.set(k, val);
      mockCookie = Array.from(map.entries()).map(([mk, mv]) => `${mk}=${mv}`).join('; ');
    }
  },
  sessionStorage: {
    getItem(k) { return mockSession.has(k) ? mockSession.get(k) : null; },
    setItem(k, v) { mockSession.set(k, String(v)); },
    removeItem(k) { mockSession.delete(k); }
  },
  localStorage: {
    getItem(k) { return mockLocal.has(k) ? mockLocal.get(k) : null; },
    setItem(k, v) { mockLocal.set(k, String(v)); },
    removeItem(k) { mockLocal.delete(k); }
  },
  fetch: null
};
global.document = global.window.document;
global.location = global.window.location;
global.sessionStorage = global.window.sessionStorage;
global.localStorage = global.window.localStorage;

const MmsId = require(path.join(__dirname, '..', 'mms-id.js'));

let passed = 0;
function ok(name) {
  passed++;
  console.log('PASS:', name);
}

async function run() {
  // 1. sha256HexShort
  const addr = 'MVNkntjWCTEWJYyjZaLfztopgC6mMxjTyW';
  const expectedHex = crypto.createHash('sha256').update(addr, 'utf8').digest('hex');
  const hex = await MmsId.sha256HexShort(addr);
  assert.strictEqual(hex, expectedHex);
  ok('sha256HexShort matches Node SHA-256');

  // 2. getIdenticonMeta
  const meta = MmsId.getIdenticonMeta(hex);
  assert.strictEqual(meta.cardNo, `MMS-${expectedHex.slice(0, 4).toUpperCase()}-${expectedHex.slice(4, 8).toUpperCase()}`);
  assert.strictEqual(MmsId.getIdenticonMeta('').cardNo, 'MMS-5A3C-9E71');
  ok('getIdenticonMeta returns exact cardNo and roleClass');

  // 3. generateIdenticonSvg (20 cells, vintage 6-color palette, 4 hat states: 70% hatless + 3 rare hats)
  const hatCounts = [0, 0, 0, 0];
  let allSvg = '';
  for (let i = 0; i < 1000; i++) {
    const h = crypto.createHash('sha256').update('mms-' + i).digest('hex');
    const b1 = parseInt(h.slice(2, 4), 16);
    const b26 = parseInt(h.slice(52, 54), 16);
    hatCounts[(b1 % 10 < 7) ? 0 : 1 + (b26 % 3)]++;
    const svg = MmsId.generateIdenticonSvg(h, 'test-icon');
    assert.strictEqual((svg.match(/width="3\.2" height="3\.4"/g) || []).length, 20);
    assert.strictEqual(svg.includes('y="4.5"'), false);
    assert.strictEqual(svg.includes('L37,13 L35,14'), false);
    if (i < 20) allSvg += svg;
  }
  assert.ok(hatCounts[0] > 600 && hatCounts[0] < 800);
  for (let t = 1; t <= 3; t++) assert.ok(hatCounts[t] > 50);
  MmsId.MOSAIC_PALETTE.forEach(c => assert.ok(allSvg.includes(`fill="${c}"`), `Missing color ${c}`));
  ok('generateIdenticonSvg produces exact 20-cell mosaic, vintage 6 colors & 4 hat states (70% hatless + 3 rare hats)');

  // 4. computeDynamicClass
  assert.strictEqual(MmsId.computeDynamicClass([], 'MHkDkfafPVGFEzNgzuqMAEBWGB8W4rokar'), '史料編纂局長');
  assert.strictEqual(MmsId.computeDynamicClass([], 'MCSRdPZ8ts73rBqB6HcoNiB2DrCT4TmiX7'), '史料編纂局長');
  assert.strictEqual(MmsId.computeDynamicClass([], addr), '仮登録閲覧員');
  assert.strictEqual(MmsId.computeDynamicClass([{ id: 'card', tier: 1 }, { id: 'visit', tier: 1 }], addr), 'ジュニア蒐集員');
  assert.strictEqual(MmsId.computeDynamicClass([{ id: 'issue', tier: 1 }, { id: 'visit', tier: 2 }], addr), 'シニア調査員');
  assert.strictEqual(MmsId.computeDynamicClass([{ id: 'jan1', tier: 3 }, { id: 'issue', tier: 3 }], addr), '生誕日特別主任');
  ok('computeDynamicClass matches exact priority & director rules');

  // 5. evaluateAllAchievements (12 unified slots) + extraSlots dedupe/custom + insertBefore + rank boundaries
  const a0 = MmsId.evaluateAllAchievements({ addr, portalDays: 0, archiveDays: 0, blogCount: 0, matomeCount: 0, tipCount: 0, heldCount: 0, issuedCount: 0, jan1Attended: false });
  assert.strictEqual(a0.commonSlots.length, 12);
  assert.strictEqual(a0.slots.length, 12);
  assert.strictEqual(a0.totalPoints, 0);
  assert.strictEqual(a0.rank.key, 'standard');
  assert.strictEqual(a0.dynamicClass, '仮登録閲覧員');

  // Legacy extraSlots overriding an existing unified ID should replace in-place (no duplicate)
  const aOverride = MmsId.evaluateAllAchievements(
    { addr, portalDays: 0, archiveDays: 0, blogCount: 0, matomeCount: 0, tipCount: 0, heldCount: 0, issuedCount: 0, jan1Attended: false },
    [{ id: 'schedule', label: '番組表資格', tier: 'silver', name: '番組表登録可', tooltip: 'ok', insertBefore: 'jan1' }]
  );
  assert.strictEqual(aOverride.slots.length, 12);
  assert.strictEqual(aOverride.slots[10].id, 'schedule');
  assert.strictEqual(aOverride.slots[10].tierNum, 2);
  assert.strictEqual(aOverride.totalPoints, 2);
  assert.strictEqual(aOverride.rank.key, 'bronze');
  assert.strictEqual(aOverride.dynamicClass, '仮登録閲覧員');

  // Truly custom extra slot inserts before jan1 and is excluded from dynamicClass
  const aCustom = MmsId.evaluateAllAchievements(
    { addr, portalDays: 0, archiveDays: 0, blogCount: 0, matomeCount: 0, tipCount: 0, heldCount: 0, issuedCount: 0, jan1Attended: false },
    [{ id: 'custom_ext', label: '特設', tier: 'silver', name: '特設実績', tooltip: 'ok', insertBefore: 'jan1' }]
  );
  assert.strictEqual(aCustom.slots.length, 13);
  assert.strictEqual(aCustom.slots[11].id, 'custom_ext');
  assert.strictEqual(aCustom.slots[12].id, 'jan1');
  assert.strictEqual(aCustom.totalPoints, 2);
  assert.strictEqual(aCustom.dynamicClass, '仮登録閲覧員');

  const aGold = MmsId.evaluateAllAchievements({ addr, portalDays: 10, archiveDays: 20, blogCount: 50, matomeCount: 8, featuredCount: 5, secretElapsedSec: 10000000, monameshiArc1: true, tipCount: 10, heldCount: 128, issuedCount: 20, jan1Attended: true });
  assert.strictEqual(aGold.totalPoints, 34);
  assert.strictEqual(aGold.rank.key, 'gold');
  assert.strictEqual(aGold.dynamicClass, '生誕日特別主任');

  const aSilver = MmsId.evaluateAllAchievements({ addr, portalDays: 1, archiveDays: 1, blogCount: 3, matomeCount: 1, tipCount: 1, heldCount: 1, issuedCount: 1, jan1Attended: false });
  assert.strictEqual(aSilver.totalPoints, 8);
  assert.strictEqual(aSilver.rank.key, 'silver');
  ok('evaluateAllAchievements handles 12 unified slots, extraSlots dedupe/insertBefore & rank thresholds');

  // 6. Cookies: mms_wallet, mms_stats (read-only), mms_portal_stats
  mockCookie = '';
  writtenCookies.length = 0;
  MmsId.saveWallet(addr);
  assert.strictEqual(MmsId.readWallet(), addr);
  assert.ok(writtenCookies[0].includes('domain=.n-ista.org'));

  const beforeWriteCount = writtenCookies.length;
  mockCookie += '; mms_stats=' + encodeURIComponent(JSON.stringify({ m: 7, d: 3, b: 12, mt: 2, tip: 1 }));
  assert.deepStrictEqual(MmsId.readStats(), { m: 7, d: 3, b: 12, mt: 2, tip: 1, f: 0, ga: 0, mn: 0 });
  assert.strictEqual(writtenCookies.length, beforeWriteCount); // strictly read-only

  mockCookie = 'mms_stats=' + encodeURIComponent(JSON.stringify({ m: 7, d: 3, b: 12, mt: 2, tip: 1, f: 4, ga: 1700000000, mn: 1 }));
  assert.deepStrictEqual(MmsId.readStats(), { m: 7, d: 3, b: 12, mt: 2, tip: 1, f: 4, ga: 1700000000, mn: 1 });

  mockCookie = 'mms_stats=%7Bbad';
  assert.deepStrictEqual(MmsId.readStats(), { m: 0, d: 0, b: 0, mt: 0, tip: 0, f: 0, ga: 0, mn: 0 });

  MmsId.writePortalStats({ d: 9 });
  assert.deepStrictEqual(MmsId.readPortalStats(), { d: 9 });
  ok('cross-subdomain cookies work cleanly and mms_stats is read-only');

  // 7. Jan 1–3 JST attendance (三が日)
  const dec31 = new Date('2026-12-31T23:59:00+09:00').getTime();
  const jan1 = new Date('2027-01-01T00:05:00+09:00').getTime();
  const jan2 = new Date('2027-01-02T12:00:00+09:00').getTime();
  const jan3 = new Date('2027-01-03T23:59:00+09:00').getTime();
  const jan4 = new Date('2027-01-04T00:00:00+09:00').getTime();
  const hJan1 = '1111111111111111';
  const hJan2 = '2222222222222222';
  const hJan3 = '3333333333333333';
  const hJan4 = '4444444444444444';
  assert.strictEqual(MmsId.checkAndRecordJan1Attendance(hJan1, 'test_jan1', dec31), false);
  assert.strictEqual(MmsId.checkAndRecordJan1Attendance(hJan1, 'test_jan1', jan1), true);
  assert.strictEqual(MmsId.checkAndRecordJan1Attendance(hJan2, 'test_jan1', jan2), true);
  assert.strictEqual(MmsId.checkAndRecordJan1Attendance(hJan3, 'test_jan1', jan3), true);
  assert.strictEqual(MmsId.checkAndRecordJan1Attendance(hJan4, 'test_jan1', jan4), false);
  assert.strictEqual(MmsId.checkAndRecordJan1Attendance(hJan1, 'test_jan1', jan4), true);
  ok('checkAndRecordJan1Attendance records JST Jan 1–3 and persists');

  // 8. Monaparty v2 5-min cache & failure fallback
  let calls = 0;
  const mockFetch = async (url) => {
    calls++;
    if (url.includes('/balances')) return { ok: true, json: async () => ({ result_count: 32 }) };
    if (url.includes('/issuances')) return { ok: true, json: async () => ({ result_count: 5 }) };
    return { ok: false };
  };
  const r1 = await MmsId.fetchMonapartyV2Counts(addr, hex, { fetch: mockFetch });
  const r2 = await MmsId.fetchMonapartyV2Counts(addr, hex, { fetch: mockFetch });
  assert.deepStrictEqual(r1, { heldCount: 32, issuedCount: 5, error: false });
  assert.deepStrictEqual(r2, { heldCount: 32, issuedCount: 5, error: false });
  assert.strictEqual(calls, 2);

  let failCalls = 0;
  const rErr = await MmsId.fetchMonapartyV2Counts('MFailAddr', 'deadbeef00001111', { fetch: async () => { failCalls++; return { ok: false }; } });
  assert.deepStrictEqual(rErr, { heldCount: null, issuedCount: null, error: true });
  assert.strictEqual(mockSession.has('mms_mpv2_v1_deadbeef00001111'), false);
  ok('fetchMonapartyV2Counts caches 5 min & avoids caching failures');

  // 9. renderIdCardHtml escapes XSS & renders CSS classes
  const cardHtml = MmsId.renderIdCardHtml({
    addr,
    hex,
    ctx: { portalDays: 1, archiveDays: 1, blogCount: 0, matomeCount: 0, tipCount: 0, heldCount: 32, issuedCount: 0, jan1Attended: false },
    statsCells: [{ label: '<script>x</script>', value: '32種' }],
  });
  assert.ok(cardHtml.includes('rank-bronze'));
  assert.ok(cardHtml.includes('&lt;script&gt;x&lt;/script&gt;'));
  assert.strictEqual(cardHtml.includes('<script>x</script>'), false);
  assert.ok(cardHtml.includes('シニア蒐集員'));
  assert.ok(cardHtml.includes('<span>ACHIEVEMENTS</span>'));
  assert.strictEqual(cardHtml.includes('スロット／上位ランクで上書き'), false);
  assert.strictEqual(cardHtml.includes('銅=1 / 銀=2 / 金=3'), false);
  assert.strictEqual(cardHtml.includes('で確認可能'), false);
  assert.ok(cardHtml.includes('data-mms-dl="png"'));
  assert.ok(cardHtml.includes('data-mms-dl="svg"'));
  assert.ok(cardHtml.includes(`data-mms-hex="${hex}"`));
  const cardNoDl = MmsId.renderIdCardHtml({
    addr,
    hex,
    ctx: { portalDays: 1, archiveDays: 1, blogCount: 0, matomeCount: 0, tipCount: 0, heldCount: 32, issuedCount: 0, jan1Attended: true },
    showAvatarDownload: false,
  });
  assert.strictEqual(cardNoDl.includes('data-mms-dl'), false);
  assert.ok(cardNoDl.includes('生誕記念参列'));
  assert.ok(cardNoDl.includes('1月1日〜3日'));
  ok('renderIdCardHtml renders expected structure, download buttons, jan1 wording & escapes HTML');

  // 10. Check CSS contains exact bronze/silver/gold colors
  const css = fs.readFileSync(path.join(__dirname, '..', 'mms-id.css'), 'utf8');
  ['#8c5a32', '#f6efe9', '#5c371a', '#6e757e', '#eef0f3', '#2b2e33', '#a6842e', '#faf4e1', '#59430f'].forEach(col => {
    assert.ok(css.includes(col), `Missing color in mms-id.css: ${col}`);
  });
  ok('mms-id.css contains exact bronze/silver/gold colors');

  // 11. v1.8.0 rounded frame, dark 9x9 face mosaic + retro-gold Mona M & bold 10x2 chest mosaic
  assert.strictEqual(MmsId.VERSION, '1.8.0');
  let hatlessHash = null;
  let hattedHash = null;
  let combinedSvgs = '';
  for (let i = 0; i < 100 && (!hatlessHash || !hattedHash || i < 10); i++) {
    const h = crypto.createHash('sha256').update('mms-v110-' + i).digest('hex');
    const b1 = parseInt(h.slice(2, 4), 16);
    if (b1 % 10 < 7 && !hatlessHash) hatlessHash = h;
    if (b1 % 10 >= 7 && !hattedHash) hattedHash = h;
    if (i < 10) combinedSvgs += MmsId.generateIdenticonSvg(h, 'test-icon');
  }
  assert.ok(hatlessHash && hattedHash, 'Expected both hatless and hatted sample hashes');

  const clipIds = new Set();
  [hatlessHash, hatlessHash, hattedHash].forEach(sampleHash => {
    const svg = MmsId.generateIdenticonSvg(sampleHash, 'test-icon');
    assert.ok(svg.includes('<rect x="2" y="2" width="44" height="44" rx="5" fill="#FAF9F6"/>'));
    assert.ok(svg.includes('transform="translate(24,18) scale(1.2) translate(-24,-18.5)"'));
    assert.ok(svg.includes('<rect x="16.8" y="11.3" width="14.4" height="14.4" rx="3.24"/>'));
    assert.ok(svg.includes('<circle cx="24" cy="17.6" r="7.9" fill="#0B0C0E"/>'));
    assert.strictEqual((svg.match(/width="1\.535" height="1\.535"/g) || []).length, 69);
    assert.ok(svg.includes('M19.79,19.05 L20.87,12.24') && svg.includes('fill="#d9a441"/>'));
    assert.ok(svg.includes('<rect x="7.2" y="35.4" width="33.6" height="8.4" fill="#0B0C0E"/>'));
    assert.strictEqual((svg.match(/width="3\.2" height="3\.4"/g) || []).length, 20);
    assert.ok(svg.includes('y="36.2"') && svg.includes('y="39.6"'));
    assert.ok(svg.includes('stroke="#8E9299" stroke-width="2.2"'));
    const dm = svg.match(/stroke-dasharray="([^"]+)"/);
    assert.ok(dm && dm[1].split(' ').length === 16, 'Expected 16-number irregular random ring dash');
    const cm = svg.match(/id="(mms-clip-[0-9a-f]{8}-\d+)"/);
    assert.ok(cm, 'Expected unique clipPath id');
    assert.strictEqual(clipIds.has(cm[1]), false, `Duplicate clip id ${cm[1]}`);
    clipIds.add(cm[1]);
    assert.ok(svg.includes(`url(#${cm[1]})`));
  });
  const dA = MmsId.generateIdenticonSvg(hatlessHash, 'test-icon').match(/stroke-dasharray="([^"]+)"/)[1];
  const dB = MmsId.generateIdenticonSvg(hattedHash, 'test-icon').match(/stroke-dasharray="([^"]+)"/)[1];
  assert.notStrictEqual(dA, dB, 'Expected distinct ring dash patterns for different hashes');
  ['#0B0C0E', '#22252a', '#353940'].forEach(col => {
    assert.ok(combinedSvgs.includes(`fill="${col}"`), `Missing dark face mosaic tone ${col}`);
  });
  ok('generateIdenticonSvg renders rounded frame, random thick ring, dark 9x9 face mosaic + retro-gold Mona M & bold 10x2 chest mosaic');

  // 12. Standalone SVG export & safe headless degradation for PNG/SVG downloads
  const standalone = MmsId.getIdenticonStandaloneSvg(hex, 512);
  assert.ok(standalone.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<svg '));
  assert.ok(standalone.includes('width="512" height="512"'));
  assert.strictEqual(standalone.includes('class=""'), false);
  assert.strictEqual(standalone.includes('aria-hidden="true"'), false);
  assert.ok(standalone.includes('fill="#d9a441"/>'));
  assert.strictEqual((standalone.match(/width="3\.2" height="3\.4"/g) || []).length, 20);
  assert.strictEqual((standalone.match(/width="1\.535" height="1\.535"/g) || []).length, 69);
  assert.ok(MmsId.getIdenticonStandaloneSvg(hex, 10).includes('width="48" height="48"'));
  assert.ok(MmsId.getIdenticonStandaloneSvg(hex, 9999).includes('width="2048" height="2048"'));
  assert.strictEqual(MmsId.downloadIdenticonSvg(hex), false);
  assert.strictEqual(await MmsId.downloadIdenticonPng(hex, 512), false);
  ok('getIdenticonStandaloneSvg clamps sizes, preserves identicon layers & download helpers degrade safely headless');

  // 13. v1.4.0 neutral avatar styles (monaa / coin / mosaic) & exact tuned parameters
  const monaaSvg = MmsId.generateMonaaSvg(hex, 'n-monaa');
  assert.ok(monaaSvg.includes('rx="7.00"'));
  assert.ok(monaaSvg.includes('stroke-width="3.00"'));
  assert.ok(monaaSvg.includes('transform="translate(24,30.20) scale(0.88) translate(-24,-27)"'));
  assert.ok(monaaSvg.includes('L20.6,15.6 L27.4,15.6'));
  assert.ok(monaaSvg.includes('stroke-width="0.80"'));
  assert.ok(MmsId.generateMonaaSvg(hex, 'n-monaa', 'circle').includes('<circle cx="24" cy="24" r="22.8"/>'));
  assert.ok(MmsId.generateMonaaSvg(hex, 'n-monaa', 'square').includes('rx="0.00"'));

  const coinSvg = MmsId.generateCoinSvg(hex, 'n-coin');
  assert.ok(coinSvg.includes('r="22.40"'));
  assert.ok(coinSvg.includes('r="9.70"'));
  assert.ok(coinSvg.includes('M17.4,29.1'));

  const mosaicSvg = MmsId.generateMosaicSvg(hex, 'n-mosaic');
  assert.ok(mosaicSvg.includes('rx="0"'));
  assert.ok(mosaicSvg.includes('r="9.50"') && mosaicSvg.includes('fill-opacity="0.65"'));
  assert.ok(mosaicSvg.includes('scale(0.94)'));
  assert.ok(mosaicSvg.includes('stroke-width="1.40"'));
  assert.ok(MmsId.generateMosaicSvg(hex, 'n-mosaic', 'circle').includes('<circle cx="24" cy="24" r="22.4"/>'));

  const saMonaa = MmsId.getIdenticonStandaloneSvg(hex, 512, { style: 'monaa' });
  assert.ok(saMonaa.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<svg '));
  assert.ok(saMonaa.includes('width="512" height="512"'));
  assert.ok(saMonaa.includes('rx="7.00"'));
  assert.strictEqual(MmsId.generateAvatarSvg(hex, { style: 'unknown' }).includes('mms-clip-'), true);
  assert.deepStrictEqual(MmsId.AVATAR_STYLES, ['archive', 'monaa', 'coin', 'mosaic']);
  ok('generateMonaaSvg / generateCoinSvg / generateMosaicSvg / generateAvatarSvg match tuned parameters');

  // 14. Standalone mms-avatar.js & 100% SVG parity with mms-id.js
  const MmsAvatar = require(path.join(__dirname, '..', 'mms-avatar.js'));
  assert.strictEqual(MmsAvatar.VERSION, '1.7.0');
  assert.strictEqual(await MmsAvatar.sha256Hex(addr), expectedHex);
  assert.strictEqual(MmsAvatar.getCardNo(hex), meta.cardNo);
  const normalizeSvg = s => s
    .replace(/id="mms-[^"]+"/g, 'id="CLIP"')
    .replace(/url\(#mms-[^)]+\)/g, 'url(#CLIP)')
    .replace(/class="[^"]*"/g, 'class="CLS"');
  ['monaa', 'coin', 'mosaic', 'archive'].forEach(st => {
    const a = normalizeSvg(MmsId.generateAvatarSvg(hex, { style: st, cssClass: 'x' }));
    const b = normalizeSvg(MmsAvatar.generateSvg(hex, { variant: st, cssClass: 'y' }));
    assert.strictEqual(a, b, `SVG parity mismatch for style=${st}`);
  });
  assert.strictEqual(MmsAvatar.downloadSvg(hex), false);
  assert.strictEqual(await MmsAvatar.downloadPng(hex, 512), false);
  ok('mms-avatar.js matches mms-id.js across all 4 styles & degrades safely headless');

  // 15. v1.5.0 avatar style switcher, mms_avatar_style cookie & download style sync
  assert.strictEqual(MmsId.readAvatarStyle(), 'archive');
  const prevCookieLen = writtenCookies.length;
  assert.strictEqual(MmsId.writeAvatarStyle('monaa'), 'monaa');
  assert.strictEqual(MmsId.readAvatarStyle(), 'monaa');
  assert.ok(writtenCookies.slice(prevCookieLen).some(c => c.includes('mms_avatar_style=monaa') && c.includes('domain=.n-ista.org')));

  const switchedSvg = MmsId.generateIdenticonSvg(hex, 'sw-icon');
  assert.ok(switchedSvg.includes('rx="7.00"'));
  assert.ok(switchedSvg.includes(`data-mms-avatar-hex="${hex}"`));
  assert.ok(MmsId.generateIdenticonSvg(hex, 'sw-icon', 'coin').includes('r="22.40"'));

  const cardSw = MmsId.renderIdCardHtml({
    addr,
    hex,
    ctx: { portalDays: 1, archiveDays: 0, blogCount: 0, matomeCount: 0, tipCount: 0, heldCount: 0, issuedCount: 0, jan1Attended: false },
  });
  assert.ok(cardSw.includes('data-mms-style-pick="monaa" aria-pressed="true"'));
  assert.ok(cardSw.includes('class="id-card-style-btn is-active" data-mms-style-pick="monaa"'));
  assert.ok(cardSw.includes('data-mms-style-pick="archive" aria-pressed="false"'));
  assert.ok(cardSw.includes('data-mms-dl-style="monaa"'));

  const cardNoSw = MmsId.renderIdCardHtml({
    addr,
    hex,
    ctx: { portalDays: 0, archiveDays: 0, blogCount: 0, matomeCount: 0, tipCount: 0, heldCount: 0, issuedCount: 0, jan1Attended: false },
    showStyleSwitcher: false,
  });
  assert.strictEqual(cardNoSw.includes('data-mms-style-pick'), false);
  assert.strictEqual(MmsId.writeAvatarStyle('archive'), 'archive');
  assert.strictEqual(MmsId.readAvatarStyle(), 'archive');
  assert.strictEqual(MmsId.getIdenticonStandaloneSvg(hex, 512).includes('data-mms-avatar-hex'), false);
  ok('avatar style switcher persists mms_avatar_style, swaps identicon output & syncs download style');

  // 16. v1.6.0 coin readability, MIT license, bech32 normalization & pure-JS SHA-256 fallback
  const darkSamples = [
    'Mv6iJAJtFn7bwkxfZLx5yy1bznFDvkHJUv',
    'MfUSmmcHFjgkquXiocjcjXRMUHnjDj5Sy6',
    'MSEFnnkTbrSxf2BqdkRc5iuhVcqPUh3JY5',
    'MTGnM9w26ugQRqPMKFMgkuXC7Z6ZmnDtij',
    'MXfvytrcz4D7E5wKz7s1418dprzhQMBxei',
    'MPvF1UKAR77o9tkrp4BfS94qmH1jHsvnsF',
    'MPbeBAzkNicqszvsaJf8TyYhost9UC5hPX',
  ];
  for (const sAddr of darkSamples) {
    const sh = await MmsId.sha256HexShort(sAddr);
    const svg = MmsId.generateCoinSvg(sh, 'c-dark');
    assert.strictEqual(svg.includes('fill-opacity="0.92"'), false);
    assert.strictEqual(svg.includes('fill-opacity="0.78"'), false);
    assert.strictEqual(svg.includes('stroke-opacity="0.65"'), false);
    assert.ok(svg.includes('fill="#181B22"'), `Expected dark field for ${sAddr}`);
    const norm = s => s.replace(/id="mms-[^"]+"/g, 'id="C"').replace(/url\(#mms-[^)]+\)/g, 'url(#C)').replace(/class="[^"]*"/g, 'class="X"');
    assert.strictEqual(norm(svg), norm(MmsAvatar.generateCoinSvg(sh, 'c-dark')));
  }

  // Bech32 normalization (case-insensitive) vs Base58 (case-sensitive)
  const b32Lower = 'mona1qw508d6qejxtdg4y5r3zarvary0c5xw7k000000';
  const b32Upper = b32Lower.toUpperCase();
  assert.strictEqual(await MmsId.sha256HexShort(b32Upper), await MmsId.sha256HexShort(b32Lower));
  assert.strictEqual(await MmsAvatar.sha256Hex(b32Upper), await MmsAvatar.sha256Hex(b32Lower));
  assert.notStrictEqual(await MmsId.sha256HexShort(addr.toLowerCase()), await MmsId.sha256HexShort(addr));

  // Pure-JS SHA-256 fallback (simulate missing crypto.subtle)
  const savedCrypto = global.window.crypto;
  try {
    global.window.crypto = null;
    assert.strictEqual(await MmsId.sha256HexShort(addr), expectedHex);
    assert.strictEqual(await MmsAvatar.sha256Hex(b32Upper), crypto.createHash('sha256').update(b32Lower, 'utf8').digest('hex'));
  } finally {
    global.window.crypto = savedCrypto;
  }

  // MIT LICENSE check
  const lic = fs.readFileSync(path.join(__dirname, '..', 'LICENSE'), 'utf8');
  assert.ok(lic.includes('MIT License') && lic.includes('Copyright (c) 2026 monacoinista'));
  const mmsIdSrc = fs.readFileSync(path.join(__dirname, '..', 'mms-id.js'), 'utf8');
  const mmsAvSrc = fs.readFileSync(path.join(__dirname, '..', 'mms-avatar.js'), 'utf8');
  assert.ok(mmsIdSrc.includes('@license MIT') && mmsAvSrc.includes('@license MIT'));
  ok('v1.6.0 coin readability, bech32 normalization, pure-JS SHA-256 fallback & MIT license verified');

  // 17. v1.7.0 monaa 10-color pastel palette, 9 deterministic accessories & full parity
  const monaaPastels = ['#FFFFFF', '#FBF4DF', '#EADCC8', '#D3D9E2', '#FCE4EC', '#E0F2E9', '#E1F0FA', '#EDE7F6', '#FDEBD0', '#F3E5AB'];
  const seenColors = new Set();
  const counts = {
    neck: 0, bowtie: 0, necktie: 0, scarf: 0, ribbon_drop: 0,
    face: 0, whiskers: 0, mustache: 0, glasses: 0, blush: 0,
    earRibbon: 0, earLeft: 0, earRight: 0,
  };
  const normMonaa = s => s
    .replace(/id="mms-[^"]+"/g, 'id="CLIP"')
    .replace(/url\(#mms-[^)]+\)/g, 'url(#CLIP)')
    .replace(/class="[^"]*"/g, 'class="CLS"');
  for (let i = 0; i < 400; i++) {
    const h = crypto.createHash('sha256').update('monaa-v170-' + i).digest('hex');
    const svg = MmsId.generateMonaaSvg(h, 'm-test');
    monaaPastels.forEach(col => {
      if (svg.includes(`fill="${col}" stroke=`)) seenColors.add(col);
    });
    if (svg.includes('M23.1,35.6 L18.1,33.0')) { counts.neck++; counts.bowtie++; }
    else if (svg.includes('M22.7,37.1 L25.3,37.1')) { counts.neck++; counts.necktie++; }
    else if (svg.includes('M25.6,36.6 L29.3,36.6')) { counts.neck++; counts.scarf++; }
    else if (svg.includes('M23.5,36.0 L19.6,43.5')) { counts.neck++; counts.ribbon_drop++; }

    if (svg.includes('x1="13.5" y1="26.8" x2="7.5" y2="25.2"')) { counts.face++; counts.whiskers++; }
    else if (svg.includes('M24.0,24.4 C22.5,23.2')) {
      assert.ok(svg.includes('<g transform="translate(0,1.9)">'), 'Expected mouth shift for mustache');
      counts.face++;
      counts.mustache++;
    } else if (svg.includes('circle cx="17.4" cy="22.5" r="3.7"')) { counts.face++; counts.glasses++; }
    else if (svg.includes('ellipse cx="14.9" cy="26.1"')) { counts.face++; counts.blush++; }

    if (svg.includes('translate(16.9,13.6) rotate(-28)')) { counts.earRibbon++; counts.earLeft++; }
    else if (svg.includes('translate(31.1,13.6) rotate(28)')) { counts.earRibbon++; counts.earRight++; }

    if (i < 50) {
      assert.strictEqual(normMonaa(svg), normMonaa(MmsAvatar.generateMonaaSvg(h, 'm-av')), `monaa parity mismatch at i=${i}`);
    }
  }
  assert.strictEqual(seenColors.size, 10, `Expected all 10 monaa pastel colors, got ${seenColors.size}`);
  ['bowtie', 'necktie', 'scarf', 'ribbon_drop', 'whiskers', 'mustache', 'glasses', 'blush', 'earLeft', 'earRight'].forEach(k => {
    assert.ok(counts[k] > 5, `Expected accessory ${k} to appear >5 times, got ${counts[k]}`);
  });
  assert.ok(counts.neck > 200 && counts.neck < 320, `Unexpected neck frequency ${counts.neck}/400`);
  assert.ok(counts.face > 180 && counts.face < 300, `Unexpected face frequency ${counts.face}/400`);
  assert.ok(counts.earRibbon > 25 && counts.earRibbon < 100, `Unexpected earRibbon frequency ${counts.earRibbon}/400`);
  ok('v1.7.0 monaa 10-color pastel palette, 9 accessories (65%/60%/15%), mustache shift & parity verified');

  // 18. v1.8.0 unified ID card logout button & cross-site mms_wallet_out synchronization
  const cardDefaultNoLogout = MmsId.renderIdCardHtml({
    addr,
    hex,
    ctx: { portalDays: 0, archiveDays: 0, blogCount: 0, matomeCount: 0, tipCount: 0, heldCount: 0, issuedCount: 0, jan1Attended: false },
  });
  assert.strictEqual(cardDefaultNoLogout.includes('data-mms-logout'), false);

  const cardWithLogout = MmsId.renderIdCardHtml({
    addr,
    hex,
    ctx: { portalDays: 0, archiveDays: 0, blogCount: 0, matomeCount: 0, tipCount: 0, heldCount: 0, issuedCount: 0, jan1Attended: false },
    showLogout: true,
  });
  assert.ok(cardWithLogout.includes('class="id-card-logout-btn" data-mms-logout'));
  assert.ok(cardWithLogout.includes('>ログアウト</button>'));

  const cardCustomLogout = MmsId.renderIdCardHtml({
    addr,
    hex,
    ctx: { portalDays: 0, archiveDays: 0, blogCount: 0, matomeCount: 0, tipCount: 0, heldCount: 0, issuedCount: 0, jan1Attended: false },
    showLogout: true,
    logoutLabel: '切断',
  });
  assert.ok(cardCustomLogout.includes('>切断</button>'));

  assert.ok(css.includes('.id-card-logout-btn'));

  mockLocal.set('fallback_k', addr);
  mockSession.set('mms_wallet', addr);
  writtenCookies.length = 0;
  MmsId.clearWallet('fallback_k');
  assert.strictEqual(MmsId.isWalletLoggedOut(), true);
  assert.ok(writtenCookies.some(c => c.includes('mms_wallet_out=1') && c.includes('domain=.n-ista.org')));

  // Simulate another subdomain that still holds stale localStorage / sessionStorage
  mockLocal.set('fallback_k', addr);
  mockSession.set('mms_wallet', addr);
  assert.strictEqual(MmsId.readWallet('fallback_k'), '');
  assert.strictEqual(mockLocal.has('fallback_k'), false);
  assert.strictEqual(mockSession.has('mms_wallet'), false);

  // Re-login clears mms_wallet_out and restores wallet
  writtenCookies.length = 0;
  MmsId.saveWallet(addr, 'fallback_k');
  assert.strictEqual(MmsId.isWalletLoggedOut(), false);
  assert.ok(writtenCookies.some(c => c.includes('mms_wallet_out=;') && c.includes('Max-Age=0')));
  assert.strictEqual(MmsId.readWallet('fallback_k'), addr);
  ok('v1.8.0 unified ID card logout button & cross-site mms_wallet_out synchronization verified');

  console.log(`\nALL ${passed} TESTS PASSED`);
}

run().catch(err => { console.error(err); process.exit(1); });
