/*!
 * mms-shared / mms-avatar.js v1.7.0
 * @license MIT
 * Copyright (c) 2026 monacoinista
 * 外部サイト向け超軽量モナコイン共通アバター埋め込みライブラリ（ゼロ依存・単体動作）
 * 対応スタイル: monaa（破線モナー・標準） / coin（丸コイン紋章） / mosaic（幾何学モザイク） / archive（史料編纂局）
 * 使い方:
 *   <script src="https://monacoinista.github.io/mms-shared/mms-avatar.js" defer></script>
 *   <mms-avatar address="M..." variant="monaa" size="48"></mms-avatar>
 *   または <span data-mms-avatar="M..." data-mms-variant="coin" data-mms-size="32"></span>
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    root.MmsAvatar = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (root) {
  'use strict';

  const VERSION = '1.7.0';
  const DEFAULT_GUEST_HASH = '5a3c9e71b2408f6d1a2b3c4d5e6f7081';
  const STYLES = ['monaa', 'coin', 'mosaic', 'archive'];

  const MOSAIC_PALETTE = ['#c84b31', '#2b5b84', '#d9a441', '#3a7d5c', '#0B0C0E', '#FAF9F6'];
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

  const NEUTRAL_PALETTE = ['#d49a2a', '#c84b31', '#2b5b84', '#2f7d57', '#6b4c9a', '#b84a6e', '#2c7a7b', '#b86b27', '#3d5a80', '#5f7161'];
  const CONFETTI_PALETTE = ['#e05a47', '#ec8c32', '#e4b83b', '#87b844', '#38a169', '#2b9ea8', '#3b82c4', '#4f63b5', '#7c5cbf', '#b4559c', '#d9587a', '#64748b'];
  const MONAA_BODY_COLORS = ['#FFFFFF', '#FBF4DF', '#EADCC8', '#D3D9E2', '#FCE4EC', '#E0F2E9', '#E1F0FA', '#EDE7F6', '#FDEBD0', '#F3E5AB'];
  const MONAA_ACCENT_PALETTE = ['#c84b31', '#2b5b84', '#d49a2a', '#2f7d57', '#6b4c9a', '#b84a6e', '#2c7a7b', '#d9587a', '#4f63b5', '#ec8c32'];
  const MONAA_NECK_PARTS = ['bowtie', 'necktie', 'scarf', 'ribbon_drop'];
  const MONAA_FACE_PARTS = ['whiskers', 'mustache', 'glasses', 'blush'];
  const MONAA_STROKE_TINTS = ['#2D313A', '#2D313A', '#4A3B32', '#4B2E4E', '#2A3F52'];
  const COIN_M_PATH = 'M17.4,29.1 L19.1,18.6 L24.0,23.8 L28.9,18.6 L30.6,29.1 L27.9,29.1 L27.7,23.5 L24.0,27.8 L20.3,23.5 L20.1,29.1 Z';
  const MONAA_BODY_PATH = 'M11.0,48.5 C11.4,42.5 12.8,37.8 14.7,34.8 C12.1,32.5 10.95,29.5 10.95,25.5 C10.95,21.0 13.2,16.5 14.2,14.4 L16.0,9.3 Q16.3,8.6 16.9,9.3 L20.6,15.6 L27.4,15.6 L31.1,9.3 Q31.7,8.6 32.0,9.3 L33.8,14.4 C34.8,16.5 37.05,21.0 37.05,25.5 C37.05,29.5 35.9,32.5 33.3,34.8 C35.2,37.8 36.6,42.5 37.0,48.5 Z';

  let clipSeq = 0;
  const hashCache = new Map();

  function getDoc() {
    return root && root.document ? root.document : null;
  }

  function escapeAttr(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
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

  async function sha256Hex(text) {
    const input = normalizeAddressInput(text);
    if (!input) return DEFAULT_GUEST_HASH;
    if (hashCache.has(input)) return hashCache.get(input);
    const subtle = (root && root.crypto && root.crypto.subtle) ? root.crypto.subtle : null;
    const Encoder = root && typeof root.TextEncoder === 'function' ? root.TextEncoder : (typeof TextEncoder === 'function' ? TextEncoder : null);
    let out = '';
    if (subtle && Encoder) {
      try {
        const buf = await subtle.digest('SHA-256', new Encoder().encode(input));
        out = Array.from(new Uint8Array(buf)).map(function (b) {
          return b.toString(16).padStart(2, '0');
        }).join('');
      } catch (_err) {}
    }
    if (!out) out = sha256PureHex(input);
    if (hashCache.size > 500) hashCache.clear();
    hashCache.set(input, out);
    return out;
  }

  function normalizeHex(hexHash, minLen) {
    const clean = String(hexHash || DEFAULT_GUEST_HASH).replace(/[^0-9a-f]/gi, '');
    return (clean || DEFAULT_GUEST_HASH).padEnd(minLen || 64, '0');
  }

  function getCardNo(hexHash) {
    const h = normalizeHex(hexHash, 32);
    return 'MMS-' + h.slice(0, 4).toUpperCase() + '-' + h.slice(4, 8).toUpperCase();
  }

  function makeByteAt(hexHash, padLen) {
    const h = normalizeHex(hexHash, padLen || 64);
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

  function normalizeVariant(v) {
    const s = String(v || '').trim().toLowerCase();
    return STYLES.indexOf(s) >= 0 ? s : 'monaa';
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

  function generateMonaaSvg(hexHash, cssClass, shape) {
    const cls = cssClass === undefined ? 'mms-avatar-svg' : cssClass;
    const norm = makeByteAt(hexHash, 64);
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
    const cid = 'mms-av-monaa-' + h.slice(0, 8) + '-' + (++clipSeq);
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

  function generateCoinSvg(hexHash, cssClass) {
    const cls = cssClass === undefined ? 'mms-avatar-svg' : cssClass;
    const norm = makeByteAt(hexHash, 64);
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

    const cid = 'mms-av-coin-' + h.slice(0, 8) + '-' + (++clipSeq);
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

  function generateMosaicSvg(hexHash, cssClass, shape) {
    const cls = cssClass === undefined ? 'mms-avatar-svg' : cssClass;
    const norm = makeByteAt(hexHash, 64);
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

    const cid = 'mms-av-mosaic-' + h.slice(0, 8) + '-' + (++clipSeq);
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

  function generateArchiveSvg(hexHash, cssClass) {
    const cls = cssClass === undefined ? 'mms-avatar-svg' : cssClass;
    const h = String(hexHash || '0000000000000000').replace(/[^0-9a-f]/gi, '').padEnd(32, '0');
    const byteAt = function (i) {
      const idx = (i * 2) % (h.length - 1);
      return parseInt(h.slice(idx, idx + 2), 16) || 0;
    };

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

    const px = [];
    const cols = 10, rows = 2, mx = 8, my = 36.2, cw = 3.2, ch = 3.4, bd = 0.8;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const shade = MOSAIC_PALETTE[byteAt(6 + r * cols + c) % MOSAIC_PALETTE.length];
        px.push('<rect x="' + (mx + c * cw).toFixed(1) + '" y="' + (my + r * ch).toFixed(1) + '" width="' + cw + '" height="' + ch + '" fill="' + shade + '"/>');
      }
    }
    const chestMask = '<rect x="' + (mx - bd).toFixed(1) + '" y="' + (my - bd).toFixed(1) + '" width="' + (cols * cw + 2 * bd).toFixed(1) + '" height="' + (rows * ch + 2 * bd).toFixed(1) + '" fill="#0B0C0E"/>' + px.join('');

    const clipId = 'mms-av-arc-' + h.slice(0, 8) + '-' + (++clipSeq);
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

  function generateSvg(hexHash, opts) {
    const o = typeof opts === 'string' ? { variant: opts } : (opts || {});
    const variant = normalizeVariant(o.variant || o.style || o.theme || 'monaa');
    const cls = o.cssClass === undefined ? 'mms-avatar-svg' : o.cssClass;
    let svg;
    if (variant === 'coin') svg = generateCoinSvg(hexHash, cls);
    else if (variant === 'mosaic') svg = generateMosaicSvg(hexHash, cls, o.shape);
    else if (variant === 'archive') svg = generateArchiveSvg(hexHash, cls);
    else svg = generateMonaaSvg(hexHash, cls, o.shape);

    if (o.size) {
      const px = Math.max(12, Math.min(2048, Math.floor(Number(o.size) || 48)));
      svg = svg.replace('viewBox="0 0 48 48"', 'viewBox="0 0 48 48" width="' + px + '" height="' + px + '"');
    }
    return svg;
  }

  function getStandaloneSvg(hexHash, size, opts) {
    const px = Math.max(48, Math.min(2048, Math.floor(Number(size) || 512)));
    const o = typeof opts === 'string' ? { variant: opts } : (opts || {});
    const raw = generateSvg(hexHash, {
      variant: o.variant || o.style || o.theme || 'monaa',
      shape: o.shape,
      cssClass: '',
    }).replace(
      'viewBox="0 0 48 48" class="" aria-hidden="true"',
      'viewBox="0 0 48 48" width="' + px + '" height="' + px + '"'
    );
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + raw;
  }

  function triggerDownload(url, filename, shouldRevoke) {
    const doc = getDoc();
    if (!doc || typeof doc.createElement !== 'function') return false;
    const a = doc.createElement('a');
    a.href = url;
    a.download = filename;
    if (a.style) a.style.display = 'none';
    const body = doc.body || null;
    if (body && typeof body.appendChild === 'function') body.appendChild(a);
    if (typeof a.click === 'function') a.click();
    if (body && typeof body.removeChild === 'function' && a.parentNode === body) body.removeChild(a);
    if (shouldRevoke && root && root.URL && typeof root.URL.revokeObjectURL === 'function') {
      if (typeof root.setTimeout === 'function') {
        root.setTimeout(function () { try { root.URL.revokeObjectURL(url); } catch (_err) {} }, 1000);
      } else {
        try { root.URL.revokeObjectURL(url); } catch (_err) {}
      }
    }
    return true;
  }

  function downloadSvg(hexHash, filename, opts) {
    const doc = getDoc();
    if (!doc || typeof doc.createElement !== 'function') return false;
    const o = typeof opts === 'string' ? { variant: opts } : (opts || {});
    const variant = normalizeVariant(o.variant || o.style || o.theme || 'monaa');
    const svgText = getStandaloneSvg(hexHash, 512, o);
    const fname = String(filename || ('mms-avatar-' + variant + '-' + getCardNo(hexHash) + '.svg'));
    if (root && typeof root.Blob === 'function' && root.URL && typeof root.URL.createObjectURL === 'function') {
      const url = root.URL.createObjectURL(new root.Blob([svgText], { type: 'image/svg+xml;charset=utf-8' }));
      return triggerDownload(url, fname, true);
    }
    return triggerDownload('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText), fname, false);
  }

  function downloadPng(hexHash, size, filename, opts) {
    const doc = getDoc();
    const ImageCtor = root && typeof root.Image === 'function' ? root.Image : null;
    if (!doc || typeof doc.createElement !== 'function' || !ImageCtor) return Promise.resolve(false);
    const o = typeof opts === 'string' ? { variant: opts } : (opts || {});
    const variant = normalizeVariant(o.variant || o.style || o.theme || 'monaa');
    const px = Math.max(64, Math.min(2048, Math.floor(Number(size) || 512)));
    const svgText = getStandaloneSvg(hexHash, px, o);
    const fname = String(filename || ('mms-avatar-' + variant + '-' + getCardNo(hexHash) + '.png'));
    const canBlob = Boolean(root && typeof root.Blob === 'function' && root.URL && typeof root.URL.createObjectURL === 'function');
    let svgBlobUrl = '';
    const srcUrl = canBlob
      ? (svgBlobUrl = root.URL.createObjectURL(new root.Blob([svgText], { type: 'image/svg+xml;charset=utf-8' })))
      : ('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText));

    const cleanup = function () {
      if (svgBlobUrl && root && root.URL && typeof root.URL.revokeObjectURL === 'function') {
        try { root.URL.revokeObjectURL(svgBlobUrl); } catch (_err) {}
        svgBlobUrl = '';
      }
    };

    return new Promise(function (resolve) {
      const img = new ImageCtor();
      img.onload = function () {
        cleanup();
        try {
          const canvas = doc.createElement('canvas');
          canvas.width = px;
          canvas.height = px;
          const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
          if (!ctx) { resolve(false); return; }
          ctx.drawImage(img, 0, 0, px, px);
          if (typeof canvas.toBlob === 'function') {
            canvas.toBlob(function (blob) {
              if (blob && root && root.URL && typeof root.URL.createObjectURL === 'function') {
                resolve(triggerDownload(root.URL.createObjectURL(blob), fname, true));
                return;
              }
              try { resolve(triggerDownload(canvas.toDataURL('image/png'), fname, false)); }
              catch (_err) { resolve(false); }
            }, 'image/png');
            return;
          }
          resolve(triggerDownload(canvas.toDataURL('image/png'), fname, false));
        } catch (_err) {
          resolve(false);
        }
      };
      img.onerror = function () { cleanup(); resolve(false); };
      try { img.src = srcUrl; } catch (_err) { cleanup(); resolve(false); }
    });
  }

  async function resolveHexFromAttrs(address, hash) {
    const cleanHash = String(hash || '').replace(/[^0-9a-f]/gi, '');
    if (cleanHash.length >= 16) return cleanHash.padEnd(64, '0');
    const addr = String(address || '').trim();
    if (addr) return await sha256Hex(addr);
    return DEFAULT_GUEST_HASH;
  }

  async function hydrateElement(el) {
    if (!el || typeof el.getAttribute !== 'function') return;
    const addr = el.getAttribute('data-mms-avatar') || el.getAttribute('data-mms-address') || '';
    const hash = el.getAttribute('data-mms-hash') || '';
    const variant = normalizeVariant(el.getAttribute('data-mms-variant') || el.getAttribute('data-mms-theme') || 'monaa');
    const shape = el.getAttribute('data-mms-shape') || '';
    const size = Math.max(12, Math.min(512, Math.floor(Number(el.getAttribute('data-mms-size')) || 48)));
    const showLabel = el.hasAttribute('data-mms-label') && el.getAttribute('data-mms-label') !== 'false';
    const hex = await resolveHexFromAttrs(addr, hash);
    const idNo = getCardNo(hex);
    const svg = generateSvg(hex, { variant: variant, shape: shape, size: size, cssClass: 'mms-avatar-svg' });

    el.innerHTML = showLabel
      ? '<span style="display:inline-flex;align-items:center;gap:6px;vertical-align:middle;">' +
          svg +
          '<span style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:1;">' + escapeAttr(idNo) + '</span>' +
        '</span>'
      : svg;
    if (!el.getAttribute('title')) el.setAttribute('title', 'Monacoin ID ' + idNo);
  }

  function hydrate(container) {
    const doc = getDoc();
    const target = container || doc;
    if (!target || typeof target.querySelectorAll !== 'function') return Promise.resolve();
    const nodes = target.querySelectorAll('[data-mms-avatar],[data-mms-hash]');
    const jobs = [];
    for (let i = 0; i < nodes.length; i++) {
      jobs.push(hydrateElement(nodes[i]));
    }
    return Promise.all(jobs);
  }

  function registerCustomElement() {
    if (!root || !root.customElements || typeof root.HTMLElement !== 'function') return;
    if (typeof root.customElements.get === 'function' && root.customElements.get('mms-avatar')) return;

    class MmsAvatarElement extends root.HTMLElement {
      static get observedAttributes() {
        return ['address', 'hash', 'variant', 'theme', 'size', 'shape', 'label', 'alt', 'title'];
      }

      constructor() {
        super();
        this._renderSeq = 0;
        this._shadow = typeof this.attachShadow === 'function' ? this.attachShadow({ mode: 'open' }) : null;
      }

      connectedCallback() {
        this._render();
      }

      attributeChangedCallback() {
        this._render();
      }

      async _render() {
        const seq = ++this._renderSeq;
        const addr = this.getAttribute('address') || '';
        const hash = this.getAttribute('hash') || '';
        const variant = normalizeVariant(this.getAttribute('variant') || this.getAttribute('theme') || 'monaa');
        const shape = this.getAttribute('shape') || '';
        const size = Math.max(12, Math.min(512, Math.floor(Number(this.getAttribute('size')) || 48)));
        const showLabel = this.hasAttribute('label') && this.getAttribute('label') !== 'false';

        const hex = await resolveHexFromAttrs(addr, hash);
        if (seq !== this._renderSeq) return;

        const idNo = getCardNo(hex);
        const altText = this.getAttribute('alt') || this.getAttribute('title') || ('Monacoin ID ' + idNo);
        const svg = generateSvg(hex, { variant: variant, shape: shape, size: size, cssClass: 'mms-svg' });

        const html =
          '<style>' +
            ':host{display:inline-flex;align-items:center;gap:6px;vertical-align:middle;line-height:0;}' +
            '.mms-svg{display:block;width:' + size + 'px;height:' + size + 'px;flex-shrink:0;}' +
            '.mms-lbl{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:1.2;color:inherit;}' +
          '</style>' +
          '<span role="img" aria-label="' + escapeAttr(altText) + '" title="' + escapeAttr(altText) + '" style="display:inline-flex;align-items:center;gap:6px;">' +
            svg +
            (showLabel ? '<span class="mms-lbl">' + escapeAttr(idNo) + '</span>' : '') +
          '</span>';

        if (this._shadow) {
          this._shadow.innerHTML = html;
        } else {
          this.innerHTML = svg;
        }
      }
    }

    try {
      root.customElements.define('mms-avatar', MmsAvatarElement);
    } catch (_err) {}
  }

  registerCustomElement();
  const doc = getDoc();
  if (doc) {
    if (doc.readyState === 'loading' && typeof doc.addEventListener === 'function') {
      doc.addEventListener('DOMContentLoaded', function () { hydrate(doc); });
    } else if (typeof doc.querySelectorAll === 'function') {
      hydrate(doc);
    }
  }

  return {
    VERSION: VERSION,
    DEFAULT_GUEST_HASH: DEFAULT_GUEST_HASH,
    STYLES: STYLES.slice(),
    NEUTRAL_PALETTE: NEUTRAL_PALETTE.slice(),
    sha256Hex: sha256Hex,
    getCardNo: getCardNo,
    generateMonaaSvg: generateMonaaSvg,
    generateCoinSvg: generateCoinSvg,
    generateMosaicSvg: generateMosaicSvg,
    generateArchiveSvg: generateArchiveSvg,
    generateSvg: generateSvg,
    getStandaloneSvg: getStandaloneSvg,
    downloadSvg: downloadSvg,
    downloadPng: downloadPng,
    hydrate: hydrate,
  };
});
