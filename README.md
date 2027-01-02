# mms-shared

**にすた史料編纂局（`n-ista.org`）** と **モナコイニック・タイムズ（`portal.n-ista.org`）**（および将来の関連サイト）で共有する、統一規格ライブラリです。

- ビルド不要・外部依存ゼロ（`mms-id.js` + `mms-id.css` ／ 外部サイト軽量埋め込み用 `mms-avatar.js`）
- 配信URL（GitHub Pages）:
  - `https://monacoinista.github.io/mms-shared/mms-id.js`
  - `https://monacoinista.github.io/mms-shared/mms-id.css`
  - `https://monacoinista.github.io/mms-shared/mms-avatar.js`（外部サイト向け軽量アバター単体版・ゼロ依存）
  - `https://monacoinista.github.io/mms-shared/embed.html`（埋め込みコード生成＆PNG/SVG保存ページ）

## 統合されている規格
1. **検閲シルエットSVG**：角丸フレーム（`rx=5`）・太めランダム破線リング（幅`2.2` / 8ペア不規則）・帽子4種（帽子なし70% / レア3種各10%）・顔暗色9×9モザイク丸（`#0B0C0E`, `#22252a`, `#353940`）＋レトロ金（`#d9a441`）モナコイン風M・胸10×2ヴィンテージ新聞6色モザイク帯（`#c84b31`, `#2b5b84`, `#d9a441`, `#3a7d5c`, `#0B0C0E`, `#FAF9F6`）
2. **IDメタ＆動的CLASS**：`MMS-XXXX-XXXX`、`DIRECTOR_ADDRESSES`（固定で `史料編纂局長`）、共通8実績ベースの `computeDynamicClass(achs, addr)`
3. **共通12実績＋全体ランク枠（全サイト統一表示）**：`visit` / `cross` / `articles` / `matome` / `featured` / `secret` / `card` / `issue` / `tip` / `monameshi` / `schedule` / `jan1`（銅=1 / 銀=2 / 金=3、`STANDARD` 0 / `BRONZE` 1–7 / `SILVER` 8–15 / `GOLD` 16+）。`jan1`（生誕記念日）は JST 1月1日〜3日（三が日）の接続記録を許容します。
4. **サイト拡張実績の差し込み（任意）**：`extraSlots` オプションで追加可能（既存IDと同名の場合は重複せず上書き、追加分は動的 `CLASS` 判定から除外）
5. **アバター表示スタイル一括切替＆画像エクスポート**：
   - IDカード内の `AVATAR` 行（`史料` / `モナー` / `コイン` / `モザイク`）で表示スタイルを切替でき、ページ内の全アバター（自分・ヘッダー・他人一覧・モーダル）を一括切替＆横断Cookie `mms_avatar_style`（`.n-ista.org` / 365日）で同期します（初回デフォルト：`archive`、`showStyleSwitcher: false` で非表示化可能）
   - IDカードフッターの `PNG`（512×512） / `SVG` ボタンは選択中スタイルで保存可能（`showAvatarDownload: false` で非表示化可能）。API：`getIdenticonStandaloneSvg(hexHash, size, options)` / `downloadIdenticonSvg(hexHash, filename, options)` / `downloadIdenticonPng(hexHash, size, filename, options)` / `readAvatarStyle()` / `writeAvatarStyle(style)` / `setAvatarStyle(style)`（`mms:avatar-style-change` イベント発火）
   - `showLogout: true`（既定 `false`）で IDカードフッターに統一「ログアウト」ボタンを表示（`logoutLabel` で文言変更可）。押下時に `document` へ `mms:logout-request` イベントを発火します。
6. **`.n-ista.org` 横断Cookie層**：
   - `mms_wallet`：共通ログインアドレス
   - `mms_wallet_out`：横断ログアウト同期フラグ（ログアウト時に `1` を 30日間セット、再ログイン時に削除。`readWallet()` が `sessionStorage` / `localStorage` の古い残骸を自動掃除して両サイトを連動ログアウトします）
   - `mms_stats`：編纂局側が書き込み（`m, d, b, mt, tip` に加え `f`［代表史料数］・`ga`［連携開始Unix秒］・`mn`［年代記第1編読了］を後方互換で共有。ポータル側は `MmsId.readStats()` で読み取り専用）
   - `mms_portal_stats`：ポータル側の来訪日数共有（`writePortalStats` / `readPortalStats`）
7. **Monaparty v2 照会**：`mb.monachaya.party/v2` から保有数・発行数を並列取得（`sessionStorage` 5分キャッシュ、失敗時は非キャッシュ）

## 導入例

```html
<link rel="stylesheet" href="https://monacoinista.github.io/mms-shared/mms-id.css" />
<script src="https://monacoinista.github.io/mms-shared/mms-id.js"></script>
<script>
  const addr = MmsId.readWallet('monatimes_wallet_address');
  const hex = await MmsId.sha256HexShort(addr);
  const stats = MmsId.readStats();
  const mpv2 = await MmsId.fetchMonapartyV2Counts(addr, hex);

  document.getElementById('mms-id-card-slot').innerHTML = MmsId.renderIdCardHtml({
    addr,
    hex,
    ctx: {
      portalDays: 5,
      archiveDays: stats.d,
      blogCount: stats.b,
      matomeCount: stats.mt,
      featuredCount: stats.f,
      clearanceGrantedAt: stats.ga ? stats.ga * 1000 : 0,
      monameshiArc1: Boolean(stats.mn),
      tipCount: stats.tip,
      heldCount: mpv2.heldCount,
      issuedCount: mpv2.issuedCount,
      jan1Attended: MmsId.checkAndRecordJan1Attendance(hex),
    },
    statsCells: [
      { label: 'モナタイムズ (portal)', value: '5 日' },
      { label: '史料編纂局 (n-ista.org)', value: stats.m ? `${stats.m} 回（${stats.d} 日）` : '—' },
      { label: '記録ブログ / まとめ', value: `${stats.b} 記事（まとめ ${stats.mt}/8）` },
      { label: 'モナカード保有 / 発行', value: `${mpv2.heldCount ?? '—'} 種 / ${mpv2.issuedCount ?? '—'} 件` },
    ],
  });
</script>
```

## 外部サイト向け軽量埋め込み（`mms-avatar.js` / `embed.html`）
世界観の偏りがない中立アバター3種（`monaa` / `coin` / `mosaic`）と既存 `archive` の計4スタイルに対応し、Shadow DOM隔離の Web Component `<mms-avatar>` または `data-mms-avatar` 属性で2行導入できます。`monaa`（v1.7.0）はパステル10色のボディと決定論的アクセサリ9種（首まわり4種・顔まわり4種・耳リボン）に対応しています。

```html
<script src="https://monacoinista.github.io/mms-shared/mms-avatar.js" defer></script>
<mms-avatar address="M..." variant="monaa" size="48"></mms-avatar>
```

- 属性：`address` / `hash`（生アドレス非公開用SHA-256）/ `variant`（`monaa`［標準］・`coin`・`mosaic`・`archive`、`theme` 別名可）/ `size`（12〜512）/ `shape`（`square`・`rounded`・`circle`）/ `label`（`MMS-XXXX-XXXX` 併記）
- カスタムタグ不可環境：`<span data-mms-avatar="M..." data-mms-variant="coin" data-mms-size="32"></span>`（`MmsAvatar.hydrate()` で手動再実行も可）
- コード生成ツール：`https://monacoinista.github.io/mms-shared/embed.html`

## 開発・テスト
```bash
node test/test.js
```
`demo.html` をブラウザで開くと、全ランク枠・局長表示・カラーモザイク一覧をオフラインで確認できます。

## ライセンス
- **コード（`mms-id.js` / `mms-id.css` / `mms-avatar.js` 等）**：[MIT License](./LICENSE)（Copyright (c) 2026 monacoinista）
- **生成されるアバター画像（SVG・PNG）**：**CC0 1.0**（パブリックドメイン提供）。掲示板・SNSプロフィール・印刷物等で、著作権表示なしで自由にお使いいただけます。

## GitHub Pages 有効化手順
1. GitHub で空の公開リポジトリ `monacoinista/mms-shared` を作成
2. `git remote add origin https://github.com/monacoinista/mms-shared.git && git push -u origin main`
3. Repository Settings → Pages → Source を **Deploy from a branch** (`main` / `/ (root)`) に設定
4. 1〜2分後に `https://monacoinista.github.io/mms-shared/mms-id.js` が配信開始されます
