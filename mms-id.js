/*!
 * mms-shared / mms-id.js v1.8.0
 * @license MIT
 * Copyright (c) 2026 monacoinista
 * 統一規格: 検閲シルエット＆中立モナコインアバターSVG・IDカード・動的CLASS・共通実績エンジン・横断Cookie層・Monaparty v2照会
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

  const VERSION = '1.8.0';
  const DEFAULT_GUEST_HASH = '5a3c9e71b2408f6d1a2b3c4d5e6f7081';
  const AVATAR_STYLES = ['archive', 'monaa', 'coin', 'mosaic'];
  const AVATAR_STYLE_LABELS = { archive: '史料', monaa: 'モナー', coin: 'コイン', mosaic: 'モザイク' };
  const MOSAIC_PALETTE = ['#c84b31', '#2b5b84', '#d9a441', '#3a7d5c', '#0B0C0E', '#FAF9F6'];
  const NEUTRAL_PALETTE = ['#d49a2a', '#c84b31', '#2b5b84', '#2f7d57', '#6b4c9a', '#b84a6e', '#2c7a7b', '#b86b27', '#3d5a80', '#5f7161'];
  const CONFETTI_PALETTE = ['#e05a47', '#ec8c32', '#e4b83b', '#87b844', '#38a169', '#2b9ea8', '#3b82c4', '#4f63b5', '#7c5cbf', '#b4559c', '#d9587a', '#64748b'];
  const MONAA_BODY_COLORS = ['#FFFFFF', '#FBF4DF', '#EADCC8', '#D3D9E2', '#FCE4EC', '#E0F2E9', '#E1F0FA', '#EDE7F6', '#FDEBD0', '#F3E5AB'];
  const MONAA_ACCENT_PALETTE = ['#c84b31', '#2b5b84', '#d49a2a', '#2f7d57', '#6b4c9a', '#b84a6e', '#2c7a7b', '#d9587a', '#4f63b5', '#ec8c32'];
  const MONAA_NECK_PARTS = ['bowtie', 'necktie', 'scarf', 'ribbon_drop'];
  const MONAA_FACE_PARTS = ['whiskers', 'mustache', 'glasses', 'blush'];
  const MONAA_STROKE_TINTS = ['#2D313A', '#2D313A', '#4A3B32', '#4B2E4E', '#2A3F52'];
  const COIN_M_PATH = 'M17.4,29.1 L19.1,18.6 L24.0,23.8 L28.9,18.6 L30.6,29.1 L27.9,29.1 L27.7,23.5 L24.0,27.8 L20.3,23.5 L20.1,29.1 Z';
  const MONAA_BODY_PATH = 'M11.0,48.5 C11.4,42.5 12.8,37.8 14.7,34.8 C12.1,32.5 10.95,29.5 10.95,25.5 C10.95,21.0 13.2,16.5 14.2,14.4 L16.0,9.3 Q16.3,8.6 16.9,9.3 L20.6,15.6 L27.4,15.6 L31.1,9.3 Q31.7,8.6 32.0,9.3 L33.8,14.4 C34.8,16.5 37.05,21.0 37.05,25.5 C37.05,29.5 35.9,32.5 33.3,34.8 C35.2,37.8 36.6,42.5 37.0,48.5 Z';
  const FACE_M_DARK_PALETTE = ['#0B0C0E', '#22252a', '#353940'];
  const FACE_M_CIRCLE_MASK = [
    '..XXXXX..',
    '.XXXXXXX.',
    'XXXXXXXXX',
    'XXXXXXXXX',
    'XXXXXXXXX',
    'XXXXXXXXX',
    'XXXXXXXXX',
    '.XXXXXXX.',
    '..XXXXX..',
  ];
  const FACE_M_PATH = 'M19.79,19.05 L20.87,12.24 L24.00,15.59 L27.13,12.24 L28.21,19.05 L26.48,19.05 L26.38,15.48 L24.00,18.29 L21.62,15.48 L21.52,19.05 Z';
  let identiconClipSeq = 0;
  const DIRECTOR_ADDRESSES = new Set([
    'MHkDkfafPVGFEzNgzuqMAEBWGB8W4rokar',
    'MCSRdPZ8ts73rBqB6HcoNiB2DrCT4TmiX7',
  ]);
  const COOKIES = {
    wallet: 'mms_wallet',
    walletOut: 'mms_wallet_out',
    stats: 'mms_stats',
    portalStats: 'mms_portal_stats',
    avatarStyle: 'mms_avatar_style',
  };
  const TIER_BY_NUM = ['none', 'bronze', 'silver', 'gold'];
  const TIER_NUM_BY_KEY = { none: 0, bronze: 1, silver: 2, gold: 3 };
  const TIER_LABEL = { none: '—', bronze: '銅', silver: '銀', gold: '金' };
  const COMMON_ACHIEVEMENT_IDS = ['visit', 'cross', 'articles', 'matome', 'featured', 'secret', 'card', 'issue', 'tip', 'monameshi', 'schedule', 'jan1'];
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

  function normalizeAddressInput(text) {
    const s = String(text || '').trim();
    if (/^mona1[02-9ac-hj-np-z]+$/i.test(s)) return s.toLowerCase();
    return s;
  }

  function utf8Bytes(str) {
    const Encoder = root && typeof root.TextEncoder === 'function' ? root.TextEncoder : (typeof TextEncoder === 'function' ? TextEncoder : null);
    if (Encoder) return Array.from(new Encoder().encode(str));
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        const c2 = str.charCodeAt(++i);
        c = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return out;
  }

  function sha256PureHex(str) {
    const K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    const rrot = function (n, x) { return (x >>> n) | (x << (32 - n)); };
    const msg = utf8Bytes(str);
    const bitLen = msg.length * 8;
    msg.push(0x80);
    while ((msg.length % 64) !== 56) msg.push(0);
    const hi = Math.floor(bitLen / 0x100000000);
    const lo = bitLen >>> 0;
    msg.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    msg.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);

    let H0 = 0x6a09e667, H1 = 0xbb67ae85, H2 = 0x3c6ef372, H3 = 0xa54ff53a;
    let H4 = 0x510e527f, H5 = 0x9b05688c, H6 = 0x1f83d9ab, H7 = 0x5be0cd19;
    const W = new Array(64);
    for (let i = 0; i < msg.length; i += 64) {
      for (let t = 0; t < 16; t++) {
        const j = i + t * 4;
        W[t] = ((msg[j] << 24) | (msg[j + 1] << 16) | (msg[j + 2] << 8) | msg[j + 3]) >>> 0;
      }
      for (let t = 16; t < 64; t++) {
        const s0 = (rrot(7, W[t - 15]) ^ rrot(18, W[t - 15]) ^ (W[t - 15] >>> 3)) >>> 0;
        const s1 = (rrot(17, W[t - 2]) ^ rrot(19, W[t - 2]) ^ (W[t - 2] >>> 10)) >>> 0;
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) >>> 0;
      }
      let a = H0, b = H1, c = H2, d = H3, e = H4, f = H5, g = H6, h = H7;
      for (let t = 0; t < 64; t++) {
        const S1 = (rrot(6, e) ^ rrot(11, e) ^ rrot(25, e)) >>> 0;
        const ch = ((e & f) ^ ((~e) & g)) >>> 0;
        const temp1 = (h + S1 + ch + K[t] + W[t]) >>> 0;
        const S0 = (rrot(2, a) ^ rrot(13, a) ^ rrot(22, a)) >>> 0;
        const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      H0 = (H0 + a) >>> 0; H1 = (H1 + b) >>> 0; H2 = (H2 + c) >>> 0; H3 = (H3 + d) >>> 0;
      H4 = (H4 + e) >>> 0; H5 = (H5 + f) >>> 0; H6 = (H6 + g) >>> 0; H7 = (H7 + h) >>> 0;
    }
    return [H0, H1, H2, H3, H4, H5, H6, H7].map(function (v) {
      return v.toString(16).padStart(8, '0');
    }).join('');
  }

  async function sha256HexShort(text) {
    const input = normalizeAddressInput(text);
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
    return sha256PureHex(input);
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

  function generateArchiveSvg(hexHash, cssClass) {
    const cls = cssClass === undefined ? 'header-wallet-icon' : cssClass;
    const h = String(hexHash || '0000000000000000').replace(/[^0-9a-f]/gi, '').padEnd(32, '0');
    const byteAt = function (i) {
      const idx = (i * 2) % (h.length - 1);
      return parseInt(h.slice(idx, idx + 2), 16) || 0;
    };

    // 帽子なし70% / レア帽子3種各10%（中折れ帽・ボーラー帽・制帽）
    const hatType = (byteAt(1) % 10 < 7) ? 0 : 1 + (byteAt(26) % 3);
    const sw = 12 + (byteAt(2) % 4);
    const ringDashParts = [];
    for (let i = 0; i < 8; i++) {
      const dVal = (byteAt((3 + i * 3) % 31) ^ (i * 53)) & 255;
      const gVal = (byteAt((4 + i * 5) % 31) ^ (i * 97)) & 255;
      ringDashParts.push(2 + (dVal % 11), 2 + (gVal % 8));
    }
    const ringDash = ringDashParts.join(' ');
    const rot = (byteAt(5) * 1.4) | 0;

    // 頭シルエット（角丸45%・1.2倍拡大・Y=18）＋帽子
    const head = '<rect x="16.8" y="11.3" width="14.4" height="14.4" rx="3.24"/>';

    let hat = '';
    if (hatType === 1) {
      hat = '<path d="M12,13.5 L36,13.5 L35,12 L30.5,12 L29.5,6.5 L24,7.5 L18.5,6.5 L17.5,12 L13,12 Z" fill="#0B0C0E"/>';
    } else if (hatType === 2) {
      hat = '<rect x="13.5" y="12" width="21" height="2" rx="1" fill="#0B0C0E"/><path d="M16.5,12.5 C16.5,6.5 31.5,6.5 31.5,12.5 Z" fill="#0B0C0E"/>';
    } else if (hatType === 3) {
      hat = '<path d="M15,12.5 L16,7.5 L24,6.5 L32,7.5 L33,12.5 Z" fill="#0B0C0E"/><path d="M15.5,12.5 L33.5,12.5 L35,14 L15,14 Z" fill="#2B2E33"/>';
    }

    const headGroup = '<g fill="#0B0C0E" transform="translate(24,18) scale(1.2) translate(-24,-18.5)">' + head + hat + '</g>';
    const body = '<path d="M' + (24 - sw) + ',52 L' + (24 - sw) + ',44.5 C' + (24 - sw) + ',33 ' + (24 - sw * 0.55).toFixed(2) + ',27.5 24,27.5 C' + (24 + sw * 0.55).toFixed(2) + ',27.5 ' + (24 + sw) + ',33 ' + (24 + sw) + ',44.5 L' + (24 + sw) + ',52 Z"/>';
    const collar = '<polygon points="24,34.5 19.5,27.5 28.5,27.5" fill="#FAF9F6"/>';

    // 顔中央の暗色9×9円形モザイク＋レトロ金モナコイン風M
    const fmCells = [];
    const fmSize = 7.9 / Math.hypot(2.5, 4.5);
    const fmSizeStr = fmSize.toFixed(3);
    const fmOx = 24 - 4.5 * fmSize;
    const fmOy = 17.6 - 4.5 * fmSize;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (FACE_M_CIRCLE_MASK[r].charAt(c) !== 'X') continue;
        const shade = FACE_M_DARK_PALETTE[(byteAt((r * 9 + c) % 31) + r + c) % FACE_M_DARK_PALETTE.length];
        fmCells.push('<rect x="' + (fmOx + c * fmSize).toFixed(3) + '" y="' + (fmOy + r * fmSize).toFixed(3) + '" width="' + fmSizeStr + '" height="' + fmSizeStr + '" fill="' + shade + '"/>');
      }
    }
    const faceM = '<circle cx="24" cy="17.6" r="7.9" fill="#0B0C0E"/>' +
      fmCells.join('') +
      '<path d="' + FACE_M_PATH + '" fill="#d9a441"/>';

    // 胸位置のワイドな10×2モザイク帯（ヴィンテージ新聞・レトロ印刷6色／バーコードなし）
    const px = [];
    const cols = 10, rows = 2, mx = 8, my = 36.2, cw = 3.2, ch = 3.4, bd = 0.8;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const shade = MOSAIC_PALETTE[byteAt(6 + r * cols + c) % MOSAIC_PALETTE.length];
        px.push('<rect x="' + (mx + c * cw).toFixed(1) + '" y="' + (my + r * ch).toFixed(1) + '" width="' + cw + '" height="' + ch + '" fill="' + shade + '"/>');
      }
    }
    const chestMask = '<rect x="' + (mx - bd).toFixed(1) + '" y="' + (my - bd).toFixed(1) + '" width="' + (cols * cw + 2 * bd).toFixed(1) + '" height="' + (rows * ch + 2 * bd).toFixed(1) + '" fill="#0B0C0E"/>' + px.join('');

    const clipId = 'mms-clip-' + h.slice(0, 8) + '-' + (++identiconClipSeq);
    const inner = '<circle cx="24" cy="24" r="18" fill="none" stroke="#8E9299" stroke-width="2.2" stroke-dasharray="' + ringDash + '" transform="rotate(' + rot + ' 24 24)"/>' +
      headGroup + '<g fill="#0B0C0E">' + body + '</g>' +
      collar + faceM + chestMask;

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" class="' + escapeAttr(cls) + '" aria-hidden="true">' +
      '<defs><clipPath id="' + clipId + '"><rect x="2.4" y="2.4" width="43.2" height="43.2" rx="4.6"/></clipPath></defs>' +
      '<rect x="2" y="2" width="44" height="44" rx="5" fill="#FAF9F6"/>' +
      '<g clip-path="url(#' + clipId + ')">' + inner + '</g>' +
      '<rect x="2" y="2" width="44" height="44" rx="5" fill="none" stroke="#0B0C0E" stroke-width="1.6"/>' +
      '</svg>';
  }

  function makeNeutralByteAt(hexHash) {
    const h = String(hexHash || DEFAULT_GUEST_HASH).replace(/[^0-9a-f]/gi, '').padEnd(64, '0');
    return {
      h: h,
      byteAt: function (i) {
        const idx = (i * 2) % (h.length - 1);
        return parseInt(h.slice(idx, idx + 2), 16) || 0;
      },
    };
  }

  function polarPoint(cx, cy, r, deg) {
    const rad = (deg - 90) * Math.PI / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  }

  function fmt2(n) {
    return Number(n).toFixed(2);
  }

  function renderMonaaNeck(kind, accCol, accCol2, strokeCol) {
    if (!kind) return '';
    if (kind === 'bowtie') {
      return '<g>' +
        '<path d="M23.1,35.6 L18.1,33.0 Q17.3,35.6 18.1,38.2 Z" fill="' + accCol + '" stroke="' + strokeCol + '" stroke-width="0.95" stroke-linejoin="round"/>' +
        '<path d="M24.9,35.6 L29.9,33.0 Q30.7,35.6 29.9,38.2 Z" fill="' + accCol + '" stroke="' + strokeCol + '" stroke-width="0.95" stroke-linejoin="round"/>' +
        '<rect x="22.4" y="34.0" width="3.2" height="3.2" rx="1.1" fill="' + accCol2 + '" stroke="' + strokeCol + '" stroke-width="0.90"/>' +
        '</g>';
    }
    if (kind === 'necktie') {
      return '<g>' +
        '<path d="M18.6,34.4 L24.0,36.8 L29.4,34.4" fill="none" stroke="' + strokeCol + '" stroke-width="0.85" stroke-linecap="round" stroke-linejoin="round" opacity="0.65"/>' +
        '<path d="M22.7,37.1 L25.3,37.1 L26.3,43.0 L24.0,45.4 L21.7,43.0 Z" fill="' + accCol + '" stroke="' + strokeCol + '" stroke-width="0.95" stroke-linejoin="round"/>' +
        '<line x1="22.3" y1="40.3" x2="25.6" y2="39.0" stroke="#FFFFFF" stroke-width="0.95" stroke-linecap="round" opacity="0.72"/>' +
        '<line x1="22.0" y1="42.5" x2="26.0" y2="41.0" stroke="#FFFFFF" stroke-width="0.95" stroke-linecap="round" opacity="0.72"/>' +
        '<path d="M22.0,34.5 L26.0,34.5 L25.3,37.3 L22.7,37.3 Z" fill="' + accCol + '" stroke="' + strokeCol + '" stroke-width="0.95" stroke-linejoin="round"/>' +
        '</g>';
    }
    if (kind === 'scarf') {
      return '<g>' +
        '<path d="M25.6,36.6 L29.3,36.6 L30.0,44.4 L26.2,44.4 Z" fill="' + accCol + '" stroke="' + strokeCol + '" stroke-width="0.95" stroke-linejoin="round"/>' +
        '<line x1="26.1" y1="42.3" x2="29.7" y2="42.3" stroke="#FAF9F6" stroke-width="1.25" opacity="0.85"/>' +
        '<line x1="27.0" y1="44.4" x2="27.0" y2="45.6" stroke="' + strokeCol + '" stroke-width="0.9" stroke-linecap="round"/>' +
        '<line x1="28.3" y1="44.4" x2="28.3" y2="45.6" stroke="' + strokeCol + '" stroke-width="0.9" stroke-linecap="round"/>' +
        '<line x1="29.4" y1="44.4" x2="29.4" y2="45.6" stroke="' + strokeCol + '" stroke-width="0.9" stroke-linecap="round"/>' +
        '<path d="M13.8,33.7 Q24.0,37.7 34.2,33.7 L33.5,37.4 Q24.0,41.1 14.5,37.4 Z" fill="' + accCol + '" stroke="' + strokeCol + '" stroke-width="0.95" stroke-linejoin="round"/>' +
        '<path d="M15.1,35.6 Q24.0,39.0 32.9,35.6" fill="none" stroke="' + accCol2 + '" stroke-width="0.95" stroke-linecap="round" opacity="0.75"/>' +
        '</g>';
    }
    if (kind === 'ribbon_drop') {
      return '<g>' +
        '<path d="M23.5,36.0 L19.6,43.5 L21.8,42.7 L23.9,37.6 Z" fill="' + accCol + '" stroke="' + strokeCol + '" stroke-width="0.90" stroke-linejoin="round"/>' +
        '<path d="M24.5,36.0 L28.4,43.5 L26.2,42.7 L24.1,37.6 Z" fill="' + accCol + '" stroke="' + strokeCol + '" stroke-width="0.90" stroke-linejoin="round"/>' +
        '<path d="M23.3,35.7 L18.6,34.1 Q17.9,35.9 18.9,37.5 Z" fill="' + accCol + '" stroke="' + strokeCol + '" stroke-width="0.90" stroke-linejoin="round"/>' +
        '<path d="M24.7,35.7 L29.4,34.1 Q30.1,35.9 29.1,37.5 Z" fill="' + accCol + '" stroke="' + strokeCol + '" stroke-width="0.90" stroke-linejoin="round"/>' +
        '<circle cx="24.0" cy="35.8" r="1.55" fill="' + accCol2 + '" stroke="' + strokeCol + '" stroke-width="0.90"/>' +
        '</g>';
    }
    return '';
  }

  function renderMonaaFace(kind, strokeCol) {
    if (!kind) return '';
    if (kind === 'whiskers') {
      const lines =
        '<line x1="13.5" y1="26.8" x2="7.5" y2="25.2"/>' +
        '<line x1="13.2" y1="28.6" x2="6.9" y2="28.7"/>' +
        '<line x1="13.5" y1="30.4" x2="7.6" y2="32.0"/>' +
        '<line x1="34.5" y1="26.8" x2="40.5" y2="25.2"/>' +
        '<line x1="34.8" y1="28.6" x2="41.1" y2="28.7"/>' +
        '<line x1="34.5" y1="30.4" x2="40.4" y2="32.0"/>';
      return '<g fill="none" stroke-linecap="round">' +
        '<g stroke="#FFFFFF" stroke-width="2.20">' + lines + '</g>' +
        '<g stroke="' + strokeCol + '" stroke-width="1.05">' + lines + '</g>' +
        '</g>';
    }
    if (kind === 'mustache') {
      return '<path d="M24.0,24.4 C22.5,23.2 20.5,23.8 19.5,25.2 C18.8,26.1 18.0,25.7 18.2,24.7 C17.6,25.8 18.2,27.0 19.7,26.7 C21.5,26.3 22.9,25.7 24.0,25.3 C25.1,25.7 26.5,26.3 28.3,26.7 C29.8,27.0 30.4,25.8 29.8,24.7 C30.0,25.7 29.2,26.1 28.5,25.2 C27.5,23.8 25.5,23.2 24.0,24.4 Z" fill="' + strokeCol + '" stroke="#FFFFFF" stroke-width="0.45" stroke-linejoin="round"/>';
    }
    if (kind === 'glasses') {
      return '<g>' +
        '<line x1="13.7" y1="22.5" x2="11.3" y2="21.9" stroke="' + strokeCol + '" stroke-width="1.0" stroke-linecap="round"/>' +
        '<line x1="34.3" y1="22.5" x2="36.7" y2="21.9" stroke="' + strokeCol + '" stroke-width="1.0" stroke-linecap="round"/>' +
        '<path d="M21.1,22.4 Q24.0,20.9 26.9,22.4" fill="none" stroke="' + strokeCol + '" stroke-width="1.05" stroke-linecap="round"/>' +
        '<circle cx="17.4" cy="22.5" r="3.7" fill="#FFFFFF" fill-opacity="0.28" stroke="' + strokeCol + '" stroke-width="1.10"/>' +
        '<circle cx="30.6" cy="22.5" r="3.7" fill="#FFFFFF" fill-opacity="0.28" stroke="' + strokeCol + '" stroke-width="1.10"/>' +
        '<path d="M15.4,20.8 Q16.2,19.9 17.4,19.9" fill="none" stroke="#FFFFFF" stroke-width="0.75" stroke-linecap="round" opacity="0.75"/>' +
        '<path d="M28.6,20.8 Q29.4,19.9 30.6,19.9" fill="none" stroke="#FFFFFF" stroke-width="0.75" stroke-linecap="round" opacity="0.75"/>' +
        '</g>';
    }
    if (kind === 'blush') {
      return '<g>' +
        '<ellipse cx="14.9" cy="26.1" rx="2.35" ry="1.25" fill="#F18DA4" fill-opacity="0.62"/>' +
        '<ellipse cx="33.1" cy="26.1" rx="2.35" ry="1.25" fill="#F18DA4" fill-opacity="0.62"/>' +
        '</g>';
    }
    return '';
  }

  function renderMonaaEarRibbon(on, side, accCol, accCol2, strokeCol) {
    if (!on) return '';
    const tx = side === 'left' ? 16.9 : 31.1;
    const rot = side === 'left' ? -28 : 28;
    return '<g transform="translate(' + tx + ',13.6) rotate(' + rot + ')">' +
      '<path d="M-0.4,0 L-4.0,-2.1 Q-4.6,0 -4.0,2.1 Z" fill="' + accCol + '" stroke="' + strokeCol + '" stroke-width="0.85" stroke-linejoin="round"/>' +
      '<path d="M0.4,0 L4.0,-2.1 Q4.6,0 4.0,2.1 Z" fill="' + accCol + '" stroke="' + strokeCol + '" stroke-width="0.85" stroke-linejoin="round"/>' +
      '<circle cx="0" cy="0" r="1.25" fill="' + accCol2 + '" stroke="' + strokeCol + '" stroke-width="0.85"/>' +
      '</g>';
  }

  // 中立スタイル1: monaa（白背景・2重ランダム多色円形破線・パステル10色モナー＋9種アクセサリ）
  function generateMonaaSvg(hexHash, cssClass, shape) {
    const cls = cssClass === undefined ? 'header-wallet-icon' : cssClass;
    const norm = makeNeutralByteAt(hexHash);
    const h = norm.h;
    const byteAt = norm.byteAt;
    const sh = (shape === 'square' || shape === 'circle' || shape === 'rounded') ? shape : 'rounded';
    const isCircle = sh === 'circle';
    const rx = sh === 'square' ? 0 : (sh === 'rounded' ? 7 : 22.8);

    const bodyColor = MONAA_BODY_COLORS[byteAt(0) % MONAA_BODY_COLORS.length];
    const strokeCol = MONAA_STROKE_TINTS[byteAt(1) % MONAA_STROKE_TINTS.length];
    const accCol = MONAA_ACCENT_PALETTE[byteAt(21) % MONAA_ACCENT_PALETTE.length];
    const acc2Base = MONAA_ACCENT_PALETTE[(byteAt(22) + 3) % MONAA_ACCENT_PALETTE.length];
    const accCol2 = acc2Base === accCol ? MONAA_ACCENT_PALETTE[(byteAt(22) + 5) % MONAA_ACCENT_PALETTE.length] : acc2Base;
    const neck = (byteAt(23) % 100) < 65 ? MONAA_NECK_PARTS[byteAt(24) % MONAA_NECK_PARTS.length] : null;
    const face = (byteAt(25) % 100) < 60 ? MONAA_FACE_PARTS[byteAt(26) % MONAA_FACE_PARTS.length] : null;
    const earRibbon = (byteAt(27) % 100) < 15;
    const earSide = (byteAt(28) & 1) === 0 ? 'right' : 'left';
    const earAccent = neck ? accCol2 : accCol;
    const earAccent2 = neck ? accCol : accCol2;
    const cid = 'mms-monaa-' + h.slice(0, 8) + '-' + (++identiconClipSeq);
    const clipGeom = isCircle
      ? '<circle cx="24" cy="24" r="22.8"/>'
      : '<rect x="1.2" y="1.2" width="45.6" height="45.6" rx="' + fmt2(rx) + '"/>';

    const bgParts = ['<rect x="0" y="0" width="48" height="48" fill="#FFFFFF"/>'];
    const ringCount = 2;
    const ringOuterR = 19.4;
    const ringStep = 3.1;
    const ringWidth = 3;
    const segBase = 13;
    const segGapDeg = 6.5;
    const ringCy = 24.5;

    for (let k = 0; k < ringCount; k++) {
      const r = ringOuterR - k * ringStep;
      const segN = segBase + (ringCount - 1 - k) * 2;
      const stepDeg = 360 / segN;
      const rotDeg = (byteAt(2 + k * 3) / 255) * 360;
      let prevColIdx = -1;
      for (let s = 0; s < segN; s++) {
        const seedByte = (byteAt((5 + k * 13 + s * 3) % 31) ^ ((k + 1) * 41 + s * 29)) & 255;
        const jitter = ((seedByte % 5) - 2) * 1.1;
        const gap = Math.min(stepDeg * 0.45, Math.max(2.5, segGapDeg));
        const a1 = rotDeg + s * stepDeg + gap * 0.5;
        const a2 = rotDeg + (s + 1) * stepDeg - gap * 0.5 + jitter;
        if (a2 - a1 < 3) continue;

        let colIdx = (seedByte + k * 5 + s * 3) % CONFETTI_PALETTE.length;
        if (colIdx === prevColIdx) colIdx = (colIdx + 3) % CONFETTI_PALETTE.length;
        prevColIdx = colIdx;
        const segCol = CONFETTI_PALETTE[colIdx];

        const p1 = polarPoint(24, ringCy, r, a1);
        const p2 = polarPoint(24, ringCy, r, a2);
        const largeArc = (a2 - a1) > 180 ? 1 : 0;
        bgParts.push(
          '<path d="M' + fmt2(p1[0]) + ',' + fmt2(p1[1]) + ' A' + fmt2(r) + ',' + fmt2(r) + ' 0 ' + largeArc + ',1 ' + fmt2(p2[0]) + ',' + fmt2(p2[1]) +
          '" fill="none" stroke="' + segCol + '" stroke-width="' + fmt2(ringWidth) + '" stroke-linecap="butt"/>'
        );
      }
    }

    const eyesSvg =
      '<line x1="15.8" y1="23.2" x2="18.9" y2="21.5" stroke="' + strokeCol + '" stroke-width="1.20" stroke-linecap="round"/>' +
      '<line x1="29.1" y1="21.5" x2="32.2" y2="23.2" stroke="' + strokeCol + '" stroke-width="1.20" stroke-linecap="round"/>';
    const mouthInner =
      '<path d="M21.5,25.2 L24.0,31.6 L26.5,25.2" fill="none" stroke="' + strokeCol + '" stroke-width="1.20" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<line x1="21.8" y1="27.3" x2="26.2" y2="27.3" stroke="' + strokeCol + '" stroke-width="1.10" stroke-linecap="round"/>';
    const mouthSvg = face === 'mustache'
      ? '<g transform="translate(0,1.9)">' + mouthInner + '</g>'
      : mouthInner;

    const blushLayer = face === 'blush' ? renderMonaaFace('blush', strokeCol) : '';
    const otherFaceLayer = (face && face !== 'blush') ? renderMonaaFace(face, strokeCol) : '';
    const neckLayer = renderMonaaNeck(neck, accCol, accCol2, strokeCol);
    const earLayer = renderMonaaEarRibbon(earRibbon, earSide, earAccent, earAccent2, strokeCol);

    const monaaGroup =
      '<g transform="translate(24,30.20) scale(0.88) translate(-24,-27)">' +
        '<path d="' + MONAA_BODY_PATH + '" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="3.00" stroke-linejoin="round"/>' +
        '<path d="' + MONAA_BODY_PATH + '" fill="' + bodyColor + '" stroke="' + strokeCol + '" stroke-width="1.15" stroke-linejoin="round"/>' +
        blushLayer +
        eyesSvg +
        mouthSvg +
        otherFaceLayer +
        neckLayer +
        earLayer +
      '</g>';

    const borderGeom = isCircle
      ? '<circle cx="24" cy="24" r="22.8" fill="none" stroke="#CBD2DC" stroke-width="0.80"/>'
      : '<rect x="1.2" y="1.2" width="45.6" height="45.6" rx="' + fmt2(rx) + '" fill="none" stroke="#CBD2DC" stroke-width="0.80"/>';

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" class="' + escapeAttr(cls) + '" aria-hidden="true">' +
      '<defs><clipPath id="' + cid + '">' + clipGeom + '</clipPath></defs>' +
      '<g clip-path="url(#' + cid + ')">' + bgParts.join('') + monaaGroup + '</g>' +
      borderGeom +
      '</svg>';
  }

  const COIN_MIN_HUE_GAP = 45;
  const COIN_MIN_CONTRAST = 3.0;
  const COIN_DARK_CONTRAST = 4.5;
  const COIN_M_CONTRAST = 4.5;

  function hexToRgb(hex) {
    const h = String(hex || '#000000').replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgbToHex(rgb) {
    return '#' + rgb.map(function (v) {
      return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    }).join('');
  }
  function relLum(rgb) {
    const f = function (v) {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
  }
  function contrastRatio(hexA, hexB) {
    const l1 = relLum(hexToRgb(hexA));
    const l2 = relLum(hexToRgb(hexB));
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  function ensureContrast(hex, bg, minRatio) {
    if (contrastRatio(hex, bg) >= minRatio) return hex;
    const base = hexToRgb(hex);
    const target = relLum(hexToRgb(bg)) < 0.5 ? [255, 255, 255] : [0, 0, 0];
    for (let t = 0.05; t <= 1.0001; t += 0.05) {
      const mixed = rgbToHex([
        base[0] + (target[0] - base[0]) * t,
        base[1] + (target[1] - base[1]) * t,
        base[2] + (target[2] - base[2]) * t,
      ]);
      if (contrastRatio(mixed, bg) >= minRatio) return mixed;
    }
    return rgbToHex(target);
  }
  function hueOf(hex) {
    const rgb = hexToRgb(hex);
    const r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (d === 0) return 0;
    let h;
    if (max === r) h = ((g - b) / d + 6) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    return h * 60;
  }
  function hueDistance(hexA, hexB) {
    const d = Math.abs(hueOf(hexA) - hueOf(hexB)) % 360;
    return d > 180 ? 360 - d : d;
  }

  // 中立スタイル2: coin（丸コイン紋章・硬貨枠＋対称模様＋中央M）
  function generateCoinSvg(hexHash, cssClass) {
    const cls = cssClass === undefined ? 'header-wallet-icon' : cssClass;
    const norm = makeNeutralByteAt(hexHash);
    const h = norm.h;
    const byteAt = norm.byteAt;

    const palLen = NEUTRAL_PALETTE.length;
    const idx1 = byteAt(0) % palLen;
    let idx2 = (idx1 + 1 + (byteAt(1) % (palLen - 1))) % palLen;
    const rawC1 = NEUTRAL_PALETTE[idx1];
    for (let k = 0; k < palLen - 1 && hueDistance(rawC1, NEUTRAL_PALETTE[idx2]) < COIN_MIN_HUE_GAP; k++) {
      idx2 = (idx2 + 1) % palLen;
      if (idx2 === idx1) idx2 = (idx2 + 1) % palLen;
    }
    const rawC2 = NEUTRAL_PALETTE[idx2];

    const darkField = (byteAt(2) % 100) < 25;
    const fieldBg = darkField ? '#181B22' : '#FAF9F6';
    const ink = darkField ? '#FAF9F6' : '#14171C';
    const outerStroke = darkField ? '#FAF9F6' : '#14171C';
    const minC = darkField ? COIN_DARK_CONTRAST : COIN_MIN_CONTRAST;
    const c1 = ensureContrast(rawC1, fieldBg, minC);
    const c2 = ensureContrast(rawC2, fieldBg, minC);

    const rimStyle = byteAt(3) % 3;
    const symN = [6, 8, 12][byteAt(4) % 3];
    const baseRot = (byteAt(5) % 2) === 0 ? 0 : (180 / symN);
    const motifA = byteAt(6) % 5;
    const motifB = (motifA + 1 + (byteAt(7) % 4)) % 5;
    const medallionStyle = byteAt(8) % 3;

    const outerR = 22.4;
    const bandWidth = 2.2;
    const rimR = 19.2;
    const motifInnerR = 11;
    const motifOuterR = 17.4;
    const midR = (motifInnerR + motifOuterR) * 0.5;
    const medallionR = 9.7;

    const cid = 'mms-coin-' + h.slice(0, 8) + '-' + (++identiconClipSeq);
    const parts = [];
    parts.push('<circle cx="24" cy="24" r="' + fmt2(outerR) + '" fill="' + fieldBg + '"/>');
    parts.push('<circle cx="24" cy="24" r="' + fmt2(outerR - bandWidth * 0.62) + '" fill="none" stroke="' + c1 + '" stroke-width="' + fmt2(bandWidth) + '"/>');

    if (rimStyle === 0) {
      parts.push('<circle cx="24" cy="24" r="' + fmt2(rimR) + '" fill="none" stroke="' + ink + '" stroke-opacity="0.45" stroke-width="1.2" stroke-dasharray="1.3 1.72"/>');
    } else if (rimStyle === 1) {
      const beadCount = symN * 2;
      for (let i = 0; i < beadCount; i++) {
        const bp = polarPoint(24, 24, rimR, (360 / beadCount) * i);
        parts.push('<circle cx="' + fmt2(bp[0]) + '" cy="' + fmt2(bp[1]) + '" r="0.82" fill="' + (i % 2 === 0 ? c1 : ink) + '" fill-opacity="' + (i % 2 === 0 ? '1' : '0.45') + '"/>');
      }
    } else {
      parts.push('<circle cx="24" cy="24" r="' + fmt2(rimR) + '" fill="none" stroke="' + c2 + '" stroke-width="1.1" stroke-dasharray="3.2 2.2"/>');
    }

    parts.push('<circle cx="24" cy="24" r="' + fmt2(motifOuterR + 0.4) + '" fill="none" stroke="' + ink + '" stroke-opacity="0.18" stroke-width="0.7"/>');

    function drawMotif(type, color, offsetDeg) {
      const step = 360 / symN;
      const g = [];
      for (let i = 0; i < symN; i++) {
        const a = baseRot + offsetDeg + i * step;
        if (type === 0) {
          const p1 = polarPoint(24, 24, motifInnerR, a);
          const p2 = polarPoint(24, 24, midR, a + step * 0.24);
          const p3 = polarPoint(24, 24, motifOuterR, a);
          const p4 = polarPoint(24, 24, midR, a - step * 0.24);
          g.push('<polygon points="' + fmt2(p1[0]) + ',' + fmt2(p1[1]) + ' ' + fmt2(p2[0]) + ',' + fmt2(p2[1]) + ' ' + fmt2(p3[0]) + ',' + fmt2(p3[1]) + ' ' + fmt2(p4[0]) + ',' + fmt2(p4[1]) + '" fill="' + color + '"/>');
        } else if (type === 1) {
          const l1 = polarPoint(24, 24, motifInnerR + 1.5, a - step * 0.34);
          const tip = polarPoint(24, 24, motifOuterR - 0.3, a);
          const r1 = polarPoint(24, 24, motifInnerR + 1.5, a + step * 0.34);
          g.push('<polyline points="' + fmt2(l1[0]) + ',' + fmt2(l1[1]) + ' ' + fmt2(tip[0]) + ',' + fmt2(tip[1]) + ' ' + fmt2(r1[0]) + ',' + fmt2(r1[1]) + '" fill="none" stroke="' + color + '" stroke-width="1.55" stroke-linejoin="miter" stroke-linecap="square"/>');
        } else if (type === 2) {
          const s1 = polarPoint(24, 24, motifInnerR + 1.8, a - step * 0.45);
          const ctrl = polarPoint(24, 24, motifOuterR + 1.2, a);
          const s2 = polarPoint(24, 24, motifInnerR + 1.8, a + step * 0.45);
          g.push('<path d="M' + fmt2(s1[0]) + ',' + fmt2(s1[1]) + ' Q' + fmt2(ctrl[0]) + ',' + fmt2(ctrl[1]) + ' ' + fmt2(s2[0]) + ',' + fmt2(s2[1]) + '" fill="none" stroke="' + color + '" stroke-width="1.45"/>');
        } else if (type === 3) {
          const i1 = polarPoint(24, 24, motifInnerR + 0.4, a - step * 0.14);
          const o1 = polarPoint(24, 24, motifOuterR - 0.2, a - step * 0.22);
          const o2 = polarPoint(24, 24, motifOuterR - 0.2, a + step * 0.22);
          const i2 = polarPoint(24, 24, motifInnerR + 0.4, a + step * 0.14);
          g.push('<polygon points="' + fmt2(i1[0]) + ',' + fmt2(i1[1]) + ' ' + fmt2(o1[0]) + ',' + fmt2(o1[1]) + ' ' + fmt2(o2[0]) + ',' + fmt2(o2[1]) + ' ' + fmt2(i2[0]) + ',' + fmt2(i2[1]) + '" fill="' + color + '"/>');
        } else {
          const dp = polarPoint(24, 24, motifOuterR - 1.8, a);
          const s1 = polarPoint(24, 24, motifInnerR + 0.2, a);
          const s2 = polarPoint(24, 24, motifInnerR + 2.5, a);
          g.push('<line x1="' + fmt2(s1[0]) + '" y1="' + fmt2(s1[1]) + '" x2="' + fmt2(s2[0]) + '" y2="' + fmt2(s2[1]) + '" stroke="' + color + '" stroke-width="1.5" stroke-linecap="round"/>');
          g.push('<circle cx="' + fmt2(dp[0]) + '" cy="' + fmt2(dp[1]) + '" r="1.45" fill="' + color + '"/>');
        }
      }
      return g.join('');
    }

    parts.push(drawMotif(motifA, c1, 0));
    parts.push(drawMotif(motifB, c2, 180 / symN));

    let plateFill, mFill, plateRing;
    if (medallionStyle === 0) {
      plateFill = c1;
      mFill = '#FAF9F6';
      plateRing = ink;
    } else if (medallionStyle === 1) {
      plateFill = '#14171C';
      mFill = (byteAt(9) % 2 === 0) ? '#e8b84b' : '#FAF9F6';
      plateRing = c1;
    } else if (darkField) {
      plateFill = '#FAF9F6';
      mFill = rawC1;
      plateRing = c1;
    } else {
      plateFill = fieldBg;
      mFill = c1;
      plateRing = c1;
    }
    mFill = ensureContrast(mFill, plateFill, COIN_M_CONTRAST);

    parts.push('<circle cx="24" cy="24" r="' + fmt2(medallionR + 1.0) + '" fill="' + fieldBg + '"/>');
    parts.push('<circle cx="24" cy="24" r="' + fmt2(medallionR) + '" fill="' + plateFill + '" stroke="' + plateRing + '" stroke-width="1.3"/>');
    parts.push('<path d="' + COIN_M_PATH + '" fill="' + mFill + '"/>');

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" class="' + escapeAttr(cls) + '" aria-hidden="true">' +
      '<defs><clipPath id="' + cid + '"><circle cx="24" cy="24" r="' + fmt2(outerR) + '"/></clipPath></defs>' +
      '<g clip-path="url(#' + cid + ')">' + parts.join('') + '</g>' +
      '<circle cx="24" cy="24" r="' + fmt2(outerR) + '" fill="none" stroke="' + outerStroke + '" stroke-width="1.25"/>' +
      '<circle cx="24" cy="24" r="' + fmt2(outerR + 0.8) + '" fill="none" stroke="' + (darkField ? '#14171C' : '#FAF9F6') + '" stroke-opacity="0.45" stroke-width="0.7"/>' +
      '</svg>';
  }

  // 中立スタイル3: mosaic（7×7左右対称グリッド＋中央透過印章M）
  function generateMosaicSvg(hexHash, cssClass, shape) {
    const cls = cssClass === undefined ? 'header-wallet-icon' : cssClass;
    const norm = makeNeutralByteAt(hexHash);
    const h = norm.h;
    const byteAt = norm.byteAt;
    const sh = (shape === 'square' || shape === 'circle' || shape === 'rounded') ? shape : 'square';
    const isCircle = sh === 'circle';
    const rx = sh === 'square' ? 0 : 6;

    const palLen = NEUTRAL_PALETTE.length;
    const idx1 = byteAt(0) % palLen;
    const idx2 = (idx1 + 1 + (byteAt(1) % (palLen - 1))) % palLen;
    const c1 = NEUTRAL_PALETTE[idx1];
    const c2 = NEUTRAL_PALETTE[idx2];

    const darkField = (byteAt(2) % 100) < 25;
    const fieldBg = darkField ? '#161920' : '#FAF9F6';
    const borderCol = darkField ? '#FAF9F6' : '#14171C';

    const N = 7;
    const half = 4;
    const grid = [];
    let filled = 0;
    const thresh1 = Math.round(85 * 0.65);
    const thresh2 = 85;

    for (let r = 0; r < N; r++) {
      grid[r] = [0, 0, 0, 0, 0, 0, 0];
      for (let c = 0; c < half; c++) {
        const b = (byteAt((4 + r * half + c) % 31) ^ (r * 19 + c * 37)) % 100;
        const isCorner = (r === 0 || r === N - 1) && c === 0;
        let val = 0;
        if (!(isCircle && isCorner)) {
          if (b < thresh1) val = 1;
          else if (b < thresh2) val = 2;
        }
        grid[r][c] = val;
        grid[r][N - 1 - c] = val;
        if (val > 0) filled += (c === N - 1 - c ? 1 : 2);
      }
    }
    if (filled < N * 2) {
      grid[2][2] = grid[2][4] = 1;
      grid[3][1] = grid[3][5] = 2;
      grid[4][2] = grid[4][4] = 1;
    }

    const cellSpan = 42;
    const cellGap = 0.8;
    const cell = cellSpan / N;
    const start = (48 - cellSpan) / 2;
    const cellsSvg = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const v = grid[r][c];
        if (!v) continue;
        const col = v === 1 ? c1 : c2;
        const x = start + c * cell + cellGap * 0.5;
        const y = start + r * cell + cellGap * 0.5;
        const w = cell - cellGap;
        cellsSvg.push('<rect x="' + fmt2(x) + '" y="' + fmt2(y) + '" width="' + fmt2(w) + '" height="' + fmt2(w) + '" rx="0.50" fill="' + col + '"/>');
      }
    }

    const mSvg =
      '<circle cx="24" cy="24" r="9.50" fill="' + fieldBg + '" fill-opacity="0.65" stroke="' + c1 + '" stroke-width="1.15"/>' +
      '<path d="' + COIN_M_PATH + '" fill="' + (darkField ? '#FAF9F6' : '#14171C') + '" transform="translate(24,24) scale(0.94) translate(-24,-24)"/>';

    const cid = 'mms-mosaic-' + h.slice(0, 8) + '-' + (++identiconClipSeq);
    const clipGeom = isCircle ? '<circle cx="24" cy="24" r="22.4"/>' : '<rect x="2" y="2" width="44" height="44" rx="' + rx + '"/>';
    const bgGeom = isCircle ? '<circle cx="24" cy="24" r="22.4" fill="' + fieldBg + '"/>' : '<rect x="2" y="2" width="44" height="44" rx="' + rx + '" fill="' + fieldBg + '"/>';
    const frameGeom = isCircle
      ? '<circle cx="24" cy="24" r="22.4" fill="none" stroke="' + borderCol + '" stroke-width="1.40"/>'
      : '<rect x="2" y="2" width="44" height="44" rx="' + rx + '" fill="none" stroke="' + borderCol + '" stroke-width="1.40"/>';

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" class="' + escapeAttr(cls) + '" aria-hidden="true">' +
      '<defs><clipPath id="' + cid + '">' + clipGeom + '</clipPath></defs>' +
      bgGeom +
      '<g clip-path="url(#' + cid + ')">' + cellsSvg.join('') + mSvg + '</g>' +
      frameGeom +
      '</svg>';
  }

  function normalizeAvatarStyle(style) {
    const s = String(style || '').trim().toLowerCase();
    return AVATAR_STYLES.indexOf(s) >= 0 ? s : 'archive';
  }

  function readAvatarStyle() {
    const fromCookie = readCookieRaw(COOKIES.avatarStyle);
    if (fromCookie && AVATAR_STYLES.indexOf(fromCookie) >= 0) return fromCookie;
    const ls = getStorage('localStorage');
    if (ls) {
      try {
        const stored = String(ls.getItem(COOKIES.avatarStyle) || '').trim().toLowerCase();
        if (stored && AVATAR_STYLES.indexOf(stored) >= 0) return stored;
      } catch (_err) {}
    }
    return 'archive';
  }

  function writeAvatarStyle(style) {
    const norm = normalizeAvatarStyle(style);
    writeCookieRaw(COOKIES.avatarStyle, norm, 365 * 86400);
    const ls = getStorage('localStorage');
    if (ls) {
      try { ls.setItem(COOKIES.avatarStyle, norm); } catch (_err) {}
    }
    return norm;
  }

  function generateAvatarSvg(hexHash, options) {
    const isStr = typeof options === 'string';
    const o = isStr ? { style: options } : (options || {});
    const style = normalizeAvatarStyle(o.style || o.variant || 'archive');
    const cls = o.cssClass === undefined ? 'header-wallet-icon' : o.cssClass;
    if (style === 'monaa') return generateMonaaSvg(hexHash, cls, o.shape);
    if (style === 'coin') return generateCoinSvg(hexHash, cls);
    if (style === 'mosaic') return generateMosaicSvg(hexHash, cls, o.shape);
    return generateArchiveSvg(hexHash, cls);
  }

  function generateIdenticonSvg(hexHash, cssClass, styleOverride) {
    const activeStyle = styleOverride ? normalizeAvatarStyle(styleOverride) : readAvatarStyle();
    const safeHex = String(hexHash || '0000000000000000').replace(/[^0-9a-f]/gi, '').padEnd(32, '0');
    return generateAvatarSvg(hexHash, { style: activeStyle, cssClass: cssClass }).replace(
      'aria-hidden="true"',
      'aria-hidden="true" data-mms-avatar-hex="' + escapeAttr(safeHex) + '"'
    );
  }

  function applyAvatarStyleToDom(style, container) {
    const next = normalizeAvatarStyle(style || readAvatarStyle());
    const doc = getDoc();
    const scope = container || doc;
    if (!scope || typeof scope.querySelectorAll !== 'function') return next;

    const svgs = scope.querySelectorAll('svg[data-mms-avatar-hex]');
    for (let i = 0; i < svgs.length; i++) {
      const svgEl = svgs[i];
      if (svgEl.getAttribute && svgEl.getAttribute('data-mms-fixed-style')) continue;
      const h = svgEl.getAttribute('data-mms-avatar-hex') || '';
      const cls = svgEl.getAttribute('class') || '';
      svgEl.outerHTML = generateIdenticonSvg(h, cls, next);
    }

    const pickBtns = scope.querySelectorAll('[data-mms-style-pick]');
    for (let i = 0; i < pickBtns.length; i++) {
      const btn = pickBtns[i];
      const active = btn.getAttribute('data-mms-style-pick') === next;
      if (btn.classList && typeof btn.classList.toggle === 'function') {
        btn.classList.toggle('is-active', active);
      }
      if (typeof btn.setAttribute === 'function') {
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
    }

    const dlBtns = scope.querySelectorAll('[data-mms-dl]');
    for (let i = 0; i < dlBtns.length; i++) {
      if (typeof dlBtns[i].setAttribute === 'function') {
        dlBtns[i].setAttribute('data-mms-dl-style', next);
      }
    }

    return next;
  }

  function setAvatarStyle(style) {
    const next = writeAvatarStyle(style);
    applyAvatarStyleToDom(next);
    const doc = getDoc();
    if (doc && typeof doc.dispatchEvent === 'function' && root && typeof root.CustomEvent === 'function') {
      try {
        doc.dispatchEvent(new root.CustomEvent('mms:avatar-style-change', { detail: { style: next } }));
      } catch (_err) {}
    }
    return next;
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

    // 5. 代表史料
    const featN = Math.max(0, Number(c.featuredCount) || 0);
    if (featN >= 5) {
      slots.push(makeAchievementSlot({ id: 'featured', label: '代表史料', tier: 3, name: '代表読破', tooltip: '代表史料：' + featN + ' / 5 記事（最高ランク達成）' }));
    } else if (featN >= 3) {
      slots.push(makeAchievementSlot({ id: 'featured', label: '代表史料', tier: 2, name: '代表精読', tooltip: '代表史料：' + featN + ' / 5 記事／次：金「代表読破」（5記事）' }));
    } else if (featN >= 1) {
      slots.push(makeAchievementSlot({ id: 'featured', label: '代表史料', tier: 1, name: '代表閲覧', tooltip: '代表史料：' + featN + ' / 5 記事／次：銀「代表精読」（3記事）' }));
    } else {
      slots.push(makeAchievementSlot({ id: 'featured', label: '代表史料', tier: 0, name: '代表史料', tooltip: '代表史料：0 / 5 記事／次：銅「代表閲覧」（1記事）' }));
    }

    // 6. 機密開示
    let elapsedSec = 0;
    if (typeof c.secretElapsedSec === 'number' && c.secretElapsedSec >= 0) {
      elapsedSec = Math.floor(c.secretElapsedSec);
    } else if (Number(c.clearanceGrantedAt) > 0) {
      const nowRef = typeof c.nowMs === 'number' ? c.nowMs : Date.now();
      elapsedSec = Math.max(0, Math.floor((nowRef - Number(c.clearanceGrantedAt)) / 1000));
    }
    if (elapsedSec >= 10000000) {
      slots.push(makeAchievementSlot({ id: 'secret', label: '機密開示', tier: 3, name: '全機密開示', tooltip: '機密史料：連携から1,000万秒（約116日）経過・全段階解除' }));
    } else if (elapsedSec >= 100000) {
      slots.push(makeAchievementSlot({ id: 'secret', label: '機密開示', tier: 2, name: '機密上級', tooltip: '機密史料：Stage 3 到達／次：金「全機密開示」（約116日 / 1,000万秒）' }));
    } else if (elapsedSec >= 10) {
      slots.push(makeAchievementSlot({ id: 'secret', label: '機密開示', tier: 1, name: '機密初級', tooltip: '機密史料：Stage 1 到達／次：銀「機密上級」（10万秒）' }));
    } else {
      slots.push(makeAchievementSlot({ id: 'secret', label: '機密開示', tier: 0, name: '機密開示', tooltip: '機密史料：未到達／銅: 10秒 / 銀: 10万秒 / 金: 1,000万秒（約116日）' }));
    }

    // 7. モナカード保有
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

    // 8. カード発行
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

    // 9. 投げ銭支援
    if (tip >= 10) {
      slots.push(makeAchievementSlot({ id: 'tip', label: '投げ銭支援', tier: 3, name: '大口支援', tooltip: '投げ銭支援：' + tip + '回／最高ランク達成' }));
    } else if (tip >= 3) {
      slots.push(makeAchievementSlot({ id: 'tip', label: '投げ銭支援', tier: 2, name: '支援常連', tooltip: '投げ銭支援：' + tip + '回／次：金「大口支援」（10回）' }));
    } else if (tip >= 1) {
      slots.push(makeAchievementSlot({ id: 'tip', label: '投げ銭支援', tier: 1, name: '初支援', tooltip: '投げ銭支援：' + tip + '回／次：銀「支援常連」（3回）' }));
    } else {
      slots.push(makeAchievementSlot({ id: 'tip', label: '投げ銭支援', tier: 0, name: '投げ銭支援', tooltip: '投げ銭支援：' + tip + '回／次：銅「初支援」（1回）' }));
    }

    // 10. もなめし年代記
    const monameshiArc1 = Boolean(c.monameshiArc1);
    if (monameshiArc1) {
      slots.push(makeAchievementSlot({ id: 'monameshi', label: 'もなめし年代記', tier: 2, name: '第1編読了', tooltip: 'もなめし年代記：第1編の読了署名を完了（金: 今後の全編読了で解放予定）' }));
    } else {
      slots.push(makeAchievementSlot({ id: 'monameshi', label: 'もなめし年代記', tier: 0, name: '年代記読了', tooltip: 'もなめし年代記：未署名／銀：第1編の読了署名完了（/monameshi/）' }));
    }

    // 11. 番組表資格
    const isEventQualified = !c.scheduleBlocked && (Boolean(c.eventEligible) || portalDays >= 7 || (held !== null && held >= 5));
    if (isEventQualified) {
      slots.push(makeAchievementSlot({ id: 'schedule', label: '番組表資格', tier: 2, name: '番組表登録可', tooltip: '番組表資格：達成（タイムズ累計7日以上 または モナカード／トークン5種以上保有）' }));
    } else {
      slots.push(makeAchievementSlot({ id: 'schedule', label: '番組表資格', tier: 0, name: '番組表資格', tooltip: '番組表資格：未達成／条件：タイムズ7日以上（現在' + portalDays + '日）または カード／トークン5種以上保有' }));
    }

    // 12. 生誕記念日（JST 1月1日〜3日・三が日）
    if (jan1Attended) {
      slots.push(makeAchievementSlot({ id: 'jan1', label: '生誕記念日', tier: 3, name: '生誕記念参列', tooltip: '生誕記念日：JST 1月1日〜3日（三が日）の接続記録あり／最高ランク達成' }));
    } else {
      slots.push(makeAchievementSlot({ id: 'jan1', label: '生誕記念日', tier: 0, name: '生誕記念日', tooltip: '生誕記念日：未達成／条件：JST 1月1日〜3日（モナコイン生誕記念・三が日）に連携接続' }));
    }

    return slots;
  }

  function evaluateAllAchievements(ctx, extraSlots) {
    const commonSlots = evaluateCommonAchievements(ctx);
    const merged = commonSlots.slice();
    const extras = Array.isArray(extraSlots) ? extraSlots : [];
    for (let i = 0; i < extras.length; i++) {
      const slot = makeAchievementSlot(extras[i]);
      const existingIdx = slot.id ? merged.findIndex(function (s) { return s.id === slot.id; }) : -1;
      if (existingIdx >= 0) {
        merged[existingIdx] = slot;
        continue;
      }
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
    // 動的CLASSは共通優先テーブル（computeDynamicClass）で判定し、サイト間の表記ズレを防止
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

  function expireHostCookieRaw(name) {
    const doc = getDoc();
    if (!doc) return false;
    const loc = getLoc();
    const secure = (loc && loc.protocol === 'https:') ? '; Secure' : '';
    doc.cookie = name + '=; path=/; Max-Age=0; SameSite=Lax' + secure;
    return true;
  }

  function isWalletLoggedOut() {
    return readCookieRaw(COOKIES.walletOut) === '1';
  }

  function readWallet(fallbackKey) {
    const fromCookie = readCookieRaw(COOKIES.wallet);
    if (fromCookie) return fromCookie;
    if (isWalletLoggedOut()) {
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
      return '';
    }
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
    writeCookieRaw(COOKIES.walletOut, '', 0);
    expireHostCookieRaw(COOKIES.walletOut);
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
    expireHostCookieRaw(COOKIES.wallet);
    writeCookieRaw(COOKIES.walletOut, '1', 30 * 86400);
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
    const empty = { m: 0, d: 0, b: 0, mt: 0, tip: 0, f: 0, ga: 0, mn: 0 };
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
        f: toNonNegInt(parsed.f),
        ga: toNonNegInt(parsed.ga),
        mn: toNonNegInt(parsed.mn),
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
    if (jstNow.getUTCMonth() === 0 && jstNow.getUTCDate() >= 1 && jstNow.getUTCDate() <= 3) {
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

  function getIdenticonStandaloneSvg(hexHash, size, options) {
    const px = Math.max(48, Math.min(2048, Math.floor(Number(size) || 512)));
    const o = typeof options === 'string' ? { style: options } : (options || {});
    const style = normalizeAvatarStyle(o.style || o.variant || 'archive');
    const baseSvg = style === 'archive'
      ? generateArchiveSvg(hexHash, '')
      : generateAvatarSvg(hexHash, { style: style, cssClass: '', shape: o.shape });
    const rawSvg = baseSvg.replace(
      'viewBox="0 0 48 48" class="" aria-hidden="true"',
      'viewBox="0 0 48 48" width="' + px + '" height="' + px + '"'
    );
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + rawSvg;
  }

  function triggerBrowserDownload(url, filename, shouldRevoke) {
    const doc = getDoc();
    if (!doc || typeof doc.createElement !== 'function') return false;
    const a = doc.createElement('a');
    a.href = url;
    a.download = filename;
    if (a.style) a.style.display = 'none';
    const body = doc.body || null;
    if (body && typeof body.appendChild === 'function') {
      body.appendChild(a);
    }
    if (typeof a.click === 'function') {
      a.click();
    }
    if (body && typeof body.removeChild === 'function' && a.parentNode === body) {
      body.removeChild(a);
    }
    if (shouldRevoke && root && root.URL && typeof root.URL.revokeObjectURL === 'function') {
      if (typeof root.setTimeout === 'function') {
        root.setTimeout(function () {
          try { root.URL.revokeObjectURL(url); } catch (_err) {}
        }, 1000);
      } else {
        try { root.URL.revokeObjectURL(url); } catch (_err) {}
      }
    }
    return true;
  }

  function downloadIdenticonSvg(hexHash, filename, options) {
    const doc = getDoc();
    if (!doc || typeof doc.createElement !== 'function') return false;
    const o = typeof options === 'string' ? { style: options } : (options || {});
    const style = normalizeAvatarStyle(o.style || o.variant || 'archive');
    const svgText = getIdenticonStandaloneSvg(hexHash, 512, o);
    const meta = getIdenticonMeta(hexHash);
    const prefix = style === 'archive' ? 'mms-avatar-' : ('mms-avatar-' + style + '-');
    const fname = String(filename || (prefix + meta.cardNo + '.svg'));
    if (root && typeof root.Blob === 'function' && root.URL && typeof root.URL.createObjectURL === 'function') {
      const blob = new root.Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
      const url = root.URL.createObjectURL(blob);
      return triggerBrowserDownload(url, fname, true);
    }
    const dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
    return triggerBrowserDownload(dataUrl, fname, false);
  }

  function downloadIdenticonPng(hexHash, size, filename, options) {
    const doc = getDoc();
    const ImageCtor = root && typeof root.Image === 'function' ? root.Image : null;
    if (!doc || typeof doc.createElement !== 'function' || !ImageCtor) {
      return Promise.resolve(false);
    }
    const o = typeof options === 'string' ? { style: options } : (options || {});
    const style = normalizeAvatarStyle(o.style || o.variant || 'archive');
    const px = Math.max(64, Math.min(2048, Math.floor(Number(size) || 512)));
    const svgText = getIdenticonStandaloneSvg(hexHash, px, o);
    const meta = getIdenticonMeta(hexHash);
    const prefix = style === 'archive' ? 'mms-avatar-' : ('mms-avatar-' + style + '-');
    const fname = String(filename || (prefix + meta.cardNo + '.png'));
    const canBlobUrl = Boolean(root && typeof root.Blob === 'function' && root.URL && typeof root.URL.createObjectURL === 'function');
    let svgBlobUrl = '';
    const srcUrl = canBlobUrl
      ? (svgBlobUrl = root.URL.createObjectURL(new root.Blob([svgText], { type: 'image/svg+xml;charset=utf-8' })))
      : ('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText));

    const cleanupSvgUrl = function () {
      if (svgBlobUrl && root && root.URL && typeof root.URL.revokeObjectURL === 'function') {
        try { root.URL.revokeObjectURL(svgBlobUrl); } catch (_err) {}
        svgBlobUrl = '';
      }
    };

    return new Promise(function (resolve) {
      const img = new ImageCtor();
      img.onload = function () {
        cleanupSvgUrl();
        try {
          const canvas = doc.createElement('canvas');
          canvas.width = px;
          canvas.height = px;
          const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
          if (!ctx) {
            resolve(false);
            return;
          }
          ctx.drawImage(img, 0, 0, px, px);
          if (typeof canvas.toBlob === 'function') {
            canvas.toBlob(function (blob) {
              if (blob && root && root.URL && typeof root.URL.createObjectURL === 'function') {
                const pngUrl = root.URL.createObjectURL(blob);
                resolve(triggerBrowserDownload(pngUrl, fname, true));
                return;
              }
              try {
                resolve(triggerBrowserDownload(canvas.toDataURL('image/png'), fname, false));
              } catch (_err) {
                resolve(false);
              }
            }, 'image/png');
            return;
          }
          resolve(triggerBrowserDownload(canvas.toDataURL('image/png'), fname, false));
        } catch (_err) {
          resolve(false);
        }
      };
      img.onerror = function () {
        cleanupSvgUrl();
        resolve(false);
      };
      try {
        img.src = srcUrl;
      } catch (_err) {
        cleanupSvgUrl();
        resolve(false);
      }
    });
  }

  function bindIdCardDownloadHandler() {
    const doc = getDoc();
    if (!doc || typeof doc.addEventListener !== 'function' || doc.__mmsIdDownloadBound) return;
    doc.__mmsIdDownloadBound = true;
    doc.addEventListener('click', function (e) {
      const logoutBtn = e && e.target && typeof e.target.closest === 'function'
        ? e.target.closest('[data-mms-logout]')
        : null;
      if (logoutBtn) {
        if (typeof doc.dispatchEvent === 'function' && root && typeof root.CustomEvent === 'function') {
          try {
            doc.dispatchEvent(new root.CustomEvent('mms:logout-request', { bubbles: true, cancelable: true, detail: { source: 'id-card' } }));
          } catch (_err) {}
        }
        return;
      }
      const styleBtn = e && e.target && typeof e.target.closest === 'function'
        ? e.target.closest('[data-mms-style-pick]')
        : null;
      if (styleBtn) {
        const picked = styleBtn.getAttribute('data-mms-style-pick') || 'archive';
        setAvatarStyle(picked);
        return;
      }
      const target = e && e.target && typeof e.target.closest === 'function'
        ? e.target.closest('[data-mms-dl]')
        : null;
      if (!target) return;
      const fmt = target.getAttribute('data-mms-dl');
      const h = target.getAttribute('data-mms-hex') || '';
      const dlStyle = target.getAttribute('data-mms-dl-style') || readAvatarStyle();
      if (fmt === 'svg') {
        downloadIdenticonSvg(h, null, { style: dlStyle });
      } else if (fmt === 'png') {
        if (target.disabled) return;
        target.disabled = true;
        const reset = function () { target.disabled = false; };
        downloadIdenticonPng(h, 512, null, { style: dlStyle }).then(reset, reset);
      }
    });
  }

  function renderIdCardHtml(opts) {
    const o = opts || {};
    const addr = String(o.addr || '').trim();
    const hex = String(o.hex || DEFAULT_GUEST_HASH);
    const safeHex = hex.replace(/[^0-9a-f]/gi, '').padEnd(32, '0');
    const meta = getIdenticonMeta(hex);
    const ctx = Object.assign({}, o.ctx || {}, { addr: addr });
    const ach = o.achievements || evaluateAllAchievements(ctx, o.extraSlots || []);
    const headerTitle = String(o.headerTitle || 'にすた史料編纂局 / ARCHIVE ID');
    const achievementsHeading = String(o.achievementsHeading || 'ACHIEVEMENTS');
    const showAvatarDownload = o.showAvatarDownload !== false;
    const showStyleSwitcher = o.showStyleSwitcher !== false;
    const showLogout = Boolean(o.showLogout);
    const logoutLabel = String(o.logoutLabel || 'ログアウト');
    const activeStyle = readAvatarStyle();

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
      : '';
    const dlHtml = showAvatarDownload
      ? '<span class="id-card-dl-group" role="group" aria-label="アイコン画像を保存">' +
          '<span class="id-card-dl-label">ICON</span>' +
          '<button type="button" class="id-card-dl-btn" data-mms-dl="png" data-mms-hex="' + escapeAttr(safeHex) + '" data-mms-dl-style="' + escapeAttr(activeStyle) + '" title="512×512 PNG形式でアバター画像を保存">PNG</button>' +
          '<button type="button" class="id-card-dl-btn" data-mms-dl="svg" data-mms-hex="' + escapeAttr(safeHex) + '" data-mms-dl-style="' + escapeAttr(activeStyle) + '" title="SVG形式でアバター画像を保存">SVG</button>' +
        '</span>'
      : '';
    const styleSwitcherRowHtml = showStyleSwitcher
      ? '<div class="id-card-meta-row id-card-style-row">' +
          '<span class="id-card-label">AVATAR</span>' +
          '<span class="id-card-style-group" role="group" aria-label="表示アイコンスタイル切替">' +
            AVATAR_STYLES.map(function (st) {
              const active = st === activeStyle;
              return '<button type="button" class="id-card-style-btn' + (active ? ' is-active' : '') + '" data-mms-style-pick="' + st + '" aria-pressed="' + (active ? 'true' : 'false') + '">' + escapeHtml(AVATAR_STYLE_LABELS[st] || st) + '</button>';
            }).join('') +
          '</span>' +
        '</div>'
      : '';
    const logoutHtml = showLogout
      ? '<button type="button" class="id-card-logout-btn" data-mms-logout title="ウォレット連携を解除してログアウト">' + escapeHtml(logoutLabel) + '</button>'
      : '';
    const rightParts = [];
    if (footerRightHtml) rightParts.push(footerRightHtml);
    if (dlHtml) rightParts.push(dlHtml);
    if (logoutHtml) rightParts.push(logoutHtml);
    const footerRightBlock = rightParts.length
      ? '<span class="id-card-footer-right">' + rightParts.join('') + '</span>'
      : '';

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
          styleSwitcherRowHtml +
        '</div>' +
      '</div>' +
      (statsHtml ? '<div class="id-card-stats-grid">' + statsHtml + '</div>' : '') +
      '<div class="id-card-badges-section">' +
        '<div class="id-card-badges-head">' +
          '<span>' + escapeHtml(achievementsHeading) + '</span>' +
        '</div>' +
        '<div class="id-card-badges">' + badgesHtml + '</div>' +
      '</div>' +
      '<div class="id-card-footer">' +
        '<span class="id-card-sha">SHA-256: ' + escapeHtml(hex.slice(0, 16)) + '</span>' +
        footerRightBlock +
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

  bindIdCardDownloadHandler();

  return {
    VERSION: VERSION,
    DEFAULT_GUEST_HASH: DEFAULT_GUEST_HASH,
    AVATAR_STYLES: AVATAR_STYLES.slice(),
    MOSAIC_PALETTE: MOSAIC_PALETTE.slice(),
    NEUTRAL_PALETTE: NEUTRAL_PALETTE.slice(),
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
    generateArchiveSvg: generateArchiveSvg,
    generateMonaaSvg: generateMonaaSvg,
    generateCoinSvg: generateCoinSvg,
    generateMosaicSvg: generateMosaicSvg,
    generateAvatarSvg: generateAvatarSvg,
    readAvatarStyle: readAvatarStyle,
    writeAvatarStyle: writeAvatarStyle,
    setAvatarStyle: setAvatarStyle,
    applyAvatarStyleToDom: applyAvatarStyleToDom,
    getIdenticonStandaloneSvg: getIdenticonStandaloneSvg,
    downloadIdenticonSvg: downloadIdenticonSvg,
    downloadIdenticonPng: downloadIdenticonPng,
    makeAchievementSlot: makeAchievementSlot,
    computeRank: computeRank,
    evaluateCommonAchievements: evaluateCommonAchievements,
    evaluateAllAchievements: evaluateAllAchievements,
    isSharedDomain: isSharedDomain,
    isWalletLoggedOut: isWalletLoggedOut,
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
