/*!
 * mms-shared / mms-id.js v1.0.0
 * 統一規格: 検閲シルエットSVG・IDカード・動的CLASS・共通実績エンジン・横断Cookie層・Monaparty v2照会
 * 対象サイト: n-ista.org / portal.n-ista.org（および将来のMMS関連サイト）
 * ビルド不要・外部依存ゼロ（ブラウザでは window.MmsId / Node.js では module.exports）
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    root.MmsId = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (root) {
  'use strict';

  const VERSION = '1.0.0';
  const DEFAULT_GUEST_HASH = '5a3c9e71b2408f6d1a2b3c4d5e6f7081';
  const MOSAIC_PALETTE = ['#c84b31', '#2b5b84', '#d9a441', '#3a7d5c', '#0B0C0E', '#FAF9F6'];
  const DIRECTOR_ADDRESSES = new Set([
    'MHkDkfafPVGFEzNgzuqMAEBWGB8W4rokar',
    'MCSRdPZ8ts73rBqB6HcoNiB2DrCT4TmiX7',
  ]);
  const COOKIES = {
    wallet: 'mms_wallet',
    stats: 'mms_stats',
    portalStats: 'mms_portal_stats',
  };
  const TIER_BY_NUM = ['none', 'bronze', 'silver', 'gold'];
  const TIER_NUM_BY_KEY = { none: 0, bronze: 1, silver: 2, gold: 3 };
  const TIER_LABEL = { none: '—', bronze: '銅', silver: '銀', gold: '金' };
  const COMMON_ACHIEVEMENT_IDS = ['visit', 'cross', 'articles', 'matome', 'card', 'issue', 'tip', 'jan1'];
  const MPV2_DEFAULT_CACHE_PREFIX = 'mms_mpv2_v1_';
  const MPV2_DEFAULT_TTL_MS = 5 * 60 * 1000;
  const DEFAULT_JAN1_KEY = 'monatimes_jan1_attended_v1';

  function getDoc() {
    return root && root.document ? root.document : null;
  }
  function getLoc() {
    return root && root.location ? root.location : null;
  }
  function getStorage(kind) {
    try {
      return root && root[kind] ? root[kind] : null;
    } catch (_err) {
      return null;
    }
  }

  function escapeHtml(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function escapeAttr(s) {
    return escapeHtml(s);
  }

  function shortAddr(addr) {
    const s = String(addr || '').trim();
    if (s.length <= 18) return s || '-';
    return s.slice(0, 8) + '…' + s.slice(-6);
  }

  async function sha256HexShort(text) {
    const input = String(text || '');
    const subtle = (root && root.crypto && root.crypto.subtle) ? root.crypto.subtle : null;
    const Encoder = root && typeof root.TextEncoder === 'function' ? root.TextEncoder : (typeof TextEncoder === 'function' ? TextEncoder : null);
    if (subtle && Encoder) {
      try {
        const buf = await subtle.digest('SHA-256', new Encoder().encode(input));
        return Array.from(new Uint8Array(buf)).map(function (b) {
          return b.toString(16).padStart(2, '0');
        }).join('');
      } catch (_err) {}
    }
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    for (let i = 0; i < input.length; i++) {
      const c = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193);
      h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b);
    }
    const part = function (n) { return (n >>> 0).toString(16).padStart(8, '0'); };
    return part(h1) + part(h2) + part(h1 ^ h2) + part(h1 + h2);
  }

  function getIdenticonMeta(hexHash) {
    const h = String(hexHash || DEFAULT_GUEST_HASH).replace(/[^0-9a-f]/gi, '').padEnd(32, '0');
    const idx = (25 * 2) % (h.length - 1);
    const roleByte = parseInt(h.slice(idx, idx + 2), 16) || 0;
    const roles = ['史料調査員', '記録編纂員', '観測補助員', '電信照合員', '特務記録員'];
    return {
      cardNo: 'MMS-' + h.slice(0, 4).toUpperCase() + '-' + h.slice(4, 8).toUpperCase(),
      roleClass: roles[roleByte % roles.length],
    };
  }

  function computeDynamicClass(achs, addr) {
    if (addr && DIRECTOR_ADDRESSES.has(String(addr).trim())) {
      return '史料編纂局長';
    }
    const priority = ['jan1', 'issue', 'card', 'tip', 'matome', 'articles', 'cross', 'visit'];
    const titles = {
      jan1: ['', '', '', '生誕日特別主任'],
      issue: ['', 'ジュニア発行員', 'シニア発行員', '発行主任'],
      card: ['', 'ジュニア蒐集員', 'シニア蒐集員', '蒐集主任'],
      tip: ['', 'ジュニア支援員', 'シニア支援員', '支援主任'],
      matome: ['', 'ジュニア発掘員', 'シニア発掘員', '発掘主任'],
      articles: ['', 'ジュニア閲覧員', 'シニア閲覧員', '閲覧主任'],
      cross: ['', 'ジュニア巡回員', 'シニア巡回員', '巡回主任'],
      visit: ['', 'ジュニア調査員', 'シニア調査員', '調査主任'],
    };
    const byId = new Map((achs || []).map(function (a) { return [a.id, a]; }));
    let bestTier = 0;
    let bestTitle = '仮登録閲覧員';
    for (let i = 0; i < priority.length; i++) {
      const id = priority[i];
      const a = byId.get(id);
      if (!a || !a.tier) continue;
      const tNum = typeof a.tier === 'number' ? a.tier : (TIER_NUM_BY_KEY[a.tier] || 0);
      const label = (titles[id] && titles[id][tNum]) || '';
      if (label && tNum > bestTier) {
        bestTier = tNum;
        bestTitle = label;
      }
    }
    return bestTitle;
  }

  function generateIdenticonSvg(hexHash, cssClass) {
    const cls = cssClass === undefined ? 'header-wallet-icon' : cssClass;
    const h = String(hexHash || '0000000000000000').replace(/[^0-9a-f]/gi, '').padEnd(32, '0');
    const byteAt = function (i) {
      const idx = (i * 2) % (h.length - 1);
      return parseInt(h.slice(idx, idx + 2), 16) || 0;
    };

    // 帽子なし70% / レア帽子5種各6%
    const headType = byteAt(0) % 3;
    const hatType = (byteAt(1) % 10 < 7) ? 0 : 1 + (byteAt(26) % 5);
    const sw = 12 + (byteAt(2) % 4);
    const ringDash = (5 + (byteAt(3) % 9)) + ' ' + (3 + (byteAt(4) % 5));
    const rot = (byteAt(5) * 1.4) | 0;

    const head = headType === 0
      ? '<circle cx="24" cy="18.5" r="7.2"/>'
      : headType === 1
        ? '<rect x="17" y="11.5" width="14" height="14" rx="4"/>'
        : '<rect x="17.5" y="12" width="13" height="13" rx="1.5"/>';

    let hat = '';
    if (hatType === 1) {
      hat = '<path d="M12,13.5 L36,13.5 L35,12 L30.5,12 L29.5,6.5 L24,7.5 L18.5,6.5 L17.5,12 L13,12 Z" fill="#0B0C0E"/>';
    } else if (hatType === 2) {
      hat = '<rect x="13" y="12" width="22" height="2" fill="#0B0C0E"/><rect x="17" y="4.5" width="14" height="7.5" fill="#0B0C0E"/>';
    } else if (hatType === 3) {
      hat = '<path d="M15,13.5 C15,8.5 20,7.5 26,7.5 C31,7.5 34,10 34.5,12 L37,13 L35,14 L15,14 Z" fill="#0B0C0E"/>';
    } else if (hatType === 4) {
      hat = '<rect x="13.5" y="12" width="21" height="2" rx="1" fill="#0B0C0E"/><path d="M16.5,12.5 C16.5,6.5 31.5,6.5 31.5,12.5 Z" fill="#0B0C0E"/>';
    } else if (hatType === 5) {
      hat = '<path d="M15,12.5 L16,7.5 L24,6.5 L32,7.5 L33,12.5 Z" fill="#0B0C0E"/><path d="M15.5,12.5 L33.5,12.5 L35,14 L15,14 Z" fill="#2B2E33"/>';
    }

    const body = '<path d="M' + (24 - sw) + ',45.5 C' + (24 - sw) + ',34 ' + (24 - sw * 0.55) + ',28.5 24,28.5 C' + (24 + sw * 0.55) + ',28.5 ' + (24 + sw) + ',34 ' + (24 + sw) + ',45.5 Z"/>';
    const collar = '<polygon points="24,34 19.5,28.5 28.5,28.5" fill="#FAF9F6"/>';

    // 顔よりワイドな10×2モザイク帯（ヴィンテージ新聞・レトロ印刷6色／バーコードなし）
    const px = [];
    const cols = 10, rows = 2, mx = 10, my = 15.8, cw = 2.8, ch = 2.6;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const shade = MOSAIC_PALETTE[byteAt(6 + r * cols + c) % MOSAIC_PALETTE.length];
        px.push('<rect x="' + (mx + c * cw).toFixed(1) + '" y="' + (my + r * ch).toFixed(1) + '" width="' + cw + '" height="' + ch + '" fill="' + shade + '"/>');
      }
    }
    const faceMask = '<rect x="' + (mx - 0.5) + '" y="' + (my - 0.5) + '" width="' + (cols * cw + 1) + '" height="' + (rows * ch + 1) + '" fill="#0B0C0E"/>' + px.join('');

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" class="' + escapeAttr(cls) + '" aria-hidden="true">' +
      '<rect x="2" y="2" width="44" height="44" fill="#FAF9F6" stroke="#0B0C0E" stroke-width="1.6"/>' +
      '<circle cx="24" cy="24" r="18.5" fill="none" stroke="#8E9299" stroke-width="0.8" stroke-dasharray="' + ringDash + '" transform="rotate(' + rot + ' 24 24)"/>' +
      '<g fill="#0B0C0E">' + head + hat + body + '</g>' +
      collar + faceMask + '</svg>';
  }

  function makeAchievementSlot(opts) {
    const o = opts || {};
    let tierNum = 0;
    let tierKey = 'none';
    if (typeof o.tier === 'number') {
      tierNum = Math.max(0, Math.min(3, Math.floor(o.tier)));
      tierKey = TIER_BY_NUM[tierNum] || 'none';
    } else if (typeof o.tier === 'string' && o.tier in TIER_NUM_BY_KEY) {
      tierKey = o.tier;
      tierNum = TIER_NUM_BY_KEY[tierKey];
    }
    const slot = {
      id: String(o.id || ''),
      label: String(o.label || o.name || ''),
      tier: tierKey,
      tierNum: tierNum,
      points: typeof o.points === 'number' ? o.points : tierNum,
      name: String(o.name || o.label || ''),
      tooltip: String(o.tooltip || ''),
    };
    if (o.insertBefore) slot.insertBefore = String(o.insertBefore);
    return slot;
  }

  function computeRank(totalPoints) {
    const pt = Math.max(0, Number(totalPoints) || 0);
    if (pt >= 16) return { key: 'gold', label: 'GOLD' };
    if (pt >= 8) return { key: 'silver', label: 'SILVER' };
    if (pt >= 1) return { key: 'bronze', label: 'BRONZE' };
    return { key: 'standard', label: 'STANDARD' };
  }

  function evaluateCommonAchievements(ctx) {
    const c = ctx || {};
    const portalDays = Math.max(0, Number(c.portalDays) || 0);
    const archiveDays = Math.max(0, Number(c.archiveDays) || 0);
    const totalDays = portalDays + archiveDays;
    const b = Math.max(0, Number(c.blogCount) || 0);
    const mt = Math.max(0, Number(c.matomeCount) || 0);
    const tip = Math.max(0, Number(c.tipCount) || 0);
    const held = (typeof c.heldCount === 'number' && c.heldCount >= 0) ? Math.floor(c.heldCount) : null;
    const issued = (typeof c.issuedCount === 'number' && c.issuedCount >= 0) ? Math.floor(c.issuedCount) : null;
    const jan1Attended = Boolean(c.jan1Attended);

    const slots = [];

    // 1. 来訪継続
    if (totalDays >= 30) {
      slots.push(makeAchievementSlot({ id: 'visit', label: '来訪継続', tier: 3, name: '累計30日', tooltip: '来訪継続：累計' + totalDays + '日（編纂局' + archiveDays + '日＋タイムズ' + portalDays + '日）／最高ランク達成' }));
    } else if (totalDays >= 7) {
      slots.push(makeAchievementSlot({ id: 'visit', label: '来訪継続', tier: 2, name: '累計7日', tooltip: '来訪継続：累計' + totalDays + '日（編纂局' + archiveDays + '日＋タイムズ' + portalDays + '日）／次：金「累計30日」（あと' + (30 - totalDays) + '日）' }));
    } else if (totalDays >= 1) {
      slots.push(makeAchievementSlot({ id: 'visit', label: '来訪継続', tier: 1, name: '初連携', tooltip: '来訪継続：累計' + totalDays + '日（編纂局' + archiveDays + '日＋タイムズ' + portalDays + '日）／次：銀「累計7日」（あと' + (7 - totalDays) + '日）' }));
    } else {
      slots.push(makeAchievementSlot({ id: 'visit', label: '来訪継続', tier: 0, name: '来訪継続', tooltip: '来訪継続：累計0日／次：銅「初連携」（1日）' }));
    }

    // 2. 両拠点巡回
    if (portalDays >= 3 && archiveDays >= 3) {
      slots.push(makeAchievementSlot({ id: 'cross', label: '両拠点巡回', tier: 3, name: '両拠点常連', tooltip: '両拠点巡回：編纂局' + archiveDays + '日・タイムズ' + portalDays + '日／最高ランク達成' }));
    } else if (portalDays >= 1 && archiveDays >= 1) {
      slots.push(makeAchievementSlot({ id: 'cross', label: '両拠点巡回', tier: 2, name: '両拠点巡回', tooltip: '両拠点巡回：編纂局' + archiveDays + '日・タイムズ' + portalDays + '日／次：金「両拠点常連」（双方3日）' }));
    } else if (portalDays >= 1 || archiveDays >= 1) {
      slots.push(makeAchievementSlot({ id: 'cross', label: '両拠点巡回', tier: 1, name: '拠点訪問', tooltip: '両拠点巡回：編纂局' + archiveDays + '日・タイムズ' + portalDays + '日／次：銀「両拠点巡回」（双方1日）' }));
    } else {
      slots.push(makeAchievementSlot({ id: 'cross', label: '両拠点巡回', tier: 0, name: '両拠点巡回', tooltip: '両拠点巡回：未達成／次：銅「拠点訪問」（片方1日）' }));
    }

    // 3. 史料探索
    if (b >= 50) {
      slots.push(makeAchievementSlot({ id: 'articles', label: '史料探索', tier: 3, name: '史料博士', tooltip: '史料探索：' + b + '記事閲覧／最高ランク達成' }));
    } else if (b >= 15) {
      slots.push(makeAchievementSlot({ id: 'articles', label: '史料探索', tier: 2, name: '史料精読', tooltip: '史料探索：' + b + '記事閲覧／次：金「史料博士」（50記事）' }));
    } else if (b >= 3) {
      slots.push(makeAchievementSlot({ id: 'articles', label: '史料探索', tier: 1, name: '史料探索', tooltip: '史料探索：' + b + '記事閲覧／次：銀「史料精読」（15記事）' }));
    } else {
      slots.push(makeAchievementSlot({ id: 'articles', label: '史料探索', tier: 0, name: '史料探索', tooltip: '史料探索：' + b + '記事閲覧／次：銅「史料探索」（3記事）' }));
    }

    // 4. まとめスレ
    if (mt >= 8) {
      slots.push(makeAchievementSlot({ id: 'matome', label: 'まとめスレ', tier: 3, name: 'まとめ制覇', tooltip: 'まとめスレ：' + mt + '/8本閲覧／最高ランク達成' }));
    } else if (mt >= 4) {
      slots.push(makeAchievementSlot({ id: 'matome', label: 'まとめスレ', tier: 2, name: 'まとめ踏破', tooltip: 'まとめスレ：' + mt + '/8本閲覧／次：金「まとめ制覇」（8本）' }));
    } else if (mt >= 1) {
      slots.push(makeAchievementSlot({ id: 'matome', label: 'まとめスレ', tier: 1, name: 'まとめ発掘', tooltip: 'まとめスレ：' + mt + '/8本閲覧／次：銀「まとめ踏破」（4本）' }));
    } else {
      slots.push(makeAchievementSlot({ id: 'matome', label: 'まとめスレ', tier: 0, name: 'まとめスレ', tooltip: 'まとめスレ：' + mt + '/8本閲覧／次：銅「まとめ発掘」（1本）' }));
    }

    // 5. モナカード保有
    const heldDisp = held === null ? '照会中／未取得' : held + '種';
    if (held !== null && held >= 128) {
      slots.push(makeAchievementSlot({ id: 'card', label: 'モナカード保有', tier: 3, name: 'カード128種', tooltip: 'モナカード保有：' + heldDisp + '／最高ランク達成' }));
    } else if (held !== null && held >= 32) {
      slots.push(makeAchievementSlot({ id: 'card', label: 'モナカード保有', tier: 2, name: 'カード32種', tooltip: 'モナカード保有：' + heldDisp + '／次：金「カード128種」（128種）' }));
    } else if (held !== null && held >= 1) {
      slots.push(makeAchievementSlot({ id: 'card', label: 'モナカード保有', tier: 1, name: 'カード所持', tooltip: 'モナカード保有：' + heldDisp + '／次：銀「カード32種」（32種）' }));
    } else {
      slots.push(makeAchievementSlot({ id: 'card', label: 'モナカード保有', tier: 0, name: 'モナカード保有', tooltip: 'モナカード保有：' + heldDisp + '／次：銅「カード所持」（1種）' }));
    }

    // 6. カード発行
    const issuedDisp = issued === null ? '照会中／未取得' : issued + '件';
    if (issued !== null && issued >= 20) {
      slots.push(makeAchievementSlot({ id: 'issue', label: 'カード発行', tier: 3, name: '発行職人', tooltip: 'カード発行：' + issuedDisp + '／最高ランク達成' }));
    } else if (issued !== null && issued >= 5) {
      slots.push(makeAchievementSlot({ id: 'issue', label: 'カード発行', tier: 2, name: '発行常連', tooltip: 'カード発行：' + issuedDisp + '／次：金「発行職人」（20件）' }));
    } else if (issued !== null && issued >= 1) {
      slots.push(makeAchievementSlot({ id: 'issue', label: 'カード発行', tier: 1, name: 'カード発行者', tooltip: 'カード発行：' + issuedDisp + '／次：銀「発行常連」（5件）' }));
    } else {
      slots.push(makeAchievementSlot({ id: 'issue', label: 'カード発行', tier: 0, name: 'カード発行', tooltip: 'カード発行：' + issuedDisp + '／次：銅「カード発行者」（1件）' }));
    }

    // 7. 投げ銭支援
    if (tip >= 10) {
      slots.push(makeAchievementSlot({ id: 'tip', label: '投げ銭支援', tier: 3, name: '大口支援', tooltip: '投げ銭支援：' + tip + '回／最高ランク達成' }));
    } else if (tip >= 3) {
      slots.push(makeAchievementSlot({ id: 'tip', label: '投げ銭支援', tier: 2, name: '支援常連', tooltip: '投げ銭支援：' + tip + '回／次：金「大口支援」（10回）' }));
    } else if (tip >= 1) {
      slots.push(makeAchievementSlot({ id: 'tip', label: '投げ銭支援', tier: 1, name: '初支援', tooltip: '投げ銭支援：' + tip + '回／次：銀「支援常連」（3回）' }));
    } else {
      slots.push(makeAchievementSlot({ id: 'tip', label: '投げ銭支援', tier: 0, name: '投げ銭支援', tooltip: '投げ銭支援：' + tip + '回／次：銅「初支援」（1回）' }));
    }

    // 8. 生誕記念日
    if (jan1Attended) {
      slots.push(makeAchievementSlot({ id: 'jan1', label: '生誕記念日', tier: 3, name: '1月1日参列', tooltip: '生誕記念日：JST 1月1日の接続記録あり／最高ランク達成' }));
    } else {
      slots.push(makeAchievementSlot({ id: 'jan1', label: '生誕記念日', tier: 0, name: '生誕記念日', tooltip: '生誕記念日：未達成／条件：JST 1月1日（モナコイン誕生記念日）に連携接続' }));
    }

    return slots;
  }

  function evaluateAllAchievements(ctx, extraSlots) {
    const commonSlots = evaluateCommonAchievements(ctx);
    const merged = commonSlots.slice();
    const extras = Array.isArray(extraSlots) ? extraSlots : [];
    for (let i = 0; i < extras.length; i++) {
      const slot = makeAchievementSlot(extras[i]);
      if (slot.insertBefore) {
        const idx = merged.findIndex(function (s) { return s.id === slot.insertBefore; });
        if (idx >= 0) {
          merged.splice(idx, 0, slot);
          continue;
        }
      }
      merged.push(slot);
    }

    const totalPoints = merged.reduce(function (sum, s) { return sum + s.points; }, 0);
    const rank = computeRank(totalPoints);
    // 動的CLASSは共通8実績のみで判定し、サイト固有実績による表記ズレを防止
    const commonAchs = commonSlots
      .filter(function (s) { return COMMON_ACHIEVEMENT_IDS.indexOf(s.id) >= 0; })
      .map(function (s) { return { id: s.id, tier: s.tierNum }; });
    const dynamicClass = computeDynamicClass(commonAchs, (ctx && ctx.addr) || '');

    return {
      slots: merged,
      commonSlots: commonSlots,
      achs: commonAchs,
      totalPoints: totalPoints,
      rank: rank,
      dynamicClass: dynamicClass,
    };
  }

  function isSharedDomain(hostname) {
    const loc = getLoc();
    const h = String(hostname || (loc && loc.hostname) || '').toLowerCase();
    return h === 'n-ista.org' || h.endsWith('.n-ista.org');
  }

  function readCookieRaw(name) {
    const doc = getDoc();
    if (!doc) return '';
    try {
      const escaped = String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp('(?:^|;\\s*)' + escaped + '=([^;]+)');
      const m = String(doc.cookie || '').match(re);
      return m && m[1] ? decodeURIComponent(m[1]).trim() : '';
    } catch (_err) {
      return '';
    }
  }

  function writeCookieRaw(name, value, maxAgeSec) {
    const doc = getDoc();
    if (!doc) return false;
    const encoded = encodeURIComponent(String(value));
    const maxAgePart = typeof maxAgeSec === 'number' ? '; Max-Age=' + maxAgeSec : '';
    if (isSharedDomain()) {
      doc.cookie = name + '=' + encoded + '; domain=.n-ista.org; path=/' + maxAgePart + '; SameSite=Lax; Secure';
      return true;
    }
    return false;
  }

  function readWallet(fallbackKey) {
    const fromCookie = readCookieRaw(COOKIES.wallet);
    if (fromCookie) return fromCookie;
    const ss = getStorage('sessionStorage');
    if (ss) {
      try {
        const sVal = String(ss.getItem(COOKIES.wallet) || '').trim();
        if (sVal) return sVal;
      } catch (_err) {}
    }
    if (fallbackKey) {
      const ls = getStorage('localStorage');
      if (ls) {
        try {
          return String(ls.getItem(fallbackKey) || '').trim();
        } catch (_err) {}
      }
    }
    return '';
  }

  function saveWallet(address, fallbackKey) {
    const addr = String(address || '').trim();
    if (!addr) return '';
    const wroteCookie = writeCookieRaw(COOKIES.wallet, addr);
    if (!wroteCookie) {
      const ss = getStorage('sessionStorage');
      if (ss) {
        try { ss.setItem(COOKIES.wallet, addr); } catch (_err) {}
      }
    }
    if (fallbackKey) {
      const ls = getStorage('localStorage');
      if (ls) {
        try { ls.setItem(fallbackKey, addr); } catch (_err) {}
      }
    }
    return addr;
  }

  function clearWallet(fallbackKey) {
    writeCookieRaw(COOKIES.wallet, '', 0);
    const ss = getStorage('sessionStorage');
    if (ss) {
      try { ss.removeItem(COOKIES.wallet); } catch (_err) {}
    }
    if (fallbackKey) {
      const ls = getStorage('localStorage');
      if (ls) {
        try { ls.removeItem(fallbackKey); } catch (_err) {}
      }
    }
  }

  function toNonNegInt(v) {
    const n = Number(v);
    return (!isNaN(n) && n > 0) ? Math.floor(n) : 0;
  }

  // mms_stats Cookie は読み取り専用（n-ista.org が更新）
  function readStats() {
    const empty = { m: 0, d: 0, b: 0, mt: 0, tip: 0 };
    const raw = readCookieRaw(COOKIES.stats);
    if (!raw) return empty;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return empty;
      return {
        m: toNonNegInt(parsed.m),
        d: toNonNegInt(parsed.d),
        b: toNonNegInt(parsed.b),
        mt: toNonNegInt(parsed.mt),
        tip: toNonNegInt(parsed.tip),
      };
    } catch (_err) {
      return empty;
    }
  }

  function readPortalStats() {
    const empty = { d: 0 };
    const raw = readCookieRaw(COOKIES.portalStats);
    if (!raw) return empty;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return empty;
      return { d: toNonNegInt(parsed.d) };
    } catch (_err) {
      return empty;
    }
  }

  function writePortalStats(stats) {
    const payload = JSON.stringify({ d: toNonNegInt(stats && stats.d) });
    // 180日保持
    return writeCookieRaw(COOKIES.portalStats, payload, 180 * 86400);
  }

  function checkAndRecordJan1Attendance(hexHash, storageKey, nowMs) {
    const key = String(hexHash || '').slice(0, 16);
    if (!key) return false;
    const sk = storageKey || DEFAULT_JAN1_KEY;
    const ls = getStorage('localStorage');
    let map = {};
    if (ls) {
      try {
        const raw = ls.getItem(sk);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') map = parsed;
        }
      } catch (_err) {
        map = {};
      }
    }
    const ts = typeof nowMs === 'number' ? nowMs : Date.now();
    const jstNow = new Date(ts + 9 * 3600 * 1000);
    if (jstNow.getUTCMonth() === 0 && jstNow.getUTCDate() === 1) {
      map[key] = true;
      if (ls) {
        try { ls.setItem(sk, JSON.stringify(map)); } catch (_err) {}
      }
    }
    return Boolean(map[key]);
  }

  async function fetchMonapartyV2Counts(addr, hexHash, options) {
    const o = options || {};
    const target = String(addr || '').trim();
    if (!target) return { heldCount: null, issuedCount: null, error: true };
    const prefix = o.cachePrefix || MPV2_DEFAULT_CACHE_PREFIX;
    const ttlMs = typeof o.ttlMs === 'number' ? o.ttlMs : MPV2_DEFAULT_TTL_MS;
    const timeoutMs = typeof o.timeoutMs === 'number' ? o.timeoutMs : 8000;
    const cacheKey = prefix + String(hexHash || target).slice(0, 16);
    const ss = getStorage('sessionStorage');

    if (ss) {
      try {
        const raw = ss.getItem(cacheKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed.ts === 'number' && (Date.now() - parsed.ts) < ttlMs) {
            return {
              heldCount: typeof parsed.heldCount === 'number' ? parsed.heldCount : null,
              issuedCount: typeof parsed.issuedCount === 'number' ? parsed.issuedCount : null,
              error: false,
            };
          }
        }
      } catch (_err) {}
    }

    const fetchFn = typeof o.fetch === 'function' ? o.fetch : (root && typeof root.fetch === 'function' ? root.fetch.bind(root) : null);
    if (!fetchFn) return { heldCount: null, issuedCount: null, error: true };

    const encoded = encodeURIComponent(target);
    const AbortCtrl = root && typeof root.AbortController === 'function' ? root.AbortController : null;
    const fetchCount = async function (url) {
      const ctrl = AbortCtrl ? new AbortCtrl() : null;
      const timer = (ctrl && root && typeof root.setTimeout === 'function')
        ? root.setTimeout(function () { ctrl.abort(); }, timeoutMs)
        : null;
      try {
        const res = await fetchFn(url, ctrl ? { signal: ctrl.signal } : undefined);
        if (timer && root && typeof root.clearTimeout === 'function') root.clearTimeout(timer);
        if (!res || !res.ok) return null;
        const json = await res.json();
        return (json && typeof json.result_count === 'number' && json.result_count >= 0)
          ? Math.floor(json.result_count)
          : null;
      } catch (_err) {
        if (timer && root && typeof root.clearTimeout === 'function') root.clearTimeout(timer);
        return null;
      }
    };

    const results = await Promise.all([
      fetchCount('https://mb.monachaya.party/v2/addresses/' + encoded + '/balances?limit=1'),
      fetchCount('https://mb.monachaya.party/v2/addresses/' + encoded + '/issuances?limit=1'),
    ]);
    const heldCount = results[0];
    const issuedCount = results[1];
    const anyOk = heldCount !== null || issuedCount !== null;
    if (anyOk && ss) {
      try {
        ss.setItem(cacheKey, JSON.stringify({ ts: Date.now(), heldCount: heldCount, issuedCount: issuedCount }));
      } catch (_err) {}
    }
    return { heldCount: heldCount, issuedCount: issuedCount, error: !anyOk };
  }

  function renderIdCardHtml(opts) {
    const o = opts || {};
    const addr = String(o.addr || '').trim();
    const hex = String(o.hex || DEFAULT_GUEST_HASH);
    const meta = getIdenticonMeta(hex);
    const ctx = Object.assign({}, o.ctx || {}, { addr: addr });
    const ach = o.achievements || evaluateAllAchievements(ctx, o.extraSlots || []);
    const headerTitle = String(o.headerTitle || 'にすた史料編纂局 / ARCHIVE ID');
    const achievementsHeading = String(o.achievementsHeading || ('ACHIEVEMENTS（' + ach.slots.length + 'スロット／上位ランクで上書き）'));

    const statsCells = Array.isArray(o.statsCells) ? o.statsCells : [];
    const statsHtml = statsCells.map(function (cell) {
      return '<div class="id-card-stat">' +
        '<div class="id-card-stat-label">' + escapeHtml(cell.label || '') + '</div>' +
        '<div class="id-card-stat-value">' + escapeHtml(cell.value === undefined || cell.value === null ? '—' : cell.value) + '</div>' +
      '</div>';
    }).join('');

    const badgesHtml = ach.slots.map(function (s) {
      return '<span class="id-badge is-' + escapeAttr(s.tier) + '" title="' + escapeAttr(s.tooltip) + '">' +
        '<span class="id-badge-tier">' + TIER_LABEL[s.tier] + '</span>' +
        '<span>' + escapeHtml(s.name) + '</span>' +
      '</span>';
    }).join('');

    const footerRightHtml = o.footerRightHtml !== undefined
      ? String(o.footerRightHtml)
      : '<span>代表史料・機密開示を含む全実績は <a href="https://n-ista.org/" target="_blank" rel="noopener noreferrer">にすた史料編纂局</a> で確認可能</span>';

    return '<section class="id-card rank-' + escapeAttr(ach.rank.key) + '" aria-label="' + escapeAttr(headerTitle) + '">' +
      '<div class="id-card-header">' +
        '<span class="id-card-header-title">' + escapeHtml(headerTitle) + '</span>' +
        '<span class="id-card-header-no">NO. ' + escapeHtml(meta.cardNo) + '</span>' +
      '</div>' +
      '<div class="id-card-profile">' +
        generateIdenticonSvg(hex, 'id-card-avatar') +
        '<div class="id-card-meta">' +
          '<div class="id-card-meta-row">' +
            '<span class="id-card-label">ADDRESS</span>' +
            '<span class="id-card-value is-mono" title="' + escapeAttr(addr) + '">' + escapeHtml(shortAddr(addr)) + '</span>' +
          '</div>' +
          '<div class="id-card-meta-row">' +
            '<span class="id-card-label">CLASS</span>' +
            '<span class="id-card-value">' + escapeHtml(ach.dynamicClass) + '</span>' +
          '</div>' +
          '<div class="id-card-meta-row">' +
            '<span class="id-card-label">CLEARANCE</span>' +
            '<span class="id-card-value is-mono">RANK: ' + escapeHtml(ach.rank.label) + ' (PT:' + ach.totalPoints + ')</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      (statsHtml ? '<div class="id-card-stats-grid">' + statsHtml + '</div>' : '') +
      '<div class="id-card-badges-section">' +
        '<div class="id-card-badges-head">' +
          '<span>' + escapeHtml(achievementsHeading) + '</span>' +
          '<span>銅=1 / 銀=2 / 金=3</span>' +
        '</div>' +
        '<div class="id-card-badges">' + badgesHtml + '</div>' +
      '</div>' +
      '<div class="id-card-footer">' +
        '<span class="id-card-sha">SHA-256: ' + escapeHtml(hex.slice(0, 16)) + '</span>' +
        footerRightHtml +
      '</div>' +
    '</section>';
  }

  function renderHeaderButton(btnEl, opts) {
    if (!btnEl) return;
    const o = opts || {};
    const connected = Boolean(o.connected);
    const mode = o.mode || 'icon-only';
    const iconCls = o.iconClass || 'header-wallet-icon';
    if (!connected) {
      const text = String(o.guestLabel || 'ウォレット連携');
      btnEl.innerHTML = generateIdenticonSvg(DEFAULT_GUEST_HASH, iconCls) +
        '<span class="header-wallet-label">' + escapeHtml(text) + '</span>';
      btnEl.setAttribute('aria-label', text);
      btnEl.setAttribute('title', String(o.guestTitle || 'ウォレット連携（Mpurse / Monakeys）'));
      return;
    }
    const hex = String(o.hex || DEFAULT_GUEST_HASH);
    const meta = getIdenticonMeta(hex);
    const labelText = o.connectedLabel !== undefined ? String(o.connectedLabel) : 'IDカード';
    const titleClass = o.dynamicClass ? ' / ' + o.dynamicClass : '';
    if (mode === 'icon-text') {
      btnEl.innerHTML = generateIdenticonSvg(hex, iconCls) +
        '<span class="header-wallet-label">' + escapeHtml(labelText) + '</span>';
    } else {
      btnEl.innerHTML = generateIdenticonSvg(hex, iconCls);
    }
    btnEl.setAttribute('aria-label', 'IDカードを開く（' + meta.cardNo + '）');
    btnEl.setAttribute('title', 'にすた史料編纂局 IDカード（' + meta.cardNo + titleClass + '）');
  }

  return {
    VERSION: VERSION,
    DEFAULT_GUEST_HASH: DEFAULT_GUEST_HASH,
    MOSAIC_PALETTE: MOSAIC_PALETTE.slice(),
    DIRECTOR_ADDRESSES: DIRECTOR_ADDRESSES,
    COOKIES: COOKIES,
    COMMON_ACHIEVEMENT_IDS: COMMON_ACHIEVEMENT_IDS.slice(),
    escapeHtml: escapeHtml,
    escapeAttr: escapeAttr,
    shortAddr: shortAddr,
    sha256HexShort: sha256HexShort,
    getIdenticonMeta: getIdenticonMeta,
    computeDynamicClass: computeDynamicClass,
    generateIdenticonSvg: generateIdenticonSvg,
    makeAchievementSlot: makeAchievementSlot,
    computeRank: computeRank,
    evaluateCommonAchievements: evaluateCommonAchievements,
    evaluateAllAchievements: evaluateAllAchievements,
    isSharedDomain: isSharedDomain,
    readWallet: readWallet,
    saveWallet: saveWallet,
    clearWallet: clearWallet,
    readStats: readStats,
    readPortalStats: readPortalStats,
    writePortalStats: writePortalStats,
    checkAndRecordJan1Attendance: checkAndRecordJan1Attendance,
    fetchMonapartyV2Counts: fetchMonapartyV2Counts,
    renderIdCardHtml: renderIdCardHtml,
    renderHeaderButton: renderHeaderButton,
  };
});
